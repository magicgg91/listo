// Routes des projets (compte connecté, mot de passe à jour ; en ligne
// seulement, comme pour les listes et les notes) :
//   PUT  /api/projects/:id/members      changer le partage (propriétaire
//                                       seulement) { userIds, access }, droits
//                                       'modification' | 'contribution' | 'lecture'
//   POST /api/projects/:id/leave        quitter le projet (un membre, pour lui-même)
//   POST /api/projects/deleted/purge    « Vider la corbeille » (onglet
//                                       « Projets ») : { ids } les projets que
//                                       l'écran montrait (propriétaire)
//   POST /api/projects/:id/purge        supprimer définitivement un projet de
//                                       ma corbeille (propriétaire)
//   POST /api/projects/:id/cards/purge  supprimer définitivement des cartes
//                                       supprimées du projet { cardIds }
//                                       (propriétaire du projet)
//   GET  /api/projects/:id/cards/:cardId/history
//                                       historique d'une carte (tout membre,
//                                       Lecture seule compris ; étape 3)
//   PUT  /api/cards/:cardId/photos/:photoId
//                                       ajouter une photo à une carte (corps :
//                                       le fichier JPEG brut, 5 Mo au plus ;
//                                       photoId choisi par le téléphone, pour
//                                       la file d'attente hors ligne ; mêmes
//                                       droits que modifier la carte)
//   GET  /api/cards/:cardId/photos/:photoId
//                                       lire une photo (tout membre qui voit
//                                       la carte, Lecture seule compris)
// (Retirer une photo passe par la file : opération photo.delete.)
//   PUT  /api/cards/:cardId/files/:fileId?name=<nom>
//                                       joindre un fichier (corps : le
//                                       fichier brut, 10 Mo au plus, tout
//                                       type ; réseau nécessaire ; mêmes
//                                       droits que modifier la carte)
//   GET  /api/cards/:cardId/files/:fileId
//                                       télécharger un fichier (tout membre
//                                       qui voit la carte)
//   GET  /api/cards/:cardId/files/:fileId/pdf
//                                       ouvrir un PDF dans le lecteur du
//                                       navigateur (seulement un PDF)
// (Retirer un fichier passe par la file : opération file.delete.)
//
// Tout le reste (créer, renommer, colonnes, étiquettes, cartes, corbeille,
// restaurer) passe par la file d'attente (POST /api/ops, server/projects.js),
// hors ligne compris.
//
// Les droits sont vérifiés par server/projects.js (projectAccess) à chaque
// requête : un non-membre et l'Admin reçoivent 404 « Projet introuvable »,
// comme pour un projet qui n'existe pas ; un membre dont le rôle ne suffit
// pas, 403 ; un compte qui a coupé les projets, 403. Rien du contenu d'un
// projet n'est écrit dans le journal.

import express from 'express';
import { OpError } from '../lists.js';
import { cleanJpeg, sendPhoto } from '../photos.js';
import { CARD_PHOTO_MAX_BYTES, CARD_FILE_MAX_BYTES, cleanFileName } from '../../public/js/projects.js';
import { fileKindOf, sendCardFile } from '../card-files.js';

