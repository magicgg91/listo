// Accès depuis Claude (MCP) aux listes d'envies : read_list et list_lists ne
// donnent jamais de réservation (ni au bénéficiaire, ni au gestionnaire) ;
// le bénéficiaire reçoit exactement la même chose avant et après une
// réservation ; add_items accepte lien et prix ; aucun outil de réservation.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUser, login } from './helpers.js';
import { uuid, PASSWORD, MARIE_PASSWORD, household, connect, claude, data, PROJECT_TOOL_NAMES, AGENDA_TOOL_NAMES, EXPENSE_TOOL_NAMES } from './mcp-helpers.js';
import { TOOLS, LIST_TOOLS } from '../server/mcp-tools.js';
import { LIST_ADMIN_TOOLS } from '../server/mcp-lists.js';

// « Noël de Marie » : Gabriel (propriétaire, gestionnaire) l'a créée pour
// Marie ; Paul, un proche, y réserve
async function setup(t) {
  const h = await household(t);
  const paulId = await addUser(h.app.db, { username: 'paul', password: 'MotDePasse-paul' });
  const paul = h.app.client();
  await login(paul, 'paul', 'MotDePasse-paul');
  const ids = { noel: uuid(), velo: uuid(), livre: uuid() };
  const res = (await h.gabriel.post('/api/ops', { ops: [
    { id: uuid(), type: 'list.create', listId: ids.noel, name: 'Noël de Marie', listType: 'wishes', forUserId: h.marieId, priorityEnabled: true },
    { id: uuid(), type: 'item.create', listId: ids.noel, itemId: ids.velo, name: 'Vélo', link: 'https://exemple.fr/velo', priceCents: 24990, note: 'Rouge' },
    { id: uuid(), type: 'item.create', listId: ids.noel, itemId: ids.livre, name: 'Livre' },
  ] })).body.results;
  assert.deepEqual(res.map((r) => r.status), [200, 200, 200]);
  await h.gabriel.request('PUT', `/api/lists/${ids.noel}/members`, { userIds: [h.marieId, paulId], access: { [h.marieId]: 'modification', [paulId]: 'lecture' } });
  return { h, paul, ids };
}

test('Claude du bénéficiaire : list_lists et read_list strictement identiques avant et après une réservation ; souhaits avec lien et prix', async (t) => {
  const { h, paul, ids } = await setup(t);
  const c = claude(h, (await connect(h, h.marie, MARIE_PASSWORD, { scope: 'write' })).access_token);
  // Résultats complets (sans le numéro de requête JSON-RPC, propre à chaque appel)
  const outputs = async () => JSON.stringify([
    (await c.tool('list_lists')).body.result,
    (await c.tool('read_list', { list_id: ids.noel, include_checked: true })).body.result,
  ]);
  const before = await outputs();
  const read = data(await c.tool('read_list', { list_id: ids.noel }));
  assert.equal(read.list.type, 'wishes');
  // Priorité activée par défaut sur une liste d'envies : donnée aussi
  assert.deepEqual(read.items.find((i) => i.name === 'Vélo'), { id: ids.velo, name: 'Vélo', checked: false, note: 'Rouge', priority: 'normal', link: 'https://exemple.fr/velo', price: 249.9 });
  assert.equal(read.items.some((i) => 'due_date' in i), false, 'pas d\'échéance');
  // Réserver (fermé, ouvert), participer, ouvrir, quitter, libérer
  assert.equal((await paul.post(`/api/items/${ids.velo}/reservation`, { open: true })).status, 200);
  assert.equal((await h.gabriel.post(`/api/items/${ids.velo}/reservation`, {})).status, 200);
  assert.equal((await h.gabriel.post(`/api/items/${ids.livre}/reservation`, {})).status, 200);
  assert.equal((await h.gabriel.request('PATCH', `/api/items/${ids.livre}/reservation`, { open: true })).status, 200);
  assert.equal((await paul.del(`/api/items/${ids.velo}/reservation`)).status, 200);
  assert.equal(await outputs(), before, 'rien de changé pour Claude au nom du bénéficiaire');
});

