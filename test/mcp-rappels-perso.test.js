// Rappels propres à chacun pour les assistants IA (14 décembre 2026,
// server/mcp-own-reminders.js) : set_my_reminders règle les rappels de la
// personne connectée seulement ; my_reminders et next_reminder dans
// read_list et read_event ; jamais le choix d'une autre personne ; refus
// (lecture seule, « Certaines listes », forme) sans rien écrire.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uuid, PASSWORD, MARIE_PASSWORD, household, connect, claude, data } from './mcp-helpers.js';
import { READ_ONLY_GRANT } from '../server/mcp-tools.js';
import { AGENDA_NEED_ALL_LISTS } from '../server/mcp-agenda.js';

const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);
const rpcError = (res) => res.body.error ?? null;
const ownRows = (h) => h.app.db.prepare('SELECT target_type, target_id, user_id, reminders FROM own_reminders ORDER BY target_type, user_id').all();

async function setup(t) {
  const h = await household(t);
  // Marie voit « Maison » (lecture seule) et un rendez-vous de Gabriel
  await h.gabriel.request('PUT', `/api/lists/${h.ids.maison}/members`, { userIds: [h.marieId], access: { [h.marieId]: 'lecture' } });
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'item.update', itemId: h.ids.ampoule, dueDate: '2026-11-05', dueTime: '18:00', reminders: ['b60'] }] });
  const rdv = uuid();
  const res = await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'appointment.create', appointmentId: rdv, fields: { title: 'Dentiste', date: '2026-11-25', allDay: false, start: '14:30', end: '15:00', reminders: ['b60'] } }] });
  assert.equal(res.body.results[0].status, 200, res.text);
  await h.gabriel.request('PUT', `/api/appointments/${rdv}/members`, { userIds: [h.marieId], access: { [h.marieId]: 'lecture' } });
  const writer = claude(h, (await connect(h, h.marie, MARIE_PASSWORD, { scope: 'write' })).access_token);
  const gabrielReader = claude(h, (await connect(h, h.gabriel, PASSWORD)).access_token);
  return { h, rdv, writer, gabrielReader };
}

test('set_my_reminders : mes rappels sur une tâche et un rendez-vous (lecture seule comprise), relus par moi seul ; null : comme tout le monde', async (t) => {
  const { h, rdv, writer, gabrielReader } = await setup(t);
  const item = await writer.tool('set_my_reminders', { list_id: h.ids.maison, item_id: h.ids.ampoule, reminders: ['day_before', 'at_time'] });
  assert.deepEqual(data(item), { item_id: h.ids.ampoule, status: 'updated', mode: 'my_own', my_reminders: ['day_before', 'at_time'] });
  const event = await writer.tool('set_my_reminders', { event_id: rdv, reminders: [] });
  assert.deepEqual(data(event), { event_id: rdv, status: 'updated', mode: 'none_for_me', my_reminders: [] });
  assert.deepEqual(ownRows(h), [
    { target_type: 'appointment', target_id: rdv, user_id: h.marieId, reminders: '' },
    { target_type: 'item', target_id: h.ids.ampoule, user_id: h.marieId, reminders: 'b1440,b0' },
  ]);

  // Marie relit : my_reminders ; Gabriel : jamais le choix de Marie
  const mine = data(await writer.tool('read_list', { list_id: h.ids.maison })).items.find((i) => i.id === h.ids.ampoule);
  assert.deepEqual([mine.reminders, mine.my_reminders], [['1h'], ['day_before', 'at_time']]);
  const his = data(await gabrielReader.tool('read_list', { list_id: h.ids.maison })).items.find((i) => i.id === h.ids.ampoule);
  assert.equal(his.my_reminders, undefined);
  assert.deepEqual(his.reminders, ['1h']);
  const myEvent = data(await writer.tool('read_event', { event_id: rdv })).event;
  assert.deepEqual([myEvent.my_reminders, myEvent.next_reminder], [[], null], 'aucun rappel pour moi : pas de prochain');
  const hisEvent = data(await gabrielReader.tool('read_event', { event_id: rdv })).event;
  assert.equal(hisEvent.my_reminders, undefined);
  assert.equal(hisEvent.next_reminder, '2026-11-25T13:30');

  // null : retour à « Comme tout le monde »
  assert.equal(data(await writer.tool('set_my_reminders', { event_id: rdv, reminders: null })).mode, 'same_as_everyone');
  assert.equal(data(await writer.tool('read_event', { event_id: rdv })).event.my_reminders, undefined);
  assert.equal(ownRows(h).length, 1);
});

test('set_my_reminders : refus sans rien écrire (lecture seule, Certaines listes, forme, tâche d\'une autre liste, sans échéance)', async (t) => {
  const { h, rdv } = await setup(t);
  const reader = claude(h, (await connect(h, h.marie, MARIE_PASSWORD)).access_token);
  assert.equal(toolError(await reader.tool('set_my_reminders', { event_id: rdv, reminders: [] })), READ_ONLY_GRANT);
  const some = claude(h, (await connect(h, h.marie, MARIE_PASSWORD, { scope: 'write', lists: [h.ids.maison] })).access_token);
  assert.equal(toolError(await some.tool('set_my_reminders', { event_id: rdv, reminders: [] })), AGENDA_NEED_ALL_LISTS);
  const writer = claude(h, (await connect(h, h.marie, MARIE_PASSWORD, { scope: 'write' })).access_token);
  // Deux cibles, aucune, list_id seul : forme refusée (-32602)
  for (const args of [{ event_id: rdv, card_id: uuid(), reminders: [] }, { reminders: [] }, { list_id: h.ids.maison, event_id: rdv, reminders: [] }]) {
    assert.equal(rpcError(await writer.tool('set_my_reminders', args))?.code, -32602, JSON.stringify(args));
  }
  // Tâche annoncée dans une autre liste, liste qu'on ne voit pas, tâche sans échéance
  assert.match(toolError(await writer.tool('set_my_reminders', { list_id: h.ids.courses, item_id: h.ids.ampoule, reminders: [] })), /introuvable/);
  assert.equal(toolError(await writer.tool('set_my_reminders', { list_id: h.ids.secret, item_id: h.ids.ampoule, reminders: [] })), 'Liste introuvable.');
  const noDue = uuid();
  await h.gabriel.post('/api/ops', { ops: [{ id: uuid(), type: 'item.create', listId: h.ids.maison, itemId: noDue, name: 'Sans date' }] });
  assert.match(toolError(await writer.tool('set_my_reminders', { list_id: h.ids.maison, item_id: noDue, reminders: [] })), /Sans échéance/);
  // Rendez-vous inconnu : comme ailleurs
  assert.match(toolError(await writer.tool('set_my_reminders', { event_id: uuid(), reminders: [] })), /introuvable/);
  // Trois rappels : refusé
  assert.ok(toolError(await writer.tool('set_my_reminders', { event_id: rdv, reminders: ['1h', '2h', 'at_time'] })));
  assert.deepEqual(ownRows(h), []);
});
