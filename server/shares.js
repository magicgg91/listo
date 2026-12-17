// Liens publics d'une liste (étape 10) : la seule partie de Listo accessible
// sans compte. Tout est refusé par défaut.
//
// - Plusieurs liens par liste (décision du 14 décembre 2026, maquettes
//   design/liens-publics) : 5 au plus (MAX_LINKS), arrêtés ou expirés
//   compris tant qu'ils sont gardés ; chacun a son nom (pour le propriétaire
//   seulement, jamais envoyé à un visiteur), sa durée, son mot de passe, et
//   s'arrête sans toucher aux autres.
// - Nombre d'ouvertures et date de la dernière (open_count, last_opened_at) :
//   rien sur qui l'a ouvert ; une ouverture par navigateur et par heure
//   (cookie posé par server/routes/public.js).
//
// - Jeton : 256 bits aléatoires, dans l'adresse /p/<jeton>. La base ne garde
//   que son empreinte (pour retrouver le lien) et sa version chiffrée (pour
//   le réafficher au propriétaire) : jamais le jeton en clair.
// - Mot de passe facultatif : 16 caractères tirés par Listo, haché avec
//   scrypt, montré une seule fois au propriétaire.
// - Un lien n'est valable que s'il n'est ni arrêté ni expiré, que sa liste
//   existe encore et que son propriétaire est actif, n'est pas un invité et
//   a les Listes. Ce contrôle est refait à chaque requête (validShare), avec
//   l'horloge du serveur.
// - Le journal cite le numéro du partage, jamais le jeton ni le mot de passe.

import crypto from 'node:crypto';
import { hashToken } from './auth.js';
import { hashPassword } from './passwords.js';
import { encryptSecret, decryptSecret } from './secrets.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const DEFAULT_DURATION_HOURS = 24;
export const MAX_DURATION_HOURS = 365 * 24;   // 365 jours
export const PASSWORD_LENGTH = 16;
export const ACCESS_MAX_MS = 12 * HOUR;       // cookie de consultation : 12 heures au plus
export const PURGE_AFTER_DAYS = 30;
// Liens gardés par liste (ou par note) : actifs et expirés pas encore effacés
export const MAX_LINKS = 5;
// Nom d'un lien : 40 caractères au plus
export const LINK_NAME_MAX = 40;

// Jeton : 32 octets aléatoires en base64url = 43 caractères
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export const newShareToken = () => crypto.randomBytes(32).toString('base64url');

// Familles de caractères du mot de passe. Sans les caractères faciles à
// confondre (0 et O, 1, l et I) ; caractères spéciaux simples à taper sur le
// clavier d'un téléphone.
export const PASSWORD_FAMILIES = {
  lower: 'abcdefghijkmnpqrstuvwxyz',
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  digit: '23456789',
  special: '!?@#-+=*',
};

