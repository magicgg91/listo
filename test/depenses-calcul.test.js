// Dépenses à partager, partie 3 : dépenses et répartition (carte « Dépenses
// 3/10 »). Le calcul (expense-calc.js) est le même sur le téléphone et sur
// le serveur : parts égales, montants, parts ; centimes en trop donnés dans
// l'ordre des personnes ; la somme des parts fait toujours le total.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import {
  prorate, expenseShares, expenseProblem, readExpense, balances, transfers, groupTotals, parseAmount, amountInputValue, formatAmount, isExpenseDate,
} from '../public/js/expense-calc.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const uuid = () => crypto.randomUUID();
const pass = (name) => `MotDePasse-${name}`;
const PEOPLE = [{ id: 'l', position: 0 }, { id: 'h', position: 1 }, { id: 'c', position: 2 }, { id: 'p', position: 3 }];
const entries = (map) => Object.fromEntries(map);
const expense = (fields) => ({ title: 'Resto', date: '2026-12-12', total: 18400, split: 'equal', paid: [{ personId: 'h', amount: 18400 }], shares: PEOPLE.map((p) => ({ personId: p.id, value: 1 })), ...fields });

// --- Calcul pur ---

test('calcul : parts égales, montants, parts ; arrondis dans l\'ordre des personnes', () => {
  assert.deepEqual(entries(expenseShares(expense(), PEOPLE)), { l: 4600, h: 4600, c: 4600, p: 4600 });
  // 10,00 € entre 3 : le centime en trop va à la première personne du groupe
  const three = expense({ total: 1000, paid: [{ personId: 'l', amount: 1000 }], shares: ['p', 'c', 'h'].map((id) => ({ personId: id, value: 1 })) });
  assert.deepEqual(entries(expenseShares(three, PEOPLE)), { h: 334, c: 333, p: 333 });
  // Parts : 2, 1, 1
  assert.deepEqual(entries(prorate(24000, [{ personId: 'l', value: 2 }, { personId: 'h', value: 1 }, { personId: 'c', value: 1 }], PEOPLE)), { l: 12000, h: 6000, c: 6000 });
  // Toujours le total, au centime près
  for (let total = 1; total < 400; total += 7) {
    for (const weights of [[1, 1, 1], [3, 1, 2, 5], [99, 1]]) {
      const shares = prorate(total, weights.map((value, i) => ({ personId: PEOPLE[i].id, value })), PEOPLE);
      assert.equal([...shares.values()].reduce((s, v) => s + v, 0), total, `${total} ${weights}`);
    }
  }
  // Montants : tels quels
  const amounts = expense({ split: 'amounts', shares: [{ personId: 'l', value: 10000 }, { personId: 'p', value: 8400 }] });
  assert.deepEqual(entries(expenseShares(amounts, PEOPLE)), { l: 10000, p: 8400 });
  // Le même résultat quel que soit l'ordre des lignes reçues
  const shuffled = expense({ total: 1001, shares: [...PEOPLE].reverse().map((p) => ({ personId: p.id, value: 1 })) });
  assert.deepEqual(entries(expenseShares(shuffled, PEOPLE)), { l: 251, h: 250, c: 250, p: 250 });
});

