// Tri par allée (migration 79, maquette design/allees) : option des listes
// de courses, numéros d'allée par magasin (route des membres et de l'Admin),
// ordre des rayons (règle partagée sorting.js), synchronisation, Claude,
// export, effacement avec le magasin ou le rayon.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login, ORIGIN } from './helpers.js';
import { groupItems, laneStoreOf } from '../public/js/sorting.js';
import { laneOf, cleanLane } from '../public/js/aisles.js';
import { household as mcpHousehold, connect, claude, data, PASSWORD } from './mcp-helpers.js';

const uuid = () => crypto.randomUUID();

// Gabriel (Admin, propriétaire) ; Léa « Peut modifier » ; Paul « Lecture
// seule » ; Zoé, non-membre. « Courses » au magasin Carrefour (1), avec des
// articles dans plusieurs rayons communs (données d'exemple de la migration 3).
async function household(t) {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app);
  const ids = {};
  const clients = { gabriel };
  for (const name of ['lea', 'paul', 'zoe']) {
    ids[name] = await addUser(app.db, { username: name, password: `MotDePasse-${name}` });
    clients[name] = app.client();
    await login(clients[name], name, `MotDePasse-${name}`);
  }
  const aisle = (name) => app.db.prepare('SELECT id FROM aisles WHERE name = ?').pluck().get(name);
  const [shop, bare] = [uuid(), uuid()];
  const res = await gabriel.post('/api/ops', { ops: [
    { id: uuid(), type: 'list.create', listId: shop, name: 'Courses', listType: 'shopping', storeId: 1 },
    { id: uuid(), type: 'item.create', listId: shop, itemId: uuid(), name: 'Lait', aisleId: aisle('Crèmerie') },
    { id: uuid(), type: 'item.create', listId: shop, itemId: uuid(), name: 'Pain', aisleId: aisle('Boulangerie') },
    { id: uuid(), type: 'item.create', listId: shop, itemId: uuid(), name: 'Pommes', aisleId: aisle('Fruits et légumes') },
    { id: uuid(), type: 'item.create', listId: shop, itemId: uuid(), name: 'Glace', aisleId: aisle('Surgelés') },
    { id: uuid(), type: 'item.create', listId: shop, itemId: uuid(), name: 'Savon', aisleId: aisle('Hygiène') },
    { id: uuid(), type: 'item.create', listId: shop, itemId: uuid(), name: 'Truc' },
    { id: uuid(), type: 'list.create', listId: bare, name: 'Sans magasin', listType: 'shopping' },
  ] });
  assert.ok(res.body.results.every((r) => r.status === 200), JSON.stringify(res.body));
  await gabriel.request('PUT', `/api/lists/${shop}/members`, { userIds: [ids.lea, ids.paul], access: { [ids.lea]: 'modification', [ids.paul]: 'lecture' } });
  let refs = 0;
  const notify = app.ctx.events.notifyReferences.bind(app.ctx.events);
  app.ctx.events.notifyReferences = (...args) => { refs += 1; notify(...args); };
  const groupNames = async (client) => {
    const list = (await client.get(`/api/lists/${shop}`)).body;
    return list.groups.map((g) => (g.aisle ? `${g.aisle.lane ?? '-'} ${g.aisle.name}` : 'Sans rayon'));
  };
  return { app, ...clients, ids, shop, bare, aisle, refs: () => refs, groupNames };
}

