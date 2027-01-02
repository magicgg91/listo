// Dépenses : nombre de personnes (carte du 2 janvier 2027). Un groupe se
// crée avec ses personnes sans compte (« Personne 2 »…) ; « C'est… » fait
// d'une personne sans compte un compte avec qui le groupe est partagé (ses
// dépenses restent, la personne du compte disparaît) ; au partage, une
// personne sans compte qui porte le prénom du compte devient ce compte.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { emptyExpenses, loadExpenses, applyExpenseOp } from '../public/js/expense-store.js';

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
async function refused(client, op) {
  const result = await one(client, op);
  return [result.status, result.code];
}
const sync = async (client) => (await client.get('/api/sync')).body;
const groupOf = async (client, id) => (await sync(client)).expenseGroups.find((group) => group.id === id);
const names = (group) => group.people.map((p) => [p.name, p.userId]);

async function setup(t) {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app, { username: 'g.admin' });
  const h = { app, admin, ids: {} };
  for (const [name, display] of [['lea', 'Léa'], ['hugo', 'Hugo'], ['zoe', 'Zoé']]) {
    h.ids[name] = await addUser(app.db, { username: `${name}.login`, password: pass(name), displayName: display });
    h[name] = app.client();
    await login(h[name], `${name}.login`, pass(name));
    await ok(h[name], { type: 'account.features', expenses: true });
  }
  // Groupe de 4 : Léa, puis 3 personnes sans compte
  const groupId = uuid();
  const people = [uuid(), uuid(), uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: people[0], name: 'Annecy' });
  for (const [i, personId] of people.slice(1).entries()) await ok(h.lea, { type: 'expensePerson.add', groupId, personId, name: `Personne ${i + 2}` });
  Object.assign(h, { groupId, people, url: `/api/expense-groups/${groupId}/members` });
  return h;
}

const expense = (payer, shared) => ({
  title: 'Courses', date: '2027-01-02', total: 3000, split: 'equal',
  paid: [{ personId: payer, amount: 3000 }], shares: shared.map((personId) => ({ personId, value: 1 })),
});

test('« C\'est… » : la personne sans compte prend le compte, garde ses dépenses ; celle du partage disparaît', async (t) => {
  const h = await setup(t);
  const [lea, p2, p3] = h.people;
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: expense(lea, [lea, p2, p3]) });
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo], access: { [h.ids.hugo]: 'modification' } })).status, 200);
  assert.deepEqual(names(await groupOf(h.lea, h.groupId)).map(([n]) => n), ['Léa', 'Personne 2', 'Personne 3', 'Personne 4', 'Hugo']);
  await ok(h.lea, { type: 'expensePerson.link', groupId: h.groupId, personId: p2, userId: h.ids.hugo });
  const group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(names(group), [['Léa', h.ids.lea], ['Hugo', h.ids.hugo], ['Personne 3', null], ['Personne 4', null]]);
  assert.equal(group.people[1].id, p2, 'la personne garde son identifiant (et ses dépenses)');
  assert.ok(group.expenses[0].shares.some((s) => s.personId === p2));
  // Hugo se voit dans le groupe, à la place de « Personne 2 »
  const seen = await groupOf(h.hugo, h.groupId);
  assert.equal(seen.people.find((p) => p.userId === h.ids.hugo).id, p2);
  // Hugo (« Peut modifier ») peut aussi le faire pour Zoé
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.hugo]: 'modification' } })).status, 200);
  await ok(h.hugo, { type: 'expensePerson.link', groupId: h.groupId, personId: p3, userId: h.ids.zoe });
  assert.deepEqual(names(await groupOf(h.lea, h.groupId)).map(([n]) => n), ['Léa', 'Hugo', 'Zoé', 'Personne 4']);
});

test('« C\'est… » : refusé pour un compte qui a déjà servi, hors du groupe, le propriétaire, une personne déjà compte ; droits', async (t) => {
  const h = await setup(t);
  const [lea, p2, p3] = h.people;
  const op = (personId, userId) => ({ type: 'expensePerson.link', groupId: h.groupId, personId, userId });
  // Zoé n'est pas dans le groupe ; Léa en est la propriétaire
  assert.deepEqual(await refused(h.lea, op(p2, h.ids.zoe)), [404, 'ops.compteHorsGroupe']);
  assert.deepEqual(await refused(h.lea, op(p2, h.ids.lea)), [404, 'ops.compteHorsGroupe']);
  assert.deepEqual(await refused(h.lea, op(p2, 'Hugo')), [404, 'ops.compteHorsGroupe']);
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.zoe]: 'contribution' } })).status, 200);
  // Une personne qui a déjà un compte
  const hugoPerson = (await groupOf(h.lea, h.groupId)).people.find((p) => p.userId === h.ids.hugo).id;
  assert.deepEqual(await refused(h.lea, op(hugoPerson, h.ids.zoe)), [409, 'ops.personneDejaUnCompte']);
  assert.deepEqual(await refused(h.lea, op(lea, h.ids.hugo)), [409, 'ops.personneDejaUnCompte']);
  // Hugo a déjà servi (une dépense) : ses soldes changeraient
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: expense(hugoPerson, [hugoPerson, lea]) });
  assert.deepEqual(await refused(h.lea, op(p2, h.ids.hugo)), [409, 'ops.compteDejaUtilise']);
  // Zoé (« Contributeur ») et Hugo (« Lecture seule ») ne touchent pas aux personnes
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo, h.ids.zoe], access: { [h.ids.zoe]: 'contribution' } })).status, 200);
  assert.deepEqual(await refused(h.zoe, op(p3, h.ids.zoe)), [403, 'ops.groupeDepensesProprietaireSeulement']);
  assert.deepEqual(await refused(h.hugo, op(p3, h.ids.zoe)), [403, 'ops.groupeDepensesLectureSeule']);
  // Rien n'a changé
  assert.deepEqual(names(await groupOf(h.lea, h.groupId)).map(([n]) => n), ['Léa', 'Personne 2', 'Personne 3', 'Personne 4', 'Hugo', 'Zoé']);
});