// Mot de passe de 16 caractères : un de chaque famille (garantie), le reste
// tiré dans l'ensemble, puis mélange de Fisher-Yates. crypto.randomInt tire
// sans biais : chaque caractère et chaque position ont la même chance.
export function generateSharePassword(randomInt = crypto.randomInt) {
  const families = Object.values(PASSWORD_FAMILIES);
  const all = families.join('');
  const chars = families.map((family) => family[randomInt(family.length)]);
  while (chars.length < PASSWORD_LENGTH) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// Durée demandée par le propriétaire : nombre d'heures (1 à 365 jours), ou
// null pour « illimitée ». Renvoie undefined si la valeur est invalide.
export function checkDuration(value) {
  if (value === null) return null;
  if (Number.isInteger(value) && value >= 1 && value <= MAX_DURATION_HOURS) return value;
  return undefined;
}

// Nom d'un lien envoyé par le propriétaire : texte nettoyé (espaces en trop,
// caractères de contrôle retirés), null s'il est vide (« Lien du … » à
// l'écran), undefined s'il est invalide (pas un texte, ou trop long).
export function cleanLinkName(value) {
  if (value === null) return null;
  if (typeof value !== 'string') return undefined;
  // eslint-disable-next-line no-control-regex
  const name = value.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (name.length > LINK_NAME_MAX) return undefined;
  return name || null;
}

// Résumé des liens actifs pour l'icône « lien » et le choix « Partager » :
// null sans lien actif, sinon { count, expiresAt, until } : expiresAt, la
// première expiration (null : aucun lien n'a de date), until, la dernière
// (null : un lien est sans limite).
export function linksBadge(active) {
  if (!active.length) return null;
  const dated = active.map((share) => share.expires_at).filter((at) => at !== null).sort();
  return {
    count: active.length,
    expiresAt: dated[0] ?? null,
    until: dated.length === active.length ? dated[dated.length - 1] : null,
  };
}

// État d'un lien envoyé au propriétaire (jamais l'empreinte du mot de passe
// ni le jeton, seulement l'adresse déchiffrée). Le même pour une liste et
// une note.
export function describeLink(share, url, now, { password } = {}) {
  return {
    id: share.id,
    name: share.name ?? null,
    url,
    expiresAt: share.expires_at,
    expired: share.expires_at !== null && share.expires_at <= now,
    protected: share.password_hash !== null,
    createdAt: share.created_at,
    opens: share.open_count ?? 0,
    lastOpenedAt: share.last_opened_at ?? null,
    ...(password ? { password } : {}),
  };
}

export function createShareService(ctx) {
  const { db } = ctx;
  const nowIso = () => new Date(ctx.now()).toISOString();

  const q = {
    // Liste non supprimée dont le compte est le propriétaire
    // Liste archivée (migration 65) : lien ni créé, ni montré, ni arrêté tant
    // qu'elle l'est ; le lien existant est suspendu (validByHash), puis revient
    ownedList: db.prepare('SELECT * FROM lists WHERE id = ? AND owner_id = ? AND deleted_at IS NULL AND archived_at IS NULL'),
    // Liens non arrêtés d'une liste (ils peuvent être expirés), du plus ancien au plus récent
    openShares: db.prepare('SELECT * FROM public_shares WHERE list_id = ? AND revoked_at IS NULL ORDER BY created_at, id'),
    // Un lien non arrêté de cette liste
    openShare: db.prepare('SELECT * FROM public_shares WHERE id = ? AND list_id = ? AND revoked_at IS NULL'),
    byId: db.prepare('SELECT * FROM public_shares WHERE id = ?'),
    // Lien VALABLE retrouvé par l'empreinte de son jeton : non arrêté, non
    // expiré, liste non supprimée, propriétaire actif (et créateur du lien)
    validByHash: db.prepare(`
      SELECT public_shares.* FROM public_shares
      JOIN lists ON lists.id = public_shares.list_id AND lists.deleted_at IS NULL AND lists.archived_at IS NULL
      JOIN users ON users.id = lists.owner_id AND users.active = 1
      WHERE public_shares.token_hash = :hash
        AND public_shares.revoked_at IS NULL
        AND (public_shares.expires_at IS NULL OR public_shares.expires_at > :now)
        AND public_shares.created_by = lists.owner_id
    `),
    revoke: db.prepare('UPDATE public_shares SET revoked_at = ? WHERE id = ?'),
    // Une ouverture de plus (ni la liste ni sa date ne changent)
    opened: db.prepare('UPDATE public_shares SET open_count = open_count + 1, last_opened_at = ? WHERE id = ? AND revoked_at IS NULL'),
    touchList: db.prepare('UPDATE lists SET updated_at = ? WHERE id = ?'),
  };

  const expiresIn = (hours) => (hours === null ? null : new Date(ctx.now() + hours * HOUR).toISOString());
  const isExpired = (share) => share.expires_at !== null && share.expires_at <= nowIso();

  // Adresse du lien, construite à partir de LISTO_PUBLIC_URL (jamais de
  // l'en-tête Host envoyé par le navigateur)
  const urlOf = (token) => new URL(`/p/${token}`, ctx.config.publicUrl).href;
  const tokenOf = (share) => decryptSecret(ctx.keys.share, share.token_sealed, `share:${share.list_id}`).toString();
  // Adresse du lien, ou null si elle ne se déchiffre plus (clé de
  // secrets/ changée) : le lien marche encore, mais il faut l'arrêter et en
  // créer un nouveau pour retrouver son adresse
  function readableUrl(share) {
    try {
      return urlOf(tokenOf(share));
    } catch {
      return null;
    }
  }

  // La liste a changé (pour l'icône « lien » de Mes listes) : les téléphones
  // l'apprennent à leur prochaine synchronisation
  function listChanged(listId) {
    q.touchList.run(nowIso(), listId);
    ctx.events?.notifyList(listId);
  }

  // --- Côté propriétaire ---

  // La liste, si le compte en est le propriétaire ; sinon null
  function ownedList(user, listId) {
    if (typeof listId !== 'string') return null;
    return q.ownedList.get(listId.toLowerCase(), user.id) ?? null;
  }

  // Liens gardés d'une liste (non arrêtés, expirés compris), du plus ancien au plus récent
  const linksOf = (listId) => q.openShares.all(listId);
  // Un lien gardé de cette liste (numéro), ou null
  const linkOf = (listId, shareId) => q.openShare.get(shareId, listId) ?? null;

  // État d'un lien envoyé au propriétaire
  const describe = (share, options) => (share ? describeLink(share, readableUrl(share), nowIso(), options) : null);

  // Crée un lien de plus. Renvoie { share, password }, { full: true } si la
  // liste a déjà ses 5 liens, ou { refusal: { status, key } } si le
  // propriétaire ne peut plus en avoir.
  async function create(user, list, { name = null, durationHours, protect }) {
    const password = protect ? generateSharePassword() : null;
    const passwordHash = password ? await hashPassword(password) : null;
    const token = newShareToken();
    const now = nowIso();
    let refusal = null;
    const share = db.transaction(() => {
      // Relu APRÈS le calcul du mot de passe (qui laisse la main) : l'Admin
      // a pu entre-temps faire de lui un invité, lui retirer les Listes ou
      // désactiver son compte (server/features.js)
      refusal = ctx.features?.publicLinkRefusal(user.id, 'lists') ?? null;
      if (refusal) return null;
      if (q.openShares.all(list.id).length >= MAX_LINKS) return null; // déjà 5 liens
      const { lastInsertRowid } = db.prepare(`
        INSERT INTO public_shares (list_id, name, token_hash, token_sealed, password_hash, expires_at, created_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(list.id, name, hashToken(token), encryptSecret(ctx.keys.share, token, `share:${list.id}`), passwordHash,
        expiresIn(durationHours), user.id, now);
      return q.byId.get(lastInsertRowid);
    })();
    if (refusal) return { refusal };
    if (!share) return { full: true };
    listChanged(list.id); // après l'écriture
    return { share, password };
  }

  // Change le nom, la durée (le délai repart de maintenant ; un lien expiré
  // revit ainsi) et/ou le mot de passe : password = 'new' (nouveau mot de
  // passe) ou 'none' (retiré). Les cookies de consultation ouverts avec
  // l'ancien mot de passe ne marchent plus.
  async function update(share, { name, durationHours, password }) {
    let newPassword = null;
    let passwordHash = share.password_hash;
    if (password === 'new') {
      newPassword = generateSharePassword();
      passwordHash = await hashPassword(newPassword);
    } else if (password === 'none') {
      passwordHash = null;
    }
    const expiresAt = durationHours === undefined ? share.expires_at : expiresIn(durationHours);
    const newName = name === undefined ? share.name : name;
    const { changes } = db.prepare(`
      UPDATE public_shares SET name = ?, password_hash = ?, expires_at = ? WHERE id = ? AND revoked_at IS NULL
    `).run(newName, passwordHash, expiresAt, share.id);
    if (!changes) return null; // arrêté entre-temps
    if (password) ctx.publicAccess.revokeShare(share.id);
    listChanged(share.list_id);
    return { share: q.byId.get(share.id), password: newPassword };
  }

  // Arrête un lien, sans autre effet
  function revoke(share) {
    q.revoke.run(nowIso(), share.id);
    ctx.publicAccess.revokeShare(share.id);
  }

  // Arrête TOUS les liens d'une liste, sans autre effet (liste supprimée ou
  // changée en liste d'envies : appelé pendant le changement). Renvoie les
  // liens arrêtés (tableau, vide s'il n'y en avait pas).
  function stopForList(listId) {
    const stopped = q.openShares.all(listId);
    for (const share of stopped) revoke(share);
    return stopped;
  }

  // Arrête UN lien d'une liste (le propriétaire le demande) ; les autres
  // continuent. Renvoie le lien arrêté, ou null s'il n'existe pas (ou plus).
  function stop(listId, shareId) {
    const share = linkOf(listId, shareId);
    if (!share) return null;
    revoke(share);
    listChanged(listId);
    return share;
  }

  // Arrête les liens des listes d'un compte (compte désactivé)
  function stopForOwner(userId) {
    const shares = db.prepare(`
      SELECT public_shares.* FROM public_shares JOIN lists ON lists.id = public_shares.list_id
      WHERE lists.owner_id = ? AND public_shares.revoked_at IS NULL
    `).all(userId);
    for (const share of shares) revoke(share);
    return shares.length;
  }

  // Liens actifs d'une liste du compte, pour Listes et le choix « Partager »
  // (linksBadge : { count, expiresAt, until } ou null)
  const badgeFor = (listId) => linksBadge(linksOf(listId).filter((share) => !isExpired(share)));

  // Une ouverture de plus pour ce lien (le visiteur la voit pour la
  // première fois depuis une heure, server/routes/public.js)
  function recordOpen(share) {
    q.opened.run(nowIso(), share.id);
  }

  // --- Côté visiteur ---

  // Le lien valable correspondant à ce jeton, ou null. Contrôle complet à
  // chaque appel : forme du jeton, arrêt, expiration (horloge du serveur),
  // liste supprimée, propriétaire désactivé, devenu invité ou sans Listes
  // (server/features.js, une lecture de sa ligne) : la même réponse qu'un
  // lien inconnu, sans jamais dire pourquoi.
  function validShare(token) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
    const share = q.validByHash.get({ hash: hashToken(token), now: nowIso() }) ?? null;
    if (share && ctx.features?.publicLinkRefusal(share.created_by, 'lists')) return null;
    return share;
  }

  // --- Nettoyage ---

  // Supprime les liens arrêtés ou expirés depuis plus de 30 jours
  function purgeOld() {
    const limit = new Date(ctx.now() - PURGE_AFTER_DAYS * DAY).toISOString();
    return db.prepare(`
      DELETE FROM public_shares
      WHERE (revoked_at IS NOT NULL AND revoked_at < :limit) OR (expires_at IS NOT NULL AND expires_at < :limit)
    `).run({ limit }).changes;
  }

  return { ownedList, linksOf, linkOf, describe, create, update, stop, stopForList, stopForOwner, badgeFor, recordOpen, validShare, purgeOld };
}

// --- Cookies de consultation ---
//
// Après un mot de passe correct, le visiteur reçoit un jeton aléatoire (cookie
// listo_lien) qui vaut pour CE lien seulement, 12 heures au plus et jamais
// après l'expiration du lien. Gardés en mémoire seulement (empreinte du
// jeton) : un redémarrage de Listo les efface, il suffit alors de ressaisir
// le mot de passe. Un nouveau mot de passe, son retrait ou l'arrêt du lien
// les efface aussi.

export const ACCESS_COOKIE = 'listo_lien';
const MAX_ACCESS_ENTRIES = 2000; // plafond de mémoire

// Clé d'un lien dans cette mémoire : son numéro pour une liste,
// « note:<numéro> » pour une note (server/note-shares.js) : les numéros des
// deux tables se répètent, un cookie d'un lien de note n'ouvre donc jamais
// le lien de liste qui aurait le même numéro (et inversement)
const keyOf = (share) => share.accessKey ?? share.id;

export function createPublicAccess(now = Date.now) {
  const entries = new Map(); // empreinte du jeton -> { shareId (clé du lien), expiresAt }

  function prune() {
    for (const [key, entry] of entries) if (entry.expiresAt <= now()) entries.delete(key);
  }

  return {
    // Ouvre un accès ; renvoie { token, maxAge } (maxAge en millisecondes)
    grant(share) {
      const t = now();
      let expiresAt = t + ACCESS_MAX_MS;
      if (share.expires_at !== null) expiresAt = Math.min(expiresAt, Date.parse(share.expires_at));
      if (entries.size >= MAX_ACCESS_ENTRIES) prune();
      // Toujours plein : on oublie les plus anciens (le visiteur ressaisira)
      while (entries.size >= MAX_ACCESS_ENTRIES) entries.delete(entries.keys().next().value);
      const token = crypto.randomBytes(32).toString('base64url');
      entries.set(hashToken(token), { shareId: keyOf(share), expiresAt });
      return { token, maxAge: expiresAt - t };
    },

    // Vrai si ce cookie ouvre bien CE lien, et n'a pas expiré
    allows(token, share) {
      if (typeof token !== 'string' || !token) return false;
      const key = hashToken(token);
      const entry = entries.get(key);
      if (!entry) return false;
      if (entry.expiresAt <= now()) {
        entries.delete(key);
        return false;
      }
      return entry.shareId === keyOf(share);
    },

    // Efface tous les accès d'un lien (shareId : numéro d'un lien de liste,
    // ou « note:<numéro> » pour une note)
    revokeShare(shareId) {
      for (const [key, entry] of entries) if (entry.shareId === shareId) entries.delete(key);
    },

    prune,
    size: () => entries.size,
  };
}
