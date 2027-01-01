// Liens publics d'un groupe de dépenses (carte « Dépenses 6/10 », cadrage
// des dépenses à partager) : mêmes possibilités et mêmes règles que les
// liens d'une note (server/note-shares.js), dont ce module reprend la forme :
// 5 liens au plus par groupe, chacun avec son nom, sa durée, son mot de passe
// et son nombre d'ouvertures ; lecture seule pour les personnes sans compte.
//
// - Jeton : 256 bits aléatoires, dans la même adresse /p/<jeton> que les
//   listes et les notes (server/routes/public.js le cherche parmi les trois
//   tables, qui ne gardent que son empreinte), et sa version chiffrée pour le
//   réafficher au propriétaire : jamais le jeton en clair.
// - Un lien n'est valable que s'il n'est ni arrêté ni expiré, que son groupe
//   existe et n'est pas dans la corbeille, et que son propriétaire est actif,
//   n'est pas un invité et a les dépenses autorisées. Contrôle refait à
//   chaque requête (validShare), avec l'horloge du serveur.
// - Les cookies de consultation sont rangés sous la clé « expense:<numéro> »
//   (accessKey) : jamais ceux d'une liste ou d'une note.
// - Le journal cite le numéro du lien, jamais le jeton ni le mot de passe.

import { hashToken } from './auth.js';
import { hashPassword } from './passwords.js';
import { encryptSecret, decryptSecret } from './secrets.js';
import { newShareToken, generateSharePassword, TOKEN_PATTERN, PURGE_AFTER_DAYS, MAX_LINKS, linksBadge, describeLink } from './shares.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Ligne de la base -> lien d'un groupe, reconnu comme tel partout
const asExpenseShare = (row) => (row ? { ...row, kind: 'expense', accessKey: `expense:${row.id}` } : null);

