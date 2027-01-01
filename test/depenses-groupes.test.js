// Dépenses à partager, partie 2 : groupes et personnes (carte « Dépenses
// 2/10 »). Un groupe a un nom, une devise et des personnes (comptes ou
// simples noms) ; il va à la corbeille, se restaure, s'efface. Chaque
// opération relit le groupe et le droit du compte ; un groupe qu'on ne voit
// pas est inconnu.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import {
  expenseRights, mayEditEntry, isCurrency, currencyDigits, currencyCodes, cleanGroupName, cleanPersonName, nameKey, nameTaken, peopleInOrder, personOfUser,
  COMMON_CURRENCIES, DEFAULT_CURRENCY,
} from '../public/js/expenses.js';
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
const refused = async (client, op) => {
  const result = await one(client, op);
  return [result.status, result.code];
};

// Gabriel (Admin), Léa et Hugo (Utilisateurs), avec « Dépenses » activée
// pour Léa et Hugo
async function family(t) {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app, { username: 'g.admin' });
  const h = { app, gabriel, ids: {} };
  for (const [name, display] of [['lea', 'Léa'], ['hugo', 'Hugo']]) {
    h.ids[name] = await addUser(app.db, { username: `${name}.login`, password: pass(name), displayName: display });
    h[name] = app.client();
    await login(h[name], `${name}.login`, pass(name));
    await ok(h[name], { type: 'account.features', expenses: true });
  }
  return h;
}
const groupOf = async (client, id) => (await client.get('/api/sync')).body.expenseGroups.find((group) => group.id === id);

// --- Règles pures ---

test('règles : rôles, devises, noms', () => {
  assert.deepEqual(Object.entries(expenseRights('owner')).filter(([, v]) => v).map(([k]) => k), ['view', 'rename', 'share', 'trash', 'people', 'addEntries', 'editAll', 'ownState']);
  assert.deepEqual(Object.entries(expenseRights('editor')).filter(([, v]) => v).map(([k]) => k), ['view', 'leave', 'people', 'addEntries', 'editAll', 'ownState']);
  assert.deepEqual(Object.entries(expenseRights('contributor')).filter(([, v]) => v).map(([k]) => k), ['view', 'leave', 'addEntries', 'ownState']);
  assert.deepEqual(Object.entries(expenseRights('reader')).filter(([, v]) => v).map(([k]) => k), ['view', 'leave', 'ownState']);
  assert.equal(expenseRights(null).view, false);
  assert.equal(mayEditEntry('contributor', 7, 7), true, 'le sien');
  assert.equal(mayEditEntry('contributor', 8, 7), false);
  assert.equal(mayEditEntry('editor', 8, 7), true);
  assert.equal(mayEditEntry('reader', 7, 7), false);
  assert.equal(DEFAULT_CURRENCY, 'EUR');
  for (const code of ['EUR', 'USD', 'GBP', 'JPY', 'CHF']) assert.ok(isCurrency(code), code);
  for (const code of ['eur', 'EURO', 'XYZ', '', null, 12]) assert.equal(isCurrency(code), false, String(code));
  assert.equal(currencyDigits('EUR'), 2);
  assert.equal(currencyDigits('JPY'), 0);
  assert.deepEqual(currencyCodes().slice(0, COMMON_CURRENCIES.length), COMMON_CURRENCIES);
  assert.equal(new Set(currencyCodes()).size, currencyCodes().length, 'aucune en double');
  assert.equal(cleanGroupName('  Week-end \n à   Annecy '), 'Week-end à Annecy');
  assert.equal(cleanGroupName(''), null);
  assert.equal(cleanGroupName('x'.repeat(61)), null);
  assert.equal(cleanPersonName('x'.repeat(41)), null);
  assert.equal(nameKey('Chloé'), nameKey('CHLOE'));
  const group = { people: [{ id: 'b', name: 'Paul', position: 1 }, { id: 'a', name: 'Léa', userId: 3, position: 0 }] };
  assert.equal(nameTaken(group, 'paul'), true);
  assert.equal(nameTaken(group, 'paul', 'b'), false, 'on renomme Paul lui-même');
  assert.deepEqual(peopleInOrder(group).map((p) => p.id), ['a', 'b']);
  assert.equal(personOfUser(group, 3).id, 'a');
});

