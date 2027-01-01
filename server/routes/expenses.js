// Routes des groupes de dépenses qui demandent le serveur (en ligne
// seulement) : partager un groupe, le quitter. Le reste passe par la file
// d'attente (POST /api/ops, server/expenses.js). Chaque requête revérifie la
// fonction, le groupe et le droit du compte (groupFor).

import express from 'express';
import { OpError } from '../lists.js';
import { linkRoutes, LINK_EVENTS } from './shares.js';

export function expenseRoutes(ctx) {
  const router = express.Router();
  const expenses = () => ctx.expenses; // créé par le service des listes (server/lists.js)

  const guard = (handler) => (req, res) => {
    try {
      handler(req, res);
    } catch (err) {
      expenses().clearNotify();
      if (err instanceof OpError) return res.status(err.status).json({ error: req.t(err.key, err.params) });
      throw err;
    }
  };

  // Partager (propriétaire) : { userIds, access }
  router.put('/expense-groups/:id/members', guard((req, res) => {
    res.json(expenses().setMembers(req.user, req.params.id, req.body?.userIds, req.body?.access ?? {}));
  }));

  // Quitter un groupe qu'on m'a partagé
  router.post('/expense-groups/:id/leave', guard((req, res) => {
    res.json(expenses().leaveGroup(req.user, req.params.id));
  }));

  // Liens publics du groupe (mêmes routes que pour une liste ou une note,
  // server/routes/shares.js) : propriétaire seulement, groupe hors
  // corbeille ; sinon la réponse d'un groupe inconnu (404)
  router.use(linkRoutes(ctx, {
    base: '/expense-groups',
    service: ctx.expenseShares,
    own: (req, res, next) => {
      const row = expenses().ownedGroup(req.user, req.params.id);
      if (!row) return res.status(404).json({ error: req.t('ops.groupeDepensesIntrouvable') });
      req.owned = row;
      next();
    },
    events: LINK_EVENTS.expense_link,
    field: 'group',
    full: 'liens.plafondGroupe',
    changed: (req) => expenses().touchForOwner(req.owned),
  }));

  return router;
}
