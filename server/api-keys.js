// Clés d'API (carte « API publique pour les scripts (clés révocables) »,
// cadrage et maquette design/cles-api validés le 22 décembre 2026) : un
// outil ou un script lit et écrit dans Listo par les adresses /v1
// (server/api-v1.js), avec une clé que la personne crée dans Réglages ›
// Mon compte › Clés d'API.
//
// - DÉSACTIVÉ par défaut : l'Admin l'active dans Administration › Clés
//   d'API (table api_settings, jamais de variable d'environnement). L'état
//   est gardé dans ctx.config.apiKeys et revu à chaque requête : désactivé,
//   /v1 et les routes des clés répondent 404 ; les clés déjà créées restent
//   et remarchent si l'Admin le réactive.
// - Case « Clés d'API » de l'Admin pour chaque compte (permission api,
//   public/js/access.js) : cochée pour un Utilisateur, décochée pour un
//   invité. Décochée, ses clés cessent de marcher (elles restent).
// - Plusieurs clés par compte (20 au plus), chacune avec un nom, un niveau
//   (« Lecture seule » ou « Lecture et écriture »), une portée (tout le
//   compte, ou des listes et des projets choisis) et une expiration (jamais,
//   30, 90 ou 365 jours).
// - La clé (« lk_ » puis 32 octets aléatoires en base64url) n'est jamais
//   écrite en clair : son empreinte SHA-256 sert à la retrouver. Elle n'est
//   montrée qu'une fois, à la création. Le journal ne la cite jamais.
// - À chaque appel, tout est revérifié (access) : clé connue, pas expirée,
//   compte actif, case « Clés d'API ». Les droits sur les listes, les
//   projets, les notes et l'Agenda sont ceux des outils du MCP, appelés
//   avec un accès de la même forme qu'une connexion d'assistant IA.
// - L'Admin voit les clés de tous les comptes (nom, niveau, portée en
//   nombres, dates), jamais la clé elle-même ni le nom d'une liste ou d'un
//   projet d'un autre compte, et peut les révoquer.

import crypto from 'node:crypto';
import { hashToken } from './auth.js';
import { allowedFromRow } from './features.js';
import { projectAccess } from './projects.js';

export const KEY_PREFIX = 'lk_';
export const KEY_PATTERN = /^lk_[A-Za-z0-9_-]{43}$/;
export const KEYS_PER_ACCOUNT = 20;
export const KEY_NAME_MAX = 40;
export const SCOPE_CHOICES_MAX = 200;
// Expirations proposées : jours (null : sans expiration)
export const EXPIRIES = { never: null, 30: 30, 90: 90, 365: 365 };
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

// Une nouvelle clé : « lk_ » et 43 caractères
export const newApiKey = () => `${KEY_PREFIX}${crypto.randomBytes(32).toString('base64url')}`;

// Problème d'une demande de création (nom de la clé du texte d'erreur),
// ou null. body : { name, access, all, lists, projects, expires }
export function keyRequestProblem(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'cles.invalide';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return 'cles.nom.vide';
  if (name.length > KEY_NAME_MAX) return 'cles.nom.long';
  if (body.access !== 'read' && body.access !== 'write') return 'cles.invalide';
  if (typeof body.all !== 'boolean') return 'cles.invalide';
  if (!Object.prototype.hasOwnProperty.call(EXPIRIES, String(body.expires))) return 'cles.invalide';
  if (!body.all) {
    const lists = body.lists ?? [];
    const projects = body.projects ?? [];
    const ids = (value) => Array.isArray(value) && value.length <= SCOPE_CHOICES_MAX && value.every((id) => typeof id === 'string');
    if (!ids(lists) || !ids(projects)) return 'cles.invalide';
    if (!lists.length && !projects.length) return 'cles.portee.vide';
  }
  return null;
}

