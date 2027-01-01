// Dépenses à partager, partie 4 : soldes et remboursements (carte
// « Dépenses 4/10 »). « Remboursé » note un remboursement, qui compte dans
// les soldes ; les virements proposés remettent tout à zéro.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { balances, transfers, readRepayment, repaymentProblem } from '../public/js/expense-calc.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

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

async function setup(t) {
  const app = await startTestApp(t);
  await setupAdmin(app, { username: 'g.admin' });
  const h = { app, ids: {} };
  for (const [name, display] of [['lea', 'Léa'], ['hugo', 'Hugo']]) {
    h.ids[name] = await addUser(app.db, { username: `${name}.login`, password: pass(name), displayName: display });
    h[name] = app.client();
    await login(h[name], `${name}.login`, pass(name));
    await ok(h[name], { type: 'account.features', expenses: true });
  }
  const [groupId, me, paul, chloe] = [uuid(), uuid(), uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: me, name: 'Annecy' });
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' });
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: chloe, name: 'Chloé' });
  // Léa a payé 90 € pour les trois
  await ok(h.lea, { type: 'expense.create', groupId, expenseId: uuid(), fields: { title: 'Resto', date: '2026-12-12', total: 9000, split: 'equal', paid: [{ personId: me, amount: 9000 }], shares: [me, paul, chloe].map((id) => ({ personId: id, value: 1 })) } });
  Object.assign(h, { groupId, me, paul, chloe });
  return h;
}

test('calcul : un remboursement compte dans les soldes ; virements proposés', () => {
  const people = [{ id: 'l', position: 0 }, { id: 'p', position: 1 }, { id: 'c', position: 2 }];
  const group = { people, expenses: [{ total: 9000, split: 'equal', paid: [{ personId: 'l', amount: 9000 }], shares: people.map((p) => ({ personId: p.id, value: 1 })) }], repayments: [] };
  assert.deepEqual(Object.fromEntries(balances(group)), { l: 6000, p: -3000, c: -3000 });
  assert.deepEqual(transfers(balances(group), people), [{ from: 'p', to: 'l', amount: 3000 }, { from: 'c', to: 'l', amount: 3000 }]);
  group.repayments.push({ from: 'p', to: 'l', amount: 1000 });
  assert.deepEqual(Object.fromEntries(balances(group)), { l: 5000, p: -2000, c: -3000 });
  assert.deepEqual(transfers(balances(group), people), [{ from: 'c', to: 'l', amount: 3000 }, { from: 'p', to: 'l', amount: 2000 }], 'qui doit le plus d\'abord');
  assert.equal(repaymentProblem(readRepayment({ from: 'P', to: 'l', amount: 100, date: '2026-12-12' }), people), null);
  assert.equal(repaymentProblem(readRepayment({ from: 'l', to: 'l', amount: 100, date: '2026-12-12' }), people), 'ops.remboursementMemePersonne');
  assert.equal(repaymentProblem(readRepayment({ from: 'x', to: 'l', amount: 100, date: '2026-12-12' }), people), 'ops.remboursementPersonne');
  assert.equal(repaymentProblem(readRepayment({ from: 'p', to: 'l', amount: 0, date: '2026-12-12' }), people), 'ops.montantInvalide');
  assert.equal(repaymentProblem(readRepayment({ from: 'p', to: 'l', amount: 100, date: 'hier' }), people), 'ops.dateDepenseInvalide');
});

test('serveur : noter, modifier, supprimer un remboursement ; droits', async (t) => {
  const h = await setup(t);
  const repaymentId = uuid();
  await ok(h.lea, { type: 'repayment.create', groupId: h.groupId, repaymentId, fields: { from: h.paul, to: h.me, amount: 3000, date: '2026-12-13', extra: 'x' } });
  let group = await groupOf(h.lea, h.groupId);
  assert.deepEqual(Object.keys(group.repayments[0]).sort(), ['amount', 'createdAt', 'createdBy', 'createdByName', 'date', 'from', 'id', 'to', 'updatedAt', 'updatedBy', 'updatedByName']);
  assert.deepEqual(Object.fromEntries(balances(group)), { [h.me]: 3000, [h.paul]: 0, [h.chloe]: -3000 });
  assert.equal((await one(h.lea, { type: 'repayment.create', groupId: h.groupId, repaymentId, fields: { from: h.paul, to: h.me, amount: 3000, date: '2026-12-13' } })).status, 409);
  const same = await one(h.lea, { type: 'repayment.create', groupId: h.groupId, repaymentId: uuid(), fields: { from: h.me, to: h.me, amount: 3000, date: '2026-12-13' } });
  assert.deepEqual([same.status, same.code], [400, 'ops.remboursementMemePersonne']);
  // Partiel : modifié à 10 €
  await ok(h.lea, { type: 'repayment.update', groupId: h.groupId, repaymentId, fields: { from: h.paul, to: h.me, amount: 1000, date: '2026-12-13' } });
  group = await groupOf(h.lea, h.groupId);
  assert.equal(balances(group).get(h.paul), -2000);
  // Paul figure dans un remboursement : on ne peut pas le retirer
  assert.equal((await one(h.lea, { type: 'expensePerson.remove', groupId: h.groupId, personId: h.paul })).status, 409);
  // Groupe qu'on ne voit pas : inconnu
  assert.equal((await one(h.hugo, { type: 'repayment.delete', groupId: h.groupId, repaymentId })).status, 404);
  // Contributeur : seulement les siens (Hugo ajouté en base : le partage vient avec la partie 5)
  h.app.db.prepare('INSERT INTO expense_group_members (group_id, user_id, access, added_at) VALUES (?, ?, ?, ?)').run(h.groupId, h.ids.hugo, 'contribution', new Date().toISOString());
  const theirs = await one(h.hugo, { type: 'repayment.update', groupId: h.groupId, repaymentId, fields: { from: h.paul, to: h.me, amount: 500, date: '2026-12-13' } });
  assert.deepEqual([theirs.status, theirs.code], [403, 'ops.remboursementPasLeVotre']);
  const mine = uuid();
  await ok(h.hugo, { type: 'repayment.create', groupId: h.groupId, repaymentId: mine, fields: { from: h.chloe, to: h.me, amount: 3000, date: '2026-12-14' } });
  await ok(h.hugo, { type: 'repayment.delete', groupId: h.groupId, repaymentId: mine });
  // Supprimer ; une deuxième fois : 404
  await ok(h.lea, { type: 'repayment.delete', groupId: h.groupId, repaymentId });
  assert.equal((await one(h.lea, { type: 'repayment.delete', groupId: h.groupId, repaymentId })).status, 404);
  assert.equal((await groupOf(h.lea, h.groupId)).repayments.length, 0);
});

