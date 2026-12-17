// Réglages de la connexion par un fournisseur d'identité (OpenID Connect),
// choisis par l'Admin dans Administration › Connexion (décision du
// 9 décembre 2026), en plus du compose.
//
// Règles :
// - le compose passe d'abord : une variable écrite dans docker-compose.yml
//   (LISTO_OIDC, LISTO_OIDC_ISSUER, LISTO_OIDC_CLIENT_ID, LISTO_OIDC_NAME)
//   décide de sa valeur, montrée verrouillée à l'écran ;
// - sinon, la valeur choisie par l'Admin (table oidc_settings, migration 61) ;
// - sinon, celle de départ (désactivée, client « listo », bouton « SSO ») ;
// - LISTO_LOCAL_LOGIN=off ne se règle que dans le compose ;
// - la clé secrète du client va dans secrets/oidc-client-secret (fichier
//   lisible par Listo seul), jamais en base, jamais renvoyée à l'écran,
//   jamais dans le journal.
//
// Les réglages effectifs sont recopiés dans ctx.config (oidc, oidcIssuer,
// oidcClientId, oidcName), que tout le reste lit déjà ; server/app.js refait
// alors le service de connexion (ctx.oidc), sans redémarrer Listo.

import fs from 'node:fs';
import path from 'node:path';
import { OIDC_CLIENT_ID, issuerProblem, validButtonName } from './config.js';

export const DEFAULT_CLIENT_ID = 'listo';
export const DEFAULT_BUTTON_NAME = 'SSO';
export const ISSUER_MAX = 300;
export const SECRET_MAX = 500;

// Clé secrète acceptée : une seule ligne de caractères visibles (pas
// d'espace au milieu), 500 au plus
export const validSecret = (value) => typeof value === 'string' && /^[\x21-\x7e]{1,500}$/.test(value);

// Lecture du fichier de la clé secrète ('' s'il manque ou ne se lit pas).
// Jamais la clé elle-même dans un message.
export function readSecretFile(file) {
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    return '';
  }
}

// Écriture de la clé secrète : fichier temporaire lisible par Listo seul
// (0600), puis renommé (jamais un fichier à moitié écrit)
export function writeSecretFile(file, secret) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, `${secret}\n`, { mode: 0o600 });
  fs.renameSync(temp, file);
}