export function createApiKeyService(ctx) {
  const { db } = ctx;
  const nowIso = () => new Date(ctx.now()).toISOString();
  const q = {
    enabled: db.prepare('SELECT enabled FROM api_settings WHERE id = 1').pluck(),
    setEnabled: db.prepare(`INSERT INTO api_settings (id, enabled, updated_at, updated_by) VALUES (1, @on, @now, @userId)
      ON CONFLICT (id) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at, updated_by = excluded.updated_by`),
    mine: db.prepare('SELECT * FROM api_keys WHERE user_id = ? ORDER BY created_at DESC, id DESC'),
    count: db.prepare('SELECT COUNT(*) FROM api_keys WHERE user_id = ?').pluck(),
    one: db.prepare('SELECT * FROM api_keys WHERE id = ?'),
    all: db.prepare(`SELECT api_keys.*, users.display_name FROM api_keys JOIN users ON users.id = api_keys.user_id
      ORDER BY users.display_name COLLATE NOCASE, api_keys.created_at DESC, api_keys.id DESC`),
    byHash: db.prepare('SELECT * FROM api_keys WHERE token_hash = ?'),
    user: db.prepare('SELECT * FROM users WHERE id = ?'),
    insert: db.prepare(`INSERT INTO api_keys (user_id, name, token_hash, access, all_scope, created_at, expires_at)
      VALUES (@userId, @name, @hash, @access, @all, @now, @expires)`),
    insertList: db.prepare('INSERT INTO api_key_lists (key_id, list_id) VALUES (?, ?)'),
    insertProject: db.prepare('INSERT INTO api_key_projects (key_id, project_id) VALUES (?, ?)'),
    remove: db.prepare('DELETE FROM api_keys WHERE id = ?'),
    used: db.prepare('UPDATE api_keys SET last_used_at = ? WHERE id = ?'),
    lists: db.prepare(`SELECT lists.id, lists.name FROM api_key_lists JOIN lists ON lists.id = api_key_lists.list_id
      WHERE api_key_lists.key_id = ? ORDER BY lists.name COLLATE NOCASE`),
    projects: db.prepare(`SELECT projects.id, projects.name FROM api_key_projects JOIN projects ON projects.id = api_key_projects.project_id
      WHERE api_key_projects.key_id = ? ORDER BY projects.name COLLATE NOCASE`),
    listIds: db.prepare('SELECT list_id FROM api_key_lists WHERE key_id = ?').pluck(),
    projectIds: db.prepare('SELECT project_id FROM api_key_projects WHERE key_id = ?').pluck(),
    // Projets que le compte voit (pas dans la corbeille), comme list_projects
    visibleProjects: db.prepare(`SELECT projects.*, project_members.access AS member_access
      FROM projects LEFT JOIN project_members ON project_members.project_id = projects.id AND project_members.user_id = :me
      WHERE projects.deleted_at IS NULL AND (projects.owner_id = :me OR project_members.user_id IS NOT NULL)`),
  };
  // L'interrupteur de l'Admin, lu une fois au démarrage
  ctx.config.apiKeys = q.enabled.get() === 1;

  const expired = (row) => row.expires_at !== null && Date.parse(row.expires_at) <= ctx.now();

  // Ce que la page « Clés d'API » montre d'une clé (jamais la clé)
  function describe(row) {
    return {
      id: row.id,
      name: row.name,
      access: row.access,
      all: row.all_scope === 1,
      lists: row.all_scope === 1 ? [] : q.lists.all(row.id),
      projects: row.all_scope === 1 ? [] : q.projects.all(row.id),
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      lastUsedAt: row.last_used_at,
      expired: expired(row),
    };
  }

  // Ce que l'Admin voit d'une clé : la portée en nombres seulement
  function describeForAdmin(row) {
    return {
      id: row.id,
      name: row.name,
      user: { id: row.user_id, displayName: row.display_name },
      access: row.access,
      all: row.all_scope === 1,
      listCount: row.all_scope === 1 ? 0 : q.listIds.all(row.id).length,
      projectCount: row.all_scope === 1 ? 0 : q.projectIds.all(row.id).length,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      lastUsedAt: row.last_used_at,
      expired: expired(row),
    };
  }

  // Listes et projets qu'une clé peut viser : ceux que le compte voit
  function choicesFor(user) {
    const lists = ctx.lists.myLists(user).filter((list) => !list.archivedAt).map((list) => ({ id: list.id, name: list.name, type: list.type, icon: list.icon }));
    const projects = ctx.features.featuresFor(user.id).projects
      ? q.visibleProjects.all({ me: user.id }).filter((project) => projectAccess(user, project))
        .map((project) => ({ id: project.id, name: project.name }))
        .sort((a, b) => a.name.localeCompare(b.name))
      : [];
    return { lists, projects };
  }

  const lastWrites = new Map(); // clé -> dernière écriture de last_used_at

  return {
    // Administration › Clés d'API : activé ? (true / false)
    enabled: () => ctx.config.apiKeys === true,
    setEnabled(on, userId) {
      q.setEnabled.run({ on: on ? 1 : 0, now: nowIso(), userId });
      ctx.config.apiKeys = on === true;
    },

    // Le compte peut-il se servir de clés ? (actif, case de l'Admin)
    allowed: (user) => user?.active === 1 && allowedFromRow(user).api === true,

    list: (user) => q.mine.all(user.id).map(describe),
    choicesFor,

    // Crée une clé. Renvoie { key, token } (token : la clé, montrée une
    // seule fois), ou { error } (nom du texte d'erreur)
    create(user, body) {
      const problem = keyRequestProblem(body);
      if (problem) return { error: problem };
      if (q.count.get(user.id) >= KEYS_PER_ACCOUNT) return { error: 'cles.trop' };
      let listIds = [];
      let projectIds = [];
      if (!body.all) {
        const choices = choicesFor(user);
        const lists = new Set(choices.lists.map((list) => list.id));
        const projects = new Set(choices.projects.map((project) => project.id));
        listIds = [...new Set((body.lists ?? []).map((id) => id.toLowerCase()))];
        projectIds = [...new Set((body.projects ?? []).map((id) => id.toLowerCase()))];
        if (!listIds.every((id) => lists.has(id)) || !projectIds.every((id) => projects.has(id))) return { error: 'cles.portee.introuvable' };
      }
      const token = newApiKey();
      const days = EXPIRIES[String(body.expires)];
      const id = db.transaction(() => {
        const { lastInsertRowid } = q.insert.run({
          userId: user.id, name: body.name.trim(), hash: hashToken(token), access: body.access, all: body.all ? 1 : 0,
          now: nowIso(), expires: days === null ? null : new Date(ctx.now() + days * DAY_MS).toISOString(),
        });
        for (const listId of listIds) q.insertList.run(lastInsertRowid, listId);
        for (const projectId of projectIds) q.insertProject.run(lastInsertRowid, projectId);
        return Number(lastInsertRowid);
      })();
      return { key: describe(q.one.get(id)), token };
    },

    // Révoque une clé du compte (false : inconnue ou d'un autre compte)
    revoke(user, keyId) {
      const row = Number.isSafeInteger(keyId) ? q.one.get(keyId) : null;
      if (!row || row.user_id !== user.id) return null;
      q.remove.run(row.id);
      lastWrites.delete(row.id);
      return row;
    },

    // Administration : toutes les clés, et révocation de n'importe laquelle
    listAll: () => q.all.all().map(describeForAdmin),
    revokeAny(keyId) {
      const row = Number.isSafeInteger(keyId) ? q.one.get(keyId) : null;
      if (!row) return null;
      q.remove.run(row.id);
      lastWrites.delete(row.id);
      return { ...row, owner: q.user.get(row.user_id) };
    },

    // L'accès d'une clé valable, sous la forme d'une connexion d'assistant
    // IA (oauth.verifyAccess) pour les outils du MCP, ou null : clé mal
    // formée ou inconnue, expirée, compte désactivé, case décochée
    access(token) {
      if (typeof token !== 'string' || !KEY_PATTERN.test(token)) return null;
      const row = q.byHash.get(hashToken(token));
      if (!row || expired(row)) return null;
      const user = q.user.get(row.user_id);
      if (!user || user.active !== 1 || !allowedFromRow(user).api) return null;
      const all = row.all_scope === 1;
      return {
        user,
        key: { id: row.id, name: row.name },
        grant: {
          // (préfixe : jamais confondu avec le numéro d'une connexion d'assistant IA
          // dans les plafonds horaires des outils)
          id: `key:${row.id}`,
          clientHost: null,
          scope: row.access === 'write' ? ['lists:read', 'lists:write'] : ['lists:read'],
          allLists: all,
          listIds: all ? null : q.listIds.all(row.id),
          projectIds: all ? null : q.projectIds.all(row.id),
        },
      };
    },

    // Dernière utilisation : écrite au plus une fois par minute et par clé
    use(keyId) {
      const time = ctx.now();
      if (time - (lastWrites.get(keyId) ?? -Infinity) < MINUTE) return;
      lastWrites.set(keyId, time);
      q.used.run(new Date(time).toISOString(), keyId);
    },
  };
}
