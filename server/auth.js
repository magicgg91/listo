// Sessions de connexion et contrôles d'accès.
//
// Une session est un jeton aléatoire de 256 bits, donné au navigateur dans un
// cookie. La base ne garde que son empreinte (SHA-256) : même avec une copie
// de la base, on ne peut pas se faire passer pour quelqu'un.
//
// Contrôles faits à chaque requête, côté serveur :
// - requireSameOrigin : une modification doit venir de l'adresse de Listo
//   (en-tête Origin), contre les attaques « CSRF » depuis un autre site ;
// - requireAuth : il faut une session valide, sur un compte actif ;
// - requireAdmin : il faut en plus le rôle Admin.

import crypto from 'node:crypto';
import { homeFromRow } from './home.js';
import { featuresFromRow, allowedFromRow } from './features.js';
import { accountRole } from '../public/js/access.js';

// Noms des cookies de connexion : session, et connexion en attente du code
// 2FA. En production (HTTPS), ils portent le préfixe « __Host- » : le
// navigateur ne les accepte alors que Secure, sur le chemin / et sans
// domaine, si bien qu'un autre sous-domaine ne peut ni les lire ni les
// remplacer. En développement (http), ce préfixe est impossible : noms
// simples. (Le cookie du lien public, listo_lien, a un chemin propre à
// chaque lien : il ne peut pas porter ce préfixe.)
export function cookieNames(config) {
  const prefix = config.production ? '__Host-' : '';
  return { session: `${prefix}listo_session`, pending: `${prefix}listo_2fa` };
}
const DAY = 24 * 60 * 60 * 1000;
const PENDING_MS = 5 * 60 * 1000;            // 5 minutes pour saisir le code 2FA

// --- Outils ---

// Empreinte SHA-256 d'un jeton (c'est elle qui est stockée)
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Nouveau jeton aléatoire de 256 bits
function newToken() {
  return crypto.randomBytes(32).toString('base64url');
}

// Lit les cookies envoyés par le navigateur (en-tête « Cookie »).
// Un cookie mal encodé (ex. « listo_session=% ») est simplement ignoré :
// la requête est alors traitée comme celle d'un visiteur non connecté.
export function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index <= 0) continue;
    try {
      cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      // cookie illisible : ignoré
    }
  }
  return cookies;
}

// Compare deux textes secrets en temps constant
export function safeEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// Clés de limitation des tentatives : l'identifiant visé et l'adresse IP
export function attemptKeys(req, username) {
  const keys = [`ip:${req.ip}`];
  // Un identifiant de plus de 100 caractères n'existe pas (50 au plus) : pas
  // de clé à son nom, pour que des essais avec des identifiants énormes ne
  // remplissent pas la mémoire (relecture de sécurité du 8 décembre 2026)
  if (username && String(username).length <= 100) keys.push(`u:${String(username).toLowerCase()}`);
  return keys;
}