test('Claude du gestionnaire et d\'un proche : jamais de réservation non plus ; aucun outil de réservation', async (t) => {
  const { h, paul, ids } = await setup(t);
  await paul.post(`/api/items/${ids.velo}/reservation`, {});
  const c = claude(h, (await connect(h, h.gabriel, PASSWORD)).access_token);
  const text = JSON.stringify((await c.tool('read_list', { list_id: ids.noel, include_checked: true })).body) + JSON.stringify((await c.tool('list_lists')).body);
  assert.equal(/reserv|réserv|Paul|paul/i.test(text), false);
  // Les outils des notes (24 novembre 2026) et des projets (25 novembre 2026) n'ont rien des réservations non plus
  assert.deepEqual(TOOLS.map((tool) => tool.name), ['list_lists', 'read_list', 'add_items', 'set_checked', 'update_items', 'create_list', 'update_list', 'trash_list', 'read_item_photo', 'add_item_photo', 'list_notes', 'read_note', 'create_note', 'append_to_note', 'replace_note_text', 'set_note_labels', 'create_label', 'delete_note', 'read_note_photo', 'add_note_photo', ...PROJECT_TOOL_NAMES, ...AGENDA_TOOL_NAMES, ...EXPENSE_TOOL_NAMES, 'start_photo_upload', 'set_my_reminders']);
  assert.equal(/reserv|réserv|cadeau acheté|gift/i.test(JSON.stringify(TOOLS.slice(LIST_TOOLS.length))), false);
  // Création et réglages des listes (3 décembre 2026) : rien des
  // réservations ni de « Acheté » (« gift » n'y est que le nom d'une icône)
  assert.equal(/reserv|réserv|acheté|bought/i.test(JSON.stringify(LIST_ADMIN_TOOLS)), false);
  const descriptions = JSON.stringify(TOOLS);
  assert.match(descriptions, /wishes : liste d'envies/);
  assert.match(descriptions, /les réservations des listes d'envies ne sont jamais données/);
  assert.match(descriptions, /pour une liste d'envies, la priorité si elle est activée, le lien web et le prix indicatif/);
  assert.match(descriptions, /cocher signifie « reçu » : seuls le bénéficiaire et le propriétaire de la liste le peuvent/);
});

test('add_items sur une liste d\'envies : lien et prix acceptés, quantité refusée ; lien refusé ailleurs ; « reçu » réservé au bénéficiaire et au propriétaire', async (t) => {
  const { h, ids } = await setup(t);
  const c = claude(h, (await connect(h, h.marie, MARIE_PASSWORD, { scope: 'write' })).access_token);
  const out = data(await c.tool('add_items', { list_id: ids.noel, items: [
    { name: 'Casque', link: 'https://exemple.fr/casque', price: 59.99 },
    { name: 'Puzzle', quantity: '2' },
    { name: 'Lampe', link: 'javascript:alert(1)' },
  ] }));
  assert.deepEqual(out.results.map((r) => r.status), ['created', 'ignored', 'ignored']);
  assert.equal(out.results[1].reason, 'Pas de quantité dans une liste d\'envies.');
  assert.match(out.results[2].reason, /^Lien invalide/);
  const casque = h.app.db.prepare("SELECT link, price_cents FROM items WHERE name = 'Casque'").get();
  assert.deepEqual(casque, { link: 'https://exemple.fr/casque', price_cents: 5999 });
  assert.equal((await c.tool('add_items', { list_id: ids.noel, items: [{ name: 'X', price: -1 }] })).body.error.code, -32602);
  // Ailleurs : lien refusé
  const ailleurs = data(await c.tool('add_items', { list_id: h.ids.perso, items: [{ name: 'Y', link: 'https://exemple.fr' }] }));
  assert.equal(ailleurs.results[0].reason, 'Le lien et le prix ne se choisissent que dans une liste d\'envies.');
  // Reçu : Marie (bénéficiaire) oui
  assert.equal(data(await c.tool('set_checked', { list_id: ids.noel, item_ids: [ids.livre], checked: true })).changed, 1);
});

test('liste de courses devenue liste d\'envies : list_lists donne le nouveau type, read_list cache la quantité, add_items accepte alors lien et prix ; aucune réservation', async (t) => {
  const h = await household(t);
  // Claude de Gabriel (propriétaire, lecture et ajout) et de Marie (destinataire, lecture seule avant)
  const owner = claude(h, (await connect(h, h.gabriel, PASSWORD, { scope: 'write' })).access_token);
  const marie = claude(h, (await connect(h, h.marie, MARIE_PASSWORD)).access_token);
  const typeOfCourses = async (c) => data(await c.tool('list_lists')).lists.find((l) => l.id === h.ids.courses).type;
  assert.equal(await typeOfCourses(owner), 'shopping');
  const before = data(await owner.tool('add_items', { list_id: h.ids.courses, items: [{ name: 'Bougie', link: 'https://exemple.fr/bougie' }] }));
  assert.equal(before.results[0].reason, 'Le lien et le prix ne se choisissent que dans une liste d\'envies.');

  assert.equal((await h.gabriel.post(`/api/lists/${h.ids.courses}/wishes`, { forUserId: h.marieId })).status, 200);
  assert.equal(await typeOfCourses(owner), 'wishes');
  assert.equal(await typeOfCourses(marie), 'wishes');
  const read = data(await marie.tool('read_list', { list_id: h.ids.courses, include_checked: true }));
  const lait = read.items.find((i) => i.id === h.ids.lait);
  assert.deepEqual(lait, { id: h.ids.lait, name: 'Lait', checked: false, note: 'demi-écrémé' }, 'ni quantité, ni rayon, ni code-barres ; ni priorité (réglage de la liste de courses gardé : désactivée)');
  assert.equal(read.items.find((i) => i.id === h.ids.pain).checked, true, 'coché : « reçu »');
  const added = data(await owner.tool('add_items', { list_id: h.ids.courses, items: [{ name: 'Bougie', link: 'https://exemple.fr/bougie', price: 12.5 }] }));
  assert.equal(added.results[0].status, 'created');
  assert.deepEqual(h.app.db.prepare("SELECT link, price_cents FROM items WHERE name = 'Bougie'").get(), { link: 'https://exemple.fr/bougie', price_cents: 1250 });
  // Une réservation ensuite : rien chez Claude, ni pour Marie ni pour le propriétaire
  const paulId = await addUser(h.app.db, { username: 'paul', password: 'MotDePasse-paul' });
  await h.gabriel.request('PUT', `/api/lists/${h.ids.courses}/members`, { userIds: [h.marieId, paulId], access: { [h.marieId]: 'modification', [paulId]: 'lecture' } });
  const paul = h.app.client();
  await login(paul, 'paul', 'MotDePasse-paul');
  assert.equal((await paul.post(`/api/items/${h.ids.lait}/reservation`, {})).status, 200);
  for (const c of [owner, marie]) {
    const text = JSON.stringify((await c.tool('read_list', { list_id: h.ids.courses, include_checked: true })).body) + JSON.stringify((await c.tool('list_lists')).body);
    assert.equal(/reserv|réserv|participants/i.test(text), false);
  }
});
