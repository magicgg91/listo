// Outils MCP de création et de réglage des listes (décision du propriétaire
// du 3 décembre 2026, server/mcp-lists.js) : create_list, update_list,
// trash_list.
// Ordre des contrôles (listes utilisées, « Certaines listes », portée,
// droit) ; chaque outil pour le propriétaire, « Peut modifier », « Lecture
// seule », le non-membre, l'Admin non membre et un invité avec ou sans
// Listes ; listes d'envies (pour moi, pour un compte visible, pour un
// invité caché, un prénom inconnu ou porté par deux comptes : le même
// refus, octet pour octet ; pour une personne sans compte) ; magasin
// inconnu = rien d'écrit ; plafonds ; journal sans nom ; réservations
// jamais montrées au bénéficiaire.
// Jetons obtenus par le vrai flux OAuth, aucun réseau extérieur.
//
// Foyer : Gabriel (Admin), Léa (propriétaire de « Maison »), Zoé (« Peut
// modifier »), Marc (« Lecture seule »), Paul (rien), deux comptes « Alex »,
// Max (invité, avec Listes).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { uuid, PASSWORD, connect, claude, data } from './mcp-helpers.js';
import { TOOLS, LIST_TOOLS, READ_ONLY_GRANT, LIST_NOT_FOUND, LISTS_OFF, LISTS_NOT_ALLOWED } from '../server/mcp-tools.js';
import {
  LIST_ADMIN_TOOLS, LIST_ADMIN_TOOL_NAMES, CREATE_NEEDS_ALL_LISTS, BENEFICIARY_REQUIRED, BENEFICIARY_ONLY_WISHES,
  LISTS_CREATED_PER_HOUR, LIST_UPDATES_PER_HOUR, LISTS_TRASHED_PER_HOUR,
} from '../server/mcp-lists.js';
import { LIST_ACTION_TOOL_NAMES } from '../server/mcp-list-actions.js';
import { INSTRUCTIONS } from '../server/mcp.js';

const OWNER_ONLY = 'Seul le propriétaire de la liste peut faire cela.';
const PEOPLE = [['lea', 'Léa'], ['zoe', 'Zoé'], ['marc', 'Marc'], ['paul', 'Paul'], ['alex1', 'Alex'], ['alex2', 'Alex']];
const HOUR = 60 * 60 * 1000;
const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);
const rpcError = (res) => res.body.error ?? null;

