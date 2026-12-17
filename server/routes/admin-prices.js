// Administration › Suivi des prix (décision du propriétaire du 15 décembre
// 2026 : « pas de nouvelle variable, mets ce réglage dans l'administration ;
// et pas que pour Darty, ça doit fonctionner pour tout »). Réservé à
// l'Admin (requireAdmin dans admin.js).
//
// - GET /api/admin/prices : le nom de navigateur envoyé aux boutiques
//   (userAgent, '' = celui de Listo) et le nom par défaut (defaultUserAgent) ;
// - PUT /api/admin/prices { userAgent } : enregistre le choix ('' = revenir
//   au nom par défaut) ; valable tout de suite, pour tous les sites.
//
// Le nom choisi n'est envoyé qu'aux boutiques, dans l'en-tête User-Agent
// (et les en-têtes « sec-ch-ua » qui vont avec, server/price-fetch.js).
// Jamais dans le journal : seulement « personnalisé » ou « par défaut ».

import express from 'express';

export function adminPriceRoutes(ctx) {
  const router = express.Router();

  router.get('/prices', (req, res) => {
    res.json(ctx.prices.browserView());
  });

  router.put('/prices', (req, res) => {
    const value = req.body?.userAgent;
    const before = ctx.prices.browser();
    if (!ctx.prices.setBrowser(value, req.user.id)) {
      return res.status(400).json({ error: req.t('administration.prix.navigateur.invalide') });
    }
    const after = ctx.prices.browser();
    if (after !== before) {
      ctx.audit('admin_price_browser_changed', {
        user: req.user.username,
        ip: req.ip,
        browser: after ? 'custom' : 'default',
      });
    }
    return res.json(ctx.prices.browserView());
  });

  return router;
}