export function projectRoutes(ctx) {
  const router = express.Router();
  const projects = () => ctx.projects; // créé par le service des listes (server/lists.js)

  // Refus d'une règle (OpError) : son texte, dans la langue de la requête
  const guard = (handler) => (req, res) => {
    try {
      handler(req, res);
    } catch (err) {
      if (err instanceof OpError) return res.status(err.status).json({ error: req.t(err.key, err.params) });
      throw err;
    }
  };

  router.put('/projects/:id/members', guard((req, res) => {
    res.json({ project: projects().setMembers(req.user, req.params.id, req.body?.userIds, req.body?.access ?? {}) });
  }));

  router.post('/projects/:id/leave', guard((req, res) => {
    res.json(projects().leaveProject(req.user, req.params.id));
  }));

  // Déclarée avant /projects/:id/purge : « deleted » n'est jamais pris pour
  // l'identifiant d'un projet
  router.post('/projects/deleted/purge', guard((req, res) => {
    res.json(projects().purgeProjects(req.user, req.body?.ids, { emptyTrash: true }));
  }));

  router.post('/projects/:id/purge', guard((req, res) => {
    res.json(projects().purgeProject(req.user, req.params.id));
  }));

  router.post('/projects/:id/cards/purge', guard((req, res) => {
    res.json(projects().purgeCards(req.user, req.params.id, req.body?.cardIds));
  }));

  // Historique d'une carte : lignes construites champ par champ par
  // server/projects.js (cardHistory), jamais un titre ni un texte
  router.get('/projects/:id/cards/:cardId/history', guard((req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(projects().cardHistory(req.user, req.params.id, req.params.cardId));
  }));

  // --- Photos d'une carte (migration 60) ---
  // Comme les photos des articles (server/routes/photos.js) : le contenu
  // est vérifié (JPEG complet, dimensions plafonnées, métadonnées EXIF et
  // GPS retirées) par photos.js, jamais le type annoncé ; le fichier est
  // nommé d'après l'identifiant de la photo, jamais d'après un nom envoyé.
  const refuse = (req, res, err) => res.status(err.status).json({ error: req.t(err.key, err.params), code: err.key });

  // Avant de lire le fichier : carte, droit, place (rien n'est lu pour un refus)
  const photoCheck = (req, res, next) => {
    try {
      req.photoCheck = projects().photoUploadCheck(req.user, req.params.cardId, req.params.photoId);
    } catch (err) {
      if (err instanceof OpError) return refuse(req, res, err);
      throw err;
    }
    // Envoi rejoué (la photo est déjà sur cette carte) : rien à relire
    if (req.photoCheck.replayed) return res.json({ ok: true });
    next();
  };

  // Plafond d'envois par compte et par heure (le même que pour les photos
  // des articles), compté avant de lire le fichier
  const uploadQuota = (req, res, next) => {
    if (!ctx.uploads.take(req.user.id)) {
      ctx.audit('photo_limit_reached', { user: req.user.username, ip: req.ip });
      return res.status(429).json({ error: req.t('photos.tropDEnvois') });
    }
    next();
  };

  const rawBody = express.raw({ type: () => true, limit: CARD_PHOTO_MAX_BYTES });

  router.put('/cards/:cardId/photos/:photoId', photoCheck, uploadQuota, rawBody, async (req, res) => {
    const checked = cleanJpeg(Buffer.isBuffer(req.body) ? req.body : null);
    if (!checked.ok) return res.status(400).json({ error: req.t(checked.error, checked.params) });
    const { id } = req.photoCheck;
    await ctx.cardPhotos.save(id, checked.jpeg);
    try {
      const photo = projects().addCardPhoto(req.user, req.params.cardId, id, { width: checked.width, height: checked.height, bytes: checked.jpeg.length });
      res.json({ photo });
    } catch (err) {
      // Refusée pendant l'envoi (carte supprimée, droit retiré, place
      // prise) : le fichier part, sauf si la photo existe (envoi rejoué)
      if (!ctx.db.prepare('SELECT 1 FROM card_photos WHERE id = ?').pluck().get(id)) ctx.cardPhotos.remove(id);
      if (err instanceof OpError) return refuse(req, res, err);
      throw err;
    }
  });

  router.get('/cards/:cardId/photos/:photoId', guard((req, res) => {
    const { photo } = projects().cardPhotoFor(req.user, req.params.cardId, req.params.photoId);
    sendPhoto(res, ctx.cardPhotos, photo.id);
  }));

  // --- Fichiers joints d'une carte (migration 78, server/card-files.js) ---
  // Le nom vient de l'adresse (?name=), nettoyé ; la famille (PDF, texte,
  // autre) est lue dans le contenu ; le fichier est gardé sous son
  // identifiant. Même plafond d'envois par heure que les photos.
  const fileCheck = (req, res, next) => {
    const name = cleanFileName(typeof req.query.name === 'string' ? req.query.name : '');
    if (!name) return res.status(400).json({ error: req.t('ops.fichierNomInvalide'), code: 'ops.fichierNomInvalide' });
    req.fileName = name;
    try {
      req.fileCheck = projects().fileUploadCheck(req.user, req.params.cardId, req.params.fileId);
    } catch (err) {
      if (err instanceof OpError) return refuse(req, res, err);
      throw err;
    }
    if (req.fileCheck.replayed) return res.json({ ok: true });
    next();
  };
  const fileQuota = (req, res, next) => {
    if (!ctx.uploads.take(req.user.id)) {
      ctx.audit('file_limit_reached', { user: req.user.username, ip: req.ip });
      return res.status(429).json({ error: req.t('photos.tropDEnvois') });
    }
    next();
  };
  const rawFile = express.raw({ type: () => true, limit: CARD_FILE_MAX_BYTES });

  router.put('/cards/:cardId/files/:fileId', fileCheck, fileQuota, rawFile, async (req, res) => {
    const body = Buffer.isBuffer(req.body) ? req.body : null;
    if (!body || body.length === 0) return res.status(400).json({ error: req.t('ops.fichierVide'), code: 'ops.fichierVide' });
    const { id } = req.fileCheck;
    await ctx.cardFiles.save(id, body);
    try {
      const file = projects().addCardFile(req.user, req.params.cardId, id, { name: req.fileName, kind: fileKindOf(body), bytes: body.length });
      res.json({ file });
    } catch (err) {
      if (!ctx.db.prepare('SELECT 1 FROM card_files WHERE id = ?').pluck().get(id)) ctx.cardFiles.remove(id);
      if (err instanceof OpError) return refuse(req, res, err);
      throw err;
    }
  });

  router.get('/cards/:cardId/files/:fileId', guard((req, res) => {
    const { file } = projects().cardFileFor(req.user, req.params.cardId, req.params.fileId);
    sendCardFile(res, ctx.cardFiles, file);
  }));

  router.get('/cards/:cardId/files/:fileId/pdf', guard((req, res) => {
    const { file } = projects().cardFileFor(req.user, req.params.cardId, req.params.fileId);
    if (file.kind !== 'pdf') return res.status(404).json({ error: req.t('ops.fichierCarteIntrouvable') });
    sendCardFile(res, ctx.cardFiles, file, { inline: true });
  }));

  return router;
}
