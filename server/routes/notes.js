// Partage d'une note (étape 3 du cadrage
// docs/cadrage-accueil-notes-notifications.md ; compte connecté, en ligne
// seulement, comme pour les listes) :
//   PUT    /api/notes/:id/members   changer le partage (propriétaire seulement)
//                                  { userIds, access }
//   POST   /api/notes/:id/leave     quitter la note (un membre, pour lui-même)
//   PUT    /api/notes/:noteId/photos/:photoId  joindre une photo (le fichier
//                                  JPEG, réduit sur le téléphone, contrôlé
//                                  ici ; propriétaire et « Peut modifier »)
//   GET    /api/notes/:noteId/photos/:photoId  la photo (tout membre)
//   GET, POST /api/notes/:id/shares, PATCH, DELETE /api/notes/:id/shares/:shareId
//                                  liens publics (5 au plus ; mêmes routes et
//                                  mêmes champs que pour une liste,
//                                  server/routes/shares.js)
//
// Un invité (docs/cadrage-comptes.md) ne crée ni ne change jamais de lien
// public (403) ; il peut arrêter un ancien lien.
//
// Les droits sont vérifiés par server/notes.js (noteAccess) à chaque
// requête. Lien public : seul le propriétaire y a accès ; un membre, un
// autre compte ou l'Admin reçoivent la même réponse qu'une note inconnue
// (404). Le titre et le texte de la note ne sont jamais écrits dans le
// journal, ni le jeton ou le mot de passe du lien.

import express from 'express';
import { OpError } from '../lists.js';
import { linkRoutes, LINK_EVENTS } from './shares.js';
import { NOTE_NOT_FOUND } from '../notes.js';
import { cleanJpeg, sendPhoto } from '../photos.js';
import { NOTE_PHOTO_MAX_BYTES } from '../../public/js/notes.js';

export function noteRoutes(ctx) {
  const router = express.Router();
  const notes = () => ctx.notes;       // créé par le service des listes (server/lists.js)
  const noteShares = ctx.noteShares;

  // Refus d'une règle (OpError) : son texte, dans la langue de la requête
  const guard = (handler) => async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err instanceof OpError) return res.status(err.status).json({ error: req.t(err.key, err.params) });
      throw err;
    }
  };

  router.put('/notes/:id/members', guard((req, res) => {
    res.json({ note: notes().setMembers(req.user, req.params.id, req.body?.userIds, req.body?.access ?? {}) });
  }));

  router.post('/notes/:id/leave', guard((req, res) => {
    res.json(notes().leaveNote(req.user, req.params.id));
  }));

  // --- Photos jointes (migration 73, comme celles des cartes) ---
  const refuse = (req, res, err) => res.status(err.status).json({ error: req.t(err.key, err.params), code: err.key });

  // Avant de lire le fichier : note, droit, place (rien n'est lu pour un refus)
  const photoCheck = (req, res, next) => {
    try {
      req.photoCheck = notes().photoUploadCheck(req.user, req.params.noteId, req.params.photoId);
    } catch (err) {
      if (err instanceof OpError) return refuse(req, res, err);
      throw err;
    }
    // Envoi rejoué (la photo est déjà sur cette note) : rien à relire
    if (req.photoCheck.replayed) return res.json({ ok: true });
    next();
  };

  // Plafond d'envois par compte et par heure (le même que pour les photos
  // des articles et des cartes), compté avant de lire le fichier
  const uploadQuota = (req, res, next) => {
    if (!ctx.uploads.take(req.user.id)) {
      ctx.audit('photo_limit_reached', { user: req.user.username, ip: req.ip });
      return res.status(429).json({ error: req.t('photos.tropDEnvois') });
    }
    next();
  };

  const rawBody = express.raw({ type: () => true, limit: NOTE_PHOTO_MAX_BYTES });

  router.put('/notes/:noteId/photos/:photoId', photoCheck, uploadQuota, rawBody, async (req, res) => {
    const checked = cleanJpeg(Buffer.isBuffer(req.body) ? req.body : null);
    if (!checked.ok) return res.status(400).json({ error: req.t(checked.error, checked.params) });
    const { id } = req.photoCheck;
    await ctx.notePhotos.save(id, checked.jpeg);
    try {
      const photo = notes().addNotePhoto(req.user, req.params.noteId, id, { width: checked.width, height: checked.height, bytes: checked.jpeg.length });
      res.json({ photo });
    } catch (err) {
      // Refusée pendant l'envoi (note supprimée, droit retiré, place prise) :
      // le fichier part, sauf si la photo existe (envoi rejoué)
      if (!ctx.db.prepare('SELECT 1 FROM note_photos WHERE id = ?').pluck().get(id)) ctx.notePhotos.remove(id);
      if (err instanceof OpError) return refuse(req, res, err);
      throw err;
    }
  });

  router.get('/notes/:noteId/photos/:photoId', guard((req, res) => {
    const { photo } = notes().notePhotoFor(req.user, req.params.noteId, req.params.photoId);
    sendPhoto(res, ctx.notePhotos, photo.id);
  }));

  // --- Lien public ---
  // La note, si le compte en est le propriétaire et qu'elle n'est pas dans
  // la corbeille ; sinon 404, comme une note inconnue (jamais 403 : un
  // membre n'apprend rien de plus)
  const ownNote = (req, res, next) => {
    let found;
    try {
      found = notes().noteFor(req.user, req.params.id);
    } catch (err) {
      if (err instanceof OpError) return res.status(404).json({ error: req.t(NOTE_NOT_FOUND) });
      throw err;
    }
    if (found.access !== 'owner' || found.note.deleted_at) return res.status(404).json({ error: req.t(NOTE_NOT_FOUND) });
    req.note = found.note;
    next();
  };

  // Les liens publics de la note (mêmes routes que pour une liste,
  // server/routes/shares.js) ; l'icône « lien » de sa carte suit
  router.use(linkRoutes(ctx, {
    base: '/notes',
    service: noteShares,
    own: (req, res, next) => ownNote(req, res, () => {
      req.owned = req.note;
      next();
    }),
    events: LINK_EVENTS.note_link,
    field: 'note',
    full: 'liens.plafondNote',
    changed: (req) => notes().touchForOwner(req.note),
  }));

  return router;
}