// Données d'un compte renvoyées au téléphone (jamais l'empreinte ni le secret)
// config : pour dire au téléphone si le mode scan (recherche du nom d'un
// produit) est activé sur ce serveur (LISTO_PRODUCT_LOOKUP)
// session : { method } de la session de la requête ('password' ou 'oidc'),
// quand elle est connue
export function publicUser(user, config, { method = null } = {}) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    // Rôle calculé (public/js/access.js) : 'admin', 'user' ou 'guest'
    role: accountRole(user),
    totpEnabled: user.totp_enabled === 1,
    mustChangePassword: user.must_change_password === 1,
    productLookup: config?.productLookup !== false,
    // Accès depuis Claude (LISTO_MCP=on) : l'adresse à saisir dans Claude,
    // pour afficher l'écran « Connexions Claude » et l'aide ; null sinon
    // (null aussi pour un compte sans « Assistants IA », case de l'Admin :
    // ni « Assistants IA » dans Mon compte, ni écran des connexions)
    claudeUrl: config?.mcp && allowedFromRow(user).mcp ? `${new URL(config.publicUrl).origin}/mcp` : null,
    // Notifications push activées sur le serveur (LISTO_PUSH=on)
    push: config?.push === true,
    // Comment cette session a été ouverte : 'oidc' (fournisseur d'identité : mot de passe
    // et double authentification gérés par le fournisseur d'identité) ou 'password'
    loginMethod: method,
    // Connexion par mot de passe possible sur ce serveur (LISTO_LOCAL_LOGIN)
    localLogin: config?.localLogin !== false,
    // Connexion par mot de passe possible pour CE compte (passwordLoginAllowed) :
    // faux pour un compte « … seulement » (ni mot de passe ni double
    // authentification dans Mon compte)
    passwordLogin: passwordLoginAllowed(user, config),
    // Langue choisie dans « Mon compte » (« fr », « en »), ou null :
    // automatique (navigateur, sinon langue de l'installation)
    locale: user.locale ?? null,
    // Réglage « Accueil » (Réglages › Accueil, server/home.js) : le premier
    // écran est connu dès l'ouverture, avant la synchronisation
    home: homeFromRow(user),
    // Réglage « Fonctions » (Réglages › Fonctions, server/features.js) :
    // les fonctions utilisées (autorisées par l'Admin et allumées) ; les
    // boutons des autres n'apparaissent jamais, même un instant
    features: featuresFromRow(user),
    // Ce que l'Admin a autorisé à ce compte (docs/cadrage-comptes.md,
    // étape 2) : Notes, Projets, « Peut créer ses propres projets »,
    // « Assistants IA » (un Admin a tout)
    allowed: allowedFromRow(user),
  };
}

// --- Connexion par mot de passe : une seule règle ---

// Ce compte peut-il se connecter avec son mot de passe Listo ? Non quand la
// connexion par mot de passe est désactivée sur le serveur
// (LISTO_LOCAL_LOGIN=off), ni pour un compte « … seulement » (users.sso_only,
// migration 51, choisi par l'Admin), tant que la connexion avec le
// fournisseur d'identité est activée (LISTO_OIDC=on ; sans elle, le réglage
// est gardé mais sans effet). Lue partout : connexion, sessions ouvertes par
// mot de passe, Mon compte (mot de passe, double authentification),
// Administration (réinitialisation), réponse /api/me.
export function passwordLoginAllowed(user, config) {
  if (config?.localLogin === false) return false;
  return !(config?.oidc === true && user?.sso_only === 1);
}

// --- Sessions ---

// Options du cookie de session. « Secure » (HTTPS seulement) en production.
function cookieOptions(ctx, maxAge) {
  return { httpOnly: true, secure: ctx.config.production, sameSite: 'lax', path: '/', maxAge };
}

// Ouvre une session pour un compte et envoie le cookie au navigateur
// method : 'password' (identifiant et mot de passe) ou 'oidc' (fournisseur d'identité)
export function startSession(ctx, res, userId, { method = 'password' } = {}) {
  const token = newToken();
  const now = ctx.now();
  const maxAge = ctx.config.sessionDays * DAY;
  ctx.db.prepare('INSERT INTO sessions (id, user_id, expires_at, created_at, method) VALUES (?, ?, ?, ?, ?)')
    .run(hashToken(token), userId, new Date(now + maxAge).toISOString(), new Date(now).toISOString(), method);
  res.cookie(cookieNames(ctx.config).session, token, cookieOptions(ctx, maxAge));
}

// Ferme la session de cette requête (déconnexion)
export function endSession(ctx, req, res) {
  if (req.sessionId) {
    ctx.db.prepare('DELETE FROM sessions WHERE id = ?').run(req.sessionId);
    ctx.events?.disconnectSession(req.sessionId); // flux temps réel coupé
  }
  res.clearCookie(cookieNames(ctx.config).session, cookieOptions(ctx));
}

