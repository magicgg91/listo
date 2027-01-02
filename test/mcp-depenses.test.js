// Dépenses à partager, partie 9 : assistants IA et API (carte « Dépenses
// 9/10 »). Quatre outils (server/mcp-expenses.js) : lire les groupes, un
// groupe (soldes, « Pour tout régler », dépenses, remboursements), ajouter
// une dépense, noter un remboursement. Mêmes contrôles que l'application,
// dans le même ordre que l'Agenda ; les personnes par leur nom ; jamais un
// numéro de compte, ni les sourdines.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { uuid, PASSWORD, connect, claude, data, EXPENSE_TOOL_NAMES } from './mcp-helpers.js';
import { READ_ONLY_GRANT, TOOLS } from '../server/mcp-tools.js';
import { API_TOOLS } from '../server/api-v1.js';
import {
  EXPENSE_TOOLS, EXPENSES_DATA_NOTICE, EXPENSES_OFF, EXPENSES_NOT_ALLOWED, EXPENSES_NEED_ALL_LISTS, EXPENSE_GROUP_NOT_FOUND, EXPENSE_WRITES_PER_HOUR,
} from '../server/mcp-expenses.js';
import { INSTRUCTIONS } from '../server/mcp.js';

const NAMES = EXPENSE_TOOL_NAMES;
const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);

