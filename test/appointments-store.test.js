// Rendez-vous de l'Agenda sur le téléphone (appointment-store.js,
// deadlines.js, agenda-calendar.js ; docs/cadrage-agenda.md, étape 2) :
// la copie locale applique chaque opération comme le serveur (hors ligne
// compris), les rendez-vous se mêlent aux tâches dans la vue « Liste »
// (aujourd'hui, sinon la prochaine fois), chaque fois a son point dans le
// calendrier, « Les miennes » les garde tous, et les nombres du jour sont
// les mêmes partout (pastille, tuile, résumé du matin).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { emptyState, loadSync, mergeSync, applyOp, toSnapshot, fromSnapshot } from '../public/js/store.js';
import { liveAppointments, trashedAppointments, myAppointmentRights, appointmentUnread, APPOINTMENT_OP_TYPES } from '../public/js/appointment-store.js';
import { computeDeadlines, deadlineBadges, deadlineCounts, deadlineEntries, appointmentEntries, todayAppointments, agendaAppointments } from '../public/js/deadlines.js';
import { markOfEntry, marksByDay, dayDots, legendItems } from '../public/js/agenda-calendar.js';
import { countOn } from '../public/js/appointments.js';
import { setLocale } from '../public/js/i18n.js';

setLocale('fr');
const uuid = () => crypto.randomUUID();
const ME = { id: 2, displayName: 'Léa' };
const NOW = '2026-11-23T10:00:00.000Z';

const appointment = (extra = {}) => ({
  id: uuid(), title: 'Dentiste', date: '2026-11-23', allDay: false, start: '14:30', end: '15:00', place: 'Cabinet', note: '',
  repeat: null, repeatUntil: null, repeatCount: null, remindBefore: null, exceptions: [], version: 1, ownerId: 2, access: 'owner',
  members: [{ id: 2, displayName: 'Léa', active: true, isOwner: true, access: 'modification' }], deletedAt: null, ...extra,
});
function stateWith(list, { mine = {}, features = {} } = {}) {
  const state = emptyState();
  loadSync(state, {
    serverTime: NOW, lists: [], listIds: [], items: [], stores: [], aisles: [], history: [], features: { deadlines: true, ...features },
    appointments: list, appointmentIds: list.map((a) => a.id), appointmentMine: mine,
  });
  return state;
}

test('copie locale : chargée, fusionnée (un rendez-vous absent disparaît), gardée sur le téléphone ; corbeille, droits, nouveautés', () => {
  const a = appointment();
  const b = appointment({ title: 'Judo', access: 'read', ownerId: 3 });
  const gone = appointment({ deletedAt: NOW, title: 'Vieux' });
  const state = stateWith([a, b, gone], { mine: { [b.id]: { unread: true, mutedNews: false, mutedPush: false } } });
  assert.deepEqual(liveAppointments(state).map((x) => x.title).sort(), ['Dentiste', 'Judo']);
  assert.deepEqual(trashedAppointments(state).map((x) => x.title), ['Vieux']);
  assert.equal(appointmentUnread(state, b.id), true);
  assert.equal(myAppointmentRights(b).edit, false);
  const copy = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(state))));
  assert.deepEqual([...copy.appointments.keys()].sort(), [...state.appointments.keys()].sort());
  mergeSync(state, { serverTime: NOW, lists: [], listIds: [], items: [], stores: [], aisles: [], history: [], appointments: [], appointmentIds: [a.id], appointmentMine: {} });
  assert.deepEqual([...state.appointments.keys()], [a.id], 'accès perdu : il disparaît');
  assert.equal(APPOINTMENT_OP_TYPES.length, 7);
});