test('calcul : une dépense incomplète est refusée, avec la raison', () => {
  assert.equal(expenseProblem(expense(), PEOPLE), null);
  const cases = [
    [{ title: '' }, 'ops.titreDepenseInvalide'],
    [{ title: 'x'.repeat(101) }, 'ops.titreDepenseInvalide'],
    [{ date: '2026-02-30' }, 'ops.dateDepenseInvalide'],
    [{ date: '1999-12-31' }, 'ops.dateDepenseInvalide'],
    [{ total: 0 }, 'ops.montantInvalide'],
    [{ total: 12.5 }, 'ops.montantInvalide'],
    [{ split: 'autre' }, 'ops.repartitionInvalide'],
    [{ paid: [] }, 'ops.payeurInvalide'],
    [{ paid: [{ personId: 'x', amount: 18400 }] }, 'ops.payeurInvalide'],
    [{ paid: [{ personId: 'h', amount: 9200 }, { personId: 'h', amount: 9200 }] }, 'ops.payeurInvalide'],
    [{ paid: [{ personId: 'h', amount: 9000 }, { personId: 'l', amount: 9000 }] }, 'ops.payeSomme'],
    [{ shares: [] }, 'ops.pourQuiInvalide'],
    [{ shares: [{ personId: 'h', value: 2 }] }, 'ops.pourQuiInvalide'],
    [{ split: 'parts', shares: [{ personId: 'h', value: 100 }] }, 'ops.pourQuiInvalide'],
    [{ split: 'amounts', shares: [{ personId: 'h', value: 18000 }] }, 'ops.partsSomme'],
  ];
  for (const [fields, code] of cases) assert.equal(expenseProblem(expense(fields), PEOPLE), code, JSON.stringify(fields));
  for (const [key] of cases.map(([, code]) => [code])) assert.ok(fr[key] && en[key], key);
  // Champs reçus : seuls ceux d'une dépense sont gardés ; titre nettoyé
  const read = readExpense({ title: '  Taxi \n gare ', date: '2026-12-12', total: 900, split: 'equal', paid: [{ personId: 'H', amount: 900, extra: 1 }], shares: [{ personId: 'h', value: 1 }], secret: 'x' });
  assert.deepEqual(read, { title: 'Taxi gare', date: '2026-12-12', total: 900, split: 'equal', paid: [{ personId: 'h', amount: 900 }], shares: [{ personId: 'h', value: 1 }] });
  assert.equal(isExpenseDate('2028-02-29'), true);
  assert.equal(isExpenseDate('2027-02-29'), false);
});

test('calcul : soldes et virements qui remettent tout à zéro', () => {
  const group = {
    people: PEOPLE,
    expenses: [expense(), expense({ total: 24000, split: 'parts', paid: [{ personId: 'l', amount: 15000 }, { personId: 'h', amount: 9000 }], shares: [{ personId: 'l', value: 2 }, { personId: 'h', value: 1 }, { personId: 'c', value: 1 }] })],
    repayments: [{ from: 'c', to: 'l', amount: 1000 }],
  };
  const balance = balances(group);
  assert.equal([...balance.values()].reduce((s, v) => s + v, 0), 0, 'la somme des soldes est nulle');
  assert.equal(balance.get('h'), 18400 + 9000 - 4600 - 6000);
  assert.equal(balance.get('l'), 15000 - 4600 - 12000 - 1000);
  assert.equal(balance.get('c'), -4600 - 6000 + 1000);
  const moves = transfers(balance, PEOPLE);
  const after = new Map(balance);
  for (const m of moves) {
    after.set(m.from, after.get(m.from) + m.amount);
    after.set(m.to, after.get(m.to) - m.amount);
  }
  assert.ok([...after.values()].every((v) => v === 0), 'tous à zéro');
  assert.ok(moves.length <= [...balance.values()].filter((v) => v !== 0).length - 1, 'au plus une personne de moins');
  assert.deepEqual(groupTotals(group, 'l'), { total: 42400, mine: 4600 + 12000 });
});

test('montants : lus et écrits dans la devise et la langue', () => {
  for (const [text, eur, jpy] of [['184', 18400, 184], ['184,5', 18450, null], ['184.50', 18450, null], ['1 234,56', 123456, null], ['1.234,56', 123456, null],
    ['1,234.56', 123456, null], ['1.234', 123400, 1234], [',5', 50, null], ['0,001', null, null], ['-3', null, null], ['abc', null, null], ['', null, null]]) {
    assert.equal(parseAmount(text, 'EUR'), eur, `EUR ${text}`);
    assert.equal(parseAmount(text, 'JPY'), jpy, `JPY ${text}`);
  }
  assert.equal(amountInputValue(18400, 'EUR', 'fr-FR'), '184,00');
  assert.equal(amountInputValue(18400, 'EUR', 'en-GB'), '184.00');
  assert.equal(formatAmount(1800, 'GBP', 'en-GB'), '£18.00');
  assert.match(formatAmount(18400, 'EUR', 'fr-FR'), /^184,00\s€$/);
  assert.match(formatAmount(1200, 'JPY', 'fr-FR'), /^1\s200\s¥$/);
});

// --- Serveur ---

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
  const [groupId, me, paul] = [uuid(), uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: me, name: 'Annecy' });
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' });
  Object.assign(h, { groupId, me, paul });
  return h;
}
const fieldsFor = (h, extra = {}) => ({
  title: 'Restaurant', date: '2026-12-12', total: 18400, split: 'equal',
  paid: [{ personId: h.me, amount: 18400 }], shares: [{ personId: h.me, value: 1 }, { personId: h.paul, value: 1 }], ...extra,
});

