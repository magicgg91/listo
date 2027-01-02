// Dépenses à partager, partie 5 : partage et rôles (carte « Dépenses
// 5/10 »). Le propriétaire partage un groupe avec des comptes (PUT
// /api/expense-groups/:id/members) ; chaque compte devient une personne du
// groupe ; les droits des projets (Peut modifier, Contributeur, Lecture
// seule) ; quitter un groupe ; un solde non nul empêche de partir.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { balances } from '../public/js/expense-calc.js';

const uuid = () => crypto.randomUUID();
const pass = (name) => `MotDePasse-${name}`;

async function ops(client, list) {
  const res = await client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
  assert.equal(res.status, 200, res.text);
  return res.body.results;
}
const one = async (client, op) => (await ops(client, [op]))[0];
async function ok(client, op) {
  const result = await one(client, op);
  assert.equal(result.status, 200, `${op.type} : ${result.error}`);
  return result;
}
const groupOf = async (client, id) => (await client.get('/api/sync')).body.expenseGroups.find((group) => group.id === id);
const visibleIds = async (client) => (await client.get('/api/sync')).body.expenseGroupIds;

async function setup(t) {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app, { username: 'g.admin' });
  const h = { app, admin, ids: {} };
  for (const [name, display] of [['lea', 'Léa'], ['hugo', 'Hugo'], ['zoe', 'Zoé'], ['marc', 'Marc']]) {
    h.ids[name] = await addUser(app.db, { username: `${name}.login`, password: pass(name), displayName: display });
    h[name] = app.client();
    await login(h[name], `${name}.login`, pass(name));
    if (name !== 'marc') await ok(h[name], { type: 'account.features', expenses: true });
  }
  const [groupId, me, paul] = [uuid(), uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: me, name: 'Annecy' });
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' });
  Object.assign(h, { groupId, me, paul, url: `/api/expense-groups/${groupId}/members` });
  return h;
}

test('partager : chaque compte devient une personne du groupe, avec son droit ; journal en anglais', async (t) => {
  const h = await setup(t);
  const res = await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.hugo]: 'modification' } });
  assert.equal(res.status, 200, res.text);
  const group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(group.members.map((m) => [m.displayName, m.role]), [['Léa', 'owner'], ['Hugo', 'editor'], ['Zoé', 'reader']]);
  assert.deepEqual(group.people.map((p) => [p.name, p.userId]), [['Léa', h.ids.lea], ['Paul', null], ['Hugo', h.ids.hugo], ['Zoé', h.ids.zoe]]);
  // Hugo et Zoé voient le groupe, avec leur rôle
  assert.equal((await groupOf(h.hugo, h.groupId)).access, 'editor');
  assert.equal((await groupOf(h.zoe, h.groupId)).access, 'reader');
  // Changer un droit ; le journal dit qui, quoi, jamais un nom ni un montant
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.zoe]: 'contribution' } })).status, 200);
  assert.equal((await groupOf(h.zoe, h.groupId)).access, 'contributor');
  const lines = h.app.logs.filter((line) => line.includes('expense_group_shared'));
  assert.equal(lines.length, 3);
  assert.match(lines[0], new RegExp(`expense_group_shared user="lea\\.login" group="${h.groupId}" member="hugo\\.login" change="added" access="edit"`));
  assert.match(lines[1], /member="zoe\.login" change="added" access="read"/);
  assert.match(lines[2], /member="zoe\.login" change="access" access="contribute"/);
  for (const line of lines) assert.doesNotMatch(line, /Annecy|Léa|Hugo|Zoé/);
});

