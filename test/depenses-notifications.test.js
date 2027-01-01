// Dépenses à partager, partie 8 : Nouveautés et notifications (carte
// « Dépenses 8/10 »). Une nouvelle dépense ou un remboursement dans un
// groupe partagé : le point des nouveautés et une ligne de la page
// Notifications (jamais à l'auteur, jamais un nom de groupe ni un montant
// gardés), le partage d'un groupe, et les deux sourdines par groupe.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';

const uuid = () => crypto.randomUUID();
const pass = (name) => `MotDePasse-${name}`;
const QUIET = 16 * 60 * 1000;

async function ok(client, op) {
  const res = await client.post('/api/ops', { ops: [{ id: uuid(), ...op }] });
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.results[0].status, 200, `${op.type} : ${res.body.results[0].error}`);
  return res.body.results[0];
}
const rows = async (client) => (await client.get('/api/inbox')).body.rows;
const mine = async (client, id) => (await client.get('/api/sync')).body.expenseMine[id];

async function setup(t) {
  const app = await startTestApp(t);
  await setupAdmin(app, { username: 'g.admin' });
  const h = { app, ids: {} };
  for (const [name, display] of [['lea', 'Léa'], ['hugo', 'Hugo'], ['zoe', 'Zoé']]) {
    h.ids[name] = await addUser(app.db, { username: `${name}.login`, password: pass(name), displayName: display });
    h[name] = app.client();
    await login(h[name], `${name}.login`, pass(name));
    await ok(h[name], { type: 'account.features', expenses: true });
  }
  const [groupId, me] = [uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: me, name: 'Annecy' });
  const res = await h.lea.request('PUT', `/api/expense-groups/${groupId}/members`, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.hugo]: 'contribution' } });
  assert.equal(res.status, 200, res.text);
  const group = (await h.lea.get('/api/sync')).body.expenseGroups.find((g) => g.id === groupId);
  const person = (userId) => group.people.find((p) => p.userId === userId).id;
  Object.assign(h, { groupId, me, hugoPerson: person(h.ids.hugo), zoePerson: person(h.ids.zoe) });
  h.expense = (client, title = 'Resto') => ok(client, {
    type: 'expense.create', groupId, expenseId: uuid(),
    fields: { title, date: '2026-12-12', total: 9000, split: 'equal', paid: [{ personId: client === h.hugo ? h.hugoPerson : me, amount: 9000 }], shares: [me, h.hugoPerson, h.zoePerson].map((id) => ({ personId: id, value: 1 })) },
  });
  h.flush = async () => {
    await app.ctx.notify.flushAll();
    app.clock.now += QUIET;
  };
  return h;
}

test('partage : une ligne « Partage » pour chaque personne ajoutée, le nom relu à l\'affichage, jamais gardé', async (t) => {
  const h = await setup(t);
  const hugo = await rows(h.hugo);
  assert.equal(hugo.length, 1);
  assert.equal(hugo[0].text, 'Léa a partagé le groupe « Annecy » avec vous');
  assert.deepEqual(hugo[0].target, { type: 'expenseGroup', groupId: h.groupId });
  assert.equal((await rows(h.lea)).length, 0, 'jamais l\'auteur');
  const stored = h.app.db.prepare("SELECT params, target_type FROM inbox WHERE text_key = 'expense.shared'").all();
  assert.equal(stored.length, 2);
  for (const row of stored) {
    assert.equal(row.target_type, 'expense_group');
    assert.doesNotMatch(row.params, /Annecy/);
  }
  // Renommé : la ligne suit le nouveau nom
  await ok(h.lea, { type: 'expenseGroup.update', groupId: h.groupId, name: 'Week-end' });
  assert.equal((await rows(h.hugo))[0].text, 'Léa a partagé le groupe « Week-end » avec vous');
});

test('nouvelle dépense, remboursement : regroupés par groupe, jamais à l\'auteur, aucun montant gardé ; le point des nouveautés', async (t) => {
  const h = await setup(t);
  await h.expense(h.lea, 'Resto');
  await h.expense(h.lea, 'Courses');
  assert.equal((await mine(h.hugo, h.groupId)).unread, true, 'nouveautés pour Hugo');
  assert.equal((await mine(h.lea, h.groupId)).unread, false, 'jamais pour l\'auteur');
  await h.flush();
  const hugo = (await rows(h.hugo)).filter((row) => row.category === 'changes');
  assert.deepEqual(hugo.map((row) => row.text), ['2 nouvelles dépenses de Léa dans « Annecy »']);
  assert.deepEqual(hugo[0].target, { type: 'expenseGroup', groupId: h.groupId });
  assert.equal((await rows(h.lea)).length, 0);
  const stored = h.app.db.prepare("SELECT params FROM inbox WHERE text_key = 'expense.changes'").pluck().all();
  for (const params of stored) assert.doesNotMatch(params, /Annecy|Resto|Courses|9000|90/);
  // Un remboursement de Hugo : une nouvelle ligne pour Léa et Zoé
  await ok(h.hugo, { type: 'repayment.create', groupId: h.groupId, repaymentId: uuid(), fields: { from: h.hugoPerson, to: h.me, amount: 3000, date: '2026-12-13' } });
  await h.flush();
  assert.deepEqual((await rows(h.lea)).map((row) => row.text), ['Nouveau remboursement noté par Hugo dans « Annecy »']);
  // Zoé : moins de 30 minutes plus tard, la même ligne regroupe tout
  // (server/inbox.js) ; en anglais, pour un compte en anglais
  h.app.db.prepare("UPDATE users SET locale = 'en' WHERE id = ?").run(h.ids.zoe);
  const zoe = (await rows(h.zoe)).filter((row) => row.category === 'changes').map((row) => row.text);
  assert.deepEqual(zoe, ['New expenses and repayments from Léa and Hugo in “Annecy”']);
});

