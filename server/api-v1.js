// API par clé (server/api-keys.js) : les adresses /v1, pour un outil ou un
// script. Seulement si l'Admin l'a activée (Administration › Clés d'API) :
// sinon ces routes passent leur tour et la requête finit en 404.
//
// La clé va dans l'en-tête « Authorization: Bearer lk_… », jamais dans
// l'adresse ; le cookie de session n'est jamais lu ici. Chaque appel
// revérifie la clé (connue, pas expirée, compte actif, case « Clés d'API »).
//
// Les opérations sont celles des outils du MCP (server/mcp-tools.js), avec
// les mêmes contrôles et les mêmes interdits (jamais supprimer pour de bon,
// partager, gérer le lien public, la sécurité du compte ni l'administration ;
// une réservation n'est jamais écrite au journal) :
//   GET  /v1                 les opérations : nom, description, écriture ou
//                            non, arguments (schéma JSON)
//   POST /v1/<opération>     corps JSON : les arguments ; réponse : les
//                            données (une photo : champ image, en base64)
//   GET  /v1/stats           des nombres seulement (statsFor, plus bas)
// Pas start_photo_upload (l'envoi par fichier est propre au MCP).
//
// Réponses : 200 ; 400 arguments invalides, JSON illisible ; 401 clé
// absente, inconnue, expirée ou révoquée ; 403 opération d'écriture avec
// une clé en lecture seule ; 404 opération inconnue ; 413 corps trop gros ;
// 422 refus de l'opération (liste introuvable, liste archivée…) ; 429 plus
// de 600 appels dans l'heure pour cette clé, ou trop de clés refusées
// depuis cette adresse IP. Erreur : { error: "<texte>" } (en français,
// comme les outils du MCP).
//
// Journal : api_key_refused (clé refusée, une ligne par minute et par
// adresse IP au plus), api_key_limited (limite atteinte, une ligne par
// heure et par clé), api_call (chaque appel : clé, compte, opération,
// nombre de résultats ; jamais le contenu ni la clé).

import express from 'express';
import { TOOLS, ParamsError, createMcpTools } from './mcp-tools.js';
import { PHOTO_BODY_LIMIT } from './mcp.js';
import { oncePer } from './audit.js';
import { localDay } from './notify.js';
import { emptyState, loadSync } from '../public/js/store.js';
import { deadlineEntries, entryGroup, countedInDeadlines, agendaAppointments } from '../public/js/deadlines.js';
import { occurrencesBetween } from '../public/js/appointments.js';
import { addDays } from '../public/js/format.js';
import { UNLOGGED_TOOLS } from './mcp-list-actions.js';

export const CALLS_PER_HOUR = 600;
export const MISSES_PER_HOUR = 60;
const BODY_LIMIT = 20 * 1024;
const HOUR_MS = 60 * 60 * 1000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const PHOTO_RESPONSE_BYTES = 8 * 1024 * 1024;
const PHOTO_IN = ['add_card_photo', 'add_note_photo', 'add_item_photo', 'add_card_file'];
const PHOTO_OUT = ['read_card_photo', 'read_note_photo', 'read_item_photo', 'read_card_file'];
const EXCLUDED = new Set(['start_photo_upload']);

// Les opérations de l'API : les outils du MCP, sauf l'envoi par fichier
export const API_TOOLS = TOOLS.filter((tool) => !EXCLUDED.has(tool.name));
const BY_NAME = new Map(API_TOOLS.map((tool) => [tool.name, tool]));
export const isWriteTool = (tool) => tool.annotations?.readOnlyHint !== true;

// Ce que GET /v1 décrit de chaque opération
export const describeTools = () => API_TOOLS.map((tool) => ({
  name: tool.name,
  title: tool.annotations?.title ?? tool.title ?? tool.name,
  description: tool.description,
  write: isWriteTool(tool),
  input_schema: tool.inputSchema,
}));

const two = (n) => String(n).padStart(2, '0');

