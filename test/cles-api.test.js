// Clés d'API (migration 77, server/api-keys.js, server/api-v1.js ; carte
// « API publique pour les scripts (clés révocables) », cadrage et maquette
// validés le 22 décembre 2026) : désactivées tant que l'Admin ne les active
// pas (404) ; la clé jamais en clair (base, journal) ; tout revérifié à
// chaque appel (clé, expiration, compte actif, case de l'Admin) ; les
// mêmes droits que les outils du MCP ; portée limitée aux listes et
// projets choisis ; réservations jamais transmises au bénéficiaire.
//
// L'horloge des tests est le vendredi 16 octobre 2026, 12 h (UTC).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { startTestApp, setupAdmin, addUser, login, databaseAt, tempDir } from './helpers.js';
import { MIGRATIONS, migrate, schemaVersion } from '../server/db.js';
import { PERMISSIONS } from '../public/js/access.js';
import { API_TOOLS } from '../server/api-v1.js';
import fr from '../public/js/i18n/fr/cles.js';
import en from '../public/js/i18n/en/cles.js';

const uuid = () => crypto.randomUUID();
const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const DAY = 24 * 60 * 60 * 1000;

async function household(t, { enabled = true } = {}) {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app);
  if (enabled) assert.equal((await admin.request('PUT', '/api/admin/cles-api', { enabled: true })).status, 200);
  const people = {};
  for (const [key, name, guest] of [['lea', 'Léa', 0], ['hugo', 'Hugo', 0], ['zoe', 'Zoé', 0], ['nina', 'Nina', 1]]) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}`, guest });
    // (cases de départ d'un compte créé par l'Administration)
    app.ctx.features.initAllowed(id, null, guest ? 'guest' : 'user');
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id };
  }
  app.db.prepare('UPDATE users SET projects_enabled = 1').run();
  const ops = async (who, list) => {
    const res = await people[who].client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
    assert.equal(res.status, 200, res.text);
    for (const result of res.body.results) assert.equal(result.status, 200, JSON.stringify(result));
  };
  const keyOf = async (who, body = {}) => {
    const res = await people[who].client.post('/api/cles-api', { name: 'Tableau', access: 'read', all: true, expires: 'never', ...body });
    assert.equal(res.status, 201, res.text);
    return res.body;
  };
  const script = app.client({ origin: null });
  const call = (token, method, path, body) => script.request(method, path, body, token ? { authorization: `Bearer ${token}` } : {});
  const tool = (token, name, args = {}) => call(token, 'POST', `/v1/${name}`, args);
  return { app, admin, people, ops, keyOf, call, tool };
}

// Léa : une liste de tâches (2 à faire dont une en retard, une cochée), une
// liste de courses, une liste archivée, un projet (2 colonnes), un autre
// projet, une note, un rendez-vous aujourd'hui et un dans 3 jours
async function leaData(h) {
  const ids = { maison: uuid(), courses: uuid(), vieille: uuid(), projet: uuid(), autre: uuid(), note: uuid(), rdv: uuid(), rdv2: uuid(), carte: uuid() };
  await h.ops('lea', [
    { type: 'list.create', listId: ids.maison, name: 'Maison', listType: 'tasks', dueEnabled: true },
    { type: 'item.create', listId: ids.maison, itemId: uuid(), name: 'Payer la cantine', dueDate: '2026-10-14' },
    { type: 'item.create', listId: ids.maison, itemId: uuid(), name: 'Réparer le volet', dueDate: '2026-10-20' },
    { type: 'list.create', listId: ids.courses, name: 'Courses', listType: 'shopping' },
    { type: 'item.create', listId: ids.courses, itemId: uuid(), name: 'Lait' },
    { type: 'list.create', listId: ids.vieille, name: 'Vacances 2025', listType: 'tasks' },
    { type: 'item.create', listId: ids.vieille, itemId: uuid(), name: 'Valise' },
    { type: 'project.create', projectId: ids.projet, name: 'Rénovation' },
    { type: 'project.create', projectId: ids.autre, name: 'Secret' },
    { type: 'note.create', noteId: ids.note, title: 'Idées', body: 'Peindre' },
    { type: 'appointment.create', appointmentId: ids.rdv, fields: { title: 'Dentiste', date: '2026-10-16', allDay: false, start: '17:00', end: '17:30' } },
    { type: 'appointment.create', appointmentId: ids.rdv2, fields: { title: 'Judo', date: '2026-10-19', allDay: true } },
  ]);
  const col = h.app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(ids.projet);
  await h.ops('lea', [{ type: 'card.create', projectId: ids.projet, cardId: ids.carte, columnId: col, title: 'Peinture du salon' }]);
  await h.ops('lea', [{ type: 'list.archive', listId: ids.vieille, archived: true }]);
  return ids;
}

test('désactivées au départ : /v1 et les routes des clés répondent 404 ; l\'Admin active, puis désactive (les clés reviennent)', async (t) => {
  const h = await household(t, { enabled: false });
  assert.equal((await h.call(null, 'GET', '/v1')).status, 404);
  assert.equal((await h.tool('lk_x', 'list_lists')).status, 404);
  assert.equal((await h.people.lea.client.get('/api/cles-api')).status, 404);
  assert.equal((await h.people.lea.client.get('/api/me')).body.user.apiUrl, null);
  // Seul l'Admin règle l'interrupteur
  assert.equal((await h.people.lea.client.request('PUT', '/api/admin/cles-api', { enabled: true })).status, 403);
  assert.equal((await h.admin.request('PUT', '/api/admin/cles-api', { enabled: 'oui' })).status, 400);
  assert.deepEqual((await h.admin.request('PUT', '/api/admin/cles-api', { enabled: true })).body, { enabled: true, keys: [] });
  assert.ok(h.app.logs.some((line) => line.includes('admin_api_keys_changed')));
  assert.match((await h.people.lea.client.get('/api/me')).body.user.apiUrl, /\/v1$/);
  const { token } = await h.keyOf('lea');
  assert.equal((await h.tool(token, 'list_lists')).status, 200);
  await h.admin.request('PUT', '/api/admin/cles-api', { enabled: false });
  assert.equal((await h.tool(token, 'list_lists')).status, 404);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM api_keys').pluck().get(), 1, 'la clé reste');
  await h.admin.request('PUT', '/api/admin/cles-api', { enabled: true });
  assert.equal((await h.tool(token, 'list_lists')).status, 200);
});

test('création : la clé montrée une fois, jamais en clair (base, journal) ; nom, accès, portée, expiration vérifiés ; 20 au plus', async (t) => {
  const h = await household(t);
  const made = await h.keyOf('lea', { name: '  Script  ', access: 'write', expires: '90' });
  assert.match(made.token, /^lk_[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(Object.keys(made.key).sort(), ['access', 'all', 'createdAt', 'expired', 'expiresAt', 'id', 'lastUsedAt', 'lists', 'name', 'projects']);
  assert.equal(made.key.name, 'Script');
  assert.equal(made.key.expiresAt, new Date(h.app.clock.now + 90 * DAY).toISOString());
  const row = h.app.db.prepare('SELECT * FROM api_keys WHERE id = ?').get(made.key.id);
  assert.equal(row.token_hash, crypto.createHash('sha256').update(made.token).digest('hex'));
  assert.ok(!JSON.stringify(row).includes(made.token));
  // Jamais réaffichée
  const list = (await h.people.lea.client.get('/api/cles-api')).body;
  assert.ok(!JSON.stringify(list).includes(made.token));
  assert.equal(list.keys.length, 1);
  // Les clés de Léa ne sont qu'à elle
  assert.deepEqual((await h.people.hugo.client.get('/api/cles-api')).body.keys, []);
  const bad = async (body) => (await h.people.lea.client.post('/api/cles-api', { name: 'X', access: 'read', all: true, expires: 'never', ...body })).status;
  assert.equal(await bad({ name: '   ' }), 400);
  assert.equal(await bad({ name: 'x'.repeat(41) }), 400);
  assert.equal(await bad({ access: 'admin' }), 400);
  assert.equal(await bad({ expires: '7' }), 400);
  assert.equal(await bad({ all: false }), 400, 'portée vide');
  assert.equal(await bad({ all: false, lists: [uuid()] }), 400, 'liste introuvable');
  // Une liste de Hugo n'est pas à portée de Léa
  const hugoList = uuid();
  await h.ops('hugo', [{ type: 'list.create', listId: hugoList, name: 'À Hugo', listType: 'tasks' }]);
  assert.equal(await bad({ all: false, lists: [hugoList] }), 400);
  // 20 clés au plus
  for (let i = 1; i < 20; i += 1) h.app.db.prepare('INSERT INTO api_keys (user_id, name, token_hash, access, all_scope, created_at) VALUES (?, ?, ?, ?, 1, ?)').run(h.people.lea.id, `K${i}`, crypto.randomBytes(32).toString('hex'), 'read', '2026-10-16T00:00:00.000Z');
  assert.equal(await bad({}), 400);
  assert.ok(h.app.logs.some((line) => line.includes('api_key_created')));
  assert.ok(!h.app.logs.join('\n').includes(made.token));
});

test('chaque appel revérifie : clé inconnue ou mal formée, révoquée, expirée, compte désactivé, case « Clés d\'API » décochée : 401 ; jamais le cookie', async (t) => {
  const h = await household(t);
  const { token, key } = await h.keyOf('lea', { expires: '30' });
  assert.equal((await h.tool(token, 'list_lists')).status, 200);
  for (const header of [null, 'lk_court', `${token}x`, `lk_${'A'.repeat(43)}`]) {
    const res = await h.tool(header, 'list_lists');
    assert.equal(res.status, 401, header);
    assert.match(res.headers.get('www-authenticate'), /^Bearer/);
  }
  // Le cookie de session n'ouvre pas /v1, ni la clé dans l'adresse
  assert.equal((await h.people.lea.client.post('/v1/list_lists', {})).status, 401);
  assert.equal((await h.call(null, 'POST', `/v1/list_lists?key=${token}`, {})).status, 401);
  // Compte désactivé, puis réactivé
  h.app.db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(h.people.lea.id);
  assert.equal((await h.tool(token, 'list_lists')).status, 401);
  h.app.db.prepare('UPDATE users SET active = 1 WHERE id = ?').run(h.people.lea.id);
  assert.equal((await h.tool(token, 'list_lists')).status, 200);
  // Case de l'Admin décochée : les clés cessent de marcher, et les routes refusent
  assert.equal((await h.admin.request('PATCH', `/api/admin/users/${h.people.lea.id}`, { allowed: { api: false } })).status, 200);
  assert.equal((await h.tool(token, 'list_lists')).status, 401);
  assert.equal((await h.people.lea.client.get('/api/cles-api')).status, 403);
  assert.equal((await h.people.lea.client.get('/api/me')).body.user.apiUrl, null);
  await h.admin.request('PATCH', `/api/admin/users/${h.people.lea.id}`, { allowed: { api: true } });
  assert.equal((await h.tool(token, 'list_lists')).status, 200);
  // Expirée
  h.app.clock.now += 31 * DAY;
  assert.equal((await h.tool(token, 'list_lists')).status, 401);
  assert.equal(h.app.ctx.apiKeys.list({ id: h.people.lea.id })[0].expired, true);
  h.app.clock.now -= 31 * DAY;
  // Révoquée par Léa ; jamais par Hugo
  assert.equal((await h.people.hugo.client.del(`/api/cles-api/${key.id}`)).status, 404);
  assert.equal((await h.people.lea.client.del(`/api/cles-api/${key.id}`)).status, 200);
  assert.equal((await h.tool(token, 'list_lists')).status, 401);
  assert.ok(h.app.logs.some((line) => line.includes('api_key_revoked')));
  assert.ok(h.app.logs.some((line) => line.includes('api_key_refused')));
  assert.ok(!h.app.logs.join('\n').includes(token));
});

test('invité : case décochée au départ ; un compte supprimé emporte ses clés', async (t) => {
  const h = await household(t);
  assert.equal((await h.people.nina.client.get('/api/cles-api')).status, 403);
  assert.equal((await h.people.nina.client.get('/api/me')).body.user.apiUrl, null);
  assert.ok(PERMISSIONS.includes('api'));
  await h.keyOf('zoe');
  h.app.db.prepare('DELETE FROM users WHERE id = ?').run(h.people.zoe.id);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM api_keys').pluck().get(), 0);
});

test('opérations : GET /v1 les décrit (sans l\'envoi par fichier) ; lecture seule refuse l\'écriture (403) ; refus d\'un outil (422) ; inconnue (404) ; arguments (400)', async (t) => {
  const h = await household(t);
  const ids = await leaData(h);
  const read = (await h.keyOf('lea')).token;
  const write = (await h.keyOf('lea', { access: 'write' })).token;
  const list = await h.call(read, 'GET', '/v1');
  assert.equal(list.status, 200);
  assert.equal(list.headers.get('cache-control'), 'no-store');
  assert.equal(list.body.tools.length, API_TOOLS.length);
  assert.ok(!list.body.tools.some((tool) => tool.name === 'start_photo_upload'));
  assert.deepEqual(Object.keys(list.body.tools[0]).sort(), ['description', 'input_schema', 'name', 'title', 'write']);
  assert.equal(list.body.tools.find((tool) => tool.name === 'add_items').write, true);
  assert.equal(list.body.tools.find((tool) => tool.name === 'read_list').write, false);
  // Lecture
  const lists = await h.tool(read, 'list_lists');
  assert.deepEqual(lists.body.lists.map((l) => l.name).sort(), ['Courses', 'Maison', 'Vacances 2025']);
  // Écriture : refusée en lecture seule, faite en lecture et écriture (au nom de Léa)
  assert.equal((await h.tool(read, 'add_items', { list_id: ids.courses, items: [{ name: 'Pain' }] })).status, 403);
  const added = await h.tool(write, 'add_items', { list_id: ids.courses, items: [{ name: 'Pain' }] });
  assert.equal(added.status, 200, added.text);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM items WHERE list_id = ? AND name = ?').pluck().get(ids.courses, 'Pain'), 1);
  // Liste archivée : refus de l'outil, rien d'écrit
  const archived = await h.tool(write, 'add_items', { list_id: ids.vieille, items: [{ name: 'Crème' }] });
  assert.equal(archived.status, 422);
  assert.equal(typeof archived.body.error, 'string');
  // Liste d'un autre compte : introuvable
  const hugoList = uuid();
  await h.ops('hugo', [{ type: 'list.create', listId: hugoList, name: 'À Hugo', listType: 'tasks' }]);
  assert.equal((await h.tool(read, 'read_list', { list_id: hugoList })).status, 422);
  assert.equal((await h.tool(read, 'inconnue')).status, 404);
  assert.equal((await h.tool(read, 'start_photo_upload', { card_id: ids.carte })).status, 404);
  assert.equal((await h.tool(read, 'read_list', { list_id: ids.courses, nimporte: 1 })).status, 400);
  assert.equal((await h.call(read, 'GET', '/v1/list_lists')).status, 405);
  // Corps illisible ou trop gros
  const raw = await fetch(`${h.app.base}/v1/list_lists`, { method: 'POST', headers: { authorization: `Bearer ${read}`, 'content-type': 'application/json' }, body: '{nope' });
  assert.equal(raw.status, 400);
  assert.equal((await h.tool(read, 'list_lists', { query: 'x'.repeat(30000) })).status, 413);
  // Dernière utilisation, et une ligne de journal par appel
  assert.ok((await h.people.lea.client.get('/api/cles-api')).body.keys.every((key) => key.lastUsedAt));
  assert.ok(h.app.logs.some((line) => line.includes('api_call') && line.includes('add_items')));
});

test('portée « Choisir » : seulement les listes et projets choisis ; ni notes, ni Agenda, ni création de liste ou de projet', async (t) => {
  const h = await household(t);
  const ids = await leaData(h);
  const { token } = await h.keyOf('lea', { access: 'write', all: false, lists: [ids.courses], projects: [ids.projet] });
  assert.deepEqual((await h.tool(token, 'list_lists')).body.lists.map((l) => l.name), ['Courses']);
  assert.equal((await h.tool(token, 'read_list', { list_id: ids.maison })).status, 422);
  assert.deepEqual((await h.tool(token, 'list_projects')).body.projects.map((p) => p.name), ['Rénovation']);
  assert.equal((await h.tool(token, 'read_project', { project_id: ids.autre })).status, 422);
  assert.equal((await h.tool(token, 'read_card', { card_id: ids.carte })).status, 200);
  const secretCard = uuid();
  const col = h.app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(ids.autre);
  await h.ops('lea', [{ type: 'card.create', projectId: ids.autre, cardId: secretCard, columnId: col, title: 'Caché' }]);
  assert.equal((await h.tool(token, 'read_card', { card_id: secretCard })).status, 422);
  assert.equal((await h.tool(token, 'update_cards', { cards: [{ card_id: secretCard, title: 'Vu' }] })).status, 422);
  assert.equal((await h.tool(token, 'set_my_reminders', { card_id: secretCard, reminders: [] })).status, 422);
  assert.equal(h.app.db.prepare('SELECT title FROM cards WHERE id = ?').pluck().get(secretCard), 'Caché');
  assert.equal((await h.tool(token, 'create_project', { name: 'Nouveau' })).status, 422);
  assert.equal((await h.tool(token, 'create_list', { name: 'Nouvelle', type: 'tasks' })).status, 422);
  assert.equal((await h.tool(token, 'list_notes')).status, 422);
  assert.equal((await h.tool(token, 'list_events', { from: '2026-10-16', to: '2026-10-20' })).status, 422);
  const stats = (await h.call(token, 'GET', '/v1/stats')).body;
  assert.deepEqual(stats.lists.lists.map((l) => l.name), ['Courses']);
  assert.deepEqual(stats.projects.map((p) => p.name), ['Rénovation']);
  assert.equal(stats.notes, null);
  assert.equal(stats.appointments, null);
  // Une liste retirée à Léa sort de la portée
  assert.deepEqual((await h.people.lea.client.get('/api/cles-api')).body.keys[0].lists.map((l) => l.name), ['Courses']);
});

test('statistiques : des nombres seulement, avec les règles des écrans (liste archivée exclue, retard, Agenda, colonnes, notes)', async (t) => {
  const h = await household(t);
  const ids = await leaData(h);
  const { token } = await h.keyOf('lea');
  const res = await h.call(token, 'GET', '/v1/stats');
  assert.equal(res.status, 200);
  const stats = res.body;
  assert.equal(stats.date, '2026-10-16');
  assert.equal(stats.lists.items_remaining, 3);
  assert.deepEqual(stats.lists.lists.map((l) => [l.name, l.items_remaining]).sort(), [['Courses', 1], ['Maison', 2]]);
  assert.deepEqual(stats.tasks, { late: 1, today: 0, upcoming: 1 });
  assert.deepEqual(stats.appointments, { today: 1, next_7_days: 2 });
  const renovation = stats.projects.find((p) => p.id === ids.projet);
  assert.equal(renovation.columns.reduce((sum, column) => sum + column.card_count, 0), 1);
  assert.deepEqual(stats.notes, { count: 1 });
  // Rien d'autre que des noms et des nombres
  assert.ok(!JSON.stringify(stats).includes('Payer la cantine'));
  assert.ok(!JSON.stringify(stats).includes('Dentiste'));
  // Projets désactivés par Léa : null
  h.app.db.prepare('UPDATE users SET projects_enabled = 0 WHERE id = ?').run(h.people.lea.id);
  assert.equal((await h.call(token, 'GET', '/v1/stats')).body.projects, null);
});

test('600 appels par heure et par clé, puis 429 avec Retry-After ; une autre clé n\'est pas touchée', async (t) => {
  const h = await household(t);
  const one = (await h.keyOf('lea')).token;
  const two = (await h.keyOf('lea', { name: 'Autre' })).token;
  for (let i = 0; i < 600; i += 1) {
    const res = await h.call(one, 'GET', '/v1');
    assert.equal(res.status, 200, `appel ${i + 1}`);
  }
  const refused = await h.call(one, 'GET', '/v1');
  assert.equal(refused.status, 429);
  assert.ok(Number(refused.headers.get('retry-after')) > 0);
  assert.equal((await h.call(two, 'GET', '/v1')).status, 200);
  assert.ok(h.app.logs.some((line) => line.includes('api_key_limited')));
  h.app.clock.now += 60 * 60 * 1000 + 1;
  assert.equal((await h.call(one, 'GET', '/v1')).status, 200);
});

test('listes d\'envies : une réservation n\'est jamais transmise au bénéficiaire (réponses identiques avec ou sans)', async (t) => {
  const h = await household(t);
  const listId = uuid();
  const velo = uuid();
  await h.ops('hugo', [
    { type: 'list.create', listId, name: 'Noël de Zoé', listType: 'wishes', forUserId: h.people.zoe.id },
    { type: 'item.create', listId, itemId: velo, name: 'Vélo' },
  ]);
  const share = await h.people.hugo.client.request('PUT', `/api/lists/${listId}/members`, { userIds: [h.people.zoe.id, h.people.lea.id], access: { [h.people.zoe.id]: 'modification', [h.people.lea.id]: 'lecture' } });
  assert.equal(share.status, 200, share.text);
  const { token } = await h.keyOf('zoe');
  const outputs = async () => JSON.stringify([
    (await h.tool(token, 'list_lists')).body,
    (await h.tool(token, 'read_list', { list_id: listId, include_checked: true })).body,
    (await h.call(token, 'GET', '/v1/stats')).body,
  ]);
  const before = await outputs();
  assert.equal((await h.people.lea.client.post(`/api/items/${velo}/reservation`, {})).status, 200);
  assert.equal(await outputs(), before);
  assert.equal(/reserv|réserv|Léa/i.test(before), false);
});

test('Administration : toutes les clés (jamais la clé, ni le nom d\'une liste) ; révoquer celle d\'un compte ; réservé à l\'Admin', async (t) => {
  const h = await household(t);
  const ids = await leaData(h);
  const lea = await h.keyOf('lea', { name: 'Script', all: false, lists: [ids.courses] });
  await h.keyOf('hugo', { name: 'Tableau' });
  assert.equal((await h.people.lea.client.get('/api/admin/cles-api')).status, 403);
  const view = (await h.admin.get('/api/admin/cles-api')).body;
  assert.equal(view.enabled, true);
  assert.deepEqual(view.keys.map((key) => [key.user.displayName, key.name]), [['Hugo', 'Tableau'], ['Léa', 'Script']]);
  const script = view.keys.find((key) => key.name === 'Script');
  assert.deepEqual(Object.keys(script).sort(), ['access', 'all', 'createdAt', 'expired', 'expiresAt', 'id', 'lastUsedAt', 'listCount', 'name', 'projectCount', 'user']);
  assert.equal(script.listCount, 1);
  assert.ok(!JSON.stringify(view).includes('Courses'));
  assert.ok(!JSON.stringify(view).includes(lea.token));
  assert.equal((await h.admin.del(`/api/admin/cles-api/${script.id}`)).status, 200);
  assert.equal((await h.tool(lea.token, 'list_lists')).status, 401);
  assert.equal((await h.admin.del('/api/admin/cles-api/9999')).status, 404);
  assert.ok(h.app.logs.some((line) => line.includes('admin_api_key_revoked')));
});

test('écrans et textes : Mon compte, page « Clés d\'API », Administration ; mêmes noms en français et en anglais ; fichiers gardés hors ligne', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort());
  const account = read('public/js/screens/account.js');
  assert.match(account, /user\.apiUrl && allowedNow\(\)\.api/);
  const screen = read('public/js/screens/api-keys.js');
  assert.match(screen, /'Authorization'|navigate\('helpSection', \{ section: 'api' \}\)/);
  assert.doesNotMatch(screen, /innerHTML|\.focus\(/);
  assert.doesNotMatch(read('public/js/screens/admin-api-keys.js'), /innerHTML|\.focus\(|token/);
  const sw = read('public/sw.js');
  for (const file of ['/js/screens/api-keys.js', '/js/screens/admin-api-keys.js', '/js/i18n/fr/cles.js', '/js/i18n/en/cles.js', '/js/help-fr/api.js', '/js/help-en/api.js']) {
    assert.ok(sw.includes(`'${file}'`), file);
  }
  assert.match(read('public/js/router.js'), /name: 'apiKeys', path: '\/reglages\/cles-api'/);
});

test('migration 77 : tables des clés vides, interrupteur absent (désactivé) ; case « Clés d\'API » à 1 pour la famille, 0 pour un invité existant ; 0 ou 1 seulement', (t) => {
  assert.equal(MIGRATIONS.length, 77);
  const file = path.join(tempDir(t), 'old.db');
  const old = databaseAt(file, 76);
  old.prepare("INSERT INTO users (username, display_name, password_hash, role, guest) VALUES ('a', 'A', 'x', 'admin', 0), ('b', 'B', 'y', 'user', 0), ('c', 'C', 'z', 'user', 1)").run();
  old.close();
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  migrate(db);
  t.after(() => db.close());
  assert.equal(schemaVersion(db), 77);
  assert.deepEqual(db.prepare('SELECT api_allowed FROM users ORDER BY id').pluck().all(), [1, 1, 0]);
  for (const table of ['api_settings', 'api_keys', 'api_key_lists', 'api_key_projects']) assert.equal(db.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get(), 0, table);
  assert.throws(() => db.prepare('UPDATE users SET api_allowed = 2').run(), /CHECK/);
  assert.throws(() => db.prepare("INSERT INTO api_keys (user_id, name, token_hash, access, all_scope, created_at) VALUES (1, 'K', 'court', 'read', 1, 'x')").run(), /CHECK/);
  assert.throws(() => db.prepare("INSERT INTO api_keys (user_id, name, token_hash, access, all_scope, created_at) VALUES (1, 'K', ?, 'admin', 1, 'x')").run('a'.repeat(64)), /CHECK/);
});