test('partager avec un compte dont une personne sans compte porte le prénom : elle devient ce compte', async (t) => {
  const h = await setup(t);
  const [lea, p2] = h.people;
  await ok(h.lea, { type: 'expensePerson.rename', groupId: h.groupId, personId: p2, name: 'hugo' });
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: expense(p2, [lea, p2]) });
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo] })).status, 200);
  const group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(names(group), [['Léa', h.ids.lea], ['Hugo', h.ids.hugo], ['Personne 3', null], ['Personne 4', null]]);
  assert.equal(group.people[1].id, p2);
  // Sa dépense est devenue la sienne : un solde non nul l'empêche de partir
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [] })).status, 409);
});

test('copie du téléphone : « C\'est… » fait comme le serveur', async (t) => {
  const h = await setup(t);
  const [, p2] = h.people;
  assert.equal((await h.lea.request('PUT', h.url, { userIds: [h.ids.hugo] })).status, 200);
  const state = emptyExpenses();
  loadExpenses(state, await sync(h.lea), { full: true });
  const user = { id: h.ids.lea, displayName: 'Léa' };
  const op = { type: 'expensePerson.link', groupId: h.groupId, personId: p2, userId: h.ids.hugo };
  applyExpenseOp(state, op, { user, now: new Date().toISOString() });
  await ok(h.lea, op);
  const server = await groupOf(h.lea, h.groupId);
  assert.deepEqual(names(state.expenseGroups.get(h.groupId)), names(server));
  // Le propriétaire, ou un compte absent : rien ne change
  const before = state.expenseGroups.get(h.groupId);
  applyExpenseOp(state, { ...op, personId: h.people[2], userId: h.ids.lea }, { user, now: new Date().toISOString() });
  applyExpenseOp(state, { ...op, personId: h.people[2], userId: h.ids.zoe }, { user, now: new Date().toISOString() });
  assert.equal(state.expenseGroups.get(h.groupId), before);
});

test('écrans : compteur « Personnes » du nouveau groupe, « Nombre de personnes » des réglages, « C\'est… » ; blocs jamais écrasés', async () => {
  const fs = await import('node:fs');
  const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const parts = read('public/js/screens/expense-parts.js');
  // Nouveau groupe : 2 personnes au départ (vous compris), « Personne 2 »…,
  // envoyées avec le groupe ; le compteur se met à jour sur place
  assert.match(parts, /const others = \[numberedName\(2\)\];/);
  assert.match(parts, /createExpenseGroup\(\{ name: value, currency: select\.value, people: names \}\)/);
  assert.match(parts, /stepper\.set\(count\);/);
  assert.match(read('public/js/expense-actions.js'), /for \(const person of people\) await perform\(\{ type: 'expensePerson\.add', groupId, personId: uuid\(\), name: person \}\);/);
  // « C'est… » : seulement s'il y a un compte à proposer (jamais le propriétaire)
  assert.match(parts, /const choose = accounts\.length \?/);
  assert.match(parts, /p\.userId !== null && p\.userId !== owner && !personUsed\(group, p\.id\)/);
  // Réglages : « − » jamais plus bas que les personnes qu'il peut retirer ;
  // le bouton « Ajouter une personne sans compte » est remplacé par « + »
  const settings = read('public/js/screens/expense-settings.js');
  assert.match(settings, /count, min: count - freePeople\(group\)\.length, max: PEOPLE_MAX/);
  assert.doesNotMatch(settings, /depenses\.personne\.ajouter/);
  assert.match(settings, /rights\.people \? countRow\(group\) : null/);
  // Les blocs d'une zone qui défile gardent leur hauteur (carte du bug)
  assert.match(read('public/css/app.css'), /\.scroll \{ display: flex; flex-direction: column; \}\n\.scroll > \* \{ flex-shrink: 0; \}/);
  for (const file of ['design/listo.css', 'public/css/listo.css']) assert.match(read(file), /\.exp-people__names \{[^}]+\}/, file);
  const { default: fr } = await import('../public/js/i18n/fr/depenses.js');
  assert.equal(fr['depenses.personne.numero'], 'Personne {n}');
});
