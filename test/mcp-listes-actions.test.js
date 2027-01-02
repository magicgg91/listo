// Assistants IA 2/7 (choix du 2 janvier 2027) : supprimer des éléments,
// retirer les cochés, tout décocher, lien et prix d'un souhait, remplacer
// ou retirer une photo, dupliquer, archiver, « Souvent ajoutés », numéros
// d'allée, vérifier un prix et répondre au prix trouvé. Par les opérations
// de l'application : mêmes droits, liste archivée en lecture seule.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { uuid, PASSWORD, connect, claude, data } from './mcp-helpers.js';
import { TOOLS, LIST_TOOLS, READ_ONLY_GRANT, LIST_NOT_FOUND } from '../server/mcp-tools.js';
import { LIST_ACTION_TOOL_NAMES, DUPLICATE_NEEDS_ALL_LISTS, ONE_STORE_ONLY } from '../server/mcp-list-actions.js';
import { ITEM_HAS_PHOTO } from '../server/mcp-item-photos.js';
import { API_TOOLS } from '../server/api-v1.js';

const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);
const u16 = (n) => Buffer.from([n >> 8, n & 0xff]);
const block = (marker, payload) => Buffer.concat([Buffer.from([0xff, marker]), u16(payload.length + 2), payload]);
const jpeg = (width = 320) => Buffer.concat([
  Buffer.from([0xff, 0xd8]), block(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')), block(0xdb, Buffer.alloc(65, 1)),
  block(0xc0, Buffer.from([8, 0, 200, width >> 8, width & 0xff, 1, 1, 0x11, 0])), block(0xc4, Buffer.alloc(20, 2)),
  block(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0xff, 0x00, 0x34]), Buffer.from([0xff, 0xd9]),
]).toString('base64');

async function family(t) {
  const pages = new Map();
  const priceRequest = async (link) => (pages.has(link) ? { ok: true, html: pages.get(link), url: link } : { ok: false, reason: 'failed' });
  const app = await startTestApp(t, { config: { mcp: true }, priceRequest });
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1, password: PASSWORD } };
  for (const [key, name] of [['lea', 'Léa'], ['marc', 'Marc']]) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}`, displayName: name });
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id, password: `MotDePasse-${key}` };
  }
  const ops = async (who, list) => (await people[who].client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) })).body.results;
  const ids = { courses: uuid(), taches: uuid(), envies: uuid(), lait: uuid(), pain: uuid(), oeufs: uuid(), tache: uuid(), sous: uuid(), jeu: uuid() };
  // Courses de Léa (magasin 1), partagées avec Marc en lecture ; tâches de
  // Léa avec sous-tâches ; envies de Gabriel (suivi des prix)
  const results = await ops('lea', [
    { type: 'list.create', listId: ids.courses, name: 'Courses', listType: 'shopping', storeId: 1 },
    { type: 'item.create', listId: ids.courses, itemId: ids.lait, name: 'Lait' },
    { type: 'item.create', listId: ids.courses, itemId: ids.pain, name: 'Pain' },
    { type: 'item.create', listId: ids.courses, itemId: ids.oeufs, name: 'Œufs' },
    { type: 'item.check', itemId: ids.pain, checked: true },
    { type: 'list.create', listId: ids.taches, name: 'Maison', listType: 'tasks', subtasksEnabled: true },
    { type: 'item.create', listId: ids.taches, itemId: ids.tache, name: 'Peindre' },
    { type: 'item.create', listId: ids.taches, itemId: ids.sous, name: 'Poncer', parentId: ids.tache },
  ]);
  assert.ok(results.every((r) => r.status === 200), JSON.stringify(results));
  assert.equal((await people.lea.client.request('PUT', `/api/lists/${ids.courses}/members`, { userIds: [people.marc.id], access: { [people.marc.id]: 'lecture' } })).status, 200);
  const link = 'https://boutique.test/jeu';
  assert.ok((await ops('gabriel', [
    { type: 'list.create', listId: ids.envies, name: 'Envies', listType: 'wishes', forName: 'Zoé' },
    { type: 'list.update', listId: ids.envies, priceWatch: true },
    { type: 'item.create', listId: ids.envies, itemId: ids.jeu, name: 'Jeu', link, priceCents: 3990 },
  ])).every((r) => r.status === 200));
  const h = { app };
  const { clientId } = await connect(h, people.marc.client, people.marc.password);
  let n = 0;
  const as = async (who, choice = {}) => {
    const token = (await connect(h, people[who].client, people[who].password, { scope: 'write', ...choice }, { clientId })).access_token;
    app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++n}`);
    return claude(h, token);
  };
  const live = (listId) => app.db.prepare('SELECT name FROM items WHERE list_id = ? AND deleted_at IS NULL ORDER BY name').pluck().all(listId);
  return { app, people, ids, as, live, pages, link };
}

