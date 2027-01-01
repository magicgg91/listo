// Liens publics d'une liste ou d'une note, côté propriétaire (compte
// connecté, en ligne). Plusieurs liens par liste ou par note (décision du
// 14 décembre 2026, maquettes design/liens-publics), 5 au plus :
//   GET    /api/lists/:id/shares            les liens gardés (actifs et
//                                           expirés), { shares, max }
//   POST   /api/lists/:id/shares            créer un lien
//   PATCH  /api/lists/:id/shares/:shareId   changer son nom, sa durée ou son
//                                           mot de passe
//   DELETE /api/lists/:id/shares/:shareId   arrêter CE lien (les autres
//                                           continuent)
// et les mêmes sous /api/notes/:id/shares.
//
// Seul le propriétaire y a accès : un autre membre, un autre compte ou
// l'Admin reçoivent la même réponse que pour une liste (ou une note) qui
// n'existe pas (404). Un lien d'une autre liste : 404 aussi.
//
// Corps (tout est facultatif) :
//   name          : nom du lien, 40 caractères au plus (null ou vide :
//                   « Lien du … » à l'écran) ; pour le propriétaire
//                   seulement, jamais envoyé à un visiteur
//   durationHours : 1 à 8760 (365 jours), ou null pour « illimitée ».
//                   À la création : 24 heures si absent. Pour un lien
//                   existant : le délai repart de maintenant (un lien expiré
//                   revit).
//   protect       : true pour protéger par mot de passe (création seulement)
//   password      : 'new' (nouveau mot de passe) ou 'none' (le retirer),
//                   pour un lien existant
// Un mot de passe tout juste créé est renvoyé UNE SEULE FOIS (champ
// « password ») : ensuite, plus personne ne peut le relire.
//
// Un invité (docs/cadrage-comptes.md) ne crée ni ne change jamais de lien
// public (403) ; il peut arrêter un ancien lien.
//
// Journal : le numéro du lien, jamais son nom, son jeton ni son mot de passe.

import express from 'express';
import { checkDuration, cleanLinkName, DEFAULT_DURATION_HOURS, MAX_LINKS } from '../shares.js';
import { parseId } from '../validate.js';
import { accountRole, mayShareOwn } from '../../public/js/access.js';

// Noms des messages (public/js/i18n/fr/liens.js), traduits par req.t
const BAD_DURATION = 'liens.dureeInvalide';
const LINK_NOT_FOUND = 'liens.introuvable';

// Événements du journal pour les liens d'une liste ('public_link') ou d'une
// note ('note_link') : tous listés dans docs/exploitation.md
export const LINK_EVENTS = {
  public_link: {
    created: 'public_link_created',
    renamed: 'public_link_renamed',
    durationChanged: 'public_link_duration_changed',
    newPassword: 'public_link_new_password',
    passwordRemoved: 'public_link_password_removed',
    stopped: 'public_link_stopped',
  },
  expense_link: {
    created: 'expense_link_created',
    renamed: 'expense_link_renamed',
    durationChanged: 'expense_link_duration_changed',
    newPassword: 'expense_link_new_password',
    passwordRemoved: 'expense_link_password_removed',
    stopped: 'expense_link_stopped',
  },
  note_link: {
    created: 'note_link_created',
    renamed: 'note_link_renamed',
    durationChanged: 'note_link_duration_changed',
    newPassword: 'note_link_new_password',
    passwordRemoved: 'note_link_password_removed',
    stopped: 'note_link_stopped',
  },
};

