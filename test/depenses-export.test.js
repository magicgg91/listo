// Dépenses à partager, partie 10 : export, import et historique (carte
// « Dépenses 10/10 »). Les groupes dans l'export du compte (un fichier
// Markdown par groupe, et listo.json), repris par l'import (seulement
// les miens : « moi » devient le compte qui importe, les autres des noms
// sans compte), et l'historique d'une dépense (qui, quand) sur la fiche.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startTestApp, setupAdmin, addUser, login, ORIGIN } from './helpers.js';
import { readZip } from '../server/zip.js';
import { balances } from '../public/js/expense-calc.js';

const uuid = () => crypto.randomUUID();
const cookie = (client) => [...client.jar].map(([k, v]) => `${k}=${v}`).join('; ');

async function exportOf(app, client, password) {
  const ticket = await client.post('/api/me/export/ticket', { password });
  assert.equal(ticket.status, 200, ticket.text);
  const res = await fetch(`${app.base}/api/me/export/download`, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN, cookie: cookie(client) }, body: new URLSearchParams({ ticket: ticket.body.ticket }).toString(),
  });
  assert.equal(res.status, 200);
  const buffer = Buffer.from(await res.arrayBuffer());
  const files = readZip(buffer);
  return { buffer, files, json: JSON.parse(files['listo.json'].toString('utf8')) };
}
async function upload(app, client, body) {
  const res = await fetch(`${app.base}/api/me/import/fichier`, { method: 'POST', headers: { 'content-type': 'application/zip', origin: ORIGIN, cookie: cookie(client) }, body });
  return { status: res.status, body: await res.json() };
}

async function family(t) {
  const app = await startTestApp(t);
  await setupAdmin(app);
  const ids = {};
  const people = {};
  for (const [key, name] of [['lea', 'Léa'], ['hugo', 'Hugo'], ['marie', 'Marie']]) {
    ids[key] = await addUser(app.db, { username: `${key}.login`, password: `MotDePasse-${key}`, displayName: name });
    people[key] = app.client();
    await login(people[key], `${key}.login`, `MotDePasse-${key}`);
  }
  const ok = async (who, op) => {
    const res = await people[who].post('/api/ops', { ops: [{ id: uuid(), ...op }] });
    assert.equal(res.body.results[0].status, 200, `${op.type} : ${res.body.results[0].error}`);
  };
  for (const who of ['lea', 'hugo']) await ok(who, { type: 'account.features', expenses: true });
  // « Annecy » de Léa : Léa, Paul (sans compte), Hugo (Peut modifier)
  const annecy = uuid();
  const [lea, paul] = [uuid(), uuid()];
  await ok('lea', { type: 'expenseGroup.create', groupId: annecy, personId: lea, name: 'Annecy' });
  await ok('lea', { type: 'expensePerson.add', groupId: annecy, personId: paul, name: 'Paul' });
  assert.equal((await people.lea.request('PUT', `/api/expense-groups/${annecy}/members`, { userIds: [ids.hugo], access: { [ids.hugo]: 'modification' } })).status, 200);
  const group = (await people.lea.get('/api/sync')).body.expenseGroups.find((g) => g.id === annecy);
  const hugo = group.people.find((p) => p.userId === ids.hugo).id;
  await ok('lea', { type: 'expense.create', groupId: annecy, expenseId: uuid(), fields: { title: 'Resto', date: '2026-12-12', total: 9000, split: 'equal', paid: [{ personId: lea, amount: 9000 }], shares: [lea, paul, hugo].map((id) => ({ personId: id, value: 1 })) } });
  await ok('lea', { type: 'expense.create', groupId: annecy, expenseId: uuid(), fields: { title: 'Gîte', date: '2026-12-13', total: 30000, split: 'parts', paid: [{ personId: lea, amount: 20000 }, { personId: hugo, amount: 10000 }], shares: [{ personId: lea, value: 2 }, { personId: hugo, value: 1 }] } });
  await ok('hugo', { type: 'repayment.create', groupId: annecy, repaymentId: uuid(), fields: { from: hugo, to: lea, amount: 3000, date: '2026-12-14' } });
  // « Coloc » de Hugo, partagé avec Léa
  const coloc = uuid();
  await ok('hugo', { type: 'expenseGroup.create', groupId: coloc, personId: uuid(), name: 'Coloc', currency: 'CHF' });
  assert.equal((await people.hugo.request('PUT', `/api/expense-groups/${coloc}/members`, { userIds: [ids.lea], access: { [ids.lea]: 'lecture' } })).status, 200);
  return { app, ids, people, ok, annecy, coloc };
}