// Ferme toutes les sessions d'un compte (changement de mot de passe…)
// Les flux temps réel du compte sont coupés aussi, et ses connexions Claude
// révoquées (reason : raison écrite dans le journal).
export function revokeAllSessions(ctx, userId, reason = 'account sessions closed') {
  ctx.db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  ctx.events?.disconnectUser(userId);
  ctx.oauth?.revokeAllForUser(userId, reason);
}

// Ferme les sessions d'un compte ouvertes par mot de passe (compte passé
// en « … seulement ») ; celles ouvertes par le fournisseur d'identité
// restent. Leurs flux temps réel sont coupés. Renvoie leur nombre.
export function closePasswordSessions(ctx, userId) {
  const ids = ctx.db.prepare("SELECT id FROM sessions WHERE user_id = ? AND method != 'oidc'").pluck().all(userId);
  const drop = ctx.db.prepare('DELETE FROM sessions WHERE id = ?');
  for (const id of ids) {
    drop.run(id);
    ctx.events?.disconnectSession(id);
  }
  return ids.length;
}

// Efface les sessions expirées (appelé au démarrage puis toutes les heures)
export function purgeExpiredSessions(ctx) {
  ctx.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date(ctx.now()).toISOString());
}

// Lit la session de la requête, si elle existe. Remplit req.user et
// req.sessionId. La session est « glissante » : chaque jour d'utilisation la
// prolonge de nouveau de 30 jours (une fois par jour au plus, pour ne pas
// écrire dans la base à chaque requête).
export function loadSession(ctx) {
  const findSession = ctx.db.prepare(`
    SELECT sessions.id AS session_id, sessions.expires_at, sessions.method AS session_method, users.*
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.id = ? AND sessions.expires_at > ? AND users.active = 1
  `);
  const drop = ctx.db.prepare('DELETE FROM sessions WHERE id = ?');
  const extend = ctx.db.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?');

  return (req, res, next) => {
    // Déjà lue pour cette requête (lot d'opérations) : une seule lecture
    if (req.sessionLoaded) return next();
    req.sessionLoaded = true;
    const token = parseCookies(req.headers.cookie)[cookieNames(ctx.config).session];
    if (!token) return next();
    const now = ctx.now();
    const row = findSession.get(hashToken(token), new Date(now).toISOString());
    if (!row) return next();
    // Connexion par mot de passe désactivée (LISTO_LOCAL_LOGIN=off), ou compte
    // « … seulement » (users.sso_only) : une session ouverte par mot de passe
    // est fermée ; il faut passer par le fournisseur d'identité. Revérifié à
    // chaque requête (même règle que la connexion : passwordLoginAllowed).
    if (row.session_method !== 'oidc' && !passwordLoginAllowed(row, ctx.config)) {
      drop.run(row.session_id);
      return next();
    }

    const maxAge = ctx.config.sessionDays * DAY;
    if (Date.parse(row.expires_at) - now < maxAge - DAY) {
      extend.run(new Date(now + maxAge).toISOString(), row.session_id);
      res.cookie(cookieNames(ctx.config).session, token, cookieOptions(ctx, maxAge));
    }
    req.sessionId = row.session_id;
    req.sessionMethod = row.session_method;
    req.user = row;
    next();
  };
}

// Compte de la session de la requête, LU SEULEMENT (routes publiques d'une
// liste d'envies : reconnaître le bénéficiaire) : la session n'est ni
// prolongée, ni renvoyée en cookie, et rien n'est écrit. Renvoie { id } ou null.
export function createSessionPeek(ctx) {
  const find = ctx.db.prepare(`
    SELECT users.id FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.id = ? AND sessions.expires_at > ? AND users.active = 1
  `);
  return (req) => {
    const token = parseCookies(req.headers.cookie)[cookieNames(ctx.config).session];
    if (!token) return null;
    return find.get(hashToken(token), new Date(ctx.now()).toISOString()) ?? null;
  };
}

// --- Contrôles d'accès ---