// --- Serveur ---

test('groupe : créé avec son propriétaire comme première personne ; renommé ; devise ; personnes sans compte', async (t) => {
  const h = await family(t);
  const groupId = uuid();
  const lea = uuid();
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: lea, name: '  Week-end à Annecy ' });
  let group = await groupOf(h.lea, groupId);
  assert.equal(group.name, 'Week-end à Annecy');
  assert.equal(group.currency, 'EUR');
  assert.equal(group.access, 'owner');
  assert.deepEqual(group.people, [{ id: lea, userId: h.ids.lea, name: 'Léa', position: 0 }]);
  assert.deepEqual(group.members.map((m) => [m.displayName, m.role]), [['Léa', 'owner']]);
  assert.deepEqual([group.expenses, group.repayments, group.deletedAt], [[], [], null]);
  // Rejoué (même identifiant d'opération) : rien de plus ; même groupe : 409
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.create', groupId, personId: uuid(), name: 'Autre' }), [409, 'ops.groupeDepensesExisteDeja']);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.create', groupId: uuid(), personId: uuid(), name: ' ' }), [400, 'ops.nomGroupeDepensesInvalide']);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.create', groupId: uuid(), personId: uuid(), name: 'X', currency: 'XYZ' }), [400, 'ops.deviseInvalide']);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.create', groupId: 'abc', personId: uuid(), name: 'X' }), [400, 'ops.identifiantInvalide']);

  // Nom et devise (propriétaire)
  await ok(h.lea, { type: 'expenseGroup.update', groupId, name: 'Annecy', currency: 'CHF' });
  group = await groupOf(h.lea, groupId);
  assert.deepEqual([group.name, group.currency, group.version], ['Annecy', 'CHF', 2]);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.update', groupId }), [400, 'ops.rienAModifier']);

  // Personnes sans compte : nom unique (majuscules et accents ignorés,
  // prénoms des comptes compris)
  const paul = uuid();
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' });
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.add', groupId, personId: uuid(), name: 'PAUL' }), [409, 'ops.nomPersonneDejaPris']);
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.add', groupId, personId: uuid(), name: 'lea' }), [409, 'ops.nomPersonneDejaPris']);
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.add', groupId, personId: paul, name: 'Autre' }), [409, 'ops.personneExisteDeja']);
  const chloe = uuid();
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: chloe, name: 'Chloé' });
  await ok(h.lea, { type: 'expensePerson.rename', groupId, personId: paul, name: 'Paulo' });
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.rename', groupId, personId: paul, name: 'chloe' }), [409, 'ops.nomPersonneDejaPris']);
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.rename', groupId, personId: lea, name: 'Léa B.' }), [403, 'ops.personneCompteNonRenommable']);
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.remove', groupId, personId: lea }), [403, 'ops.personneCompteRetraitPartage']);
  await ok(h.lea, { type: 'expensePerson.remove', groupId, personId: chloe });
  group = await groupOf(h.lea, groupId);
  assert.deepEqual(group.people.map((p) => [p.name, p.position, p.userId]), [['Léa', 0, h.ids.lea], ['Paulo', 1, null]]);
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.remove', groupId, personId: chloe }), [404, 'ops.personneIntrouvable']);
  // Une personne qui figure dans une dépense ne se retire pas
  const now = new Date().toISOString();
  h.app.db.prepare("INSERT INTO expenses (id, group_id, title, date, total, split, created_by, created_at, updated_at) VALUES ('e1', ?, 'Resto', '2026-10-16', 1000, 'equal', ?, ?, ?)").run(groupId, h.ids.lea, now, now);
  h.app.db.prepare("INSERT INTO expense_shares (expense_id, person_id, value) VALUES ('e1', ?, 1)").run(paul);
  assert.deepEqual(await refused(h.lea, { type: 'expensePerson.remove', groupId, personId: paul }), [409, 'ops.personneUtilisee']);
  // La devise ne change plus une fois qu'il y a des dépenses
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.update', groupId, currency: 'EUR' }), [409, 'ops.deviseGroupeUtilisee']);
  await ok(h.lea, { type: 'expenseGroup.update', groupId, name: 'Annecy 2027', currency: 'CHF' });
});

