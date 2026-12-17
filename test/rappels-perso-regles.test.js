// Rappels propres à chacun : règles pures des écrans (public/js/own-reminders.js,
// effectiveReminders de public/js/reminders.js) ; qui voit la ligne, quel
// choix est envoyé, textes en français.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  itemRemindersForMe, cardRemindersForMe, ownChoice, startRules, ownAppointmentRow, ownValueText, ownMode,
} from '../public/js/own-reminders.js';
import { effectiveReminders } from '../public/js/reminders.js';

test('mon choix : null = comme tout le monde, [] = aucun, sinon mes règles', () => {
  assert.equal(ownMode(null), 'same');
  assert.equal(ownMode(undefined), 'same');
  assert.equal(ownMode([]), 'none');
  assert.equal(ownMode(['b60']), 'mine');
  assert.deepEqual(effectiveReminders(['b30'], null), ['b30']);
  assert.deepEqual(effectiveReminders(['b30'], []), []);
  assert.deepEqual(effectiveReminders(['b30'], ['b120']), ['b120']);
  assert.equal(ownChoice('same', ['b60']), null);
  assert.deepEqual(ownChoice('none', ['b60']), []);
  assert.deepEqual(ownChoice('mine', ['b60', 'abîmé']), ['b60']);
  assert.deepEqual(startRules(['b30'], null, { hasTime: true }), ['b30']);
  assert.deepEqual(startRules([], ['d1@18:00'], { hasTime: false }), ['d1@18:00']);
  assert.deepEqual(startRules([], null, { hasTime: true }), ['b1440']);
  assert.deepEqual(startRules([], null, { hasTime: false }), ['d1@18:00']);
});

test('qui voit « Mes rappels » : tâche datée (attribuée : les personnes choisies), carte datée, jamais une liste archivée', () => {
  const list = { type: 'tasks', dueEnabled: true, assignEnabled: true };
  assert.equal(itemRemindersForMe({ dueDate: '2026-12-20' }, list, 2), true);
  assert.equal(itemRemindersForMe({ dueDate: '2026-12-20', assignedTo: 3 }, list, 2), false);
  assert.equal(itemRemindersForMe({ dueDate: '2026-12-20', assignMode: 'all', assignPeople: [2, 3] }, list, 2), true);
  assert.equal(itemRemindersForMe({}, list, 2), false);
  assert.equal(itemRemindersForMe({ dueDate: '2026-12-20' }, { ...list, dueEnabled: false }, 2), false);
  assert.equal(itemRemindersForMe({ dueDate: '2026-12-20' }, { ...list, archivedAt: '2026-12-01' }, 2), false);
  assert.equal(itemRemindersForMe({ dueDate: '2026-12-20' }, { ...list, type: 'wishes' }, 2), false);
  assert.equal(cardRemindersForMe({ dueDate: '2026-12-20' }, { me: 2 }), true);
  assert.equal(cardRemindersForMe({ dueDate: '2026-12-20', assigneeIds: [3] }, { me: 2 }), false);
  assert.equal(cardRemindersForMe({ dueDate: '2026-12-20' }, { me: 2, deadlines: false }), false);
});

test('textes : ligne du rendez-vous et valeur de « Mes rappels »', () => {
  assert.equal(ownAppointmentRow(['b60'], null), null);
  assert.deepEqual(ownAppointmentRow([], null), { title: 'Aucun rappel', sub: 'Ajouter un rappel pour vous' });
  assert.equal(ownAppointmentRow(['b60'], []).title, 'Aucun rappel pour vous');
  const mine = ownAppointmentRow(['b60'], ['b1440']);
  assert.match(mine.title, /^Mon rappel /);
  assert.match(mine.sub, /^Pour vous seulement · les autres : /);
  assert.equal(ownValueText(null), 'Comme tout le monde');
  assert.equal(ownValueText([]), 'Aucun rappel pour vous');
  assert.match(ownValueText(['b60'], { withFor: true }), /, pour vous$/);
});
