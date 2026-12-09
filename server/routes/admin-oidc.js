// Administration › Connexion : la connexion par un fournisseur d'identité
// (OpenID Connect) réglée depuis l'interface (décisions du propriétaire du
// 9 décembre 2026). Réservé à l'Admin (requireAdmin dans admin.js).
//
// - GET /api/admin/oidc : les réglages, jamais la clé secrète (seulement
//   « enregistrée » et sa date), avec ce qui est verrouillé par le compose ;
// - PUT /api/admin/oidc : enregistrer, après reconfirmation (mot de passe
//   et code, ou confirmation chez le fournisseur pour une session ouverte
//   avec lui), puis appliquer sans redémarrer Listo ;
// - POST /api/admin/oidc/test : le fournisseur répond-il ? (bouton
//   « Tester » ; 20 essais par heure, rien n'est gardé).
//
// Une valeur écrite dans le compose passe toujours d'abord (409 si l'écran
// veut la changer). LISTO_LOCAL_LOGIN=off ne se règle que dans le compose.

import express from 'express';
import { createPasswordCheck } from '../reconfirm.js';
import { createSaveCounter } from '../notes.js';
import { probeProvider, ADMIN_CONFIRM_KEY } from '../oidc.js';
import { issuerProblem } from '../config.js';
import { ISSUER_MAX } from '../oidc-settings.js';

const TESTS_PER_HOUR = 20;

export function adminOidcRoutes(ctx) {
  const router = express.Router();
  const passwordConfirmed = createPasswordCheck(ctx);
  const tests = createSaveCounter({ limit: TESTS_PER_HOUR, now: ctx.now });
  // Session ouverte avec le fournisseur (et connexion par fournisseur
  // active) : la reconfirmation se fait chez lui
  const viaProvider = (req) => req.sessionMethod === 'oidc' && !!ctx.oidc;
  // Fiches des comptes reliés et demandes de compte, à oublier quand le
  // fournisseur change (son « sub » ne veut plus rien dire ailleurs)
  const unlinkAll = ctx.db.prepare('UPDATE users SET oidc_sub = NULL WHERE oidc_sub IS NOT NULL');
  const forgetRequests = ctx.db.prepare('DELETE FROM account_requests');

  // Ce que l'écran reçoit : les réglages (sans la clé secrète) et la façon
  // de se reconfirmer
  const view = (req) => ({
    settings: ctx.oidcSettings.describe(),
    confirmWith: viaProvider(req) ? 'provider' : 'password',
    twoFactor: req.user.totp_enabled === 1,
    confirmed: viaProvider(req) ? ctx.oidc.confirmed(ADMIN_CONFIRM_KEY, req.user.id) : false,
  });

  router.get('/oidc', (req, res) => {
    res.json(view(req));
  });

  router.put('/oidc', async (req, res) => {
    const body = req.body ?? {};
    const first = ctx.oidcSettings.check(body);
    if (first.error) return res.status(first.status).json({ error: req.t(first.error, { provider: ctx.config.oidcName }) });
    if (!Object.keys(first.change).length) return res.json(view(req));
    // Reconfirmation avant d'enregistrer
    if (viaProvider(req)) {
      if (!ctx.oidc.confirmed(ADMIN_CONFIRM_KEY, req.user.id, { consume: true })) {
        return res.status(403).json({ error: req.t('administration.connexion.confirmerFournisseur', { provider: ctx.config.oidcName }), confirm: true });
      }
    } else if (!(await passwordConfirmed(req, res, 'identity provider settings'))) {
      return undefined;
    }
    // Revérifié après l'attente (un autre Admin a pu enregistrer entre-temps)
    const checked = ctx.oidcSettings.check(body);
    if (checked.error) return res.status(checked.status).json({ error: req.t(checked.error, { provider: ctx.config.oidcName }) });
    const { change } = checked;
    if (!Object.keys(change).length) return res.json(view(req));
    ctx.oidcSettings.save(change, req.user.id);
    // Autre fournisseur : plus aucun compte relié, plus aucune demande en
    // attente (sinon un compte de l'autre fournisseur portant le même
    // « sub » ouvrirait un compte Listo qui n'est pas le sien)
    let unlinked = 0;
    if (checked.issuerChanged) {
      ctx.db.transaction(() => {
        unlinked = unlinkAll.run().changes;
        forgetRequests.run();
      })();
    }
    const problem = ctx.reloadOidc();
    // Jamais la clé secrète ni l'adresse dans le journal : les noms des
    // champs changés seulement
    ctx.audit('admin_oidc_changed', {
      user: req.user.username,
      ip: req.ip,
      fields: Object.keys(change).join(', '),
      active: ctx.config.oidc ? 'yes' : 'no',
      ...(problem ? { problem } : {}),
      ...(checked.issuerChanged ? { unlinked } : {}),
    });
    return res.json(view(req));
  });

  router.post('/oidc/test', async (req, res) => {
    const typed = req.body?.issuer;
    if (typed !== undefined && (typeof typed !== 'string' || typed.trim().length > ISSUER_MAX)) {
      return res.status(400).json({ error: req.t('administration.connexion.invalide.issuer') });
    }
    const issuer = (typed === undefined ? ctx.oidcSettings.describe().issuer : typed.trim()).replace(/\/+$/, '');
    const issuerKey = issuerProblem(issuer, ctx.config.production);
    if (issuerKey === 'oidcHttps') return res.status(400).json({ error: req.t('administration.connexion.invalide.https') });
    if (issuerKey) return res.status(400).json({ error: req.t('administration.connexion.invalide.issuer') });
    if (!tests.take(req.user.id)) return res.status(429).json({ error: req.t('administration.connexion.test.tropDeTests') });
    const problem = await probeProvider(ctx.oidcRequest, issuer);
    return res.json({ ok: problem === null, ...(problem ? { problem } : {}) });
  });

  return router;
}