test('export : un fichier par groupe (soldes, « Pour tout régler », dépenses, remboursements) et listo.json, sans numéro de compte ; résumé de la page', async (t) => {
  const f = await family(t);
  const summary = await f.people.lea.get('/api/me/export');
  assert.equal(summary.body.expenseGroups, 2);
  assert.equal(summary.body.features.expenses, true);
  const { files, json } = await exportOf(f.app, f.people.lea, 'MotDePasse-lea');
  const md = files['depenses/Annecy.md'].toString('utf8');
  assert.match(md, /^# Annecy\n/);
  assert.match(md, /Partagé avec Hugo \(Peut modifier\)/);
  assert.match(md, /- Léa : on lui doit 30,00\u00a0€/);
  assert.match(md, /- Paul doit 30,00\u00a0€/);
  assert.match(md, /- Hugo : à jour/);
  assert.match(md, /- Paul rembourse 30,00\u00a0€ à Léa/);
  assert.match(md, /Gîte, 300,00\u00a0€, payé par Léa \(200,00\u00a0€\) et Hugo \(100,00\u00a0€\)/);
  assert.match(md, /Pour Léa \(30,00\u00a0€\), Paul \(30,00\u00a0€\) et Hugo \(30,00\u00a0€\)/);
  assert.match(md, /14 décembre 2026 : Hugo a remboursé 30,00\u00a0€ à Léa/);
  assert.ok(files['depenses/Coloc.md']);
  assert.match(files[Object.keys(files).find((name) => name.startsWith('LISEZMOI'))].toString('utf8'), /depenses\/ : un fichier par groupe de dépenses/);
  // listo.json : montants en plus petites unités, personnes propres au groupe
  assert.deepEqual(json.expenses.map((g) => [g.name, g.currency, g.currencyDigits, g.role]), [['Annecy', 'EUR', 2, 'owner'], ['Coloc', 'CHF', 2, 'reader']]);
  const annecy = json.expenses[0];
  assert.deepEqual(annecy.people.map((p) => [p.name, p.isMe, p.hasAccount]), [['Léa', true, true], ['Paul', false, false], ['Hugo', false, true]]);
  assert.equal(annecy.expenses.length, 2);
  assert.equal(annecy.expenses.find((e) => e.title === 'Gîte').total, 30000);
  assert.equal(annecy.repayments[0].addedBy, 'Hugo');
  const text = JSON.stringify(json.expenses);
  assert.doesNotMatch(text, /userId|ownerId|\.login|muted|unread/);
  for (const id of Object.values(f.ids)) assert.doesNotMatch(text, new RegExp(`"(id|createdBy|updatedBy)":${id}[,}]`));
  // Dépenses désactivées : rien des dépenses
  await f.ok('lea', { type: 'account.features', expenses: false });
  const off = await exportOf(f.app, f.people.lea, 'MotDePasse-lea');
  assert.equal(Object.keys(off.files).some((name) => name.startsWith('depenses/')), false);
  assert.deepEqual(off.json.expenses, []);
  assert.equal((await f.people.lea.get('/api/me/export')).body.features.expenses, false);
});

test('import : seulement mes groupes ; « moi » devient le compte qui importe, les autres des noms ; mêmes soldes ; déjà là ; annuler', async (t) => {
  const f = await family(t);
  const { buffer } = await exportOf(f.app, f.people.lea, 'MotDePasse-lea');
  // Marie n'utilise pas les dépenses : laissées de côté
  const unused = await upload(f.app, f.people.marie, buffer);
  assert.equal(unused.status, 200);
  assert.equal(unused.body.unused.expenseGroups, 1);
  assert.equal(unused.body.add.expenseGroups, 0);
  await f.ok('marie', { type: 'account.features', expenses: true });
  const preview = await upload(f.app, f.people.marie, buffer);
  assert.equal(preview.body.add.expenseGroups, 1);
  assert.equal(preview.body.shared.expenseGroups, 1, '« Coloc » : partagé avec Léa, jamais recopié');
  const done = await f.people.marie.post('/api/me/import', { ticket: preview.body.ticket });
  assert.equal(done.status, 200, JSON.stringify(done.body));
  assert.equal(done.body.created.expenseGroups, 1);
  assert.equal(done.body.skipped, 0);
  const groups = (await f.people.marie.get('/api/sync')).body.expenseGroups;
  assert.equal(groups.length, 1);
  const [group] = groups;
  assert.equal(group.access, 'owner');
  assert.deepEqual(group.members.map((m) => m.displayName), ['Marie'], 'partagé avec personne');
  assert.deepEqual(group.people.map((p) => [p.name, p.userId]), [['Marie', f.ids.marie], ['Paul', null], ['Hugo', null]]);
  const byName = Object.fromEntries(group.people.map((p) => [p.name, p.id]));
  const map = balances(group);
  assert.deepEqual([map.get(byName.Marie), map.get(byName.Paul), map.get(byName.Hugo) ?? 0], [3000, -3000, 0], 'mêmes soldes que chez Léa');
  assert.deepEqual(group.expenses.map((e) => e.title).sort(), ['Gîte', 'Resto']);
  assert.equal(group.repayments.length, 1);
  // Une deuxième fois : déjà là (même nom)
  const again = await upload(f.app, f.people.marie, buffer);
  assert.equal(again.body.add.expenseGroups, 0);
  assert.deepEqual(again.body.already.expenseGroups, { count: 1, names: ['Annecy'] });
  // Annuler l'import : le groupe va à la corbeille
  const undone = await f.people.marie.post('/api/me/import/annuler', { import: done.body.import });
  assert.equal(undone.status, 200);
  assert.equal((await f.people.marie.get('/api/sync')).body.expenseGroups.filter((g) => !g.deletedAt).length, 0);
});

test('historique : la fiche d\'une dépense et celle d\'un remboursement disent qui les a ajoutés et modifiés, et quand', () => {
  const parts = fs.readFileSync(new URL('../public/js/screens/expense-parts.js', import.meta.url), 'utf8');
  assert.match(parts, /export function historyLine\(entry, kind\)/);
  assert.match(parts, /entry\.updatedAt && entry\.updatedAt !== entry\.createdAt/);
  assert.match(fs.readFileSync(new URL('../public/js/screens/expense-sheet.js', import.meta.url), 'utf8'), /historyLine\(expense, 'expense'\)/);
  assert.match(fs.readFileSync(new URL('../public/js/screens/expense-repayment.js', import.meta.url), 'utf8'), /historyLine\(repayment, 'repayment'\)/);
});