test('règles partagées : numéro 1 à 999 ou vide ; ordre des allées, puis alphabétique, « Sans rayon » en dernier', () => {
  assert.deepEqual(['', ' ', null, '7', ' 12 ', 999, '1'].map(cleanLane), [null, null, null, 7, 12, 999, 1]);
  for (const bad of ['0', '1000', '-3', '2.5', 'abc', '12a', 0, 1000]) assert.equal(cleanLane(bad), undefined, String(bad));
  const aisles = [
    { id: 1, name: 'Boissons', lanes: { 5: 8 } },
    { id: 2, name: 'Frais', lanes: { 5: 3, 6: 1 } },
    { id: 3, name: 'Hygiène' },
    { id: 4, name: 'Crèmerie', lanes: { 5: 3 } },
    { id: 5, name: 'Bazar' },
  ];
  assert.equal(laneOf(aisles[1], 6), 1);
  assert.equal(laneOf(aisles[1], 7), null);
  assert.equal(laneOf(aisles[1], null), null);
  const items = [1, 2, 3, 4, 5, null].map((aisleId, i) => ({ id: String(i), name: `x${i}`, checked: false, aisleId }));
  const order = (laneStore) => groupItems(items, aisles, true, { locale: 'fr', laneStore }).map((g) => g.aisle?.name ?? '∅');
  assert.deepEqual(order(5), ['Crèmerie', 'Frais', 'Boissons', 'Bazar', 'Hygiène', '∅'], 'même allée : alphabétique ; sans numéro : alphabétique, après');
  assert.deepEqual(order(6), ['Frais', 'Bazar', 'Boissons', 'Crèmerie', 'Hygiène', '∅'], 'un autre magasin, d\'autres numéros');
  assert.deepEqual(order(null), ['Bazar', 'Boissons', 'Crèmerie', 'Frais', 'Hygiène', '∅'], 'option désactivée : ordre alphabétique');
  assert.equal(groupItems(items, aisles, true, { locale: 'fr', laneStore: 5 })[0].aisle.lane, 3);
  assert.equal(groupItems(items, aisles, true, { locale: 'fr' })[0].aisle.lane, undefined);
  // Magasin du tri : option activée, liste de courses à magasin simple
  assert.equal(laneStoreOf({ type: 'shopping', laneSort: true, store: { id: 5, isMulti: false } }), 5);
  assert.equal(laneStoreOf({ type: 'shopping', laneSort: false, store: { id: 5, isMulti: false } }), null);
  assert.equal(laneStoreOf({ type: 'shopping', laneSort: true, store: { id: 5, isMulti: true } }), null);
  assert.equal(laneStoreOf({ type: 'shopping', laneSort: true, store: null }), null);
  assert.equal(laneStoreOf({ type: 'tasks', laneSort: true, store: { id: 5 } }), null);
});