test('hors ligne : chaque opération a le même effet que le serveur (créer, une fois, les suivantes, tous, supprimer une fois, corbeille, quitter, réglages)', async (t) => {
  const app = await startTestApp(t);
  await setupAdmin(app);
  const id = await addUser(app.db, { username: 'lea', password: 'MotDePasse-lea', displayName: 'Léa' });
  const lea = app.client();
  await login(lea, 'lea', 'MotDePasse-lea');
  const user = { id, displayName: 'Léa', role: 'user', guest: 0 };
  const a = uuid();
  const next = uuid();
  const ops = [
    { type: 'appointment.create', appointmentId: a, fields: { title: 'Judo', date: '2026-11-02', allDay: false, start: '18:30', end: '19:30', place: 'Gymnase', repeat: 'week', repeatCount: 8 } },
    { type: 'appointment.update', appointmentId: a, scope: 'this', occurrence: '2026-11-09', fields: { date: '2026-11-11', start: '10:00', end: '11:00' } },
    { type: 'appointment.update', appointmentId: a, scope: 'this', occurrence: '2026-11-16', fields: { allDay: true } },
    { type: 'appointment.delete', appointmentId: a, scope: 'this', occurrence: '2026-11-23' },
    { type: 'appointment.update', appointmentId: a, scope: 'following', occurrence: '2026-11-16', newAppointmentId: next, fields: { place: 'Dojo', note: 'Gala' } },
    { type: 'appointment.update', appointmentId: next, scope: 'all', fields: { title: 'Judo (dojo)', remindBefore: 1440 } },
    { type: 'appointment.state', appointmentId: next, mutedPush: true },
    { type: 'appointment.update', appointmentId: next, scope: 'this', occurrence: '2026-11-17', fields: { title: 'x' } }, // pas une fois : refusée des deux côtés
  ].map((op) => ({ id: uuid(), ...op }));
  // Le téléphone, hors ligne
  const phone = stateWith([]);
  for (const op of ops) applyOp(phone, op, { user, now: NOW });
  // Le serveur
  const results = (await lea.post('/api/ops', { ops })).body.results;
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200, 200, 200, 200, 200, 404]);
  const server = stateWith((await lea.get('/api/sync')).body.appointments);
  const fields = (x) => ({ title: x.title, date: x.date, allDay: x.allDay, start: x.start, end: x.end, place: x.place, note: x.note, repeat: x.repeat, repeatUntil: x.repeatUntil, repeatCount: x.repeatCount, remindBefore: x.remindBefore, exceptions: x.exceptions });
  for (const key of [a, next]) assert.deepEqual(fields(phone.appointments.get(key)), fields(server.appointments.get(key)), key);
  assert.equal(phone.appointmentMine[next].mutedPush, true);
  // Corbeille, restaurer, effacer ; quitter n'est pas permis au propriétaire
  applyOp(phone, { type: 'appointment.leave', appointmentId: a }, { user, now: NOW });
  assert.ok(phone.appointments.has(a));
  applyOp(phone, { type: 'appointment.delete', appointmentId: next, scope: 'all' }, { user, now: NOW });
  assert.ok(phone.appointments.get(next).deletedAt);
  applyOp(phone, { type: 'appointment.restore', appointmentId: next }, { user, now: NOW });
  assert.equal(phone.appointments.get(next).deletedAt, null);
  applyOp(phone, { type: 'appointment.delete', appointmentId: next }, { user, now: NOW });
  applyOp(phone, { type: 'appointment.purge', appointmentIds: [next, a] }, { user, now: NOW });
  assert.ok(!phone.appointments.has(next) && phone.appointments.has(a), 'seulement ce qui est dans la corbeille');
  // Lecture seule : rien ne s'applique sur le téléphone non plus
  const reader = stateWith([appointment({ access: 'read', ownerId: 9 })]);
  const [r] = reader.appointments.values();
  applyOp(reader, { type: 'appointment.update', appointmentId: r.id, fields: { title: 'x' } }, { user: ME, now: NOW });
  applyOp(reader, { type: 'appointment.delete', appointmentId: r.id }, { user: ME, now: NOW });
  assert.deepEqual([reader.appointments.get(r.id).title, reader.appointments.get(r.id).deletedAt], ['Dentiste', null]);
  applyOp(reader, { type: 'appointment.leave', appointmentId: r.id }, { user: ME, now: NOW });
  assert.equal(reader.appointments.size, 0, 'quitter : le membre');
});