async function family(t) {
  const app = await startTestApp(t, { config: { mcp: true } });
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1, password: PASSWORD } };
  for (const [key, name] of [...PEOPLE, ['max', 'Max']]) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}`, displayName: name, guest: key === 'max' ? 1 : 0 });
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id, password: `MotDePasse-${key}` };
  }
  // Max : invité, avec les Listes et les assistants IA
  app.db.prepare('UPDATE users SET lists_allowed = 1, lists_enabled = 1, mcp_allowed = 1 WHERE id = ?').run(people.max.id);
  const ops = async (who, list) => {
    const res = await people[who].client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
    assert.equal(res.status, 200, res.text);
    return res.body.results;
  };
  // « Maison » de Léa (tâches), partagée avec Zoé (modifier) et Marc (lire) ;
  // « Courses » de Léa (hors d'une connexion « Certaines listes »)
  const maison = uuid();
  const courses = uuid();
  const results = await ops('lea', [
    { type: 'list.create', listId: maison, name: 'Maison', listType: 'tasks' },
    { type: 'item.create', listId: maison, itemId: uuid(), name: 'Ampoule' },
    { type: 'item.create', listId: maison, itemId: uuid(), name: 'Gouttière' },
    { type: 'list.create', listId: courses, name: 'Courses', listType: 'shopping' },
  ]);
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200, 200]);
  const share = await people.lea.client.request('PUT', `/api/lists/${maison}/members`, {
    userIds: [people.zoe.id, people.marc.id], access: { [people.zoe.id]: 'modification', [people.marc.id]: 'lecture' },
  });
  assert.equal(share.status, 200, share.text);
  // Connexions : une application enregistrée, chaque connexion à part
  const h = { app };
  const { clientId } = await connect(h, people.paul.client, people.paul.password);
  const connections = new Map();
  let appNumber = 0;
  const as = async (who, choice = {}, { fresh = false } = {}) => {
    const key = `${who}:${JSON.stringify(choice)}`;
    if (!fresh && connections.has(key)) return connections.get(key);
    const tokens = await connect(h, people[who].client, people[who].password, { scope: 'write', ...choice }, { clientId });
    app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++appNumber}`);
    const c = claude(h, tokens.access_token);
    // Nouveau jeton d'accès pour la MÊME connexion (jeton de 1 h)
    c.renewed = async () => {
      const res = await fetch(`${app.base}/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token, client_id: clientId }) });
      return claude(h, (await res.json()).access_token);
    };
    connections.set(key, c);
    return c;
  };
  const list = (id) => app.db.prepare('SELECT * FROM lists WHERE id = ?').get(id);
  const members = (id) => app.db.prepare('SELECT user_id, access FROM list_members WHERE list_id = ? ORDER BY user_id').all(id);
  const snapshot = () => JSON.stringify(['lists', 'list_members', 'items'].map((table) => app.db.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all()));
  return { app, people, ops, maison, courses, as, list, members, snapshot };
}

// --- Description des outils ---

test('outils : create_list, update_list, trash_list juste après update_items ; outils des listes ; annotations ; schémas fermés ; consignes', () => {
  const names = TOOLS.map((tool) => tool.name);
  assert.deepEqual(names.slice(0, 8), ['list_lists', 'read_list', 'add_items', 'set_checked', 'update_items', 'create_list', 'update_list', 'trash_list']);
  assert.deepEqual(LIST_ADMIN_TOOL_NAMES, ['create_list', 'update_list', 'trash_list']);
  assert.deepEqual(LIST_TOOLS.slice(5, 8), LIST_ADMIN_TOOL_NAMES);
  // Puis les photos des éléments (server/mcp-item-photos.js, 8 décembre 2026)
  assert.deepEqual(LIST_TOOLS.slice(8, 11), ['read_item_photo', 'add_item_photo', 'remove_item_photo']);
  // Puis les actions sur les listes (server/mcp-list-actions.js, 2 janvier 2027)
  assert.deepEqual(LIST_TOOLS.slice(11), LIST_ACTION_TOOL_NAMES);
  for (const tool of LIST_ADMIN_TOOLS) {
    assert.equal(tool.annotations.readOnlyHint, false, tool.name);
    assert.equal(tool.annotations.destructiveHint, tool.name === 'trash_list', tool.name);
    assert.equal(tool.inputSchema.additionalProperties, false, tool.name);
    assert.match(tool.description, /Exige une connexion « Lecture et écriture »\./);
    // Jamais de champ pour le type (update), les personnes, le partage
    assert.equal(/members|share|access|reserv/i.test(Object.keys(tool.inputSchema.properties).join(' ')), false, tool.name);
  }
  const byName = Object.fromEntries(LIST_ADMIN_TOOLS.map((tool) => [tool.name, tool]));
  assert.equal('type' in byName.update_list.inputSchema.properties, false);
  assert.equal('for_account' in byName.update_list.inputSchema.properties, false);
  assert.match(byName.trash_list.description, /Demandez toujours confirmation à la personne avant/);
  assert.match(byName.trash_list.description, /ou restore_from_trash\. Jamais d'effacement définitif ni de corbeille vidée par un assistant/);
  assert.match(byName.create_list.description, /Demandez confirmation avant de créer plus d'une liste à la fois/);
  // Consignes du serveur
  assert.doesNotMatch(INSTRUCTIONS, /créer, renommer, supprimer ou partager une liste/);
  assert.match(INSTRUCTIONS, /mettre à la corbeille, oui \(avec confirmation de la personne\) ; list_trash la lit et restore_from_trash restaure ; jamais supprimer définitivement ni vider la corbeille/);
  assert.match(INSTRUCTIONS, /Demandez confirmation avant de créer plus d'une liste à la fois, et toujours avant trash_list\. Le partage d'une liste se fait seulement dans Listo/);
  assert.match(INSTRUCTIONS, /Lists can be created \(create_list\), edited by their owner \(update_list\) and moved to the trash by their owner \(trash_list, ask first\)/);
});

// --- create_list ---

test('create_list : courses avec magasin par son nom, tâches avec options ; au compte, partagée avec personne ; réponse champ par champ ; journal', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const shopping = data(await lea.tool('create_list', { name: 'Samedi', type: 'shopping', store: 'e.leclerc', icon: 'basket' }));
  assert.deepEqual(shopping.list, { id: shopping.list_id, name: 'Samedi', type: 'shopping', icon: 'basket', store: 'E.Leclerc', options: { aisle_sort: false }, access: 'owner' });
  assert.equal(f.list(shopping.list_id).owner_id, f.people.lea.id);
  assert.deepEqual(f.members(shopping.list_id), [{ user_id: f.people.lea.id, access: 'modification' }]);
  const tasks = data(await lea.tool('create_list', { name: 'Travaux', type: 'tasks', priority: true, due: true, assign: true, subtasks: false }));
  assert.deepEqual(tasks.list, { id: tasks.list_id, name: 'Travaux', type: 'tasks', icon: null, options: { priority: true, due: true, assign: true, subtasks: false }, access: 'owner' });
  const row = f.list(tasks.list_id);
  assert.deepEqual([row.priority_enabled, row.due_enabled, row.assign_enabled, row.subtasks_enabled, row.add_mode], [1, 1, 1, 0, 'detail']);
  // Vue de l'application (list_lists, et la synchronisation de Léa)
  assert.ok(data(await lea.tool('list_lists')).lists.some((l) => l.id === tasks.list_id && l.access === 'owner'));
  assert.ok((await f.people.lea.client.get('/api/sync')).body.listIds.includes(tasks.list_id));
  // Sans option : désactivées
  const plain = data(await lea.tool('create_list', { name: 'Idées', type: 'tasks' }));
  assert.deepEqual(plain.list.options, { priority: false, due: false, assign: false, subtasks: false });
  // Journal : des nombres seulement ; l'application écrit list_created
  const journal = f.app.logs.join('\n');
  assert.match(journal, /claude\.tool .*tool="create_list" results=1 created=1/);
  assert.match(journal, /list_created user="lea"/);
  for (const secret of ['Samedi', 'Travaux', 'Leclerc', 'Idées']) assert.equal(journal.includes(secret), false, secret);
});

test('create_list : tout vérifié avant d\'écrire (magasin inconnu, option d\'un autre type, magasin hors courses, bénéficiaire hors envies, nom vide) ; rien n\'est écrit', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const before = f.snapshot();
  assert.equal(toolError(await lea.tool('create_list', { name: 'Samedi', type: 'shopping', store: 'Auchan' })),
    'Magasin inconnu ou désactivé : « Auchan ». Magasins disponibles : Carrefour, E.Leclerc, Lidl. Rien n\'a été créé.');
  assert.equal(toolError(await lea.tool('create_list', { name: 'Samedi', type: 'shopping', priority: true })),
    'L\'option priority (listes de tâches et d\'envies) ne va pas avec ce type de liste (shopping) : options possibles, aisle_sort. Rien n\'a été créé.');
  assert.equal(toolError(await lea.tool('create_list', { name: 'Noël', type: 'wishes', for_me: true, due: true })),
    'L\'option due (listes de tâches) ne va pas avec ce type de liste (wishes) : options possibles, priority. Rien n\'a été créé.');
  assert.equal(toolError(await lea.tool('create_list', { name: 'Travaux', type: 'tasks', store: 'Lidl' })), 'Le magasin (store) ne se choisit que pour une liste de courses. Rien n\'a été créé.');
  assert.equal(toolError(await lea.tool('create_list', { name: 'Travaux', type: 'tasks', for_me: true })), BENEFICIARY_ONLY_WISHES);
  assert.equal(toolError(await lea.tool('create_list', { name: '   ', type: 'tasks' })), 'Nom de liste invalide (1 à 100 caractères). Rien n\'a été créé.');
  // Forme : -32602
  for (const args of [{ name: 'X' }, { name: 'X', type: 'notes' }, { name: 'X', type: 'tasks', icon: 'fusée' }, { name: 'X', type: 'tasks', priority: 'oui' }, { name: 'X', type: 'wishes', for_me: false }, { name: 'X', type: 'tasks', members: [2] }]) {
    assert.equal(rpcError(await lea.tool('create_list', args))?.code, -32602, JSON.stringify(args));
  }
  assert.equal(f.snapshot(), before);
});

test('create_list : ordre des contrôles (listes, « Certaines listes », portée) ; invité avec et sans Listes ; Admin ; rien d\'écrit sur un refus', async (t) => {
  const f = await family(t);
  const before = f.snapshot();
  const args = { name: 'Nouvelle', type: 'tasks' };
  // « Certaines listes » : refus clair, même en écriture
  assert.equal(toolError(await (await f.as('lea', { lists: [f.maison] })).tool('create_list', args)), CREATE_NEEDS_ALL_LISTS);
  // Lecture seule
  assert.equal(toolError(await (await f.as('lea', { scope: 'read' })).tool('create_list', args)), READ_ONLY_GRANT);
  // « Certaines listes » ET lecture seule : « Certaines listes » d'abord
  assert.equal(toolError(await (await f.as('lea', { scope: 'read', lists: [f.maison] })).tool('create_list', args)), CREATE_NEEDS_ALL_LISTS);
  assert.equal(f.snapshot(), before);
  // Invité avec Listes : sa liste, à lui seul
  const max = await f.as('max');
  const own = data(await max.tool('create_list', { name: 'Atelier', type: 'tasks' }));
  assert.deepEqual(f.members(own.list_id), [{ user_id: f.people.max.id, access: 'modification' }]);
  // Listes désactivées, puis non autorisées : le refus des listes, avant tout
  f.app.db.prepare('UPDATE users SET lists_enabled = 0 WHERE id = ?').run(f.people.max.id);
  const middle = f.snapshot();
  for (const [name, value] of [['create_list', args], ['update_list', { list_id: own.list_id, name: 'X' }], ['trash_list', { list_id: own.list_id }]]) {
    assert.equal(toolError(await max.tool(name, value)), LISTS_OFF, name);
  }
  f.app.db.prepare('UPDATE users SET lists_allowed = 0 WHERE id = ?').run(f.people.max.id);
  assert.equal(toolError(await max.tool('create_list', args)), LISTS_NOT_ALLOWED);
  assert.equal(f.snapshot(), middle);
  // L'Admin crée sa propre liste
  const admin = data(await (await f.as('gabriel')).tool('create_list', args));
  assert.equal(f.list(admin.list_id).owner_id, f.people.gabriel.id);
});

// --- Listes d'envies ---

test('create_list (envies) : pour moi, pour un compte visible (membre d\'office, prévenu), pour une personne sans compte ; priorité ; un seul « pour qui »', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const mine = data(await lea.tool('create_list', { name: 'Mes envies', type: 'wishes', for_me: true, priority: true }));
  assert.deepEqual(mine.list, { id: mine.list_id, name: 'Mes envies', type: 'wishes', icon: null, options: { priority: true }, for: { me: true }, access: 'owner' });
  assert.deepEqual(f.members(mine.list_id), [{ user_id: f.people.lea.id, access: 'modification' }]);
  // Un compte de l'annuaire, par son prénom (accents et majuscules ignorés)
  const forZoe = data(await lea.tool('create_list', { name: 'Noël de Zoé', type: 'wishes', for_account: 'zoe' }));
  assert.deepEqual(forZoe.list.for, { account: 'Zoé' });
  assert.doesNotMatch(JSON.stringify(forZoe), /"(id|userId|forUserId|user_id)":\d/, 'jamais un numéro de compte');
  assert.deepEqual(f.members(forZoe.list_id), [{ user_id: f.people.lea.id, access: 'modification' }, { user_id: f.people.zoe.id, access: 'modification' }]);
  assert.equal(f.list(forZoe.list_id).for_user_id, f.people.zoe.id);
  await f.app.ctx.notify.flushDue?.();
  assert.ok((await f.people.zoe.client.get('/api/inbox')).body.rows.some((r) => r.category === 'sharing'), 'Zoé prévenue, comme dans l\'application');
  // Son propre prénom : pour moi
  assert.deepEqual(data(await lea.tool('create_list', { name: 'Moi', type: 'wishes', for_account: 'Léa' })).list.for, { me: true });
  // Une personne sans compte
  const mamie = data(await lea.tool('create_list', { name: 'Pour Mamie', type: 'wishes', for_name: 'Mamie' }));
  assert.deepEqual(mamie.list.for, { person: 'Mamie' });
  assert.deepEqual(f.members(mamie.list_id), [{ user_id: f.people.lea.id, access: 'modification' }]);
  // Aucun ou deux « pour qui » : refus, rien d'écrit
  const before = f.snapshot();
  assert.equal(toolError(await lea.tool('create_list', { name: 'X', type: 'wishes' })), BENEFICIARY_REQUIRED);
  assert.equal(toolError(await lea.tool('create_list', { name: 'X', type: 'wishes', for_me: true, for_name: 'Mamie' })), BENEFICIARY_REQUIRED);
  assert.equal(f.snapshot(), before);
  // Journal : jamais un prénom
  const journal = f.app.logs.join('\n');
  for (const secret of ['Mamie', 'Noël de Zoé', 'Zoé', 'Mes envies']) assert.equal(journal.includes(secret), false, secret);
});

test('create_list (envies) : invité caché, prénom inconnu, prénom porté par deux comptes : le même refus, octet pour octet (Utilisateur et Admin) ; jamais d\'invité bénéficiaire', async (t) => {
  const f = await family(t);
  const before = f.snapshot();
  for (const who of ['lea', 'gabriel']) {
    const c = await f.as(who);
    const answer = async (name) => JSON.stringify((await c.tool('create_list', { name: 'Envies', type: 'wishes', for_account: name })).body.result);
    const unknown = await answer('Personne');
    assert.equal(await answer('Max'), unknown, `${who} : invité`);
    assert.equal(await answer('max'), unknown, `${who} : invité, minuscules`);
    assert.equal(await answer('Alex'), unknown, `${who} : deux comptes « Alex »`);
    assert.equal(await answer(''), unknown, `${who} : prénom vide`);
    const message = JSON.parse(unknown).content[0].text;
    assert.equal(message.includes('Max'), false, 'l\'invité n\'est jamais cité');
    assert.equal(message.includes('Alex'), false, 'un prénom porté par deux comptes n\'est pas proposé');
    assert.match(message, /^Aucun compte de Listo que vous pouvez choisir ne porte ce prénom\. Comptes possibles : .*Zoé.*\. Pour une personne sans compte, utilisez for_name ; pour vous-même, for_me\. Rien n'a été créé\.$/);
  }
  // L'invité n'a personne dans son annuaire : même refus pour tout prénom
  const max = await f.as('max');
  const forLea = await max.tool('create_list', { name: 'Envies', type: 'wishes', for_account: 'Léa' });
  assert.equal(toolError(forLea), 'Aucun compte de Listo que vous pouvez choisir ne porte ce prénom. Comptes possibles : aucun. Pour une personne sans compte, utilisez for_name ; pour vous-même, for_me. Rien n\'a été créé.');
  assert.equal(JSON.stringify(forLea.body.result), JSON.stringify((await max.tool('create_list', { name: 'Envies', type: 'wishes', for_account: 'Inconnu' })).body.result));
  assert.equal(f.snapshot(), before);
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM lists WHERE for_user_id = ?').pluck().get(f.people.max.id), 0);
});

test('envies créées par un assistant : le bénéficiaire ne voit rien d\'une réservation (assistant, synchronisation), identique avant et après', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const created = data(await lea.tool('create_list', { name: 'Noël de Zoé', type: 'wishes', for_account: 'Zoé' }));
  const listId = created.list_id;
  const velo = uuid();
  await f.ops('lea', [{ type: 'item.create', listId, itemId: velo, name: 'Vélo' }]);
  const share = await f.people.lea.client.request('PUT', `/api/lists/${listId}/members`, {
    userIds: [f.people.zoe.id, f.people.paul.id], access: { [f.people.zoe.id]: 'modification', [f.people.paul.id]: 'lecture' },
  });
  assert.equal(share.status, 200, share.text);
  const zoe = await f.as('zoe');
  const outputs = async () => JSON.stringify([
    (await zoe.tool('list_lists')).body.result,
    (await zoe.tool('read_list', { list_id: listId, include_checked: true })).body.result,
    (await zoe.tool('update_list', { list_id: listId, name: 'X' })).body.result,
    (await zoe.tool('trash_list', { list_id: listId })).body.result,
  ]);
  const syncOf = async () => {
    const { body } = await f.people.zoe.client.get('/api/sync');
    return JSON.stringify([body.reservations, body.gifts, body.lists.find((l) => l.id === listId), body.items.filter((i) => i.listId === listId)]);
  };
  const before = [await outputs(), await syncOf()];
  assert.equal((await f.people.paul.client.post(`/api/items/${velo}/reservation`, {})).status, 200);
  assert.deepEqual([await outputs(), await syncOf()], before, 'rien de changé pour le bénéficiaire');
  // Le propriétaire non plus ne reçoit rien des réservations par ces outils
  const text = JSON.stringify((await lea.tool('update_list', { list_id: listId, priority: true })).body);
  assert.equal(/reserv|réserv|Paul/i.test(text), false);
});

// --- update_list ---

test('update_list : propriétaire seulement (nom, icône, options, magasin) ; « Peut modifier », « Lecture seule », non-membre, Admin non membre ; jamais type ni bénéficiaire', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const out = data(await lea.tool('update_list', { list_id: f.maison, name: 'Maison et jardin', icon: 'plant', due: true, subtasks: true }));
  assert.deepEqual(out, { list_id: f.maison, status: 'updated', list: { id: f.maison, name: 'Maison et jardin', type: 'tasks', icon: 'plant', options: { priority: false, due: true, assign: false, subtasks: true }, access: 'owner' } });
  // Déjà ainsi : rien n'est écrit
  assert.equal(data(await lea.tool('update_list', { list_id: f.maison, name: 'Maison et jardin', due: true })).status, 'unchanged');
  // Icône du type ; désactiver une option n'efface rien
  assert.equal(data(await lea.tool('update_list', { list_id: f.maison, icon: '', due: false })).list.icon, null);
  // Magasin d'une liste de courses : par son nom ; texte vide : aucun
  assert.equal(data(await lea.tool('update_list', { list_id: f.courses, store: 'LIDL' })).list.store, 'Lidl');
  assert.equal(data(await lea.tool('update_list', { list_id: f.courses, store: '' })).list.store, null);
  const before = f.snapshot();
  assert.equal(toolError(await lea.tool('update_list', { list_id: f.courses, store: 'Auchan', name: 'Autre' })),
    'Magasin inconnu ou désactivé : « Auchan ». Magasins disponibles : Carrefour, E.Leclerc, Lidl. Rien n\'a été modifié.');
  assert.equal(toolError(await lea.tool('update_list', { list_id: f.maison, store: 'Lidl' })), 'Le magasin (store) ne se choisit que pour une liste de courses. Rien n\'a été modifié.');
  assert.equal(toolError(await lea.tool('update_list', { list_id: f.courses, due: true })), 'L\'option due (listes de tâches) ne va pas avec ce type de liste (shopping) : options possibles, aisle_sort. Rien n\'a été modifié.');
  // Jamais le type, les personnes ni le bénéficiaire : arguments inconnus (-32602)
  for (const args of [{ list_id: f.maison, type: 'shopping' }, { list_id: f.maison, for_account: 'Zoé' }, { list_id: f.maison, members: [] }, { list_id: f.maison }]) {
    assert.equal(rpcError(await lea.tool('update_list', args))?.code, -32602, JSON.stringify(args));
  }
  // Les autres
  assert.equal(toolError(await (await f.as('zoe')).tool('update_list', { list_id: f.maison, name: 'X' })), OWNER_ONLY);
  assert.equal(toolError(await (await f.as('marc')).tool('update_list', { list_id: f.maison, name: 'X' })), OWNER_ONLY);
  for (const who of ['paul', 'gabriel', 'max']) {
    assert.equal(toolError(await (await f.as(who)).tool('update_list', { list_id: f.maison, name: 'X' })), LIST_NOT_FOUND, who);
  }
  assert.equal(toolError(await lea.tool('update_list', { list_id: uuid(), name: 'X' })), LIST_NOT_FOUND);
  assert.equal(toolError(await lea.tool('update_list', { list_id: 'pas-un-id', name: 'X' })), LIST_NOT_FOUND);
  assert.equal(f.snapshot(), before);
});

test('update_list : « Certaines listes » (seulement ses listes), lecture seule ; liste d\'envies : priorité seulement', async (t) => {
  const f = await family(t);
  const some = await f.as('lea', { lists: [f.maison] });
  assert.equal(data(await some.tool('update_list', { list_id: f.maison, name: 'Maison 2' })).status, 'updated');
  const before = f.snapshot();
  assert.equal(toolError(await some.tool('update_list', { list_id: f.courses, name: 'X' })), LIST_NOT_FOUND);
  assert.equal(toolError(await (await f.as('lea', { scope: 'read' })).tool('update_list', { list_id: f.maison, name: 'X' })), READ_ONLY_GRANT);
  // « Certaines listes » d'abord, puis la portée
  assert.equal(toolError(await (await f.as('lea', { scope: 'read', lists: [f.maison] })).tool('update_list', { list_id: f.courses, name: 'X' })), LIST_NOT_FOUND);
  assert.equal(f.snapshot(), before);
  const lea = await f.as('lea');
  const wishes = data(await lea.tool('create_list', { name: 'Envies', type: 'wishes', for_name: 'Mamie' }));
  const out = data(await lea.tool('update_list', { list_id: wishes.list_id, priority: true, name: 'Envies de Mamie' }));
  assert.deepEqual(out.list, { id: wishes.list_id, name: 'Envies de Mamie', type: 'wishes', icon: null, options: { priority: true }, for: { person: 'Mamie' }, access: 'owner' });
  assert.match(toolError(await lea.tool('update_list', { list_id: wishes.list_id, assign: true })), /^L'option assign \(listes de tâches\) ne va pas avec ce type de liste \(wishes\)/);
});

// --- trash_list ---

test('trash_list : propriétaire seulement, vers la corbeille (restaurable dans l\'application), jamais effacée ; les autres refusés ; « Certaines listes » ; lecture seule', async (t) => {
  const f = await family(t);
  const before = f.snapshot();
  assert.equal(toolError(await (await f.as('zoe')).tool('trash_list', { list_id: f.maison })), OWNER_ONLY);
  assert.equal(toolError(await (await f.as('marc')).tool('trash_list', { list_id: f.maison })), OWNER_ONLY);
  for (const who of ['paul', 'gabriel', 'max']) assert.equal(toolError(await (await f.as(who)).tool('trash_list', { list_id: f.maison })), LIST_NOT_FOUND, who);
  assert.equal(toolError(await (await f.as('lea', { lists: [f.maison] })).tool('trash_list', { list_id: f.courses })), LIST_NOT_FOUND);
  assert.equal(toolError(await (await f.as('lea', { scope: 'read' })).tool('trash_list', { list_id: f.maison })), READ_ONLY_GRANT);
  assert.equal(f.snapshot(), before);
  const out = data(await (await f.as('lea', { lists: [f.maison] })).tool('trash_list', { list_id: f.maison }));
  assert.deepEqual(out, { list_id: f.maison, trashed: true, restorable_days: 30, item_count: 2, member_count: 2 });
  assert.ok(f.list(f.maison).deleted_at, 'dans la corbeille');
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM items WHERE list_id = ?').pluck().get(f.maison), 2, 'rien d\'effacé');
  // Plus visible pour personne ; la corbeille de Léa la montre, elle la restaure dans l'application
  assert.equal(toolError(await (await f.as('zoe')).tool('read_list', { list_id: f.maison })), LIST_NOT_FOUND);
  const trash = await f.people.lea.client.get('/api/lists/deleted');
  assert.equal(trash.status, 200, trash.text);
  assert.ok(JSON.stringify(trash.body).includes(f.maison));
  assert.equal((await f.people.lea.client.post(`/api/lists/${f.maison}/restore`)).status, 200);
  assert.equal(f.list(f.maison).deleted_at, null);
  const journal = f.app.logs.join('\n');
  assert.match(journal, /claude\.tool .*tool="trash_list" results=1 trashed=1 items=2/);
  assert.match(journal, /list_deleted user="lea"/);
  assert.equal(journal.includes('Maison'), false);
});

// --- Plafonds ---

test('plafonds par connexion : 20 listes créées, 100 modifiées, 5 mises à la corbeille par heure ; rien d\'écrit au-delà ; une heure plus tard, de nouveau', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea', {}, { fresh: true });
  const created = [];
  for (let i = 0; i < LISTS_CREATED_PER_HOUR; i += 1) created.push(data(await lea.tool('create_list', { name: `Liste ${i}`, type: 'tasks' })).list_id);
  let before = f.snapshot();
  assert.equal(toolError(await lea.tool('create_list', { name: 'De trop', type: 'tasks' })), `Trop de listes créées par cette connexion : ${LISTS_CREATED_PER_HOUR} par heure au plus. Rien n'a été créé ; réessayez plus tard.`);
  assert.equal(f.snapshot(), before);
  // Corbeille : 5 par heure
  for (const id of created.slice(0, LISTS_TRASHED_PER_HOUR)) assert.equal(data(await lea.tool('trash_list', { list_id: id })).trashed, true);
  before = f.snapshot();
  assert.match(toolError(await lea.tool('trash_list', { list_id: created.at(-1) })), /5 par heure au plus\. Rien n'a été écrit/);
  assert.equal(f.snapshot(), before);
  // Modifications : 100 par heure (une minute de plus tous les 50 appels :
  // 120 appels par minute au plus) ; « déjà ainsi » ne compte pas
  f.app.clock.now += 61 * 1000;
  for (let i = 0; i < LIST_UPDATES_PER_HOUR; i += 1) {
    if (i % 50 === 0) f.app.clock.now += 61 * 1000;
    assert.equal(data(await lea.tool('update_list', { list_id: f.maison, name: `Maison ${i}` })).status, 'updated');
  }
  assert.equal(data(await lea.tool('update_list', { list_id: f.maison, name: `Maison ${LIST_UPDATES_PER_HOUR - 1}` })).status, 'unchanged');
  before = f.snapshot();
  assert.match(toolError(await lea.tool('update_list', { list_id: f.maison, name: 'De trop' })), /100 par heure au plus\. Rien n'a été modifié/);
  assert.equal(f.snapshot(), before);
  // Une heure plus tard, même connexion (jeton d'accès renouvelé)
  f.app.clock.now += HOUR;
  const again = await lea.renewed();
  assert.ok(data(await again.tool('create_list', { name: 'Plus tard', type: 'tasks' })).list_id);
  assert.equal(data(await again.tool('trash_list', { list_id: created.at(-1) })).trashed, true);
  assert.equal(data(await again.tool('update_list', { list_id: f.maison, name: 'Maison' })).status, 'updated');
});