test('vu : le groupe ouvert (seen) n\'est plus une nouveauté et rien n\'est envoyé ; sourdines par groupe', async (t) => {
  const h = await setup(t);
  await h.expense(h.lea);
  const version = (await h.hugo.get('/api/sync')).body.expenseGroups.find((g) => g.id === h.groupId).version;
  await ok(h.hugo, { type: 'expenseGroup.state', groupId: h.groupId, seen: version + 50 });
  assert.equal((await mine(h.hugo, h.groupId)).unread, false);
  await h.flush();
  assert.equal((await rows(h.hugo)).filter((row) => row.category === 'changes').length, 0, 'déjà vu : rien');
  assert.equal((await rows(h.zoe)).filter((row) => row.category === 'changes').length, 1);
  // « Couper les notifications » (Zoé) et « Masquer les nouveautés » (Hugo)
  await ok(h.zoe, { type: 'expenseGroup.state', groupId: h.groupId, mutedPush: true });
  await ok(h.hugo, { type: 'expenseGroup.state', groupId: h.groupId, mutedNews: true });
  await h.expense(h.lea, 'Taxi');
  assert.deepEqual(await mine(h.zoe, h.groupId), { mutedNews: false, mutedPush: true, unread: true });
  assert.deepEqual(await mine(h.hugo, h.groupId), { mutedNews: true, mutedPush: false, unread: false });
  await h.flush();
  assert.equal((await rows(h.zoe)).filter((row) => row.category === 'changes').length, 1, 'coupées : rien de plus');
  assert.equal((await rows(h.hugo)).filter((row) => row.category === 'changes').length, 1, 'nouveautés masquées : la notification part quand même');
  // Réglages refusés
  for (const bad of [{}, { mutedPush: 'oui' }, { seen: -1 }, { seen: 1.5 }]) {
    const res = await h.hugo.post('/api/ops', { ops: [{ id: uuid(), type: 'expenseGroup.state', groupId: h.groupId, ...bad }] });
    assert.equal(res.body.results[0].status, 400, JSON.stringify(bad));
  }
});

test('droits : dépenses désactivées, groupe quitté ou supprimé ; jamais à qui ne voit pas le groupe', async (t) => {
  const h = await setup(t);
  // Zoé désactive les dépenses : rien, pas même la ligne des changements
  await ok(h.zoe, { type: 'account.features', expenses: false });
  await h.expense(h.lea);
  await h.flush();
  const zoe = await rows(h.zoe);
  assert.equal(zoe.filter((row) => row.category === 'changes').length, 0);
  // … la ligne « Partage » reste, et ouvre Réglages › Fonctions
  assert.deepEqual(zoe.map((row) => [row.text, row.target?.type]), [['Léa a partagé le groupe « Annecy » avec vous', 'features']]);
  // Hugo quitte le groupe (solde nul : il n'a rien payé ni dû après un
  // remboursement) ; sa ligne reste, sans nom, et n'ouvre plus rien
  await ok(h.hugo, { type: 'repayment.create', groupId: h.groupId, repaymentId: uuid(), fields: { from: h.hugoPerson, to: h.me, amount: 3000, date: '2026-12-13' } });
  assert.equal((await h.hugo.post(`/api/expense-groups/${h.groupId}/leave`, {})).status, 200);
  const hugo = await rows(h.hugo);
  assert.ok(hugo.length >= 1);
  for (const row of hugo) {
    assert.equal(row.target, null);
    assert.doesNotMatch(row.text, /Annecy/);
  }
  assert.ok(hugo.some((row) => row.text === 'Léa a partagé un groupe de dépenses avec vous'));
  // Un compte qui n'a pas les dépenses autorisées par l'Admin : rien
  h.app.db.prepare('UPDATE users SET expenses_allowed = 0 WHERE id = ?').run(h.ids.zoe);
  assert.equal((await rows(h.zoe)).length, 0);
});

test('migration 83 : la page Notifications accepte la cible « expense_group » ; les lignes existantes sont gardées', async () => {
  const { openDatabase, MIGRATIONS, inboxExpenseTargetMigration } = await import('../server/db.js');
  assert.equal(MIGRATIONS.length, 83);
  const db = openDatabase(':memory:');
  const user = db.prepare("INSERT INTO users (username, display_name, password_hash, role) VALUES ('lea', 'Léa', 'x', 'user')").run().lastInsertRowid;
  const insert = db.prepare("INSERT INTO inbox (user_id, num, category, text_key, target_type, target_id, created_at, updated_at) VALUES (?, ?, 'changes', 'x', ?, 'ok', 'x', 'x')");
  insert.run(user, 1, 'appointment');
  insert.run(user, 2, 'expense_group');
  assert.throws(() => insert.run(user, 3, 'expense'), /CHECK/);
  // Rejouée sur une table déjà remplie : rien ne se perd
  inboxExpenseTargetMigration(db);
  assert.deepEqual(db.prepare('SELECT num, target_type FROM inbox ORDER BY num').all().map((row) => [row.num, row.target_type]), [[1, 'appointment'], [2, 'expense_group']]);
});
