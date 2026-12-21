// Relations entre cartes (migration 74, 21 décembre 2026, décisions du
// propriétaire) : « Bloque / Bloquée par », « Sous-carte / Carte
// parente », « Liée à », entre cartes du même projet. Règles partagées
// (téléphone et serveur), droits (qui peut modifier la carte), carte d'un
// autre projet ou invisible (404), synchronisation des deux côtés,
// historique, corbeille, effacement, notification « n'est plus bloquée »,
// copie locale (hors ligne).
//
// Foyer : Léa (propriétaire), Zoé (« Peut modifier »), Hugo (Contributeur),
// Marc (« Lecture seule »), Paul (n'a rien), Gabriel (Admin, n'a rien).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { openDatabase } from '../server/db.js';
import { GROUP_MS, NOTE_QUIET_MS } from '../server/notify.js';
import {
  relationRow, relationSeenFrom, relationProblem, blockedBy, subcardsDone, liveRelations,
  RELATION_TYPES, RELATIONS_PER_CARD_MAX, CARD_EVENT_TYPES,
} from '../public/js/projects.js';
import { emptyProjects, loadProjects, applyProjectOp, projectRelationRows } from '../public/js/project-store.js';

const uuid = () => crypto.randomUUID();
const PEOPLE = [['lea', 'Léa'], ['zoe', 'Zoé'], ['hugo', 'Hugo'], ['marc', 'Marc'], ['paul', 'Paul']];

