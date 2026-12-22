// Administration › Agenda (décision du propriétaire du 21 décembre 2026 :
// « pas de variable d'environnement, mets ça dans les réglages »). Réservé
// à l'Admin (requireAdmin dans admin.js).
//
// - GET /api/admin/agenda : { feedsEnabled } — l'Agenda en abonnement
//   (server/agenda-feed.js) activé ou non ;
// - PUT /api/admin/agenda { feedsEnabled } : active ou désactive, tout de
//   suite et pour tous les comptes. Désactivé, les adresses déjà créées
//   répondent 404 ; elles remarchent si l'Admin le réactive.
// Journal : admin_agenda_feeds_changed (enabled : yes / no).

import express from 'express';

export function adminAgendaRoutes(ctx) {
  const router = express.Router();
  const view = () => ({ feedsEnabled: ctx.agendaFeed.enabled() });

  router.get('/agenda', (req, res) => {
    res.json(view());
  });

  router.put('/agenda', (req, res) => {
    const value = req.body?.feedsEnabled;
    if (typeof value !== 'boolean') {
      return res.status(400).json({ error: req.t('administration.agenda.invalide') });
    }
    if (value !== ctx.agendaFeed.enabled()) {
      ctx.agendaFeed.setEnabled(value, req.user.id);
      ctx.audit('admin_agenda_feeds_changed', { user: req.user.username, ip: req.ip, enabled: value ? 'yes' : 'no' });
    }
    return res.json(view());
  });

  return router;
}