test('droits : un groupe qu\'on ne voit pas est inconnu ; fonction désactivée : refus, rien n\'est envoyé', async (t) => {
  const h = await family(t);
  const groupId = uuid();
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: uuid(), name: 'Resto' });
  assert.equal(await groupOf(h.hugo, groupId), undefined);
  assert.deepEqual(await refused(h.hugo, { type: 'expenseGroup.update', groupId, name: 'Pris' }), [404, 'ops.groupeDepensesIntrouvable']);
  assert.deepEqual(await refused(h.hugo, { type: 'expensePerson.add', groupId, personId: uuid(), name: 'Zoé' }), [404, 'ops.groupeDepensesIntrouvable']);
  assert.deepEqual(await refused(h.hugo, { type: 'expenseGroup.delete', groupId }), [404, 'ops.groupeDepensesIntrouvable']);
  assert.deepEqual(await refused(h.gabriel, { type: 'expenseGroup.update', groupId, name: 'Admin' }), [403, 'ops.depensesCoupees'], 'l\'Admin n\'a aucun droit en plus (et ses dépenses sont désactivées)');
  // Léa désactive « Dépenses » : rien n'est envoyé, tout est refusé, rien n'est effacé
  await ok(h.lea, { type: 'account.features', expenses: false });
  const sync = (await h.lea.get('/api/sync')).body;
  assert.deepEqual([sync.expenseGroups, sync.expenseGroupIds, sync.expenseMine], [[], [], {}]);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.update', groupId, name: 'Coupé' }), [403, 'ops.depensesCoupees']);
  await ok(h.lea, { type: 'account.features', expenses: true });
  assert.equal((await groupOf(h.lea, groupId)).name, 'Resto');
});

test('corbeille : supprimer, restaurer, supprimer définitivement ; ménage au bout de 30 jours ; journal', async (t) => {
  const h = await family(t);
  const [a, b] = [uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId: a, personId: uuid(), name: 'A' });
  await ok(h.lea, { type: 'expenseGroup.create', groupId: b, personId: uuid(), name: 'B' });
  await ok(h.lea, { type: 'expenseGroup.delete', groupId: a });
  assert.ok((await groupOf(h.lea, a)).deletedAt, 'dans la corbeille, toujours envoyé à son propriétaire');
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.update', groupId: a, name: 'Z' }), [404, 'ops.groupeDepensesIntrouvable']);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.delete', groupId: a }), [404, 'ops.groupeDepensesIntrouvable']);
  await ok(h.lea, { type: 'expenseGroup.restore', groupId: a });
  await ok(h.lea, { type: 'expenseGroup.restore', groupId: a }); // rejouable
  assert.equal((await groupOf(h.lea, a)).deletedAt, null);
  // Supprimer définitivement : seulement ce qui est dans MA corbeille
  await ok(h.lea, { type: 'expenseGroup.delete', groupId: a });
  assert.equal((await ok(h.hugo, { type: 'expenseGroup.purge', groupIds: [a] })).purged, 0);
  assert.equal((await ok(h.lea, { type: 'expenseGroup.purge', groupIds: [a, b] })).purged, 1, 'b n\'est pas dans la corbeille');
  assert.deepEqual((await h.lea.get('/api/sync')).body.expenseGroupIds, [b]);
  // Ménage : 30 jours après la mise à la corbeille
  await ok(h.lea, { type: 'expenseGroup.delete', groupId: b });
  // (la date de mise à la corbeille reculée : les sessions, elles, expireraient)
  const back = (days) => h.app.db.prepare('UPDATE expense_groups SET deleted_at = ? WHERE id = ?').run(new Date(h.app.clock.now - days * 24 * 3600 * 1000).toISOString(), b);
  back(29);
  assert.equal(h.app.ctx.expenses.purgeDeleted().groups, 0);
  back(31);
  assert.deepEqual(await refused(h.lea, { type: 'expenseGroup.restore', groupId: b }), [404, 'ops.groupeDepensesIntrouvable']);
  assert.equal(h.app.ctx.expenses.purgeDeleted().groups, 1);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM expense_people').pluck().get(), 0, 'personnes effacées avec leur groupe');
  const journal = h.app.logs.join('\n');
  assert.match(journal, /expense_group_deleted user="lea\.login" group="[0-9a-f-]{36}"/);
  assert.match(journal, /expense_group_restored user="lea\.login"/);
  assert.match(journal, /expense_group_purged user="lea\.login"/);
  assert.doesNotMatch(journal, /Week-end|name=/, 'ni nom ni titre dans le journal');
});