test('outils des actions sur les listes : listés, fermés, contrôlés comme les listes, repris par l\'API /v1', () => {
  for (const name of [...LIST_ACTION_TOOL_NAMES, 'remove_item_photo']) {
    const tool = TOOLS.find((one) => one.name === name);
    assert.ok(tool, name);
    assert.equal(tool.inputSchema.additionalProperties, false, name);
    assert.equal(tool.annotations.readOnlyHint, false, name);
    assert.ok(LIST_TOOLS.includes(name), name);
    assert.ok(API_TOOLS.includes(tool), name);
  }
  for (const name of ['delete_items', 'remove_checked', 'remove_item_photo']) {
    assert.equal(TOOLS.find((one) => one.name === name).annotations.destructiveHint, true, name);
  }
});

test('supprimer des éléments (une principale part avec ses sous-tâches), retirer les cochés, tout décocher ; lecture seule refusée', async (t) => {
  const f = await family(t);
  const reader = await f.as('lea', { scope: 'read' });
  assert.equal(toolError(await reader.tool('delete_items', { list_id: f.ids.courses, item_ids: [f.ids.lait] })), READ_ONLY_GRANT);
  const marc = await f.as('marc');
  assert.match(toolError(await marc.tool('delete_items', { list_id: f.ids.courses, item_ids: [f.ids.lait] })), /lecture seule/i);
  assert.match(toolError(await marc.tool('remove_checked', { list_id: f.ids.courses })), /lecture seule/i);
  assert.equal(toolError(await marc.tool('uncheck_all', { list_id: f.ids.taches })), LIST_NOT_FOUND);
  assert.deepEqual(f.live(f.ids.courses), ['Lait', 'Pain', 'Œufs']);
  const lea = await f.as('lea');
  const out = data(await lea.tool('delete_items', { list_id: f.ids.courses, item_ids: [f.ids.lait, uuid()] }));
  assert.deepEqual([out.deleted, out.ignored], [1, 1]);
  assert.deepEqual(f.live(f.ids.courses), ['Pain', 'Œufs']);
  const nested = data(await lea.tool('delete_items', { list_id: f.ids.taches, item_ids: [f.ids.tache, f.ids.sous] }));
  assert.equal(nested.deleted, 2);
  assert.deepEqual(f.live(f.ids.taches), []);
  assert.equal(data(await lea.tool('uncheck_all', { list_id: f.ids.courses })).unchecked, 1);
  await lea.tool('set_checked', { list_id: f.ids.courses, item_ids: [f.ids.oeufs], checked: true });
  assert.equal(data(await lea.tool('remove_checked', { list_id: f.ids.courses })).removed, 1);
  assert.deepEqual(f.live(f.ids.courses), ['Pain']);
  assert.equal((await lea.tool('delete_items', { list_id: f.ids.courses, item_ids: [] })).body.error.code, -32602);
});

test('archiver (propriétaire), liste archivée en lecture seule, dupliquer (même archivée ; pas une liste d\'envies ; pas « Certaines listes »)', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const marc = await f.as('marc');
  assert.match(toolError(await marc.tool('archive_list', { list_id: f.ids.courses, archived: true })), /propriétaire/);
  assert.equal(data(await lea.tool('archive_list', { list_id: f.ids.courses, archived: true })).status, 'archived');
  assert.match(toolError(await lea.tool('uncheck_all', { list_id: f.ids.courses })), /archivée/i);
  const copy = data(await lea.tool('duplicate_list', { list_id: f.ids.courses, name: 'Courses (copie)' }));
  assert.equal(copy.item_count, 3);
  assert.deepEqual(f.live(copy.list_id), ['Lait', 'Pain', 'Œufs']);
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM list_members WHERE list_id = ?').pluck().get(copy.list_id), 1);
  assert.equal(data(await lea.tool('archive_list', { list_id: f.ids.courses, archived: false })).status, 'unarchived');
  const gabriel = await f.as('gabriel');
  assert.match(toolError(await gabriel.tool('duplicate_list', { list_id: f.ids.envies, name: 'X' })), /envies/i);
  const some = await f.as('lea', { lists: [f.ids.courses] });
  assert.equal(toolError(await some.tool('duplicate_list', { list_id: f.ids.courses, name: 'X' })), DUPLICATE_NEEDS_ALL_LISTS);
});