test('partager : propriétaire seulement ; comptes inconnus, nom déjà pris, invité', async (t) => {
  const h = await setup(t);
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo], access: { [h.ids.hugo]: 'modification' } })).status, 200);
  // Hugo peut modifier, mais ne partage pas
  assert.equal((await h.hugo.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe] })).status, 403);
  // Un compte qu'on ne voit pas (inconnu) : 400, journal « share_unknown_user »
  const before = h.app.logs.length;
  const unknown = await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, 9999] });
  assert.equal(unknown.status, 400);
  assert.match(h.app.logs.slice(before).find((line) => line.includes('share_unknown_user')), new RegExp(`user="lea\\.login" group="${h.groupId}" count=1$`));
  // Un autre compte porte déjà ce prénom (une personne sans compte, elle,
  // deviendrait ce compte : test/depenses-nombre.test.js)
  const hugo2 = await addUser(h.app.db, { username: 'hugo2.login', password: pass('hugo2'), displayName: 'Hugo' });
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, hugo2] })).status, 409);
  // Mauvais droits, mauvaise liste
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo], access: { [h.ids.hugo]: 'owner' } })).status, 400);
  assert.equal((await h.lea.request('PUT', h.url, { userIds: 'tous' })).status, 400);
  // Rien n'a changé
  const group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(group.members.map((m) => m.displayName), ['Léa', 'Hugo']);
  // Groupe qu'on ne voit pas : inconnu (404)
  assert.equal((await h.zoe.request('PUT', h.url, { userIds: [] })).status, 404);
  // Un invité ne partage pas ses propres groupes
  const guest = await h.admin.post('/api/admin/users', { username: 'max.login', displayName: 'Max', role: 'guest', password: pass('max'), allowed: { expenses: true } });
  assert.equal(guest.status, 201, guest.text);
  h.app.db.prepare('UPDATE users SET must_change_password = 0 WHERE id = ?').run(guest.body.user.id);
  const max = h.app.client();
  await login(max, 'max.login', pass('max'));
  await ok(max, { type: 'account.features', expenses: true });
  const maxGroup = uuid();
  await ok(max, { type: 'expenseGroup.create', groupId: maxGroup, personId: uuid(), name: 'Max' });
  const refused = await max.request('PUT', `/api/expense-groups/${maxGroup}/members`, { userIds: [h.ids.lea] });
  assert.equal(refused.status, 403);
});

test('partager avec un compte qui n\'utilise pas les dépenses (il était là) : il compte dans le groupe, ne le voit qu\'une fois les dépenses ouvertes et activées', async (t) => {
  const h = await setup(t);
  // Marc : l'Admin ne lui a pas ouvert les dépenses
  h.app.db.prepare('UPDATE users SET expenses_allowed = 0 WHERE id = ?').run(h.ids.marc);
  const res = await h.lea.request('PUT', h.url, { userIds: [h.ids.marc], access: { [h.ids.marc]: 'contribution' } });
  assert.equal(res.status, 200, res.text);
  const group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(group.members.map((m) => m.displayName), ['Léa', 'Marc']);
  const marc = group.people.find((p) => p.userId === h.ids.marc).id;
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: { title: 'Resto', date: '2026-12-12', total: 6000, split: 'equal', paid: [{ personId: h.me, amount: 6000 }], shares: [h.me, h.paul, marc].map((personId) => ({ personId, value: 1 })) } });
  assert.equal(balances(await groupOf(h.lea, h.groupId)).get(marc), -2000);
  // Marc ne voit rien : ni le groupe, ni sa notification de partage
  const before = (await h.marc.get('/api/sync')).body;
  assert.equal((before.expenseGroups ?? []).length, 0);
  assert.equal((before.expenseGroupIds ?? []).length, 0);
  assert.equal(JSON.stringify((await h.marc.get('/api/inbox')).body).includes('Annecy'), false);
  // Ouvertes par l'Admin et activées par Marc : il voit le groupe, avec son droit
  h.app.db.prepare('UPDATE users SET expenses_allowed = 1 WHERE id = ?').run(h.ids.marc);
  await ok(h.marc, { type: 'account.features', expenses: true });
  assert.equal((await groupOf(h.marc, h.groupId)).access, 'contributor');
});