export function apiV1Routes(ctx) {
  const router = express.Router();
  const tools = createMcpTools(ctx);
  const keys = ctx.apiKeys;
  // Désactivée par l'Admin : ces routes passent leur tour (404 plus loin)
  router.use('/v1', (req, res, next) => (keys.enabled() ? next() : next('router')));
  router.use('/v1', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  const fail = (res, status, error) => res.status(status).json({ error });
  const misses = new Map();   // adresse IP -> clés refusées (une heure)
  const calls = new Map();    // clé -> moments des appels (une heure)
  const refusedDue = oncePer(60 * 1000, { now: ctx.now });
  const limitedDue = oncePer(HOUR_MS, { now: ctx.now });
  const recent = (map, key, now) => (map.get(key) ?? []).filter((at) => at > now - HOUR_MS);

  // 1. La clé (en-tête Authorization seulement)
  router.use('/v1', (req, res, next) => {
    const now = ctx.now();
    if (recent(misses, req.ip, now).length >= MISSES_PER_HOUR) {
      return res.status(429).set('Retry-After', '3600').json({ error: 'Trop de clés refusées depuis cette adresse. Réessayez dans une heure.' });
    }
    const header = req.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const access = keys.access(token);
    if (!access) {
      misses.set(req.ip, [...recent(misses, req.ip, now), now]);
      if (refusedDue(req.ip)) ctx.audit('api_key_refused', { ip: req.ip });
      return res.status(401).set('WWW-Authenticate', 'Bearer realm="listo"').json({ error: 'Clé d\'API absente, inconnue, expirée ou révoquée.' });
    }
    // 2. 600 appels par heure et par clé
    const done = recent(calls, access.key.id, now);
    if (done.length >= CALLS_PER_HOUR) {
      calls.set(access.key.id, done);
      if (limitedDue(access.key.id)) ctx.audit('api_key_limited', { key: access.key.id, user: access.user.username, ip: req.ip });
      const wait = Math.max(1, Math.ceil((done[0] + HOUR_MS - now) / 1000));
      return res.status(429).set('Retry-After', String(wait)).json({ error: `Trop d'appels : ${CALLS_PER_HOUR} par heure au plus pour cette clé.` });
    }
    calls.set(access.key.id, [...done, now]);
    keys.use(access.key.id);
    req.api = access;
    return next();
  });

  // Les opérations
  router.get('/v1', (req, res) => {
    res.json({ version: 1, tools: describeTools() });
  });

  router.get('/v1/stats', (req, res) => {
    res.json(statsFor(ctx, tools, req.api));
  });

  // 3. Corps : JSON de 20 ko au plus ; jusqu'à 7 Mo pour l'ajout d'une
  // photo avec une clé « Lecture et écriture » (chaque outil revérifie la
  // taille de sa photo)
  const smallBody = express.json({ limit: BODY_LIMIT, type: () => true });
  const photoBody = express.json({ limit: PHOTO_BODY_LIMIT, type: () => true });
  router.post('/v1/:tool', (req, res, next) => {
    const photo = PHOTO_IN.includes(req.params.tool) && req.api.grant.scope.includes('lists:write');
    return (photo ? photoBody : smallBody)(req, res, next);
  });

  router.post('/v1/:tool', (req, res) => {
    const name = String(req.params.tool);
    const tool = BY_NAME.get(name);
    if (!tool) return fail(res, 404, `Opération inconnue : ${name.slice(0, 50)}.`);
    if (isWriteTool(tool) && !req.api.grant.scope.includes('lists:write')) {
      return fail(res, 403, 'Cette clé est en lecture seule.');
    }
    const args = req.body ?? {};
    if (typeof args !== 'object' || Array.isArray(args)) return fail(res, 400, 'Corps : un objet JSON est attendu.');
    const started = Date.now();
    let out;
    try {
      out = tools.call(req.api, name, args);
    } catch (error) {
      if (error instanceof ParamsError) return fail(res, 400, error.message);
      throw error;
    }
    // Réservations : aucune ligne (server/mcp-list-actions.js)
    if (!UNLOGGED_TOOLS.has(name)) ctx.audit('api_call', {
      key: req.api.key.id, user: req.api.user.username, tool: name, results: out.count,
      ...out.log, ...(out.error ? { error: true } : {}), duration_ms: Date.now() - started,
    });
    if (out.error) return fail(res, 422, out.error);
    const body = JSON.stringify(out.image ? { ...out.data, image: out.image } : out.data);
    const max = PHOTO_OUT.includes(name) ? PHOTO_RESPONSE_BYTES : MAX_RESPONSE_BYTES;
    if (Buffer.byteLength(body) > max) return fail(res, 422, 'Réponse trop volumineuse : demandez moins d\'éléments (limit).');
    return res.type('application/json').send(body);
  });

  router.all('/v1/:tool', (req, res) => res.status(405).set('Allow', 'POST').json({ error: 'Seule la méthode POST est acceptée.' }));

  // Corps illisible (JSON mal formé, trop gros), sans détail
  router.use('/v1', (err, req, res, next) => {
    if (err.type === 'entity.too.large') return fail(res, 413, 'Requête trop volumineuse.');
    if (err.type === 'entity.parse.failed' || (err.status >= 400 && err.status < 500)) return fail(res, 400, 'JSON invalide.');
    return next(err);
  });

  return { router, prune: () => {
    const now = ctx.now();
    for (const map of [misses, calls]) {
      for (const [key, times] of map) {
        const kept = times.filter((at) => at > now - HOUR_MS);
        if (kept.length) map.set(key, kept);
        else map.delete(key);
      }
    }
    tools.prune();
  } };
}

// Statistiques du compte de la clé, des nombres seulement (cadrage validé
// le 22 décembre 2026), avec les mêmes règles que les écrans :
// - lists : éléments restant à faire en tout et par liste (listes
//   archivées exclues ; une principale qui a des sous-tâches ne compte pas) ;
// - tasks : tâches et cartes datées en retard, aujourd'hui et à venir
//   (comme la tuile « Échéances » de l'Accueil) ;
// - appointments : rendez-vous aujourd'hui et dans les 7 prochains jours
//   (aujourd'hui compris) ;
// - projects : nombre de cartes de chaque colonne de chaque projet ;
// - notes : nombre de notes (corbeille exclue).
// Une partie que la clé n'atteint pas (fonction non utilisée par le
// compte, ou clé limitée à certaines listes et projets : notes et Agenda)
// vaut null.
export function statsFor(ctx, tools, access) {
  const { user, grant } = access;
  const features = ctx.features.featuresFor(user.id);
  const date = new Date(ctx.now());
  const today = localDay(date);
  const now = `${two(date.getHours())}:${two(date.getMinutes())}`;
  const state = loadSync(emptyState(), ctx.lists.changesSince(user, null));

  // Listes : celles de la clé, pas archivées
  const listsOn = !ctx.features.listsRefusal(user.id);
  const inLists = (id) => grant.allLists || grant.listIds.includes(id);
  const lists = listsOn ? ctx.lists.myLists(user).filter((list) => !list.archivedAt && inLists(list.id)) : [];
  const kept = new Set(lists.map((list) => list.id));
  for (const id of [...state.lists.keys()]) if (!kept.has(id)) state.lists.delete(id);
  for (const [id, item] of [...state.items]) if (!kept.has(item.listId)) state.items.delete(id);

  // Projets : ceux de la clé (list_projects : mêmes droits que le MCP)
  const projectsData = tools.call(access, 'list_projects', {}).data ?? null;
  const projectIds = new Set((projectsData?.projects ?? []).map((project) => project.id));
  for (const id of [...state.projects.keys()]) if (!projectIds.has(id)) state.projects.delete(id);

  // Échéances (tâches et cartes datées), comme la tuile de l'Accueil
  const counted = countedInDeadlines(state);
  const tasks = { late: 0, today: 0, upcoming: 0 };
  for (const entry of deadlineEntries(state, { today, withAppointments: false }).filter(counted)) {
    const group = entryGroup(entry, today, now);
    if (group === 'late') tasks.late += 1;
    else if (group === 'today') tasks.today += 1;
    else tasks.upcoming += 1;
  }

  // Rendez-vous : chaque fois qui touche la période
  const all = grant.allLists === true;
  let appointments = null;
  if (all && !ctx.features.agendaRefusal(user.id)) {
    const count = (from, to) => agendaAppointments(state)
      .reduce((sum, appointment) => sum + occurrencesBetween(appointment, from, to).length, 0);
    appointments = { today: count(today, today), next_7_days: count(today, addDays(today, 6)) };
  }

  const notes = all && features.notes
    ? { count: [...state.notes.values()].filter((note) => !note.deletedAt && state.noteIds.has(note.id)).length }
    : null;

  return {
    date: today,
    lists: listsOn ? {
      items_remaining: lists.reduce((sum, list) => sum + list.remaining, 0),
      lists: lists.map((list) => ({ id: list.id, name: list.name, type: list.type, items_remaining: list.remaining })),
    } : null,
    tasks,
    appointments,
    projects: projectsData ? projectsData.projects.map((project) => ({
      id: project.id,
      name: project.name,
      columns: project.columns.map((column) => ({ id: column.id, name: column.name, card_count: column.card_count })),
    })) : null,
    notes,
  };
}