test('vue « Liste » : mêlés aux tâches, aujourd\'hui (même passés) sinon la prochaine fois ; toute la journée d\'abord ; jamais « En retard » ; « Les miennes » les garde', () => {
  const judo = appointment({ title: 'Judo', date: '2026-11-02', start: '18:30', repeat: 'week' });
  const past = appointment({ title: 'Coiffeur', date: '2026-11-23', start: '08:00', end: '08:30' });
  const birthday = appointment({ title: 'Anniversaire', date: '2026-11-28', allDay: true, start: null, end: null, members: [{ id: 2, isOwner: true }, { id: 5, isOwner: false }], ownerId: 5, access: 'read' });
  const old = appointment({ title: 'Ancien', date: '2026-11-01' });
  const state = stateWith([judo, past, birthday, old]);
  const groups = computeDeadlines(state, { today: '2026-11-23', now: '10:00' });
  const titles = Object.fromEntries(groups.map((g) => [g.key, g.entries.map((e) => e.occurrence?.title ?? e.item?.name)]));
  assert.deepEqual(titles, { today: ['Coiffeur', 'Judo'], week: ['Anniversaire'] }, 'une répétition ne remplit pas « Plus tard » ; un ancien rendez-vous n\'apparaît pas');
  const mine = computeDeadlines(state, { today: '2026-11-23', now: '10:00', mine: true, me: 2 });
  assert.equal(mine.reduce((n, g) => n + g.entries.length, 0), 3, '« Les miennes » : tous ceux que je vois');
  assert.deepEqual(deadlineEntries(state, { query: 'cabinet', today: '2026-11-23' }).map((e) => e.occurrence.title).sort(), ['Anniversaire', 'Coiffeur', 'Judo'], 'recherche dans le lieu aussi (« Ancien » est passé)');
  // Pastille verte, tuile, résumé : la même règle (countOn), terminés compris
  assert.equal(deadlineBadges(state, '2026-11-23', 2, '10:00').today, countOn(liveAppointments(state), '2026-11-23'));
  assert.equal(deadlineBadges(state, '2026-11-23', 2, '10:00').late, 0);
  assert.deepEqual(deadlineCounts(state, { today: '2026-11-23', now: '10:00' }), { late: 0, today: 2, later: 1 });
  // Tuile : les rendez-vous du jour pas encore terminés
  assert.deepEqual(todayAppointments(state, { today: '2026-11-23', now: '10:00' }).map((e) => e.occurrence.title), ['Judo']);
  // Agenda désactivé : aucun rendez-vous, nulle part
  const off = stateWith([judo], { features: { deadlines: false } });
  assert.deepEqual(agendaAppointments(off), []);
  assert.equal(deadlineBadges(off, '2026-11-23', 2, '10:00').today, 0);
});

test('calendrier : un point rond par fois (chaque fois d\'une répétition), jamais en retard ; légende « Rendez-vous »', () => {
  const judo = appointment({ title: 'Judo', date: '2026-11-02', start: '18:30', repeat: 'week', exceptions: [{ date: '2026-11-16', deleted: true }] });
  const state = stateWith([judo]);
  const entries = appointmentEntries(state, { from: '2026-10-26', to: '2026-12-06' });
  assert.deepEqual(entries.map((e) => e.occurrence.date), ['2026-11-02', '2026-11-09', '2026-11-23', '2026-11-30']);
  const marks = entries.map((e) => markOfEntry(e, '2026-11-23', '23:00'));
  assert.deepEqual(marks[0], { date: '2026-11-02', kind: 'appointment', late: false });
  const days = marksByDay(marks);
  assert.deepEqual(dayDots(days.get('2026-11-23')), ['appointment']);
  assert.deepEqual(legendItems({ appointments: true }).map(([kind]) => kind), ['appointment', 'task', 'late']);
});