test('textes de refus : en français et en anglais', () => {
  for (const key of ['ops.depensesNonAutorisees', 'ops.depensesCoupees', 'ops.depensesTropVite', 'ops.groupeDepensesIntrouvable', 'ops.groupeDepensesLectureSeule', 'ops.groupeDepensesProprietaireSeulement',
    'ops.groupeDepensesExisteDeja', 'ops.groupesDepensesLimite', 'ops.groupesDepensesInvalides', 'ops.nomGroupeDepensesInvalide', 'ops.deviseInvalide', 'ops.deviseGroupeUtilisee',
    'ops.personneIntrouvable', 'ops.personneExisteDeja', 'ops.nomPersonneInvalide', 'ops.nomPersonneDejaPris', 'ops.personnesLimite', 'ops.personneCompteNonRenommable',
    'ops.personneCompteRetraitPartage', 'ops.personneUtilisee']) {
    assert.ok(fr[key] && en[key], key);
  }
});

// --- Téléphone : copie locale (expense-store.js), même effet que le serveur ---

test('téléphone : les opérations changent la copie locale comme le serveur ; la synchronisation la remet d\'aplomb', async (t) => {
  const { emptyExpenses, applyExpenseOp, loadExpenses, liveExpenseGroups, trashedExpenseGroups, expensesSnapshot, expensesFromSnapshot, EXPENSE_OP_TYPES } = await import('../public/js/expense-store.js');
  const { EXPENSE_OP_PREFIXES } = await import('../server/expenses.js');
  const h = await family(t);
  assert.ok(EXPENSE_OP_TYPES.every((type) => EXPENSE_OP_PREFIXES.some((prefix) => type.startsWith(prefix))));
  const serverHandlers = Object.keys(h.app.ctx.expenses.handlers).sort();
  assert.deepEqual([...EXPENSE_OP_TYPES].sort(), serverHandlers, 'une opération du téléphone pour chaque opération du serveur');

  const state = emptyExpenses();
  const user = { id: h.ids.lea, displayName: 'Léa' };
  const now = '2026-10-16T12:00:00.000Z';
  const [groupId, me, paul] = [uuid(), uuid(), uuid()];
  const list = [
    { type: 'expenseGroup.create', groupId, personId: me, name: ' Resto ' },
    { type: 'expenseGroup.update', groupId, name: 'Resto du 20', currency: 'GBP' },
    { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' },
    { type: 'expensePerson.add', groupId, personId: uuid(), name: 'paul' }, // refusé : nom pris
    { type: 'expensePerson.rename', groupId, personId: paul, name: 'Paulo' },
    { type: 'expensePerson.rename', groupId, personId: me, name: 'Autre' }, // refusé : un compte
  ];
  for (const op of list) applyExpenseOp(state, op, { user, now });
  // Les mêmes opérations au serveur
  const results = await ops(h.lea, list);
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200, 409, 200, 403]);
  const server = await groupOf(h.lea, groupId);
  const local = state.expenseGroups.get(groupId);
  for (const key of ['name', 'currency', 'access', 'version']) assert.deepEqual(local[key], server[key], key);
  assert.deepEqual(local.people.map((p) => [p.id, p.name, p.userId, p.position]), server.people.map((p) => [p.id, p.name, p.userId, p.position]));
  assert.deepEqual(liveExpenseGroups(state).map((g) => g.id), [groupId]);

  // Corbeille, puis effacement
  applyExpenseOp(state, { type: 'expenseGroup.delete', groupId }, { user, now });
  assert.deepEqual([liveExpenseGroups(state).length, trashedExpenseGroups(state).length], [0, 1]);
  applyExpenseOp(state, { type: 'expenseGroup.restore', groupId }, { user, now });
  assert.equal(liveExpenseGroups(state).length, 1);
  applyExpenseOp(state, { type: 'expensePerson.remove', groupId, personId: paul }, { user, now });
  assert.equal(state.expenseGroups.get(groupId).people.length, 1);

  // Copie hors ligne, puis la synchronisation remplace tout
  const copy = emptyExpenses();
  expensesFromSnapshot(copy, JSON.parse(JSON.stringify(expensesSnapshot(state))));
  assert.equal(copy.expenseGroups.get(groupId).name, 'Resto du 20');
  loadExpenses(copy, (await h.lea.get('/api/sync')).body, { full: true });
  assert.deepEqual(copy.expenseGroups.get(groupId).people.map((p) => p.name), ['Léa', 'Paulo'], 'Paulo est toujours au serveur');
  loadExpenses(copy, { expenseGroups: [], expenseGroupIds: [], expenseMine: {} }, { full: false });
  assert.equal(copy.expenseGroups.size, 0, 'plus visible : oublié');
});