// Routes des liens publics d'une chose (liste ou note) :
// - base : '/lists' ou '/notes' ;
// - service : ctx.shares ou ctx.noteShares ;
// - own(req, res, next) : trouve la chose du propriétaire (req.owned) ou
//   répond 404 ;
// - events : noms des événements du journal (LINK_EVENTS.public_link ou
//   LINK_EVENTS.note_link, écrits en entier pour docs/exploitation.md) ;
// - field : nom de la chose dans le journal ('list' ou 'note') ;
// - full : message quand les 5 liens sont pris ;
// - changed(req) : après un changement (icône « lien » de la carte d'une note).
export function linkRoutes(ctx, { base, service, own, events, field, full, changed = () => {} }) {
  const router = express.Router();
  const { audit } = ctx;
  const who = (req, share) => ({ user: req.user.username, [field]: req.owned.id, share: share.id, ip: req.ip });

  // Le lien de l'adresse, s'il appartient à cette chose et n'est pas arrêté
  const ownLink = (req, res, next) => {
    const id = parseId(req.params.shareId);
    const share = id === null ? null : service.linkOf(req.owned.id, id);
    if (!share) return res.status(404).json({ error: req.t(LINK_NOT_FOUND) });
    req.share = share;
    next();
  };

  // Un invité ne partage jamais ce qu'il possède
  const mayShare = (req, res, next) => {
    if (!mayShareOwn(accountRole(req.user))) return res.status(403).json({ error: req.t('ops.invitePartageInterdit') });
    next();
  };

  // Champs du corps, vérifiés un par un : { name, durationHours, protect,
  // password } (undefined : absent), ou null après avoir répondu 400
  function readBody(req, res) {
    const body = req.body ?? {};
    const bad = (key) => {
      res.status(400).json({ error: req.t(key) });
      return null;
    };
    const fields = { protect: body.protect, password: body.password };
    if (body.name !== undefined) {
      fields.name = cleanLinkName(body.name);
      if (fields.name === undefined) return bad('liens.nomInvalide');
    }
    if (body.durationHours !== undefined) {
      fields.durationHours = checkDuration(body.durationHours);
      if (fields.durationHours === undefined) return bad(BAD_DURATION);
    }
    if (body.protect !== undefined && typeof body.protect !== 'boolean') return bad('liens.protectInvalide');
    if (body.password !== undefined && !['new', 'none'].includes(body.password)) return bad('liens.passwordInvalide');
    return fields;
  }

  router.get(`${base}/:id/shares`, own, (req, res) => {
    res.json({ shares: service.linksOf(req.owned.id).map((share) => service.describe(share)), max: MAX_LINKS });
  });

  router.post(`${base}/:id/shares`, own, mayShare, async (req, res) => {
    const fields = readBody(req, res);
    if (!fields) return;
    if (fields.password !== undefined) return res.status(400).json({ error: req.t('liens.passwordInvalide') });
    const durationHours = fields.durationHours === undefined ? DEFAULT_DURATION_HOURS : fields.durationHours;
    const created = await service.create(req.user, req.owned, { name: fields.name ?? null, durationHours, protect: fields.protect === true });
    // Propriétaire devenu invité, sans Listes (ou Notes) ou désactivé
    // pendant le calcul du mot de passe : la réponse des contrôles habituels
    if (created.refusal) return res.status(created.refusal.status).json({ error: req.t(created.refusal.key) });
    if (created.full) return res.status(409).json({ error: req.t(full, { max: MAX_LINKS }) });
    changed(req);
    audit(events.created, { ...who(req, created.share), duration: created.share.expires_at ? `${durationHours} h` : 'unlimited', password_protected: created.password !== null });
    res.status(201).json({ share: service.describe(created.share, { password: created.password }) });
  });

  router.patch(`${base}/:id/shares/:shareId`, own, mayShare, ownLink, async (req, res) => {
    const fields = readBody(req, res);
    if (!fields) return;
    if (fields.protect !== undefined) return res.status(400).json({ error: req.t('liens.protectInvalide') });
    const { share } = req;
    if (fields.password === 'none' && share.password_hash === null) return res.status(400).json({ error: req.t('liens.sansMotDePasse') });
    const updated = await service.update(share, fields);
    if (!updated) return res.status(409).json({ error: req.t('liens.arrete') });
    changed(req);
    if (fields.name !== undefined) audit(events.renamed, who(req, share));
    if (fields.durationHours !== undefined) audit(events.durationChanged, { ...who(req, share), duration: fields.durationHours === null ? 'unlimited' : `${fields.durationHours} h` });
    if (fields.password === 'new') audit(events.newPassword, who(req, share));
    if (fields.password === 'none') audit(events.passwordRemoved, who(req, share));
    res.json({ share: service.describe(updated.share, { password: updated.password }) });
  });

  router.delete(`${base}/:id/shares/:shareId`, own, ownLink, (req, res) => {
    const stopped = service.stop(req.owned.id, req.share.id);
    if (stopped) {
      changed(req);
      audit(events.stopped, who(req, stopped));
    }
    res.json({ ok: true });
  });

  return router;
}

// Liens publics d'une liste
export function shareRoutes(ctx) {
  const { shares } = ctx;
  // Trouve la liste et vérifie que le compte en est le propriétaire
  // (liste archivée : 404, ses liens sont suspendus)
  const own = (req, res, next) => {
    const list = shares.ownedList(req.user, req.params.id);
    if (!list) return res.status(404).json({ error: req.t('liens.listeIntrouvable') });
    req.owned = list;
    next();
  };
  return linkRoutes(ctx, { base: '/lists', service: shares, own, events: LINK_EVENTS.public_link, field: 'list', full: 'liens.plafond' });
}
