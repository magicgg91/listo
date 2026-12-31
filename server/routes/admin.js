// Routes d'administration (/api/admin/...), réservées au rôle Admin.
// La vérification du rôle est faite une fois pour toutes en tête du routeur :
// aucune route ajoutée ici ne peut l'oublier.
//
// - Comptes : voir admin-users.js (gestes sensibles reconfirmés : POST
//   /api/admin/confirm, voir admin-confirm.js)
// - Catégories, magasins, rayons : voir admin-references.js
// - Articles (historique des noms saisis, onglet « Articles ») : voir admin-names.js
// - Étiquettes des notes (onglet « Étiquettes ») : voir labels.js
// - Suivi des prix (onglet « Suivi des prix ») : voir admin-prices.js
// - Vérification de mise à jour (GET /api/admin/update-check, ?force=1 pour
//   « Vérifier maintenant ») : voir update-check.js
//
// Ces routes ne donnent jamais accès au contenu d'une liste précise (son nom,
// ses membres, ses éléments), ni à celui d'une note. Les noms enregistrés
// sont l'historique commun à tous les comptes, montré avec de simples
// compteurs ; les étiquettes, avec leur nombre de notes.

import express from 'express';
import { requireAdmin } from '../auth.js';
import { adminLaneRoutes } from './lanes.js';
import { adminUserRoutes } from './admin-users.js';
import { adminReferenceRoutes } from './admin-references.js';
import { adminNameRoutes } from './admin-names.js';
import { adminLabelRoutes } from './labels.js';
import { adminOidcRoutes } from './admin-oidc.js';
import { adminPriceRoutes } from './admin-prices.js';
import { adminAgendaRoutes } from './admin-agenda.js';
import { adminApiKeyRoutes } from './api-keys.js';
import { createAdminConfirmation } from '../admin-confirm.js';

export function adminRoutes(ctx) {
  const router = express.Router();
  router.use(requireAdmin);
  // Reconfirmation avant les gestes sensibles sur les comptes (SEC-02,
  // server/admin-confirm.js) : valable 5 minutes pour la session
  ctx.adminConfirm = createAdminConfirmation(ctx);
  router.post('/confirm', ctx.adminConfirm.confirmRoute);
  router.use(adminUserRoutes(ctx));
  router.use(adminReferenceRoutes(ctx));
  router.use(adminLaneRoutes(ctx)); // numéros d'allée d'un magasin (tri par allée)
  router.use(adminNameRoutes(ctx));
  router.use(adminLabelRoutes(ctx)); // jamais le contenu d'une note : des noms et des nombres
  // Connexion par fournisseur d'identité réglée depuis l'interface
  router.use(adminOidcRoutes(ctx));
  // Suivi des prix : nom de navigateur envoyé aux boutiques
  router.use(adminPriceRoutes(ctx));
  // Agenda : l'abonnement du calendrier activé ou non
  router.use(adminAgendaRoutes(ctx));
  // Clés d'API : activées ou non, et les clés de tous les comptes
  router.use(adminApiKeyRoutes(ctx));
  // Jamais d'erreur : en cas de panne, l'état vaut « indisponible »
  router.get('/update-check', async (req, res) => {
    res.json(await ctx.updates.status({ force: req.query.force === '1' }));
  });
  return router;
}