test('option « Tri par allée » : désactivée au départ ; le propriétaire l\'active ; numéros saisis par un membre qui peut modifier ; ordre de la liste', async (t) => {
  const h = await household(t);
  const list = (await h.gabriel.get(`/api/lists/${h.shop}`)).body.list;
  assert.equal(list.laneSort, false);
  // Numéros : Léa (« Peut modifier ») depuis la liste
  const lanes = { [h.aisle('Fruits et légumes')]: 1, [h.aisle('Boulangerie')]: '2', [h.aisle('Crèmerie')]: 3, [h.aisle('Surgelés')]: 11 };
  const saved = await h.lea.request('PUT', `/api/lists/${h.shop}/lanes`, { lanes });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.deepEqual(saved.body.lanes, { [h.aisle('Fruits et légumes')]: 1, [h.aisle('Boulangerie')]: 2, [h.aisle('Crèmerie')]: 3, [h.aisle('Surgelés')]: 11 });
  assert.equal(h.refs(), 1, 'les téléphones connectés se mettent à jour');
  const line = h.app.logs.find((l) => l.includes('aisle_lanes_changed'));
  assert.ok(line && line.includes('lea') && line.includes('Carrefour') && line.includes('aisles=4') && !line.includes('Courses'), line);
  // Option désactivée : ordre alphabétique, sans numéro
  assert.deepEqual(await h.groupNames(h.lea), ['- Boulangerie', '- Crèmerie', '- Fruits et légumes', '- Hygiène', '- Surgelés', 'Sans rayon']);
  // Activée (propriétaire, comme les autres options)
  const on = await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.update', listId: h.shop, laneSort: true }] });
  assert.equal(on.body.results[0].status, 200);
  assert.equal((await h.lea.get(`/api/lists/${h.shop}`)).body.list.laneSort, true);
  assert.deepEqual(await h.groupNames(h.paul), ['1 Fruits et légumes', '2 Boulangerie', '3 Crèmerie', '11 Surgelés', '- Hygiène', 'Sans rayon']);
  // Un numéro retiré (vide) : le rayon passe après, par ordre alphabétique ;
  // un rayon non envoyé garde le sien
  await h.lea.request('PUT', `/api/lists/${h.shop}/lanes`, { lanes: { [h.aisle('Boulangerie')]: '' } });
  assert.deepEqual(await h.groupNames(h.lea), ['1 Fruits et légumes', '3 Crèmerie', '11 Surgelés', '- Boulangerie', '- Hygiène', 'Sans rayon']);
  // Rien de changé : ni journal ni temps réel
  const before = h.refs();
  await h.lea.request('PUT', `/api/lists/${h.shop}/lanes`, { lanes: { [h.aisle('Crèmerie')]: 3 } });
  assert.equal(h.refs(), before);
  // Valeur invalide refusée
  assert.equal((await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.update', listId: h.shop, laneSort: 'oui' }] })).body.results[0].status, 400);
  // Désactivée : les numéros restent, l'ordre redevient alphabétique
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.update', listId: h.shop, laneSort: false }] });
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM aisle_lanes').pluck().get(), 3);
  assert.equal((await h.groupNames(h.lea))[0], '- Boulangerie');
});

test('numéros : droits (lecture seule, non-membre, liste archivée, sans magasin, « multi »), valeurs et rayons vérifiés ; rien n\'est écrit', async (t) => {
  const h = await household(t);
  const put = (client, listId, lanes) => client.request('PUT', `/api/lists/${listId}/lanes`, { lanes });
  const count = () => h.app.db.prepare('SELECT COUNT(*) FROM aisle_lanes').pluck().get();
  const one = { [h.aisle('Crèmerie')]: 4 };
  assert.equal((await put(h.paul, h.shop, one)).status, 403, 'lecture seule');
  assert.equal((await put(h.zoe, h.shop, one)).status, 404, 'non-membre');
  assert.equal((await put(h.gabriel, h.bare, one)).status, 400, 'liste sans magasin');
  assert.equal((await put(h.gabriel, 'pas-un-id', one)).status, 400);
  for (const lanes of [{ [h.aisle('Crèmerie')]: 0 }, { [h.aisle('Crèmerie')]: 1000 }, { [h.aisle('Crèmerie')]: 'trois' }, { [h.aisle('Crèmerie')]: true }, {}, [], null, { 999999: 3 }, { abc: 3 }]) {
    const res = await put(h.gabriel, h.shop, lanes);
    assert.equal(res.status, 400, JSON.stringify(lanes));
  }
  // Tout est vérifié avant d'écrire : un seul mauvais rayon refuse l'envoi
  assert.equal((await put(h.gabriel, h.shop, { [h.aisle('Crèmerie')]: 4, 999999: 2 })).status, 400);
  // Rayon propre à un autre magasin : refusé
  const lidlAisle = Number(h.app.db.prepare("INSERT INTO aisles (name, store_id) VALUES ('Bazar Lidl', 3)").run().lastInsertRowid);
  assert.equal((await put(h.gabriel, h.shop, { [lidlAisle]: 5 })).status, 400);
  // Liste « multi » : pas de numéros
  const multi = Number(h.app.db.prepare("INSERT INTO stores (name, is_multi) VALUES ('Partout', 1)").run().lastInsertRowid);
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.update', listId: h.bare, storeId: multi }] });
  assert.equal((await put(h.gabriel, h.bare, one)).status, 400);
  // Liste archivée : refusé à tous
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.archive', listId: h.shop, archived: true }] });
  assert.equal((await put(h.lea, h.shop, one)).status, 403);
  assert.equal(count(), 0, 'rien n\'est écrit');
});

test('Administration : l\'Admin numérote les rayons d\'un magasin ; pas un autre compte ; un magasin « multi » n\'a pas de numéros', async (t) => {
  const h = await household(t);
  const res = await h.gabriel.request('PUT', '/api/admin/stores/2/lanes', { lanes: { [h.aisle('Boissons')]: 12 } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.deepEqual(res.body.lanes, { [h.aisle('Boissons')]: 12 });
  assert.equal((await h.lea.request('PUT', '/api/admin/stores/2/lanes', { lanes: { [h.aisle('Boissons')]: 1 } })).status, 403);
  assert.equal((await h.gabriel.request('PUT', '/api/admin/stores/999/lanes', { lanes: { [h.aisle('Boissons')]: 1 } })).status, 400);
  const multi = Number(h.app.db.prepare("INSERT INTO stores (name, is_multi) VALUES ('Partout', 1)").run().lastInsertRowid);
  assert.equal((await h.gabriel.request('PUT', `/api/admin/stores/${multi}/lanes`, { lanes: { [h.aisle('Boissons')]: 1 } })).status, 400);
  // La liste des rayons de l'Administration donne les numéros par magasin
  const boissons = (await h.gabriel.get('/api/admin/aisles')).body.items.find((a) => a.name === 'Boissons');
  assert.deepEqual(boissons.lanes, { 2: 12 });
  assert.ok(h.app.logs.some((l) => l.includes('aisle_lanes_changed') && l.includes('admin=')));
});

test('synchronisation : numéros par magasin dans les rayons, option dans la liste ; effacés avec le magasin ou le rayon', async (t) => {
  const h = await household(t);
  const creme = h.aisle('Crèmerie');
  await h.gabriel.request('PUT', `/api/lists/${h.shop}/lanes`, { lanes: { [creme]: 3, [h.aisle('Surgelés')]: 9 } });
  await h.gabriel.request('PUT', '/api/admin/stores/2/lanes', { lanes: { [creme]: 7 } });
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.update', listId: h.shop, laneSort: true }] });
  const sync = (await h.lea.get('/api/sync')).body;
  assert.deepEqual(sync.aisles.find((a) => a.id === creme).lanes, { 1: 3, 2: 7 });
  assert.equal(sync.aisles.find((a) => a.name === 'Hygiène').lanes, undefined, 'pas de numéro : pas de champ');
  assert.equal(sync.lists.find((l) => l.id === h.shop).laneSort, true);
  // Dupliquer la liste garde l'option
  const copy = await h.gabriel.post(`/api/lists/${h.shop}/duplicate`, { name: 'Courses bis' });
  assert.equal(copy.status, 201, JSON.stringify(copy.body));
  assert.equal(h.app.db.prepare("SELECT lane_sort FROM lists WHERE name = 'Courses bis'").pluck().get(), 1);
  // Rayon supprimé par l'Admin : ses numéros partent avec lui
  await h.gabriel.request('DELETE', `/api/admin/aisles/${h.aisle('Surgelés')}`);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM aisle_lanes').pluck().get(), 2);
  // Magasin supprimé : les siens aussi
  await h.gabriel.request('DELETE', '/api/admin/stores/2');
  assert.deepEqual(h.app.db.prepare('SELECT store_id, lane FROM aisle_lanes').all(), [{ store_id: 1, lane: 3 }]);
  // Rayon commun passé à un seul magasin : les numéros des autres magasins partent
  await h.gabriel.request('PUT', '/api/admin/stores/3/lanes', { lanes: { [creme]: 4 } });
  const moved = await h.gabriel.request('PATCH', `/api/admin/aisles/${creme}`, { storeId: 3 });
  assert.equal(moved.status, 409, 'Crèmerie sert encore dans une liste de Carrefour : refusé, rien ne change');
  const hygiene = h.aisle('Hygiène');
  await h.gabriel.request('PUT', '/api/admin/stores/3/lanes', { lanes: { [hygiene]: 2 } });
  await h.gabriel.request('PUT', `/api/lists/${h.shop}/lanes`, { lanes: { [hygiene]: 5 } });
  h.app.db.prepare('UPDATE items SET aisle_id = NULL WHERE aisle_id = ?').run(hygiene);
  assert.equal((await h.gabriel.request('PATCH', `/api/admin/aisles/${hygiene}`, { storeId: 3 })).status, 200);
  assert.deepEqual(h.app.db.prepare('SELECT store_id, lane FROM aisle_lanes WHERE aisle_id = ?').all(hygiene), [{ store_id: 3, lane: 2 }]);
});

test('Claude : read_list donne l\'option et les numéros, dans l\'ordre des allées ; update_list active l\'option', async (t) => {
  const h = await mcpHousehold(t);
  const c = claude(h, (await connect(h, h.gabriel, PASSWORD, { scope: 'write' })).access_token);
  const aisle = (name) => h.app.db.prepare('SELECT id FROM aisles WHERE name = ?').pluck().get(name);
  await h.gabriel.post('/api/ops', { ops: [
    { id: uuid(), type: 'list.update', listId: h.ids.courses, storeId: 1 },
    { id: uuid(), type: 'item.create', listId: h.ids.courses, itemId: uuid(), name: 'Eau', aisleId: aisle('Boissons') },
  ] });
  let list = data(await c.tool('read_list', { list_id: h.ids.courses })).list;
  assert.equal(list.aisle_sort, undefined);
  assert.equal(list.aisle_numbers, undefined);
  await h.gabriel.request('PUT', `/api/lists/${h.ids.courses}/lanes`, { lanes: { [aisle('Crèmerie')]: 4, [aisle('Boissons')]: 2 } });
  const updated = data(await c.tool('update_list', { list_id: h.ids.courses, aisle_sort: true }));
  assert.equal(updated.status, 'updated');
  assert.deepEqual(updated.list.options, { aisle_sort: true });
  const read = data(await c.tool('read_list', { list_id: h.ids.courses }));
  list = read.list;
  assert.equal(list.aisle_sort, true);
  assert.deepEqual(list.aisle_numbers, { Boissons: 2, 'Crèmerie': 4 });
  assert.deepEqual(read.items.map((i) => i.name).slice(0, 2), ['Eau', 'Lait'], 'allée 2 avant allée 4');
});

test('export : rayons dans l\'ordre des allées avec leur numéro ; l\'option dans listo.json', async (t) => {
  const h = await household(t);
  await h.gabriel.request('PUT', `/api/lists/${h.shop}/lanes`, { lanes: { [h.aisle('Surgelés')]: 2, [h.aisle('Boulangerie')]: 5 } });
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'list.update', listId: h.shop, laneSort: true }] });
  const { md, json } = await exported(h.app, h.gabriel, 'MotDePasseAdmin!');
  const titles = md.split('\n').filter((l) => l.startsWith('## '));
  assert.deepEqual(titles.slice(0, 2), ['## Allée 2 · Surgelés', '## Allée 5 · Boulangerie']);
  assert.ok(titles.slice(2).every((title) => !title.includes('Allée')), titles.join(' | '));
  assert.equal(titles.at(-1), '## Sans rayon');
  assert.equal(json.lists.find((l) => l.name === 'Courses').options.aisleSort, true);
  assert.equal(json.lists.find((l) => l.name === 'Sans magasin').options.aisleSort, false);
});

// Export d'un compte : Courses.md et listo.json
async function exported(app, client, password) {
  const { readZip } = await import('../server/zip.js');
  const ticket = await client.post('/api/me/export/ticket', { password });
  assert.equal(ticket.status, 200, ticket.text);
  const headers = { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN };
  headers.cookie = [...client.jar].map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(`${app.base}/api/me/export/download`, { method: 'POST', headers, body: new URLSearchParams({ ticket: ticket.body.ticket }).toString(), redirect: 'manual' });
  assert.equal(res.status, 200);
  const files = readZip(Buffer.from(await res.arrayBuffer()));
  return { md: files['listes/Courses.md'].toString('utf8'), json: JSON.parse(files['listo.json'].toString('utf8')) };
}