test('téléphone : la copie locale note les remboursements comme le serveur', async (t) => {
  const { emptyExpenses, applyExpenseOp, loadExpenses } = await import('../public/js/expense-store.js');
  const h = await setup(t);
  const state = emptyExpenses();
  loadExpenses(state, (await h.lea.get('/api/sync')).body, { full: true });
  const user = { id: h.ids.lea, displayName: 'Léa' };
  const [a, b] = [uuid(), uuid()];
  const list = [
    { type: 'repayment.create', groupId: h.groupId, repaymentId: a, fields: { from: h.paul, to: h.me, amount: 3000, date: '2026-12-13' } },
    { type: 'repayment.create', groupId: h.groupId, repaymentId: b, fields: { from: h.chloe, to: h.me, amount: 1500, date: '2026-12-14' } },
    { type: 'repayment.create', groupId: h.groupId, repaymentId: uuid(), fields: { from: h.chloe, to: h.chloe, amount: 1500, date: '2026-12-14' } }, // refusé
    { type: 'repayment.update', groupId: h.groupId, repaymentId: a, fields: { from: h.paul, to: h.me, amount: 2000, date: '2026-12-13' } },
    { type: 'repayment.delete', groupId: h.groupId, repaymentId: b },
  ];
  for (const op of list) applyExpenseOp(state, op, { user, now: new Date().toISOString() });
  assert.deepEqual((await ops(h.lea, list)).map((r) => r.status), [200, 200, 400, 200, 200]);
  const server = await groupOf(h.lea, h.groupId);
  const local = state.expenseGroups.get(h.groupId);
  const shape = (g) => g.repayments.map((r) => [r.id, r.from, r.to, r.amount, r.date]);
  assert.deepEqual(shape(local), shape(server));
  assert.equal(local.version, server.version);
  assert.deepEqual(Object.fromEntries(balances(local)), Object.fromEntries(balances(server)));
});

test('écrans : onglets, soldes, virements, fenêtre Remboursement, soldes des cartes et du menu de gauche ; textes', async () => {
  const fs = await import('node:fs');
  const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  assert.ok(read('public/sw.js').includes("'/js/screens/expense-repayment.js'"));
  const group = read('public/js/screens/expense-group.js');
  assert.match(group, /role: 'tablist'/);
  assert.match(group, /transfers\(balances\(group\), group\.people\)/, 'virements : le même calcul que le serveur');
  assert.match(group, /speak: t\('depenses\.rembourse\.lu', spoken\)/, '« Remboursé » dit quel virement');
  assert.match(read('public/js/screens/expenses.js'), /balanceBadge\(group, balance\)/);
  assert.match(read('public/js/screens/pc-side.js'), /EXPENSE_SCREENS\.includes\(selected\.name\) && expensesOn\(app\.data\.features\)/);
  for (const file of ['public/js/screens/expense-repayment.js', 'public/js/screens/expense-group.js']) {
    assert.doesNotMatch(read(file), /innerHTML|insertAdjacentHTML|\.focus\(/, file);
  }
  for (const key of ['ops.remboursementIntrouvable', 'ops.remboursementPasLeVotre', 'ops.remboursementExisteDeja', 'ops.remboursementPersonne', 'ops.remboursementMemePersonne',
    'depenses.solde.onVousDoit', 'depenses.solde.vousDevez', 'depenses.solde.aJour', 'depenses.regler', 'depenses.rembourse', 'depenses.remboursement.noter', 'navigation.depenses.nombre']) {
    assert.ok(fr[key] && en[key], key);
  }
});
