// Clés d'API (server/api-keys.js), seulement si l'Admin les a activées
// (Administration › Clés d'API) : sinon ces routes passent leur tour, et la
// requête finit en « Route inconnue » (404).
//
// Pour la personne connectée (case « Clés d'API » de l'Admin, sinon 403) :
//   GET    /api/cles-api        { keys, choices: { lists, projects } }
//   POST   /api/cles-api        { name, access, all, lists, projects, expires }
//                               -> { key, token } (token : la clé, montrée
//                               cette fois seulement)
//   DELETE /api/cles-api/:id    révoque une de ses clés
// 20 créations par heure et par compte.
//
// Pour l'Admin (requireAdmin dans admin.js) :
//   GET    /api/admin/cles-api      { enabled, keys } (toutes les clés,
//                                   jamais la clé elle-même)
//   PUT    /api/admin/cles-api      { enabled } : active ou désactive
//   DELETE /api/admin/cles-api/:id  révoque la clé d'un compte
// Journal : api_key_created, api_key_revoked, admin_api_keys_changed,
// admin_api_key_revoked (le nom de la clé, jamais la clé).

import express from 'express';

export const KEY_CREATES_PER_HOUR = 20;
const HOUR_MS = 60 * 60 * 1000;

const keyId = (value) => (/^[1-9][0-9]{0,15}$/.test(String(value)) ? Number(value) : null);

export function apiKeyRoutes(ctx) {
  const router = express.Router();
  const keys = ctx.apiKeys;
  router.use('/cles-api', (req, res, next) => (keys.enabled() ? next() : next('router')));
  router.use('/cles-api', (req, res, next) => {
    if (!keys.allowed(req.user)) return res.status(403).json({ error: req.t('cles.refuse') });
    return next();
  });
  const creates = new Map(); // compte -> créations (une heure)

  router.get('/cles-api', (req, res) => {
    res.json({ keys: keys.list(req.user), choices: keys.choicesFor(req.user) });
  });

  router.post('/cles-api', (req, res) => {
    const now = ctx.now();
    const recent = (creates.get(req.user.id) ?? []).filter((at) => at > now - HOUR_MS);
    if (recent.length >= KEY_CREATES_PER_HOUR) return res.status(429).json({ error: req.t('cles.tropVite') });
    const made = keys.create(req.user, req.body);
    if (made.error) return res.status(400).json({ error: req.t(made.error) });
    creates.set(req.user.id, [...recent, now]);
    ctx.audit('api_key_created', {
      user: req.user.username, ip: req.ip, key: made.key.id, name: made.key.name, access: made.key.access,
      scope: made.key.all ? 'all' : `${made.key.lists.length} lists, ${made.key.projects.length} projects`,
      expires: made.key.expiresAt ?? 'never',
    });
    res.status(201).json(made);
  });

  router.delete('/cles-api/:id', (req, res) => {
    const removed = keys.revoke(req.user, keyId(req.params.id));
    if (!removed) return res.status(404).json({ error: req.t('cles.introuvable') });
    ctx.audit('api_key_revoked', { user: req.user.username, ip: req.ip, key: removed.id, name: removed.name });
    res.json({ keys: keys.list(req.user) });
  });

  return router;
}

export function adminApiKeyRoutes(ctx) {
  const router = express.Router();
  const keys = ctx.apiKeys;
  const view = () => ({ enabled: keys.enabled(), keys: keys.listAll() });

  router.get('/cles-api', (req, res) => {
    res.json(view());
  });

  router.put('/cles-api', (req, res) => {
    const value = req.body?.enabled;
    if (typeof value !== 'boolean') return res.status(400).json({ error: req.t('cles.invalide') });
    if (value !== keys.enabled()) {
      keys.setEnabled(value, req.user.id);
      ctx.audit('admin_api_keys_changed', { user: req.user.username, ip: req.ip, enabled: value ? 'yes' : 'no' });
    }
    res.json(view());
  });

  router.delete('/cles-api/:id', (req, res) => {
    const removed = keys.revokeAny(keyId(req.params.id));
    if (!removed) return res.status(404).json({ error: req.t('cles.introuvable') });
    ctx.audit('admin_api_key_revoked', { user: req.user.username, ip: req.ip, key: removed.id, name: removed.name, owner: removed.owner?.username ?? null });
    res.json(view());
  });

  return router;
}