async function household(t) {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1 } };
  for (const [key, name] of PEOPLE) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}` });
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id };
  }
  app.db.prepare('UPDATE users SET projects_enabled = 1').run();
  const ops = async (who, list) => {
    const res = await people[who].client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
    assert.equal(res.status, 200, res.text);
    return res.body.results;
  };
  const one = async (who, op) => (await ops(who, [op]))[0];
  const sync = async (who) => (await people[who].client.get('/api/sync')).body;
  const share = (projectId, access) => people.lea.client.request('PUT', `/api/projects/${projectId}/members`, {
    userIds: Object.keys(access).map((k) => people[k].id),
    access: Object.fromEntries(Object.entries(access).map(([k, v]) => [people[k].id, v])),
  });
  async function project(name = 'Bricolab Articles') {
    const projectId = uuid();
    assert.equal((await one('lea', { type: 'project.create', projectId, name })).status, 200);
    assert.equal((await share(projectId, { zoe: 'modification', hugo: 'contribution', marc: 'lecture' })).status, 200);
    const col = app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(projectId);
    return { projectId, col };
  }
  async function card(p, who = 'lea', title = 'Article 2FAuth', { due = null } = {}) {
    const cardId = uuid();
    assert.equal((await one(who, { type: 'card.create', projectId: p.projectId, cardId, columnId: p.col, title })).status, 200);
    if (due) assert.equal((await one('lea', { type: 'card.update', cardId, due })).status, 200);
    return cardId;
  }
  const relate = (who, cardId, otherCardId, relation, relationId = uuid()) => one(who, { type: 'relation.create', cardId, relationId, otherCardId, relation });
  const plain = (value) => (typeof value === 'string' ? value.replace(/\u00a0/g, ' ') : value);
  const inbox = async (who) => (await people[who].client.get('/api/inbox')).body.rows
    .filter((row) => row.category !== 'sharing')
    .map((row) => ({ ...row, text: plain(row.text), sub: plain(row.sub) }));
  const tick = async (ms = GROUP_MS) => {
    app.clock.now += ms;
    await app.ctx.notify.flushDue();
  };
  const cardOf = async (who, cardId) => (await sync(who)).cards.find((c) => c.id === cardId);
  return { app, people, ops, one, sync, share, project, card, relate, inbox, tick, cardOf };
}

// --- Règles partagées ---

test('règles : types vus des deux côtés, une seule relation entre deux cartes, une seule carte parente, pas de boucle, 50 au plus', () => {
  assert.deepEqual(RELATION_TYPES, ['blockedBy', 'blocks', 'subcard', 'parent', 'related']);
  for (const type of RELATION_TYPES) {
    const row = relationRow(type, 'a', 'b');
    assert.equal(relationSeenFrom(row, 'a').type, type, type);
    assert.equal(relationSeenFrom(row, 'a').otherId, 'b');
  }
  assert.equal(relationSeenFrom(relationRow('blocks', 'a', 'b'), 'b').type, 'blockedBy');
  assert.equal(relationSeenFrom(relationRow('subcard', 'a', 'b'), 'b').type, 'parent');
  assert.equal(relationSeenFrom(relationRow('related', 'a', 'b'), 'b').type, 'related');
  assert.equal(relationSeenFrom(relationRow('related', 'a', 'b'), 'c'), null);
  assert.equal(relationRow('duplicate', 'a', 'b'), null);
  assert.ok(CARD_EVENT_TYPES.includes('relate') && CARD_EVENT_TYPES.includes('unrelate'));

  const rows = [{ id: '1', from: 'a', to: 'b', kind: 'blocks' }, { id: '2', from: 'p', to: 'c', kind: 'parent' }];
  assert.equal(relationProblem(rows, { from: 'a', to: 'a', kind: 'related' }), 'ops.relationMemeCarte');
  assert.equal(relationProblem(rows, { from: 'b', to: 'a', kind: 'related' }), 'ops.relationExisteDeja', 'quel que soit le sens');
  assert.equal(relationProblem(rows, { from: 'b', to: 'a', kind: 'related' }, { exceptId: '1' }), null, 'changer le type');
  assert.equal(relationProblem(rows, { from: 'q', to: 'c', kind: 'parent' }), 'ops.carteDejaParente');
  assert.equal(relationProblem(rows, { from: 'b', to: 'x', kind: 'blocks' }), null);
  assert.equal(relationProblem([...rows, { id: '3', from: 'b', to: 'x', kind: 'blocks' }], { from: 'x', to: 'a', kind: 'blocks' }), 'ops.relationBoucle');
  assert.equal(relationProblem([...rows, { id: '3', from: 'b', to: 'x', kind: 'blocks' }], { from: 'x', to: 'a', kind: 'related' }), null, '« Liée à » n\'a pas de sens');
  assert.equal(relationProblem(rows, { from: 'c', to: 'p', kind: 'parent' }), 'ops.relationExisteDeja');
  // Carte parente dans les cartes supprimées : elle ne compte plus (cachée)
  assert.equal(relationProblem(rows, { from: 'q', to: 'c', kind: 'parent' }, { isLive: (id) => id !== 'p' }), null);
  const many = Array.from({ length: RELATIONS_PER_CARD_MAX }, (_, i) => ({ id: `m${i}`, from: 'hub', to: `c${i}`, kind: 'related' }));
  assert.equal(relationProblem(many, { from: 'hub', to: 'new', kind: 'related' }), 'ops.relationsLimite');
});

test('règles : « Bloquée » tant qu\'une carte qui la bloque n\'est pas faite ; sous-cartes faites ; rien sans « Échéances » ; carte supprimée cachée', () => {
  const project = { deadlinesEnabled: true };
  const cards = new Map([
    ['a', { id: 'a', dueDate: '2026-12-24', done: false, relations: [{ id: 'r1', type: 'blocks', cardId: 'b' }, { id: 'r2', type: 'subcard', cardId: 'c' }, { id: 'r3', type: 'subcard', cardId: 'd' }] }],
    ['b', { id: 'b', dueDate: null, done: false, relations: [{ id: 'r1', type: 'blockedBy', cardId: 'a' }] }],
    ['c', { id: 'c', dueDate: '2026-12-24', done: true, relations: [{ id: 'r2', type: 'parent', cardId: 'a' }] }],
    ['d', { id: 'd', dueDate: '2026-12-24', done: false, deletedAt: '2026-12-20T10:00:00.000Z', relations: [{ id: 'r3', type: 'parent', cardId: 'a' }] }],
  ]);
  const cardOf = (id) => cards.get(id);
  assert.deepEqual(blockedBy(cards.get('b'), cardOf, project).map((r) => r.cardId), ['a']);
  assert.deepEqual(subcardsDone(cards.get('a'), cardOf, project), { done: 1, total: 1 }, 'la sous-carte supprimée ne compte pas');
  assert.equal(liveRelations(cards.get('a'), cardOf).length, 2);
  assert.deepEqual(blockedBy(cards.get('b'), cardOf, { deadlinesEnabled: false }), []);
  assert.equal(subcardsDone(cards.get('a'), cardOf, { deadlinesEnabled: false }), null);
  cards.set('a', { ...cards.get('a'), done: true });
  assert.deepEqual(blockedBy(cards.get('b'), cardOf, project), [], 'la carte qui bloquait est faite');
  // Une carte faite n'est plus « Bloquée », même si une autre la bloque encore
  cards.set('a', { ...cards.get('a'), done: false });
  cards.set('b', { ...cards.get('b'), dueDate: '2026-12-25', done: true });
  assert.deepEqual(blockedBy(cards.get('b'), cardOf, project), []);
});

// --- Migration 74 ---

test('migration 74 : table card_relations (une relation par paire de cartes, pas avec elle-même, effacée avec une carte) ; historique accepte relate et unrelate', (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  db.prepare("INSERT INTO users (id, username, display_name, password_hash, role) VALUES (1, 'lea', 'Léa', 'x', 'user')").run();
  db.prepare("INSERT INTO projects (id, owner_id, name, created_at, updated_at, changed_at) VALUES ('p', 1, 'P', 'a', 'a', 'a')").run();
  db.prepare("INSERT INTO project_columns (id, project_id, name, name_key, color, position, created_at, updated_at) VALUES ('col', 'p', 'C', 'c', 'gris', 1, 'a', 'a')").run();
  for (const id of ['a', 'b', 'c']) db.prepare("INSERT INTO cards (id, project_id, column_id, position, title, created_at, updated_at) VALUES (?, 'p', 'col', 1, 'T', 'a', 'a')").run(id);
  const insert = db.prepare("INSERT INTO card_relations (id, project_id, from_card, to_card, kind, created_at, updated_at) VALUES (?, 'p', ?, ?, ?, 'a', 'a')");
  insert.run('r1', 'a', 'b', 'blocks');
  assert.throws(() => insert.run('r2', 'b', 'a', 'related'), /UNIQUE/);
  assert.throws(() => insert.run('r3', 'a', 'a', 'related'), /CHECK/);
  assert.throws(() => insert.run('r4', 'a', 'c', 'duplicate'), /CHECK/);
  insert.run('r5', 'c', 'a', 'parent');
  for (const type of ['relate', 'unrelate']) db.prepare("INSERT INTO card_events (project_id, card_id, type, created_at) VALUES ('p', 'a', ?, 'a')").run(type);
  assert.throws(() => db.prepare("INSERT INTO card_events (project_id, card_id, type, created_at) VALUES ('p', 'a', 'other', 'a')").run(), /CHECK/);
  db.prepare("DELETE FROM cards WHERE id = 'a'").run();
  assert.equal(db.prepare('SELECT COUNT(*) FROM card_relations').pluck().get(), 0);
});

// --- Opérations ---

test('relier deux cartes : visible des deux côtés, historique sur chacune (jamais le titre), rejouée sans doublon, déjà reliées refusé', async (t) => {
  const h = await household(t);
  const p = await h.project();
  const a = await h.card(p, 'lea', 'Commander les vis');
  const b = await h.card(p, 'lea', 'Monter l\'étagère');
  const relationId = uuid();
  assert.equal((await h.relate('zoe', b, a, 'blockedBy', relationId)).status, 200);
  assert.equal((await h.relate('zoe', b, a, 'blockedBy', relationId)).status, 200, 'rejouée');
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_relations').pluck().get(), 1);
  assert.deepEqual(h.app.db.prepare('SELECT from_card, to_card, kind, project_id FROM card_relations').get(), { from_card: a, to_card: b, kind: 'blocks', project_id: p.projectId });
  for (const who of ['lea', 'zoe', 'hugo', 'marc']) {
    const data = await h.sync(who);
    assert.deepEqual(data.cards.find((c) => c.id === a).relations, [{ id: relationId, type: 'blocks', cardId: b }], who);
    assert.deepEqual(data.cards.find((c) => c.id === b).relations, [{ id: relationId, type: 'blockedBy', cardId: a }], who);
  }
  // Déjà reliées (autre identifiant, autre sens) : refus
  const refused = await h.relate('lea', a, b, 'related');
  assert.equal(refused.status, 409);
  assert.match(refused.error, /déjà reliées/);
  // Historique : une ligne sur chacune, le type vu depuis elle, l'autre carte par son identifiant
  const history = async (cardId) => (await h.people.lea.client.get(`/api/projects/${p.projectId}/cards/${cardId}/history`)).body.lines;
  assert.deepEqual((await history(a))[0].params, { relation: 'blocks', card: b });
  assert.deepEqual((await history(b))[0].params, { relation: 'blockedBy', card: a });
  assert.equal((await history(b))[0].type, 'relate');
  assert.ok(!h.app.db.prepare('SELECT params FROM card_events').pluck().all().join('').includes('étagère'));
  // Changer le type, puis retirer (rejouable) : aucune carte supprimée
  assert.equal((await h.one('lea', { type: 'relation.update', cardId: a, relationId, relation: 'subcard' })).status, 200);
  assert.deepEqual((await h.cardOf('hugo', b)).relations, [{ id: relationId, type: 'parent', cardId: a }]);
  assert.equal((await h.one('lea', { type: 'relation.delete', cardId: b, relationId })).status, 200);
  assert.equal((await h.one('lea', { type: 'relation.delete', cardId: b, relationId })).status, 200, 'déjà retirée');
  assert.deepEqual((await h.cardOf('hugo', a)).relations, []);
  assert.deepEqual((await h.cardOf('hugo', b)).relations, []);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM cards WHERE deleted_at IS NULL').pluck().get(), 2);
  assert.equal((await history(a))[0].type, 'unrelate');
});

test('droits : qui peut modifier la carte ; Contributeur sur ses cartes ; Lecture seule refusée ; non-membre et Admin : 404 ; carte d\'un autre projet ou supprimée : 404 ; type inconnu, boucle, deuxième parente refusés', async (t) => {
  const h = await household(t);
  const p = await h.project();
  const leas = await h.card(p, 'lea', 'Carte de Léa');
  const other = await h.card(p, 'lea', 'Autre carte');
  const hugos = await h.card(p, 'hugo', 'Carte de Hugo');
  assert.equal((await h.relate('hugo', hugos, leas, 'related')).status, 200, 'depuis sa carte');
  const denied = await h.relate('hugo', leas, other, 'related');
  assert.equal(denied.status, 403);
  assert.equal((await h.relate('marc', leas, other, 'related')).status, 403);
  for (const who of ['paul', 'gabriel']) assert.equal((await h.relate(who, leas, other, 'related')).status, 404, who);
  // Retirer : même règle (Hugo ne peut pas depuis la carte de Léa)
  const relationId = h.app.db.prepare('SELECT id FROM card_relations').pluck().get();
  assert.equal((await h.one('hugo', { type: 'relation.delete', cardId: leas, relationId })).status, 403);
  assert.equal((await h.one('marc', { type: 'relation.delete', cardId: hugos, relationId })).status, 403);
  assert.equal((await h.one('lea', { type: 'relation.delete', cardId: other, relationId })).status, 404, 'pas une relation de cette carte');
  // Une carte d'un autre projet (même à Léa) : 404, rien d'écrit
  const q = await h.project('Autre projet');
  const elsewhere = await h.card(q, 'lea');
  assert.equal((await h.relate('lea', leas, elsewhere, 'related')).status, 404);
  assert.equal((await h.relate('lea', leas, uuid(), 'related')).status, 404);
  // Type inconnu, elle-même
  assert.equal((await h.relate('lea', leas, other, 'duplicate')).status, 400);
  assert.equal((await h.relate('lea', leas, leas, 'related')).status, 400);
  // Boucle et deuxième parente
  const c = await h.card(p, 'lea', 'C');
  assert.equal((await h.relate('lea', leas, other, 'blocks')).status, 200);
  assert.equal((await h.relate('lea', other, c, 'blocks')).status, 200);
  const loop = await h.relate('lea', c, leas, 'blocks');
  assert.equal(loop.status, 400);
  assert.match(loop.error, /boucle/);
  const d = await h.card(p, 'lea', 'D');
  const e = await h.card(p, 'lea', 'E');
  assert.equal((await h.relate('lea', leas, d, 'subcard')).status, 200);
  assert.match((await h.relate('lea', e, d, 'subcard')).error, /déjà une carte parente/);
  assert.match((await h.relate('lea', d, e, 'parent')).error, /déjà une carte parente/, 'vue depuis la sous-carte');
  // Carte supprimée : on ne la relie pas
  assert.equal((await h.one('lea', { type: 'card.delete', cardId: hugos })).status, 200);
  assert.equal((await h.relate('lea', other, hugos, 'related')).status, 404);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_relations').pluck().get(), 4);
});

test('corbeille : la relation reste (cachée par le téléphone) et revient avec la carte ; effacée pour de bon, l\'autre carte change à la synchronisation suivante', async (t) => {
  const h = await household(t);
  const p = await h.project();
  const a = await h.card(p);
  const b = await h.card(p);
  assert.equal((await h.relate('lea', a, b, 'related')).status, 200);
  assert.equal((await h.one('lea', { type: 'card.delete', cardId: b })).status, 200);
  assert.equal((await h.cardOf('zoe', a)).relations.length, 1);
  assert.equal((await h.one('lea', { type: 'card.restore', cardId: b })).status, 200);
  assert.equal((await h.cardOf('zoe', b)).relations.length, 1);
  assert.equal((await h.one('lea', { type: 'card.delete', cardId: b })).status, 200);
  const since = (await h.sync('zoe')).serverTime;
  h.app.clock.now += 1000;
  const res = await h.people.lea.client.post(`/api/projects/${p.projectId}/cards/purge`, { cardIds: [b] });
  assert.equal(res.status, 200);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_relations').pluck().get(), 0);
  const delta = (await h.people.zoe.client.get(`/api/sync?since=${encodeURIComponent(since)}`)).body;
  assert.deepEqual(delta.cards.find((c) => c.id === a)?.relations, []);
});

test('« n\'est plus bloquée » : quand la dernière carte qui la bloque est cochée « Fait », à ceux qui suivent la carte bloquée (pas à l\'auteur) ; rien tant qu\'une autre la bloque', async (t) => {
  const h = await household(t);
  const p = await h.project();
  const due = { date: '2026-12-24' };
  const blocked = await h.card(p, 'hugo', 'Monter l\'étagère', { due });
  const first = await h.card(p, 'lea', 'Commander les vis', { due });
  const second = await h.card(p, 'lea', 'Acheter les chevilles', { due });
  assert.equal((await h.relate('lea', blocked, first, 'blockedBy')).status, 200);
  assert.equal((await h.relate('lea', blocked, second, 'blockedBy')).status, 200);
  await h.tick(NOTE_QUIET_MS);
  for (const who of ['lea', 'zoe', 'hugo', 'marc']) {
    await h.people[who].client.request('DELETE', '/api/inbox');
    await h.one(who, { type: 'project.seen', projectId: p.projectId, upTo: 1e9 });
  }
  assert.equal((await h.one('zoe', { type: 'card.done', cardId: first, done: true })).status, 200);
  await h.tick(NOTE_QUIET_MS);
  assert.ok(!(await h.inbox('hugo')).some((r) => /bloquée/.test(r.text)), 'encore bloquée par la seconde');
  await h.people.hugo.client.request('DELETE', '/api/inbox');
  assert.equal((await h.one('zoe', { type: 'card.done', cardId: second, done: true })).status, 200);
  await h.tick(NOTE_QUIET_MS);
  const rows = await h.inbox('hugo');
  assert.deepEqual(rows.filter((r) => /bloquée/.test(r.text)).map((r) => [r.text, r.targetType]), [['« Monter l\'étagère » n\'est plus bloquée', 'card']]);
  assert.ok(!(await h.inbox('zoe')).some((r) => /bloquée/.test(r.text)), 'jamais à l\'auteur');
  assert.ok(!h.app.db.prepare('SELECT params FROM inbox').pluck().all().join('').includes('étagère'));
});

// --- Copie locale (hors ligne) ---

test('copie locale : relier, changer, retirer sur les deux cartes, mêmes refus que le serveur', () => {
  const state = emptyProjects();
  const user = { id: 2, displayName: 'Léa' };
  const project = { id: 'p', role: 'owner', deadlinesEnabled: true, columns: [{ id: 'col', name: 'À faire', position: 1 }], labels: [], members: [], cardIds: [] };
  loadProjects(state, { projectIds: ['p'], projects: [project], cards: [] }, { full: true });
  const now = '2026-12-21T10:00:00.000Z';
  const apply = (op) => applyProjectOp(state, { projectId: 'p', ...op }, { user, now });
  apply({ type: 'card.create', cardId: 'a', columnId: 'col', title: 'A' });
  apply({ type: 'card.create', cardId: 'b', columnId: 'col', title: 'B' });
  assert.deepEqual(state.cards.get('a').relations, []);
  apply({ type: 'relation.create', cardId: 'a', relationId: 'r1', otherCardId: 'b', relation: 'subcard' });
  assert.deepEqual(state.cards.get('a').relations, [{ id: 'r1', type: 'subcard', cardId: 'b' }]);
  assert.deepEqual(state.cards.get('b').relations, [{ id: 'r1', type: 'parent', cardId: 'a' }]);
  assert.deepEqual(projectRelationRows(state, 'p'), [{ id: 'r1', from: 'a', to: 'b', kind: 'parent' }]);
  apply({ type: 'relation.create', cardId: 'b', relationId: 'r2', otherCardId: 'a', relation: 'related' });
  assert.equal(state.cards.get('a').relations.length, 1, 'déjà reliées');
  apply({ type: 'relation.update', cardId: 'b', relationId: 'r1', relation: 'blocks' });
  assert.deepEqual(state.cards.get('a').relations, [{ id: 'r1', type: 'blockedBy', cardId: 'b' }]);
  apply({ type: 'relation.delete', cardId: 'a', relationId: 'r1' });
  assert.deepEqual([state.cards.get('a').relations, state.cards.get('b').relations], [[], []]);
  // Lecture seule : rien
  state.projects.set('p', { ...state.projects.get('p'), role: 'reader' });
  apply({ type: 'relation.create', cardId: 'a', relationId: 'r3', otherCardId: 'b', relation: 'related' });
  assert.deepEqual(state.cards.get('a').relations, []);
});

test('kit 16.98 : les règles des relations sont lues par le navigateur (aucun commentaire laissé ouvert), les mêmes dans les deux feuilles', () => {
  const rules = (file) => {
    const css = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    // Chaque « /* » a son « */ » avant le suivant
    const opens = [...css.matchAll(/\/\*/g)].map((m) => m.index);
    const closes = [...css.matchAll(/\*\//g)].map((m) => m.index);
    assert.equal(opens.length, closes.length, `${file} : commentaire laissé ouvert`);
    opens.forEach((at, i) => assert.ok(closes[i] > at && (i + 1 === opens.length || closes[i] < opens[i + 1]), `${file} : commentaire laissé ouvert`));
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
    return ['.kblocked {', '.krel__row {', '.krel__open {', '.krel__plus {', '.krel__newrow {'].map((rule) => code.includes(rule));
  };
  for (const file of ['public/css/listo.css', 'design/listo.css']) assert.deepEqual(rules(file), [true, true, true, true, true], file);
});
