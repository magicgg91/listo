// Cartes qui se répètent (migration 75 ; décisions du 21 décembre 2026,
// carte « Projets : cartes qui se répètent ») : une carte avec une échéance
// peut se répéter (« Tous les N jours, semaines, mois ou ans », la règle des
// tâches, public/js/repeat.js). Faite, elle revient à la date suivante, pas
// faite, dans la même colonne, les cases de sa description décochées. La
// même règle sur le serveur et sur le téléphone (hors ligne).
//
// L'horloge des tests est le vendredi 16 octobre 2026.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { cleanCardDue } from '../public/js/projects.js';
import { uncheckAllTasks, taskCount } from '../public/js/note-format.js';
import { emptyProjects, loadProjects, applyProjectOp } from '../public/js/project-store.js';

const uuid = () => crypto.randomUUID();

async function household(t) {
  const app = await startTestApp(t);
  await setupAdmin(app);
  const people = {};
  for (const [key, name] of [['lea', 'Léa'], ['hugo', 'Hugo'], ['marc', 'Marc']]) {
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
  const projectId = uuid();
  assert.equal((await one('lea', { type: 'project.create', projectId, name: 'Maison' })).status, 200);
  const share = await people.lea.client.request('PUT', `/api/projects/${projectId}/members`, {
    userIds: [people.hugo.id, people.marc.id],
    access: { [people.hugo.id]: 'contribution', [people.marc.id]: 'lecture' },
  });
  assert.equal(share.status, 200, share.text);
  const col = app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(projectId);
  const cardId = uuid();
  assert.equal((await one('lea', { type: 'card.create', projectId, cardId, columnId: col, title: 'Changer le filtre de la VMC' })).status, 200);
  assert.equal((await one('lea', { type: 'card.describe', projectId, cardId, baseVersion: 1, description: 'Modèle F7\n- [x] Acheter le filtre\n- [ ] Le poser' })).status, 200);
  const row = () => app.db.prepare('SELECT * FROM cards WHERE id = ?').get(cardId);
  const synced = async (who) => (await people[who].client.get('/api/sync')).body.cards.find((c) => c.id === cardId);
  const history = async () => (await people.lea.client.get(`/api/projects/${projectId}/cards/${cardId}/history`)).body.lines;
  return { app, people, ops, one, projectId, col, cardId, row, synced, history };
}

test('règle partagée : la répétition de l\'échéance est vérifiée ; absente, elle ne change pas', () => {
  assert.deepEqual(cleanCardDue({ date: '2026-10-20', repeat: '6month:20' }), { date: '2026-10-20', time: null, reminders: [], repeat: '6month:20' });
  assert.deepEqual(cleanCardDue({ date: '2026-10-20', repeat: null }), { date: '2026-10-20', time: null, reminders: [], repeat: null });
  assert.equal('repeat' in cleanCardDue({ date: '2026-10-20' }), false);
  assert.deepEqual(cleanCardDue({ date: '2026-10-20', repeat: 'tous les mois' }), { error: 'ops.repetitionInvalide' });
  assert.deepEqual(cleanCardDue({ date: '2026-10-20', repeat: 12 }), { error: 'ops.repetitionInvalide' });
  // Toutes les cases décochées, rien d'autre ne change
  const text = 'Modèle F7\n- [x] Acheter le filtre\n- [ ] Le poser\n- [X] Noter la date';
  assert.equal(uncheckAllTasks(text), 'Modèle F7\n- [ ] Acheter le filtre\n- [ ] Le poser\n- [ ] Noter la date');
  assert.deepEqual(taskCount(uncheckAllTasks(text)), { done: 0, total: 3 });
  assert.equal(uncheckAllTasks('Sans case'), 'Sans case');
  assert.equal(uncheckAllTasks(null), '');
});

test('échéance qui se répète : enregistrée, synchronisée, gardée quand on change la date seule, effacée avec l\'échéance ; historique', async (t) => {
  const h = await household(t);
  assert.equal((await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-20', repeat: '6month:20' } })).status, 200);
  assert.equal(h.row().repeat, '6month:20');
  assert.equal((await h.synced('marc')).repeat, '6month:20', 'lu aussi en lecture seule');
  assert.deepEqual((await h.history())[0].params, { date: '2026-10-20', time: null, repeat: '6month:20' });
  // repeat absent : inchangée
  assert.equal((await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-21', time: '09:00' } })).status, 200);
  assert.equal(h.row().repeat, '6month:20');
  // Changer la répétition seule : une modification (historique)
  assert.equal((await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-21', time: '09:00', repeat: 'year' } })).status, 200);
  assert.equal(h.row().repeat, 'year');
  assert.equal((await h.history())[0].params.repeat, 'year');
  // Refus : règle invalide ; Lecture seule
  assert.equal((await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-21', repeat: 'parfois' } })).status, 400);
  assert.equal((await h.one('marc', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-21', repeat: null } })).status, 403);
  assert.equal(h.row().repeat, 'year');
  // Sans échéance, pas de répétition
  assert.equal((await h.one('lea', { type: 'card.update', cardId: h.cardId, due: null })).status, 200);
  assert.equal(h.row().repeat, null);
  assert.equal((await h.synced('lea')).repeat, null);
});

test('faite, une carte qui se répète revient à la date suivante, pas faite, même colonne, cases décochées ; la date du téléphone est vérifiée', async (t) => {
  const h = await household(t);
  await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-20', repeat: '6month:20' } });
  const version = h.row().description_version;
  const result = await h.one('lea', { type: 'card.done', cardId: h.cardId, done: true, nextDue: '2027-04-20' });
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.equal(result.repeated, '2027-04-20');
  const row = h.row();
  assert.equal(row.due_date, '2027-04-20');
  assert.equal(row.due_done, 0);
  assert.equal(row.due_done_at, null);
  assert.equal(row.column_id, h.col);
  assert.equal(row.description, 'Modèle F7\n- [ ] Acheter le filtre\n- [ ] Le poser');
  assert.equal(row.description_version, version + 1);
  assert.equal(row.repeat, '6month:20');
  const lines = await h.history();
  assert.equal(lines[0].type, 'done');
  assert.deepEqual(lines[0].params, { next: '2027-04-20' });
  // Date proposée qui ne tombe pas sur la règle : le serveur la calcule
  await h.one('lea', { type: 'card.done', cardId: h.cardId, done: true, nextDue: '2027-05-03' });
  assert.equal(h.row().due_date, '2027-10-20');
  // Sans date proposée (assistant IA, ancienne version) : calculée aussi
  await h.one('lea', { type: 'card.done', cardId: h.cardId, done: true });
  assert.equal(h.row().due_date, '2028-04-20');
  assert.equal((await h.one('lea', { type: 'card.done', cardId: h.cardId, done: true, nextDue: 'demain' })).status, 400);
  // Une carte qui ne se répète plus se coche comme avant
  await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2028-04-20', repeat: null } });
  await h.one('lea', { type: 'card.done', cardId: h.cardId, done: true });
  assert.equal(h.row().due_done, 1);
  assert.equal(h.row().due_date, '2028-04-20');
});

test('faite en retard, la carte ne revient jamais déjà en retard', async (t) => {
  const h = await household(t);
  // Chaque semaine, le lundi 5 octobre : faite le vendredi 16 octobre
  await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-05', repeat: 'week:1' } });
  await h.one('lea', { type: 'card.done', cardId: h.cardId, done: true });
  assert.equal(h.row().due_date, '2026-10-19');
});

test('Contributeur : fait revenir une carte qui lui est attribuée ; copie locale (hors ligne) : même résultat que le serveur', async (t) => {
  const h = await household(t);
  await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-20', repeat: 'month:20' } });
  assert.equal((await h.one('hugo', { type: 'card.done', cardId: h.cardId, done: true })).status, 403);
  await h.one('lea', { type: 'card.assign', cardId: h.cardId, userIds: [h.people.hugo.id] });
  // Le téléphone de Hugo, hors ligne : la même règle
  const state = emptyProjects();
  loadProjects(state, (await h.people.hugo.client.get('/api/sync')).body, { full: true });
  const before = state.cards.get(h.cardId);
  assert.equal(before.repeat, 'month:20');
  const op = { type: 'card.done', cardId: h.cardId, done: true, nextDue: '2026-11-20' };
  applyProjectOp(state, op, { user: { id: h.people.hugo.id, displayName: 'Hugo' }, now: '2026-10-16T12:00:00.000Z' });
  const local = state.cards.get(h.cardId);
  assert.equal(local.dueDate, '2026-11-20');
  assert.equal(local.done, false);
  assert.equal(local.description, 'Modèle F7\n- [ ] Acheter le filtre\n- [ ] Le poser');
  assert.equal(local.descriptionVersion, before.descriptionVersion + 1);
  assert.equal((await h.one('hugo', op)).status, 200);
  const server = await h.synced('hugo');
  assert.equal(server.dueDate, local.dueDate);
  assert.equal(server.done, false);
  assert.equal(server.description, local.description);
  assert.equal(server.descriptionVersion, local.descriptionVersion);
  // Échéance retirée sur le téléphone : la répétition aussi
  applyProjectOp(state, { type: 'card.update', cardId: h.cardId, due: null }, { user: { id: h.people.hugo.id }, now: '2026-10-16T12:00:00.000Z' });
  assert.equal(state.cards.get(h.cardId).repeat, null);
});

test('carte dupliquée : la répétition est copiée', async (t) => {
  const h = await household(t);
  await h.one('lea', { type: 'card.update', cardId: h.cardId, due: { date: '2026-10-20', repeat: '2week:2' } });
  const copyId = uuid();
  assert.equal((await h.one('lea', { type: 'card.duplicate', projectId: h.projectId, cardId: h.cardId, newCardId: copyId })).status, 200);
  assert.equal(h.app.db.prepare('SELECT repeat FROM cards WHERE id = ?').pluck().get(copyId), '2week:2');
});