test('rôles : contributeur ajoute et modifie les siennes ; lecture seule ne change rien', async (t) => {
  const h = await setup(t);
  await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.hugo]: 'contribution' } });
  const group = await groupOf(h.hugo, h.groupId);
  const hugoPerson = group.people.find((p) => p.userId === h.ids.hugo).id;
  const shares = group.people.map((p) => ({ personId: p.id, value: 1 }));
  const fields = { title: 'Courses', date: '2026-12-20', total: 3000, split: 'equal', paid: [{ personId: hugoPerson, amount: 3000 }], shares };
  const mine = uuid();
  await ok(h.hugo, { type: 'expense.create', groupId: h.groupId, expenseId: mine, fields });
  await ok(h.hugo, { type: 'expense.update', groupId: h.groupId, expenseId: mine, fields: { ...fields, total: 4000, paid: [{ personId: hugoPerson, amount: 4000 }] } });
  const leas = uuid();
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: leas, fields: { ...fields, paid: [{ personId: h.me, amount: 3000 }] } });
  assert.equal((await one(h.hugo, { type: 'expense.delete', groupId: h.groupId, expenseId: leas })).status, 403, 'pas celle de Léa');
  assert.equal((await one(h.hugo, { type: 'expensePerson.add', groupId: h.groupId, personId: uuid(), name: 'Inès' })).status, 403);
  for (const op of [
    { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields },
    { type: 'expense.delete', groupId: h.groupId, expenseId: mine },
    { type: 'repayment.create', groupId: h.groupId, repaymentId: uuid(), fields: { from: h.paul, to: h.me, amount: 100, date: '2026-12-20' } },
  ]) assert.equal((await one(h.zoe, op)).status, 403, `lecture seule : ${op.type}`);
});

test('retirer, quitter : refusé tant que le solde n\'est pas nul ; la personne garde son nom, sans compte', async (t) => {
  const h = await setup(t);
  await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.hugo]: 'contribution', [h.ids.zoe]: 'contribution' } });
  let group = await groupOf(h.lea, h.groupId);
  const hugoPerson = group.people.find((p) => p.userId === h.ids.hugo).id;
  // Hugo paie 30 € pour Léa et lui : Léa lui doit 15 €
  const shares = [h.me, hugoPerson].map((id) => ({ personId: id, value: 1 }));
  await ok(h.hugo, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: { title: 'Pain', date: '2026-12-20', total: 3000, split: 'equal', paid: [{ personId: hugoPerson, amount: 3000 }], shares } });
  const removeHugo = await h.lea.request('PUT', h.url, { userIds: [h.ids.zoe] });
  assert.equal(removeHugo.status, 409);
  assert.match(removeHugo.body.error, /Hugo/);
  const leave = await h.hugo.post(`/api/expense-groups/${h.groupId}/leave`);
  assert.equal(leave.status, 409);
  // Le propriétaire ne quitte pas son groupe
  assert.equal((await h.lea.post(`/api/expense-groups/${h.groupId}/leave`)).status, 403);
  // Zoé (jamais dans une dépense) part : sa personne est retirée
  assert.equal((await h.zoe.post(`/api/expense-groups/${h.groupId}/leave`)).status, 200);
  assert.ok(!(await visibleIds(h.zoe)).includes(h.groupId));
  group = await groupOf(h.lea, h.groupId);
  assert.ok(!group.people.some((p) => p.name === 'Zoé'));
  // Léa rembourse Hugo : solde nul, Léa peut le retirer ; sa personne reste, sans compte
  await ok(h.lea, { type: 'repayment.create', groupId: h.groupId, repaymentId: uuid(), fields: { from: h.me, to: hugoPerson, amount: 1500, date: '2026-12-21' } });
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [] })).status, 200);
  group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(group.members.map((m) => m.displayName), ['Léa']);
  const kept = group.people.find((p) => p.id === hugoPerson);
  assert.deepEqual([kept.name, kept.userId], ['Hugo', null]);
  assert.equal(balances(group).get(hugoPerson), 0);
  assert.equal((await one(h.hugo, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: { title: 'X', date: '2026-12-22', total: 100, split: 'equal', paid: [{ personId: h.me, amount: 100 }], shares } })).status, 404);
  const journal = h.app.logs.filter((line) => /expense_group_(shared|left)/.test(line)).map((line) => line.split(' ')[2]);
  assert.deepEqual(journal, ['expense_group_shared', 'expense_group_shared', 'expense_group_left', 'expense_group_shared']);
});
