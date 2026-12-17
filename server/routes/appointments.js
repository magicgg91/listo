// Partage d'un rendez-vous de l'Agenda (docs/cadrage-agenda.md, étape 2 ;
// compte connecté, en ligne seulement, comme pour les listes et les notes) :
//   PUT /api/appointments/:id/members   changer le partage (propriétaire
//                                       seulement) { userIds, access }
//
// Tout le reste (créer, modifier, supprimer, restaurer, effacer de la
// corbeille, quitter, réglages à soi) passe par la file d'attente du
// téléphone (POST /api/ops, opérations « appointment.* »), hors ligne
// compris.
//
// Les droits sont vérifiés par server/appointments.js (appointmentAccess,
// et agendaRefusal de server/features.js) à chaque requête : un
// rendez-vous inconnu, ou qu'on ne voit pas (l'Admin non membre compris),
// reçoit 404 ; un membre qui n'est pas le propriétaire, 403 ; un invité ne
// partage jamais (403), et personne ne partage avec lui. Le titre, le lieu
// et la note ne sont jamais écrits dans le journal.

import express from 'express';
import { OpError } from '../lists.js';

export function appointmentRoutes(ctx) {
  const router = express.Router();
  const appointments = () => ctx.appointments; // créé par le service des listes (server/lists.js)

  // Refus d'une règle (OpError) : son texte, dans la langue de la requête
  const guard = (handler) => async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err instanceof OpError) return res.status(err.status).json({ error: req.t(err.key, err.params) });
      throw err;
    }
  };

  router.put('/appointments/:id/members', guard((req, res) => {
    res.json({ appointment: appointments().setMembers(req.user, req.params.id, req.body?.userIds, req.body?.access ?? {}) });
  }));

  return router;
}