test('serveur : ajouter, modifier, supprimer une dépense ; décrite champ par champ', async (t) => {
  const h = await setup(t);
  const expenseId = uuid();
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId, fields: { ...fieldsFor(h), secret: 'x' } });
  let group = await groupOf(h.lea, h.groupId);
  assert.equal(group.version, 3);
  assert.deepEqual(Object.keys(group.expenses[0]).sort(), ['createdAt', 'createdBy', 'createdByName', 'date', 'id', 'paid', 'shares', 'split', 'title', 'total', 'updatedAt', 'updatedBy', 'updatedByName']);
  assert.equal(group.expenses[0].createdByName, 'Léa');
  // Déjà là : 409 ; invalide : 400 avec la raison
  assert.equal((await one(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId, fields: fieldsFor(h) })).status, 409);
  const bad = await one(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: fieldsFor(h, { paid: [{ personId: h.me, amount: 100 }] }) });
  assert.deepEqual([bad.status, bad.code], [400, 'ops.payeSomme']);
  const stranger = await one(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: fieldsFor(h, { shares: [{ personId: uuid(), value: 1 }] }) });
  assert.deepEqual([stranger.status, stranger.code], [400, 'ops.pourQuiInvalide'], 'une personne d\'un autre groupe');
  // Modifier : tout est remplacé
  await ok(h.lea, { type: 'expense.update', groupId: h.groupId, expenseId, fields: fieldsFor(h, { title: 'Chalet', split: 'parts', shares: [{ personId: h.me, value: 2 }, { personId: h.paul, value: 1 }] }) });
  group = await groupOf(h.lea, h.groupId);
  assert.deepEqual([group.expenses[0].title, group.expenses[0].split, group.expenses[0].shares.map((s) => s.value).sort()], ['Chalet', 'parts', [1, 2]]);
  // Paul figure dans une dépense : on ne peut plus le retirer, ni changer la devise
  assert.equal((await one(h.lea, { type: 'expensePerson.remove', groupId: h.groupId, personId: h.paul })).status, 409);
  assert.equal((await one(h.lea, { type: 'expenseGroup.update', groupId: h.groupId, currency: 'GBP' })).status, 409);
  // Un groupe qu'on ne voit pas : inconnu
  assert.equal((await one(h.hugo, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: fieldsFor(h) })).status, 404);
  assert.equal((await one(h.hugo, { type: 'expense.delete', groupId: h.groupId, expenseId })).status, 404);
  // Supprimer ; une deuxième fois : 404
  await ok(h.lea, { type: 'expense.delete', groupId: h.groupId, expenseId });
  assert.equal((await one(h.lea, { type: 'expense.delete', groupId: h.groupId, expenseId })).status, 404);
  assert.equal((await groupOf(h.lea, h.groupId)).expenses.length, 0);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM expense_paid').pluck().get(), 0, 'lignes liées effacées');
  // Dépenses désactivées : refusé
  await ok(h.lea, { type: 'account.features', expenses: false });
  assert.equal((await one(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: fieldsFor(h) })).status, 403);
});