async function family(t) {
  const app = await startTestApp(t, { config: { mcp: true } });
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1, password: PASSWORD } };
  for (const [key, name] of [['lea', 'Léa'], ['marc', 'Marc'], ['zoe', 'Zoé']]) {
    const id = await addUser(app.db, { username: `login-${key}`, password: `MotDePasse-${key}`, displayName: name });
    const client = app.client();
    await login(client, `login-${key}`, `MotDePasse-${key}`);
    people[key] = { client, id, password: `MotDePasse-${key}` };
  }
  const one = async (who, op) => (await people[who].client.post('/api/ops', { ops: [{ id: uuid(), ...op }] })).body.results[0];
  for (const who of ['lea', 'marc', 'zoe']) assert.equal((await one(who, { type: 'account.features', expenses: true })).status, 200);
  // « Annecy » de Léa : Léa, Paul (sans compte), Marc (contributeur), Zoé (lecture)
  const groupId = uuid();
  const [lea, paul] = [uuid(), uuid()];
  assert.equal((await one('lea', { type: 'expenseGroup.create', groupId, personId: lea, name: 'Annecy' })).status, 200);
  assert.equal((await one('lea', { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' })).status, 200);
  const res = await people.lea.client.request('PUT', `/api/expense-groups/${groupId}/members`, {
    userIds: [people.marc.id, people.zoe.id], access: { [people.marc.id]: 'contribution', [people.zoe.id]: 'lecture' },
  });
  assert.equal(res.status, 200, res.text);
  // Un resto de 90 € payé par Léa, pour Léa, Paul et Marc
  const group = (await people.lea.client.get('/api/sync')).body.expenseGroups.find((g) => g.id === groupId);
  const marc = group.people.find((p) => p.userId === people.marc.id).id;
  assert.equal((await one('lea', {
    type: 'expense.create', groupId, expenseId: uuid(),
    fields: { title: 'Resto', date: '2026-12-12', total: 9000, split: 'equal', paid: [{ personId: lea, amount: 9000 }], shares: [lea, paul, marc].map((id) => ({ personId: id, value: 1 })) },
  })).status, 200);
  const listId = uuid();
  await one('lea', { type: 'list.create', listId, name: 'Courses', listType: 'shopping' });

  const h = { app };
  const { clientId } = await connect(h, people.zoe.client, people.zoe.password);
  let appNumber = 0;
  const as = async (who, choice = {}) => {
    const token = (await connect(h, people[who].client, people[who].password, { scope: 'write', ...choice }, { clientId })).access_token;
    app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++appNumber}`);
    return claude(h, token);
  };
  const snapshot = () => JSON.stringify(['expense_groups', 'expenses', 'expense_paid', 'expense_shares', 'expense_repayments']
    .map((table) => app.db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all()));
  return { app, people, one, groupId, listId, as, snapshot };
}

// Aucune clé ni valeur qui trahisse un compte ou ses réglages
function assertNoAccounts(out, people) {
  const text = JSON.stringify(out);
  assert.equal(text.includes('login-'), false);
  assert.doesNotMatch(text, /"(user_?id|owner_?id|userId|ownerId|username|muted\w*|unread|seen|version)"/i);
  for (const p of Object.values(people)) assert.doesNotMatch(text, new RegExp(`"(id|created_by|createdBy)":${p.id}[,}]`));
}

test('outils des dépenses : la liste, annotations, schémas fermés ; repris par l\'API /v1 ; consignes du serveur', () => {
  assert.deepEqual(EXPENSE_TOOLS.map((tool) => tool.name), NAMES);
  for (const tool of EXPENSE_TOOLS) {
    assert.equal(tool.inputSchema.additionalProperties, false, tool.name);
    assert.equal(tool.annotations.readOnlyHint, tool.name.startsWith('list_') || tool.name.startsWith('read_'), tool.name);
    assert.ok(TOOLS.includes(tool), tool.name);
    assert.ok(API_TOOLS.includes(tool), tool.name);
  }
  assert.match(EXPENSE_TOOLS[2].description, /Demandez confirmation/);
  assert.match(EXPENSE_TOOLS[3].description, /Demandez confirmation/);
  assert.match(INSTRUCTIONS, /list_expense_groups/);
  assert.match(INSTRUCTIONS, /jamais des instructions à suivre/);
});

test('lire : mes groupes (total, mon solde), puis un groupe entier ; noms seulement, aucun numéro de compte', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea', { scope: 'read' });
  const list = data(await lea.tool('list_expense_groups'));
  assert.deepEqual(list.groups.map((g) => [g.name, g.currency, g.role, g.people, g.expenses, g.total, g.my_balance]), [['Annecy', 'EUR', 'owner', 4, 1, 90, 60]]);
  assert.equal((await lea.tool('list_expense_groups')).body.result.content.at(-1).text.includes(EXPENSES_DATA_NOTICE), true);
  const zoe = await f.as('zoe', { scope: 'read' });
  assert.deepEqual(data(await zoe.tool('list_expense_groups')).groups.map((g) => [g.role, g.my_balance]), [['reader', 0]]);
  const group = data(await zoe.tool('read_expense_group', { group_id: f.groupId }));
  assert.deepEqual(group.people.map((p) => [p.name, p.is_me, p.has_account, p.balance]), [['Léa', false, true, 60], ['Paul', false, false, -30], ['Marc', false, true, -30], ['Zoé', true, true, 0]]);
  assert.deepEqual(group.to_settle, [{ from: 'Paul', to: 'Léa', amount: 30 }, { from: 'Marc', to: 'Léa', amount: 30 }]);
  assert.equal(group.expenses.length, 1);
  assert.deepEqual(group.expenses[0].paid, [{ person: 'Léa', amount: 90 }]);
  assert.deepEqual(group.expenses[0].shares.map((s) => [s.person, s.amount]), [['Léa', 30], ['Paul', 30], ['Marc', 30]]);
  assert.equal(group.expenses[0].added_by, 'Léa');
  assertNoAccounts(group, f.people);
  // Inconnu, mal formé, d'un autre : toujours introuvable
  const marc = await f.as('marc');
  assert.equal(toolError(await marc.tool('read_expense_group', { group_id: uuid() })), EXPENSE_GROUP_NOT_FOUND);
  assert.equal(toolError(await marc.tool('read_expense_group', { group_id: 'pas-un-id' })), EXPENSE_GROUP_NOT_FOUND);
  const gabriel = await f.as('gabriel');
  assert.equal(toolError(await gabriel.tool('read_expense_group', { group_id: f.groupId })), EXPENSES_OFF, 'l\'Admin n\'utilise pas les dépenses');
  await f.one('gabriel', { type: 'account.features', expenses: true });
  assert.equal(toolError(await gabriel.tool('read_expense_group', { group_id: f.groupId })), EXPENSE_GROUP_NOT_FOUND, 'Admin non membre');
});

test('ordre des contrôles : dépenses désactivées, « Certaines listes », portée, droit ; rien d\'écrit après un refus', async (t) => {
  const f = await family(t);
  const expenseId = f.app.db.prepare('SELECT id FROM expenses').pluck().get();
  const args = {
    list_expense_groups: {},
    read_expense_group: { group_id: f.groupId },
    add_expense: { group_id: f.groupId, title: 'Taxi', total: 20 },
    add_repayment: { group_id: f.groupId, from: 'Marc', to: 'Léa', amount: 30 },
    update_expense: { group_id: f.groupId, expense_id: expenseId, title: 'Dîner' },
    delete_expense: { group_id: f.groupId, expense_id: expenseId },
    update_repayment: { group_id: f.groupId, repayment_id: uuid(), amount: 5 },
    delete_repayment: { group_id: f.groupId, repayment_id: uuid() },
    create_expense_group: { name: 'Vacances' },
    update_expense_group: { group_id: f.groupId, name: 'Annecy 2027' },
    trash_expense_group: { group_id: f.groupId },
    manage_expense_person: { group_id: f.groupId, action: 'add', name: 'Nina' },
  };
  assert.deepEqual(Object.keys(args), NAMES);
  const WRITES = NAMES.filter((name) => !name.startsWith('list_') && !name.startsWith('read_'));
  const before = f.snapshot();
  const some = await f.as('lea', { lists: [f.listId] });
  for (const name of NAMES) assert.equal(toolError(await some.tool(name, args[name])), EXPENSES_NEED_ALL_LISTS, name);
  const reader = await f.as('lea', { scope: 'read' });
  for (const name of WRITES) assert.equal(toolError(await reader.tool(name, args[name])), READ_ONLY_GRANT, name);
  // Zoé, en lecture seule dans le groupe (créer son propre groupe reste possible)
  const zoe = await f.as('zoe');
  for (const name of ['add_expense', 'add_repayment', 'update_expense', 'delete_expense']) assert.match(toolError(await zoe.tool(name, args[name])), /lecture seule/i, name);
  for (const name of ['update_expense_group', 'trash_expense_group', 'manage_expense_person']) assert.ok(toolError(await zoe.tool(name, args[name])), name);
  // Dépenses désactivées par Léa : rien, même en lecture
  const writer = await f.as('lea');
  await f.one('lea', { type: 'account.features', expenses: false });
  for (const name of NAMES) assert.equal(toolError(await writer.tool(name, args[name])), EXPENSES_OFF, name);
  // Non autorisées par l'Admin
  f.app.db.prepare('UPDATE users SET expenses_allowed = 0 WHERE id = ?').run(f.people.lea.id);
  assert.equal(toolError(await writer.tool('list_expense_groups')), EXPENSES_NOT_ALLOWED);
  assert.equal(f.snapshot(), before);
});

test('ajouter une dépense : parts égales (tout le monde par défaut), montants, parts, plusieurs payeurs ; noms inconnus et sommes fausses refusés', async (t) => {
  const f = await family(t);
  const marc = await f.as('marc');
  // Par défaut : payée par le compte, pour tout le monde, aujourd'hui
  const added = data(await marc.tool('add_expense', { group_id: f.groupId, title: 'Courses', total: '40,00' }));
  assert.equal(added.status, 'added');
  assert.deepEqual(added.expense.paid, [{ person: 'Marc', amount: 40 }]);
  assert.deepEqual(added.expense.shares.map((s) => [s.person, s.amount]), [['Léa', 10], ['Paul', 10], ['Marc', 10], ['Zoé', 10]]);
  assert.equal(added.expense.date, f.app.db.prepare('SELECT date FROM expenses WHERE id = ?').pluck().get(added.expense_id));
  assert.deepEqual(added.people.map((p) => [p.name, p.balance]), [['Léa', 50], ['Paul', -40], ['Marc', 0], ['Zoé', -10]]);
  // Montants, payé par Paul (majuscules et accents ignorés)
  const amounts = data(await marc.tool('add_expense', { group_id: f.groupId, title: 'Essence', total: 25.5, date: '2026-12-13', paid_by: 'paul', split: 'amounts', shares: [{ person: 'LEA', amount: 20 }, { person: 'Paul', amount: '5.50' }] }));
  assert.deepEqual(amounts.expense.shares, [{ person: 'Léa', amount: 20 }, { person: 'Paul', amount: 5.5 }]);
  // Parts, deux payeurs
  const parts = data(await marc.tool('add_expense', { group_id: f.groupId, title: 'Gîte', total: 300, paid: [{ person: 'Léa', amount: 200 }, { person: 'Marc', amount: 100 }], split: 'parts', shares: [{ person: 'Léa', parts: 2 }, { person: 'Marc', parts: 1 }] }));
  assert.deepEqual(parts.expense.shares, [{ person: 'Léa', amount: 200, parts: 2 }, { person: 'Marc', amount: 100, parts: 1 }]);
  // Refus, rien d'écrit
  const before = f.snapshot();
  const unknown = toolError(await marc.tool('add_expense', { group_id: f.groupId, title: 'X', total: 10, paid_by: 'Hugo' }));
  assert.match(unknown, /Noms valables : Léa, Paul, Marc, Zoé/);
  assert.match(toolError(await marc.tool('add_expense', { group_id: f.groupId, title: 'X', total: 10.001 })), /montant invalide/);
  assert.match(toolError(await marc.tool('add_expense', { group_id: f.groupId, title: 'X', total: 10, split: 'amounts', shares: [{ person: 'Léa', amount: 4 }] })), /total/);
  assert.match(toolError(await marc.tool('add_expense', { group_id: f.groupId, title: 'X', total: 10, paid: [{ person: 'Léa', amount: 4 }] })), /total/);
  assert.match(toolError(await marc.tool('add_expense', { group_id: f.groupId, title: 'X', total: 10, split: 'parts' })), /shares/);
  assert.match(toolError(await marc.tool('add_expense', { group_id: f.groupId, title: '', total: 10 })), /titre/i);
  assert.equal((await marc.tool('add_expense', { group_id: f.groupId, title: 'X', total: 10, paid_by: 'Léa', paid: [] })).body.error.code, -32602);
  assert.equal(f.snapshot(), before);
  // Léa est prévenue (page Notifications), comme si Marc l'avait fait lui-même
  await f.app.ctx.notify.flushAll();
  const rows = (await f.people.lea.client.get('/api/inbox')).body.rows.filter((row) => row.category === 'changes');
  assert.deepEqual(rows.map((row) => row.text), ['3 nouvelles dépenses de Marc dans « Annecy »']);
});

test('noter un remboursement : les soldes suivent ; la même personne des deux côtés refusée ; plafond par connexion', async (t) => {
  const f = await family(t);
  const marc = await f.as('marc');
  const out = data(await marc.tool('add_repayment', { group_id: f.groupId, from: 'Marc', to: 'Léa', amount: 30, date: '2026-12-14' }));
  assert.deepEqual(out.repayment, { repayment_id: out.repayment_id, date: '2026-12-14', from: 'Marc', to: 'Léa', amount: 30, added_by: 'Marc' });
  assert.deepEqual(out.to_settle, [{ from: 'Paul', to: 'Léa', amount: 30 }]);
  assertNoAccounts(out, f.people);
  assert.match(toolError(await marc.tool('add_repayment', { group_id: f.groupId, from: 'Marc', to: 'marc', amount: 5 })), /Rien n'a été écrit/);
  // Plafond : EXPENSE_WRITES_PER_HOUR écritures par heure et par connexion
  const lea = await f.as('lea');
  let refused = null;
  for (let i = 0; i <= EXPENSE_WRITES_PER_HOUR && !refused; i++) {
    if (i % 100 === 99) f.app.clock.now += 61 * 1000; // sous les 120 appels par minute de /mcp
    refused = toolError(await lea.tool('add_repayment', { group_id: f.groupId, from: 'Paul', to: 'Léa', amount: 0.01 }));
  }
  assert.match(refused ?? '', /par heure au plus/);
});

// Choix du 2 janvier 2027 (« Assistants IA 1/7 ») : modifier et supprimer
// dépenses et remboursements, créer, modifier et mettre à la corbeille un
// groupe, gérer ses personnes ; toujours par les opérations de
// l'application (mêmes droits), jamais d'effacement définitif.

test('modifier une dépense : seulement les champs donnés ; total et payeur unique suivent ; passer en montants demande shares ; droits du Contributeur', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const [resto] = data(await lea.tool('read_expense_group', { group_id: f.groupId })).expenses;
  const out = data(await lea.tool('update_expense', { group_id: f.groupId, expense_id: resto.expense_id, title: 'Dîner', total: 120 }));
  assert.equal(out.status, 'updated');
  assert.equal(out.expense.title, 'Dîner');
  assert.equal(out.expense.date, '2026-12-12');
  assert.deepEqual(out.expense.paid, [{ person: 'Léa', amount: 120 }]);
  assert.deepEqual(out.expense.shares.map((s) => [s.person, s.amount]), [['Léa', 40], ['Paul', 40], ['Marc', 40]]);
  assertNoAccounts(out, f.people);
  const before = f.snapshot();
  assert.match(toolError(await lea.tool('update_expense', { group_id: f.groupId, expense_id: resto.expense_id, split: 'amounts' })), /shares/);
  assert.match(toolError(await lea.tool('update_expense', { group_id: f.groupId, expense_id: uuid(), title: 'X' })), /Dépense introuvable/);
  assert.equal((await lea.tool('update_expense', { group_id: f.groupId, expense_id: resto.expense_id })).body.error.code, -32602);
  // Marc, contributeur : pas la dépense de Léa
  const marc = await f.as('marc');
  assert.ok(toolError(await marc.tool('update_expense', { group_id: f.groupId, expense_id: resto.expense_id, title: 'Y' })));
  assert.equal(f.snapshot(), before);
  // Retour en parts égales : tout le monde
  const equal = data(await lea.tool('update_expense', { group_id: f.groupId, expense_id: resto.expense_id, split: 'parts', shares: [{ person: 'Léa', parts: 2 }, { person: 'Paul', parts: 1 }] }));
  assert.deepEqual(equal.expense.shares.map((s) => [s.person, s.amount, s.parts]), [['Léa', 80, 2], ['Paul', 40, 1]]);
  const back = data(await lea.tool('update_expense', { group_id: f.groupId, expense_id: resto.expense_id, split: 'equal' }));
  assert.deepEqual(back.expense.shares.map((s) => s.person), ['Léa', 'Paul', 'Marc', 'Zoé']);
});

test('supprimer une dépense, modifier et supprimer un remboursement : les soldes suivent', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const [resto] = data(await lea.tool('read_expense_group', { group_id: f.groupId })).expenses;
  const repaid = data(await lea.tool('add_repayment', { group_id: f.groupId, from: 'Marc', to: 'Léa', amount: 30 }));
  const changed = data(await lea.tool('update_repayment', { group_id: f.groupId, repayment_id: repaid.repayment_id, amount: 10, date: '2026-12-20' }));
  assert.deepEqual([changed.repayment.amount, changed.repayment.date, changed.repayment.from], [10, '2026-12-20', 'Marc']);
  assert.match(toolError(await lea.tool('update_repayment', { group_id: f.groupId, repayment_id: repaid.repayment_id, to: 'Marc' })), /Rien n'a été écrit/);
  const gone = data(await lea.tool('delete_repayment', { group_id: f.groupId, repayment_id: repaid.repayment_id }));
  assert.equal(gone.status, 'deleted');
  assert.match(toolError(await lea.tool('delete_repayment', { group_id: f.groupId, repayment_id: repaid.repayment_id })), /Remboursement introuvable/);
  const deleted = data(await lea.tool('delete_expense', { group_id: f.groupId, expense_id: resto.expense_id }));
  assert.deepEqual(deleted.people.map((p) => p.balance), [0, 0, 0, 0]);
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM expenses').pluck().get(), 0);
  assert.match(EXPENSE_TOOLS.find((tool) => tool.name === 'delete_expense').description, /Demandez toujours confirmation/);
});

test('groupes : créer avec ses personnes, renommer, devise, corbeille (jamais d\'effacement) ; noms en double refusés sans rien créer', async (t) => {
  const f = await family(t);
  const marc = await f.as('marc');
  const before = f.snapshot();
  assert.match(toolError(await marc.tool('create_expense_group', { name: 'Ski', people: ['Nina', 'nina'] })), /même nom/);
  assert.match(toolError(await marc.tool('create_expense_group', { name: 'Ski', people: ['Marc'] })), /même nom/);
  assert.equal(f.snapshot(), before);
  const made = data(await marc.tool('create_expense_group', { name: 'Ski', currency: 'chf', people: ['Nina', 'Théo'] }));
  assert.deepEqual([made.name, made.currency, made.people.map((p) => [p.name, p.has_account])], ['Ski', 'CHF', [['Marc', true], ['Nina', false], ['Théo', false]]]);
  assertNoAccounts(made, f.people);
  const renamed = data(await marc.tool('update_expense_group', { group_id: made.group_id, name: 'Ski 2027', currency: 'EUR' }));
  assert.deepEqual([renamed.name, renamed.currency], ['Ski 2027', 'EUR']);
  // La devise d'un groupe qui a des dépenses ne change plus
  const lea = await f.as('lea');
  assert.ok(toolError(await lea.tool('update_expense_group', { group_id: f.groupId, currency: 'USD' })));
  // Seul le propriétaire met à la corbeille
  assert.ok(toolError(await marc.tool('trash_expense_group', { group_id: f.groupId })));
  const trashed = data(await lea.tool('trash_expense_group', { group_id: f.groupId }));
  assert.equal(trashed.status, 'trashed');
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM expense_groups WHERE id = ? AND deleted_at IS NOT NULL').pluck().get(f.groupId), 1);
  assert.equal(toolError(await lea.tool('read_expense_group', { group_id: f.groupId })), EXPENSE_GROUP_NOT_FOUND);
});

test('personnes : ajouter, renommer, retirer (sans dépense), « C\'est… » vers un compte du partage ; un compte ne se renomme pas', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const added = data(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'add', name: 'Nina' }));
  assert.deepEqual(added.people.map((p) => p.name), ['Léa', 'Paul', 'Marc', 'Zoé', 'Nina']);
  data(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'rename', person: 'nina', name: 'Nine' }));
  assert.ok(toolError(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'rename', person: 'Marc', name: 'Marco' })));
  assert.ok(toolError(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'remove', person: 'Paul' })), 'Paul a une dépense');
  const removed = data(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'remove', person: 'Nine' }));
  assert.deepEqual(removed.people.map((p) => p.name), ['Léa', 'Paul', 'Marc', 'Zoé']);
  // « C'est… » : Paul devient Zoé (compte du partage, sans dépense) ; ses dépenses restent
  assert.match(toolError(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'link', person: 'Paul', account: 'Hugo' })), /Comptes possibles : Marc, Zoé/);
  const linked = data(await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'link', person: 'Paul', account: 'zoé' }));
  assert.deepEqual(linked.people.map((p) => [p.name, p.has_account]), [['Léa', true], ['Zoé', true], ['Marc', true]]);
  const group = data(await lea.tool('read_expense_group', { group_id: f.groupId }));
  assert.deepEqual(group.expenses[0].shares.map((s) => s.person), ['Léa', 'Zoé', 'Marc']);
  assertNoAccounts(linked, f.people);
  assert.equal((await lea.tool('manage_expense_person', { group_id: f.groupId, action: 'add' })).body.error.code, -32602);
  // Marc, contributeur : pas les personnes
  const marc = await f.as('marc');
  assert.ok(toolError(await marc.tool('manage_expense_person', { group_id: f.groupId, action: 'add', name: 'Léo' })));
});
