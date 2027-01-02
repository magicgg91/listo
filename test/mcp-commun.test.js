// Outils communs (choix du 2 janvier 2027, « Assistants IA 6/7 »,
// server/mcp-common.js) : corbeille (lire, restaurer), quitter un partage,
// réglages à soi, import .ics. Jamais d'effacement définitif.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uuid, MARIE_PASSWORD, PASSWORD, household, connect, claude, data } from './mcp-helpers.js';
import { READ_ONLY_GRANT } from '../server/mcp-tools.js';
import { COMMON_TOOL_NAMES } from '../server/mcp-common.js';

const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);

async function setup(t) {
  const h = await household(t);
  const one = async (client, op) => (await client.post('/api/ops', { ops: [{ id: uuid(), ...op }] })).body.results[0];
  h.app.db.prepare('UPDATE users SET projects_enabled = 1').run();
  for (const client of [h.marie, h.gabriel]) assert.equal((await one(client, { type: 'account.features', projects: true, expenses: true })).status, 200);
  // Chaque connexion devient une application à part (sinon la suivante
  // remplacerait la précédente)
  let appNumber = 0;
  const as = async (who, choice = {}) => {
    const [client, password] = who === 'marie' ? [h.marie, MARIE_PASSWORD] : [h.gabriel, PASSWORD];
    const token = (await connect(h, client, password, { scope: 'write', ...choice })).access_token;
    h.app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++appNumber}`);
    return claude(h, token);
  };
  return { ...h, one, as };
}

test('outils communs : décrits, annotations, jamais d\'effacement définitif', async (t) => {
  const f = await setup(t);
  const { tools } = (await (await f.as('marie')).rpc('tools/list')).body.result;
  const mine = tools.filter((tool) => COMMON_TOOL_NAMES.includes(tool.name));
  assert.deepEqual(mine.map((tool) => tool.name), ['list_trash', 'restore_from_trash', 'leave_shared', 'set_my_settings', 'import_calendar']);
  assert.equal(mine[0].annotations.readOnlyHint, true);
  assert.equal(mine.find((tool) => tool.name === 'leave_shared').annotations.destructiveHint, true);
  for (const tool of tools) assert.doesNotMatch(tool.name, /purge|empty/);
});

test('corbeille : les six sortes mises à la corbeille, lues, puis restaurées ; lecture seule refusée', async (t) => {
  const f = await setup(t);
  const marie = await f.as('marie');
  const ids = { note: uuid(), project: uuid(), column: uuid(), card: uuid(), event: uuid(), group: uuid() };
  for (const op of [
    { type: 'note.create', noteId: ids.note, title: 'Idées', body: '' },
    { type: 'project.create', projectId: ids.project, name: 'Jardin', columns: [{ columnId: ids.column, name: 'À faire', color: 'gris' }] },
    { type: 'card.create', projectId: ids.project, cardId: ids.card, columnId: ids.column, title: 'Tailler' },
    { type: 'appointment.create', appointmentId: ids.event, fields: { title: 'Dentiste', date: '2099-03-04', allDay: true } },
    { type: 'expenseGroup.create', groupId: ids.group, personId: uuid(), name: 'Vacances' },
  ]) assert.equal((await f.one(f.marie, op)).status, 200, op.type);
  for (const [name, args] of [
    ['trash_list', { list_id: f.ids.perso }], ['delete_note', { note_id: ids.note }], ['delete_cards', { card_ids: [ids.card] }],
    ['delete_event', { event_id: ids.event }], ['trash_expense_group', { group_id: ids.group }],
  ]) assert.equal(toolError(await marie.tool(name, args)), null, name);
  // Le projet après sa carte (une carte d'un projet à la corbeille n'est pas montrée)
  const cards = data((await marie.tool('list_trash', { kind: 'card' }))).items;
  assert.deepEqual(cards.map((item) => [item.id, item.name, item.project]), [[ids.card, 'Tailler', 'Jardin']]);
  assert.equal(toolError(await marie.tool('trash_project', { project_id: ids.project })), null);
  const trash = data((await marie.tool('list_trash')));
  assert.deepEqual(trash.items.map((item) => item.kind).sort(), ['event', 'expense_group', 'list', 'note', 'project']);
  assert.deepEqual(trash.unavailable, []);
  for (const item of trash.items) assert.ok(item.restorable_until > item.deleted_at);
  // Rien de Gabriel dans la corbeille de Marie
  assert.deepEqual(data(await (await f.as('gabriel')).tool('list_trash')).items, []);
  // Lecture seule : lire, oui ; restaurer, non
  const reader = await f.as('marie', { scope: 'read' });
  assert.equal(data((await reader.tool('list_trash'))).items.length, 5);
  assert.equal(toolError(await reader.tool('restore_from_trash', { kind: 'note', id: ids.note })), READ_ONLY_GRANT);
  // Un autre compte ne restaure pas ce qui n'est pas à lui
  assert.match(toolError(await (await f.as('gabriel')).tool('restore_from_trash', { kind: 'note', id: ids.note })), /Rien n'a été écrit/);
  for (const item of trash.items) assert.equal(data((await marie.tool('restore_from_trash', { kind: item.kind, id: item.id }))).status, 'restored', item.kind);
  assert.equal(data((await marie.tool('restore_from_trash', { kind: 'card', id: ids.card }))).status, 'restored');
  assert.deepEqual(data((await marie.tool('list_trash'))).items, []);
  assert.equal(f.app.db.prepare('SELECT deleted_at FROM lists WHERE id = ?').pluck().get(f.ids.perso), null);
  assert.equal(f.app.db.prepare('SELECT deleted_at FROM cards WHERE id = ?').pluck().get(ids.card), null);
  // « Certaines listes » : seulement ses listes ; le reste est indisponible
  const some = await f.as('marie', { lists: [f.ids.perso] });
  const limited = data(await some.tool('list_trash'));
  assert.deepEqual(limited.unavailable.map((u) => u.kind), ['note', 'project', 'event', 'expense_group']);
});

test('quitter un partage et réglages à soi', async (t) => {
  const f = await setup(t);
  const marie = await f.as('marie');
  const noteId = uuid();
  assert.equal((await f.one(f.gabriel, { type: 'note.create', noteId, title: 'Maison', body: '' })).status, 200);
  assert.equal((await f.gabriel.request('PUT', `/api/notes/${noteId}/members`, { userIds: [f.marieId], access: { [f.marieId]: 'lecture' } })).status, 200);
  // Réglages : épingle et nouveautés d'une note, sourdine d'une liste
  assert.equal(data((await marie.tool('set_my_settings', { kind: 'note', id: noteId, pinned: true, muted: true }))).status, 'updated');
  assert.equal(f.app.db.prepare('SELECT muted_news FROM note_user_state WHERE note_id = ? AND user_id = ?').pluck().get(noteId, f.marieId), 1);
  assert.equal(data((await marie.tool('set_my_settings', { kind: 'list', id: f.ids.courses, muted: true }))).status, 'updated');
  assert.equal(f.app.db.prepare('SELECT muted FROM list_reads WHERE list_id = ? AND user_id = ?').pluck().get(f.ids.courses, f.marieId), 1);
  assert.match(toolError(await marie.tool('set_my_settings', { kind: 'list', id: f.ids.courses, pinned: true })), /pinned : pas pour list/);
  assert.equal((await marie.rpc('tools/call', { name: 'set_my_settings', arguments: { kind: 'list', id: f.ids.courses } })).body.error.code, -32602);
  // Quitter : la note et la liste partagées ; le propriétaire ne quitte pas la sienne
  assert.equal(data((await marie.tool('leave_shared', { kind: 'note', id: noteId }))).status, 'left');
  assert.equal(data((await marie.tool('leave_shared', { kind: 'list', id: f.ids.courses }))).status, 'left');
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM list_members WHERE list_id = ? AND user_id = ?').pluck().get(f.ids.courses, f.marieId), 0);
  assert.match(toolError(await marie.tool('leave_shared', { kind: 'list', id: f.ids.perso })), /Rien n'a été écrit/);
  assert.match(toolError(await marie.tool('leave_shared', { kind: 'note', id: noteId })), /Rien n'a été écrit/);
  // « Certaines listes » : une liste hors de la connexion est introuvable
  const some = await f.as('marie', { lists: [f.ids.perso] });
  assert.equal(toolError(await some.tool('set_my_settings', { kind: 'list', id: f.ids.secret, muted: true })), 'Liste introuvable.');
});

const ics = (events) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events.flatMap(([uid, title, day]) => ['BEGIN:VEVENT', `UID:${uid}`, `SUMMARY:${title}`, `DTSTART;VALUE=DATE:${day}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');

test('import_calendar : aperçu sans écriture, import, doublons et passés laissés de côté', async (t) => {
  const f = await setup(t);
  const marie = await f.as('marie');
  const soon = new Date(f.app.clock.now + 60 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10).replaceAll('-', '');
  const file = ics([['a@x', 'Concert', soon], ['b@x', 'Vieux rendez-vous', '20000101']]);
  const count = () => f.app.db.prepare('SELECT COUNT(*) FROM appointments WHERE owner_id = ?').pluck().get(f.marieId);
  const reader = await f.as('marie', { scope: 'read' });
  const preview = data((await reader.tool('import_calendar', { ics: file, preview: true })));
  assert.equal(preview.to_add, 1);
  assert.equal(preview.past_skipped, 1);
  assert.deepEqual(preview.first.map((e) => e.title), ['Concert']);
  assert.equal(count(), 0);
  assert.equal(toolError(await reader.tool('import_calendar', { ics: file })), READ_ONLY_GRANT);
  const done = data((await marie.tool('import_calendar', { ics: file })));
  assert.equal(done.created, 1);
  assert.equal(count(), 1);
  assert.match(toolError(await marie.tool('import_calendar', { ics: file })), /Rien n'a été écrit/);
  assert.equal(data((await marie.tool('import_calendar', { ics: file, include_past: true }))).created, 1);
  assert.equal(count(), 2);
  assert.match(toolError(await marie.tool('import_calendar', { ics: 'pas un fichier' })), /Rien n'a été écrit/);
});
