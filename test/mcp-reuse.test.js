// add_items avec reuse_checked (4 décembre 2026, pour une application comme
// Popote & Cellier) : un article de même nom déjà dans une liste de courses
// mais coché est décoché et repris (quantité et note données) au lieu d'en
// créer un second ; jamais ailleurs que dans une liste de courses.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, household, connect, claude, data } from './mcp-helpers.js';

const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);
const row = (h, id) => h.app.db.prepare('SELECT checked, quantity, note, deleted_at FROM items WHERE id = ?').get(id);
const countItems = (h, listId) => h.app.db.prepare('SELECT COUNT(*) FROM items WHERE list_id = ? AND deleted_at IS NULL').pluck().get(listId);

test('reuse_checked : l\'article coché est décoché et repris avec la quantité donnée, sans doublon', async (t) => {
  const h = await household(t);
  const c = claude(h, (await connect(h, h.guillaume, PASSWORD, { scope: 'write' })).access_token);
  assert.equal(row(h, h.ids.pain).checked, 1, 'le « Pain » de la liste est coché');
  const before = countItems(h, h.ids.courses);
  const out = data(await c.tool('add_items', { list_id: h.ids.courses, reuse_checked: true, items: [{ name: 'PAIN', quantity: '3' }, { name: 'Lait' }, { name: 'Farine', quantity: '1 kg' }] }));
  assert.deepEqual(out.results.map((r) => r.status), ['reused', 'ignored', 'created']);
  assert.equal(out.results[0].id, h.ids.pain);
  assert.equal(out.results[0].quantity, '3');
  assert.equal(out.results[1].reason, 'déjà dans la liste, non coché', 'non coché : signalé, jamais doublé');
  assert.deepEqual([out.created, out.reused, out.ignored], [1, 1, 1]);
  assert.deepEqual(Object.keys(out).sort(), ['created', 'ignored', 'list_id', 'results', 'reused']);
  const pain = row(h, h.ids.pain);
  assert.equal(pain.checked, 0);
  assert.equal(pain.quantity, '3');
  assert.equal(countItems(h, h.ids.courses), before + 1, 'seule la farine est une nouvelle ligne');
  // Quelques minutes plus tard, sans quantité : déjà là, non coché
  h.app.clock.now += 3 * 60 * 1000;
  const again = data(await c.tool('add_items', { list_id: h.ids.courses, reuse_checked: true, items: [{ name: 'pain' }] }));
  assert.equal(again.results[0].status, 'ignored');
});

test('sans reuse_checked : comportement d\'avant (une nouvelle ligne à côté de l\'article coché)', async (t) => {
  const h = await household(t);
  const c = claude(h, (await connect(h, h.guillaume, PASSWORD, { scope: 'write' })).access_token);
  const out = data(await c.tool('add_items', { list_id: h.ids.courses, items: [{ name: 'Pain' }] }));
  assert.equal(out.results[0].status, 'created');
  assert.notEqual(out.results[0].id, h.ids.pain);
  assert.equal(out.reused, undefined, 'réponse inchangée sans l\'option');
  assert.equal(row(h, h.ids.pain).checked, 1);
});

test('reuse_checked : refusé hors liste de courses, et type vérifié (-32602), rien d\'écrit', async (t) => {
  const h = await household(t);
  const c = claude(h, (await connect(h, h.guillaume, PASSWORD, { scope: 'write' })).access_token);
  const before = countItems(h, h.ids.maison);
  const refused = await c.tool('add_items', { list_id: h.ids.maison, reuse_checked: true, items: [{ name: 'Ampoule' }] });
  assert.match(toolError(refused), /seulement pour une liste de courses/);
  assert.equal(countItems(h, h.ids.maison), before);
  const bad = await c.tool('add_items', { list_id: h.ids.courses, reuse_checked: 'oui', items: [{ name: 'Thé' }] });
  assert.equal(bad.body.error?.code, -32602);
});