// ctx : { db, config, now } ; secret : clé lue au démarrage (index.js)
export function createOidcSettings(ctx, { secret = '' } = {}) {
  const { db, config } = ctx;
  // Valeurs reçues au démarrage (compose ou tests) : elles servent tant que
  // l'Admin n'a rien enregistré
  const start = { enabled: config.oidc === true, issuer: config.oidcIssuer ?? '', clientId: config.oidcClientId || DEFAULT_CLIENT_ID, name: config.oidcName || DEFAULT_BUTTON_NAME };
  const compose = { enabled: null, issuer: null, clientId: null, name: null, ...(config.oidcCompose ?? {}) };
  let currentSecret = secret;

  const readRow = db.prepare('SELECT enabled, issuer, client_id, button_name, secret_at, updated_at FROM oidc_settings WHERE id = 1');

  // Valeurs choisies (compose d'abord, puis l'Admin, puis le départ)
  function chosen() {
    const row = readRow.get();
    const saved = row
      ? { enabled: row.enabled === 1, issuer: row.issuer, clientId: row.client_id || DEFAULT_CLIENT_ID, name: row.button_name || DEFAULT_BUTTON_NAME }
      : start;
    return {
      enabled: compose.enabled ?? saved.enabled,
      issuer: compose.issuer ?? saved.issuer,
      clientId: compose.clientId ?? saved.clientId,
      name: compose.name ?? saved.name,
      secretAt: row?.secret_at ?? null,
    };
  }

  // Pourquoi la connexion, activée, ne marche pas : null si tout va bien,
  // sinon 'adresse', 'https', 'simple', 'client' ou 'secret'
  function problemOf(values) {
    if (!values.enabled) return null;
    const issuerKey = issuerProblem(values.issuer, config.production);
    if (issuerKey === 'oidcHttps') return 'https';
    if (issuerKey === 'oidcSimple') return 'simple';
    if (issuerKey) return 'adresse';
    if (!OIDC_CLIENT_ID.test(values.clientId)) return 'client';
    if (!currentSecret) return 'secret';
    return null;
  }

  // Recopie les réglages effectifs dans ctx.config. Renvoie le problème
  // éventuel (connexion alors désactivée).
  function apply() {
    const values = chosen();
    const problem = problemOf(values);
    config.oidc = values.enabled && !problem;
    config.oidcIssuer = values.issuer;
    config.oidcClientId = values.clientId;
    config.oidcName = values.name;
    return problem;
  }

  // Ce que l'écran de l'Admin reçoit : jamais la clé secrète, seulement si
  // elle existe et sa date
  function describe() {
    const values = chosen();
    return {
      enabled: values.enabled,
      issuer: values.issuer,
      clientId: values.clientId,
      name: values.name,
      secretSet: currentSecret !== '',
      secretAt: values.secretAt,
      locked: {
        enabled: compose.enabled !== null,
        issuer: compose.issuer !== null,
        clientId: compose.clientId !== null,
        name: compose.name !== null,
      },
      active: config.oidc === true,
      problem: problemOf(values),
      localLogin: config.localLogin !== false,
      returnUrl: `${String(config.publicUrl).replace(/\/+$/, '')}/oidc/retour`,
    };
  }

  // Vérifie une demande de changement de l'écran. Renvoie { change } (les
  // seuls champs qui changent vraiment, secret compris) ou { error: clé,
  // status }. Un champ du compose ne se change pas ; un champ absent reste
  // tel quel.
  function check(body) {
    const values = chosen();
    const next = { ...values };
    const change = {};
    // [champ, vérification, message si refusé]
    const fields = [
      ['enabled', (v) => typeof v === 'boolean', 'administration.connexion.invalide.enabled'],
      ['issuer', (v) => typeof v === 'string' && v.trim().length <= ISSUER_MAX, 'administration.connexion.invalide.issuer'],
      ['clientId', (v) => typeof v === 'string' && (v.trim() === '' || OIDC_CLIENT_ID.test(v.trim())), 'administration.connexion.invalide.clientId'],
      ['name', (v) => typeof v === 'string' && (v.trim() === '' || validButtonName(v) !== null), 'administration.connexion.invalide.name'],
    ];
    for (const [field, valid, message] of fields) {
      if (body[field] === undefined) continue;
      if (!valid(body[field])) return { error: message, status: 400 };
      let value = typeof body[field] === 'string' ? body[field].trim() : body[field];
      if (field === 'issuer') value = value.replace(/\/+$/, '');
      if (field === 'clientId' && value === '') value = DEFAULT_CLIENT_ID;
      if (field === 'name') value = value === '' ? DEFAULT_BUTTON_NAME : validButtonName(value);
      if (value === values[field]) continue;
      if (compose[field] !== null) return { error: 'administration.connexion.compose', status: 409 };
      change[field] = value;
      next[field] = value;
    }
    if (body.secret !== undefined) {
      if (!validSecret(body.secret)) return { error: 'administration.connexion.invalide.secret', status: 400 };
      // Connexion réglée dans le compose : la clé reste celle du fichier,
      // posée à la main avec le compose
      if (compose.enabled !== null) return { error: 'administration.connexion.compose', status: 409 };
      change.secret = body.secret;
    }
    // Activée : une adresse valable et une clé secrète sont demandées
    if (next.enabled && (change.enabled !== undefined || change.issuer !== undefined)) {
      const issuerKey = issuerProblem(next.issuer, config.production);
      if (issuerKey === 'oidcHttps') return { error: 'administration.connexion.invalide.https', status: 400 };
      if (issuerKey) return { error: 'administration.connexion.invalide.issuer', status: 400 };
    }
    if (next.enabled && change.enabled && !currentSecret && change.secret === undefined) {
      return { error: 'administration.connexion.invalide.secretManquant', status: 400 };
    }
    // Toute nouvelle adresse délie les comptes, même après une adresse vide
    // (une adresse retirée du compose a pu laisser des comptes reliés)
    return { change, issuerChanged: change.issuer !== undefined };
  }

  // Enregistre un changement vérifié par check() : la base (les champs hors
  // compose), puis le fichier de la clé secrète. userId : l'Admin.
  function save(change, userId) {
    const at = new Date(ctx.now()).toISOString();
    if (change.secret !== undefined) {
      writeSecretFile(config.oidcSecretPath, change.secret);
      currentSecret = change.secret;
    }
    const values = chosen();
    const row = readRow.get();
    // Champs du compose : la valeur d'avant de la base (sinon celle de
    // départ) est gardée, pour le jour où la variable disparaît du compose
    const keep = (field, column, fallback) => (change[field] !== undefined ? change[field] : (compose[field] !== null ? (row ? row[column] : fallback) : values[field]));
    db.prepare(`
      INSERT INTO oidc_settings (id, enabled, issuer, client_id, button_name, secret_at, updated_at, updated_by)
      VALUES (1, @enabled, @issuer, @clientId, @name, @secretAt, @at, @userId)
      ON CONFLICT(id) DO UPDATE SET enabled = @enabled, issuer = @issuer, client_id = @clientId,
        button_name = @name, secret_at = @secretAt, updated_at = @at, updated_by = @userId
    `).run({
      enabled: keep('enabled', 'enabled', start.enabled) ? 1 : 0,
      issuer: keep('issuer', 'issuer', start.issuer),
      clientId: keep('clientId', 'client_id', start.clientId),
      name: keep('name', 'button_name', start.name),
      secretAt: change.secret !== undefined ? at : (row?.secret_at ?? null),
      at,
      userId,
    });
  }

  return { apply, describe, check, save, secret: () => currentSecret };
}