// Refuse un visiteur non connecté (401)
export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: req.t('comptes.connexionRequise') });
  next();
}

// Mot de passe choisi par un Admin (création du compte ou réinitialisation) :
// tant que l'utilisateur ne l'a pas changé, il ne peut que voir son compte,
// changer son mot de passe ou se déconnecter (403 partout ailleurs).
const ALLOWED_BEFORE_CHANGE = new Set(['GET /me', 'POST /me/password', 'POST /logout']);
export function requirePasswordChanged(req, res, next) {
  if (req.user.must_change_password === 1 && !ALLOWED_BEFORE_CHANGE.has(`${req.method} ${req.path}`)) {
    return res.status(403).json({ error: req.t('comptes.motDePasse.aChanger'), mustChangePassword: true });
  }
  next();
}

// Refuse un compte qui n'est pas Admin (403)
export function requireAdmin(req, res, next) {
  if (!req.user || accountRole(req.user) !== 'admin') return res.status(403).json({ error: req.t('comptes.reserveAdmin') });
  next();
}

// Protection CSRF : une requête qui modifie des données (POST, PUT, PATCH,
// DELETE) doit porter un en-tête Origin égal à l'adresse publique de Listo.
// Les navigateurs ajoutent cet en-tête tout seuls et un autre site ne peut
// pas le falsifier.
export function requireSameOrigin(publicUrl) {
  const allowed = new URL(publicUrl).origin;
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.get('origin') !== allowed) {
      return res.status(403).json({ error: req.t('comptes.origineInconnue') });
    }
    next();
  };
}

// --- Connexion en attente du code 2FA ---
//
// Après un mot de passe correct sur un compte avec 2FA, aucune session n'est
// ouverte : on donne seulement un jeton temporaire (5 minutes, cookie
// listo_2fa, ou __Host-listo_2fa en production) qui permet de saisir le code.
// Gardé en mémoire uniquement. Le cookie est sur le chemin / (exigé par le
// préfixe __Host-), mais seule la route du code 2FA le lit.

export function createPendingLogins(now, config) {
  const pending = new Map(); // empreinte du jeton -> { userId, expiresAt }
  const name = cookieNames(config).pending;
  const options = { httpOnly: true, secure: config.production, sameSite: 'strict', path: '/' };

  return {
    // Crée une connexion en attente et envoie son cookie
    start(ctx, res, userId, { method = 'password' } = {}) {
      const token = newToken();
      pending.set(hashToken(token), { userId, method, expiresAt: now() + PENDING_MS });
      res.cookie(name, token, { ...options, maxAge: PENDING_MS });
    },

    // Renvoie { key, userId } pour la requête, ou null si absent ou expiré
    find(req) {
      const token = parseCookies(req.headers.cookie)[name];
      if (!token) return null;
      const key = hashToken(token);
      const entry = pending.get(key);
      if (!entry || entry.expiresAt <= now()) {
        pending.delete(key);
        return null;
      }
      return { key, userId: entry.userId, method: entry.method };
    },

    // Termine une connexion en attente (code accepté)
    finish(ctx, res, key) {
      pending.delete(key);
      res.clearCookie(name, options);
    },

    // Supprime les connexions en attente expirées
    prune() {
      for (const [key, entry] of pending) if (entry.expiresAt <= now()) pending.delete(key);
    },
  };
}

// --- Code de démarrage (création du premier Admin) ---

// Code à usage unique, 12 caractères faciles à recopier (ex. « K7RM-4XQP-9DHT »)
export function generateSetupCode() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans I, L, O, 0, 1 (confusions)
  let code = '';
  for (let i = 0; i < 12; i++) code += alphabet[crypto.randomInt(alphabet.length)];
  return code.match(/.{4}/g).join('-');
}

// Met un code saisi en forme : majuscules, sans tirets ni espaces
export function normalizeCode(code) {
  return String(code ?? '').toUpperCase().replace(/[\s-]/g, '');
}