export function createExpenseShareService(ctx) {
  const { db } = ctx;
  const nowIso = () => new Date(ctx.now()).toISOString();

  const q = {
    // Liens non arrêtés d'un groupe (ils peuvent être expirés), du plus ancien au plus récent
    openShares: db.prepare('SELECT * FROM expense_public_shares WHERE group_id = ? AND revoked_at IS NULL ORDER BY created_at, id'),
    openShare: db.prepare('SELECT * FROM expense_public_shares WHERE id = ? AND group_id = ? AND revoked_at IS NULL'),
    byId: db.prepare('SELECT * FROM expense_public_shares WHERE id = ?'),
    // Lien VALABLE retrouvé par l'empreinte de son jeton : non arrêté, non
    // expiré, groupe hors corbeille, propriétaire actif (et créateur du lien)
    validByHash: db.prepare(`
      SELECT expense_public_shares.* FROM expense_public_shares
      JOIN expense_groups ON expense_groups.id = expense_public_shares.group_id AND expense_groups.deleted_at IS NULL
      JOIN users ON users.id = expense_groups.owner_id AND users.active = 1
      WHERE expense_public_shares.token_hash = :hash
        AND expense_public_shares.revoked_at IS NULL
        AND (expense_public_shares.expires_at IS NULL OR expense_public_shares.expires_at > :now)
        AND expense_public_shares.created_by = expense_groups.owner_id
    `),
    revoke: db.prepare('UPDATE expense_public_shares SET revoked_at = ? WHERE id = ?'),
    // Une ouverture de plus (le groupe ne change pas)
    opened: db.prepare('UPDATE expense_public_shares SET open_count = open_count + 1, last_opened_at = ? WHERE id = ? AND revoked_at IS NULL'),
  };

  const expiresIn = (hours) => (hours === null ? null : new Date(ctx.now() + hours * HOUR).toISOString());
  const isExpired = (share) => share.expires_at !== null && share.expires_at <= nowIso();

  // Adresse du lien, construite à partir de LISTO_PUBLIC_URL (jamais de
  // l'en-tête Host envoyé par le navigateur)
  const urlOf = (token) => new URL(`/p/${token}`, ctx.config.publicUrl).href;
  const sealContext = (groupId) => `expense-share:${groupId}`;
  // Adresse du lien, ou null si elle ne se déchiffre plus (clé de secrets/
  // changée) : il faut alors arrêter le lien et en créer un nouveau
  function readableUrl(share) {
    try {
      return urlOf(decryptSecret(ctx.keys.share, share.token_sealed, sealContext(share.group_id)).toString());
    } catch {
      return null;
    }
  }

  // Liens gardés d'un groupe (non arrêtés, expirés compris)
  const linksOf = (groupId) => q.openShares.all(groupId).map(asExpenseShare);
  // Un lien gardé de ce groupe (numéro), ou null
  const linkOf = (groupId, shareId) => asExpenseShare(q.openShare.get(shareId, groupId));

  // État d'un lien envoyé au propriétaire (jamais l'empreinte du mot de passe)
  const describe = (share, options) => (share ? describeLink(share, readableUrl(share), nowIso(), options) : null);

  // Crée un lien de plus (groupe du propriétaire, hors corbeille : vérifié par
  // l'appelant). Renvoie { share, password }, { full: true } si le groupe a
  // déjà ses 5 liens, ou { refusal: { status, key } } si le propriétaire ne
  // peut plus en avoir.
  async function create(user, group, { name = null, durationHours, protect }) {
    const password = protect ? generateSharePassword() : null;
    const passwordHash = password ? await hashPassword(password) : null;
    const token = newShareToken();
    const now = nowIso();
    let refusal = null;
    const share = db.transaction(() => {
      // Relu APRÈS le calcul du mot de passe (qui laisse la main) : l'Admin
      // a pu entre-temps faire de lui un invité, lui retirer les dépenses ou
      // désactiver son compte (server/features.js)
      refusal = ctx.features?.publicLinkRefusal(user.id, 'expenses') ?? null;
      if (refusal) return null;
      if (q.openShares.all(group.id).length >= MAX_LINKS) return null; // déjà 5 liens
      const { lastInsertRowid } = db.prepare(`
        INSERT INTO expense_public_shares (group_id, name, token_hash, token_sealed, password_hash, expires_at, created_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(group.id, name, hashToken(token), encryptSecret(ctx.keys.share, token, sealContext(group.id)), passwordHash,
        expiresIn(durationHours), user.id, now);
      return q.byId.get(lastInsertRowid);
    })();
    if (refusal) return { refusal };
    if (!share) return { full: true };
    return { share: asExpenseShare(share), password };
  }

  // Change la durée (le délai repart de maintenant) et/ou le mot de passe :
  // password = 'new' (nouveau) ou 'none' (retiré). Les cookies de
  // consultation ouverts avec l'ancien mot de passe ne marchent plus.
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
      UPDATE expense_public_shares SET name = ?, password_hash = ?, expires_at = ? WHERE id = ? AND revoked_at IS NULL
    `).run(newName, passwordHash, expiresAt, share.id);
    if (!changes) return null; // arrêté entre-temps
    if (password) ctx.publicAccess.revokeShare(`expense:${share.id}`);
    return { share: asExpenseShare(q.byId.get(share.id)), password: newPassword };
  }

  // Arrête UN lien d'un groupe ; les autres continuent. Renvoie le lien
  // arrêté, ou null s'il n'existe pas (ou plus).
  function stop(groupId, shareId) {
    const share = q.openShare.get(shareId, groupId);
    if (!share) return null;
    q.revoke.run(nowIso(), share.id);
    ctx.publicAccess.revokeShare(`expense:${share.id}`);
    return asExpenseShare(share);
  }

  // Arrête les liens des groupes d'un compte (compte désactivé, dépenses retirées)
  function stopForOwner(userId) {
    const shares = db.prepare(`
      SELECT expense_public_shares.* FROM expense_public_shares JOIN expense_groups ON expense_groups.id = expense_public_shares.group_id
      WHERE expense_groups.owner_id = ? AND expense_public_shares.revoked_at IS NULL
    `).all(userId);
    for (const share of shares) {
      q.revoke.run(nowIso(), share.id);
      ctx.publicAccess.revokeShare(`expense:${share.id}`);
    }
    return shares.length;
  }

  // Liens actifs d'un groupe, pour ses réglages et le choix « Partager »
  // (linksBadge : { count, expiresAt, until } ou null)
  const badgeFor = (groupId) => linksBadge(q.openShares.all(groupId).filter((share) => !isExpired(share)));

  // Une ouverture de plus pour ce lien (server/routes/public.js)
  function recordOpen(share) {
    q.opened.run(nowIso(), share.id);
  }

  // --- Côté visiteur ---
  // Le lien valable correspondant à ce jeton, ou null. Contrôle complet à
  // chaque appel : forme du jeton, arrêt, expiration (horloge du serveur),
  // groupe dans la corbeille ou effacé, propriétaire désactivé, devenu
  // invité ou sans dépenses autorisées (server/features.js, une lecture de sa
  // ligne) : la même réponse qu'un lien inconnu, sans jamais dire pourquoi.
  function validShare(token) {
    if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
    const share = q.validByHash.get({ hash: hashToken(token), now: nowIso() });
    if (share && ctx.features?.publicLinkRefusal(share.created_by, 'expenses')) return null;
    return asExpenseShare(share);
  }

  // --- Nettoyage : liens arrêtés ou expirés depuis plus de 30 jours ---
  function purgeOld() {
    const limit = new Date(ctx.now() - PURGE_AFTER_DAYS * DAY).toISOString();
    return db.prepare(`
      DELETE FROM expense_public_shares
      WHERE (revoked_at IS NOT NULL AND revoked_at < :limit) OR (expires_at IS NOT NULL AND expires_at < :limit)
    `).run({ limit }).changes;
  }

  return { linksOf, linkOf, describe, create, update, stop, stopForOwner, badgeFor, recordOpen, validShare, purgeOld };
}