test('serveur : Contributeur, seulement ses dépenses ; Lecture seule, aucune', async (t) => {
  const h = await setup(t);
  const theirs = uuid();
  await ok(h.lea, { type: 'expense.create', groupId: h.groupId, expenseId: theirs, fields: fieldsFor(h) });
  // (le partage arrive avec la partie 5 : Hugo est ajouté directement en base)
  const share = (access) => {
    h.app.db.prepare('DELETE FROM expense_group_members WHERE group_id = ? AND user_id = ?').run(h.groupId, h.ids.hugo);
    h.app.db.prepare('INSERT INTO expense_group_members (group_id, user_id, access, added_at) VALUES (?, ?, ?, ?)').run(h.groupId, h.ids.hugo, access, new Date().toISOString());
    h.app.db.prepare('INSERT OR IGNORE INTO expense_people (id, group_id, user_id, name, position, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(uuid(), h.groupId, h.ids.hugo, 'Hugo', 5, new Date().toISOString());
  };
  share('contribution');
  const mine = uuid();
  await ok(h.hugo, { type: 'expense.create', groupId: h.groupId, expenseId: mine, fields: fieldsFor(h) });
  await ok(h.hugo, { type: 'expense.update', groupId: h.groupId, expenseId: mine, fields: fieldsFor(h, { title: 'Le mien' }) });
  const other = await one(h.hugo, { type: 'expense.update', groupId: h.groupId, expenseId: theirs, fields: fieldsFor(h, { title: 'Non' }) });
  assert.deepEqual([other.status, other.code], [403, 'ops.depensePasLaVotre']);
  assert.equal((await one(h.hugo, { type: 'expense.delete', groupId: h.groupId, expenseId: theirs })).status, 403);
  share('lecture');
  assert.equal((await one(h.hugo, { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: fieldsFor(h) })).status, 403);
  assert.equal((await one(h.hugo, { type: 'expense.delete', groupId: h.groupId, expenseId: mine })).status, 403);
  share('modification');
  await ok(h.hugo, { type: 'expense.update', groupId: h.groupId, expenseId: theirs, fields: fieldsFor(h, { title: 'Modifiée par Hugo' }) });
});

test('téléphone : la copie locale calcule comme le serveur', async (t) => {
  const { emptyExpenses, applyExpenseOp, loadExpenses } = await import('../public/js/expense-store.js');
  const h = await setup(t);
  const state = emptyExpenses();
  loadExpenses(state, (await h.lea.get('/api/sync')).body, { full: true });
  const user = { id: h.ids.lea, displayName: 'Léa' };
  const [a, b] = [uuid(), uuid()];
  const list = [
    { type: 'expense.create', groupId: h.groupId, expenseId: a, fields: fieldsFor(h, { date: '2026-12-10' }) },
    { type: 'expense.create', groupId: h.groupId, expenseId: b, fields: fieldsFor(h, { title: 'Taxi', total: 1001, paid: [{ personId: h.paul, amount: 1001 }] }) },
    { type: 'expense.create', groupId: h.groupId, expenseId: uuid(), fields: fieldsFor(h, { total: 0 }) }, // refusé
    { type: 'expense.update', groupId: h.groupId, expenseId: a, fields: fieldsFor(h, { date: '2026-12-10', split: 'amounts', shares: [{ personId: h.me, value: 18000 }, { personId: h.paul, value: 400 }] }) },
  ];
  for (const op of list) applyExpenseOp(state, op, { user, now: new Date().toISOString() });
  assert.deepEqual((await ops(h.lea, list)).map((r) => r.status), [200, 200, 400, 200]);
  const server = await groupOf(h.lea, h.groupId);
  const local = state.expenseGroups.get(h.groupId);
  const shape = (g) => g.expenses.map((e) => [e.id, e.title, e.date, e.total, e.split, e.paid, [...e.shares].sort((x, y) => (x.personId < y.personId ? -1 : 1))]);
  assert.deepEqual(shape(local), shape(server), 'mêmes dépenses, même ordre');
  assert.equal(local.version, server.version);
  assert.deepEqual(entries(balances(local)), entries(balances(server)));
  applyExpenseOp(state, { type: 'expense.delete', groupId: h.groupId, expenseId: b }, { user, now: new Date().toISOString() });
  assert.deepEqual(state.expenseGroups.get(h.groupId).expenses.map((e) => e.id), [a]);
});

test('écrans : fenêtre d\'une dépense, liste, raccourci N ; fichiers servis ; textes fr/en', async () => {
  const fs = await import('node:fs');
  const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const sw = read('public/sw.js');
  for (const file of ['/js/expense-calc.js', '/js/screens/expense-sheet.js']) assert.ok(sw.includes(`'${file}'`), file);
  for (const file of ['public/js/screens/expense-sheet.js', 'public/js/screens/expense-group.js', 'public/js/expense-calc.js']) {
    assert.doesNotMatch(read(file), /innerHTML|insertAdjacentHTML|\.focus\(/, file);
  }
  // Le calcul ne dépend d'aucun écran (module « pur »)
  assert.doesNotMatch(read('public/js/expense-calc.js'), /from '\.\/(app|ui|dom|api|store)\.js'/);
  assert.match(read('public/js/shortcuts.js'), /location\.hash\.startsWith\('#\/depenses\/'\) && visible\(expense\)/);
  for (const key of ['depenses.depense.nouvelle', 'depenses.depense.reste', 'depenses.depense.repartition.parts', 'raccourcis.depenses.nouvelle']) assert.ok(fr[key] && en[key], key);
});