test('écrans : routes, parents, menu de gauche, corbeille, fichiers servis ; textes fr/en', async () => {
  const fs = await import('node:fs');
  const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const router = read('public/js/router.js');
  assert.match(router, /\{ name: 'expenseSettings', path: '\/depenses\/:id\/reglages' \},\s*\{ name: 'expenseGroup', path: '\/depenses\/:id' \},/);
  const app = read('public/js/app.js');
  assert.match(app, /case 'expenseGroup': mount\(\(onLeave\) => renderExpenseGroup\(params\.id, onLeave\)\); break;/);
  assert.match(app, /case 'expenseSettings': mount\(\(onLeave\) => renderExpenseSettings\(params\.id, onLeave\)\); break;/);
  assert.match(read('public/js/live.js'), /source\.addEventListener\('expense', \(\) => scheduleSync\(\)\);/);
  assert.match(read('server/events.js'), /function notifyExpenses\(userIds\) \{[\s\S]*?!usesExpenses\(userId\)/, 'temps réel : jamais à qui n\'utilise pas les dépenses');
  const sw = read('public/sw.js');
  for (const file of ['/js/expenses.js', '/js/expense-store.js', '/js/expense-actions.js', '/js/screens/expense-group.js', '/js/screens/expense-settings.js', '/js/screens/expense-parts.js', '/js/screens/expense-trash.js']) {
    assert.ok(sw.includes(`'${file}'`), file);
  }
  // Jamais de HTML dans les écrans des dépenses
  for (const file of ['expenses', 'expense-group', 'expense-settings', 'expense-parts', 'expense-trash']) {
    assert.doesNotMatch(read(`public/js/screens/${file}.js`), /innerHTML|insertAdjacentHTML/, file);
  }
  // Kit : les composants de la maquette, dans les deux copies
  for (const file of ['design/listo.css', 'public/css/listo.css']) assert.match(read(file), /\.exp-card__foot \{[^}]+\}/, file);
  const { default: frDepenses } = await import('../public/js/i18n/fr/depenses.js');
  const { default: enDepenses } = await import('../public/js/i18n/en/depenses.js');
  assert.deepEqual(Object.keys(frDepenses).sort(), Object.keys(enDepenses).sort(), 'les mêmes textes en anglais');
  assert.equal(fr['depenses.nombreDepenses'] && typeof fr['depenses.nombreDepenses'], 'object');
});