test('lien et prix d\'un souhait par update_items (envies seulement) ; « Souvent ajoutés » ; numéros d\'allée par nom de rayon', async (t) => {
  const f = await family(t);
  const gabriel = await f.as('gabriel');
  const out = data(await gabriel.tool('update_items', { list_id: f.ids.envies, items: [{ id: f.ids.jeu, price: 35.5, link: 'https://boutique.test/jeu-2' }] }));
  assert.deepEqual([out.results[0].price, out.results[0].link], [35.5, 'https://boutique.test/jeu-2']);
  const cleared = data(await gabriel.tool('update_items', { list_id: f.ids.envies, items: [{ id: f.ids.jeu, price: null, link: '' }] }));
  assert.deepEqual([cleared.results[0].price, cleared.results[0].link], [null, null]);
  const lea = await f.as('lea');
  assert.match(toolError(await lea.tool('update_items', { list_id: f.ids.courses, items: [{ id: f.ids.lait, price: 2 }] })), /liste d'envies/);
  assert.match(toolError(await gabriel.tool('update_items', { list_id: f.ids.envies, items: [{ id: f.ids.jeu, link: 'pas un lien' }] })), /Rien n'a été modifié/);
  // « Souvent ajoutés »
  assert.equal(data(await lea.tool('hide_frequent_item', { list_id: f.ids.courses, name: 'Lait' })).status, 'hidden');
  assert.match(toolError(await lea.tool('hide_frequent_item', { list_id: f.ids.taches, name: 'Lait' })), /liste de courses/);
  // Allées : rayons de la liste, par leur nom
  const aisles = data(await lea.tool('read_list', { list_id: f.ids.courses })).list.aisles;
  const numbered = data(await lea.tool('set_aisle_numbers', { list_id: f.ids.courses, lanes: [{ aisle: aisles[0].toUpperCase(), lane: 4 }, { aisle: aisles[1], lane: 7 }] }));
  assert.deepEqual(numbered.aisle_numbers, { [aisles[0]]: 4, [aisles[1]]: 7 });
  const erased = data(await lea.tool('set_aisle_numbers', { list_id: f.ids.courses, lanes: [{ aisle: aisles[1], lane: null }] }));
  assert.deepEqual(erased.aisle_numbers, { [aisles[0]]: 4 });
  assert.match(toolError(await lea.tool('set_aisle_numbers', { list_id: f.ids.courses, lanes: [{ aisle: 'Rayon inventé', lane: 1 }] })), /Rayons disponibles/);
  assert.equal(toolError(await lea.tool('set_aisle_numbers', { list_id: f.ids.taches, lanes: [{ aisle: aisles[0], lane: 1 }] })), ONE_STORE_ONLY);
});

test('photo d\'un élément : remplacer seulement avec replace, puis retirer', async (t) => {
  const f = await family(t);
  const lea = await f.as('lea');
  const args = { list_id: f.ids.courses, item_id: f.ids.lait };
  assert.ok(data(await lea.tool('add_item_photo', { ...args, data: jpeg(320) })).photo);
  assert.equal(toolError(await lea.tool('add_item_photo', { ...args, data: jpeg(400) })), ITEM_HAS_PHOTO);
  assert.equal(data(await lea.tool('add_item_photo', { ...args, data: jpeg(400), replace: true })).photo.width, 400);
  const marc = await f.as('marc');
  assert.match(toolError(await marc.tool('remove_item_photo', args)), /lecture seule/i);
  assert.equal(data(await lea.tool('remove_item_photo', args)).status, 'removed');
  assert.equal(f.app.db.prepare('SELECT photo_at FROM items WHERE id = ?').pluck().get(f.ids.lait), null);
  assert.equal(data(await lea.tool('remove_item_photo', args)).status, 'unchanged');
});

test('prix d\'un souhait suivi : vérifier tout de suite (le relevé arrive dans read_list), puis utiliser le prix trouvé', async (t) => {
  const f = await family(t);
  f.pages.set(f.link, '<html><script type="application/ld+json">{"@type":"Product","offers":{"@type":"Offer","price":"29.90","priceCurrency":"EUR"}}</script></html>');
  const gabriel = await f.as('gabriel');
  const args = { list_id: f.ids.envies, item_id: f.ids.jeu };
  assert.match(toolError(await gabriel.tool('answer_found_price', { ...args, accept: true })), /Rien n'a été écrit/);
  assert.equal(data(await gabriel.tool('check_price', args)).status, 'started');
  let tracking;
  for (let i = 0; i < 50 && !tracking?.found_price; i++) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    tracking = data(await gabriel.tool('read_list', { list_id: f.ids.envies })).items.find((item) => item.id === f.ids.jeu)?.price_tracking;
  }
  assert.equal(tracking?.found_price, 29.9, JSON.stringify(tracking));
  assert.equal(data(await gabriel.tool('answer_found_price', { ...args, accept: true })).status, 'accepted');
  assert.equal(f.app.db.prepare('SELECT price_cents FROM items WHERE id = ?').pluck().get(f.ids.jeu), 2990);
  const lea = await f.as('lea');
  assert.equal(toolError(await lea.tool('check_price', args)), LIST_NOT_FOUND);
});

// Réservations (partie 3/7) : règle critique de server/reservations.js
test('réserver et retirer sa réservation pour un proche ; le bénéficiaire reçoit la même réponse avec ou sans réservation ; aucune ligne de journal', async (t) => {
  const f = await family(t);
  const noel = uuid();
  const velo = uuid();
  assert.ok((await f.people.gabriel.client.post('/api/ops', { ops: [
    { id: uuid(), type: 'list.create', listId: noel, name: 'Noël de Léa', listType: 'wishes', forUserId: f.people.lea.id },
    { id: uuid(), type: 'item.create', listId: noel, itemId: velo, name: 'Vélo' },
  ] })).body.results.every((r) => r.status === 200));
  assert.equal((await f.people.gabriel.client.request('PUT', `/api/lists/${noel}/members`, { userIds: [f.people.lea.id, f.people.marc.id], access: { [f.people.lea.id]: 'modification', [f.people.marc.id]: 'lecture' } })).status, 200);
  const args = { list_id: noel, item_id: velo };
  const lea = await f.as('lea');
  // Réponses (sans le numéro de requête JSON-RPC, qui avance à chaque appel)
  const beneficiary = async () => JSON.stringify([
    (await lea.tool('reserve_item', args)).body.result, (await lea.tool('reserve_item', { ...args, open: true })).body.result, (await lea.tool('cancel_reservation', args)).body.result,
    (await lea.tool('read_list', { list_id: noel, include_checked: true })).body.result,
  ]);
  const before = await beneficiary();
  assert.match(before, /Vous ne réservez pas les souhaits de votre propre liste/);
  // Marc (lecture seule dans la liste) réserve, ouvert ; Gabriel participe
  const marc = await f.as('marc');
  const reserved = data(await marc.tool('reserve_item', { ...args, open: true }));
  assert.deepEqual([reserved.status, reserved.open], ['reserved', true]);
  const gabriel = await f.as('gabriel');
  assert.equal(data(await gabriel.tool('reserve_item', args)).status, 'joined');
  assert.match(toolError(await gabriel.tool('reserve_item', args)), /Rien n'a été écrit/);
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM reservations WHERE item_id = ?').pluck().get(velo), 2);
  assert.equal(await beneficiary(), before, 'identique avec ou sans réservation');
  // Retirer : sa propre participation seulement
  assert.equal(data(await marc.tool('cancel_reservation', args)).status, 'cancelled');
  assert.match(toolError(await marc.tool('cancel_reservation', args)), /Rien n'a été écrit/);
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM reservations WHERE item_id = ?').pluck().get(velo), 1);
  assert.equal(await beneficiary(), before);
  // Un souhait d'une autre liste, une connexion en lecture seule ou hors de ses listes
  assert.match(toolError(await marc.tool('reserve_item', { list_id: noel, item_id: f.ids.lait })), /Introuvable/);
  assert.equal(toolError(await (await f.as('marc', { scope: 'read' })).tool('reserve_item', args)), READ_ONLY_GRANT);
  assert.equal(toolError(await (await f.as('gabriel', { lists: [f.ids.envies] })).tool('reserve_item', args)), LIST_NOT_FOUND);
  // Journal de sécurité : aucune ligne pour ces outils
  assert.equal(f.app.logs.some((line) => /reserve_item|cancel_reservation/.test(JSON.stringify(line))), false);
  assert.ok(f.app.logs.some((line) => /read_list/.test(JSON.stringify(line))), 'les autres outils restent au journal');
});
