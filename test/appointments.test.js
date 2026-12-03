// Rendez-vous de l'Agenda, règles communes (public/js/appointments.js ;
// docs/cadrage-agenda.md, étape 2) : fois d'une répétition (fin de mois,
// 29 février, changements d'heure, « le … », « après N fois », exceptions
// supprimées, modifiées ou déplacées), prochaine fois, « Terminé », nombre
// du jour, rappels, champs et droits.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  occurrencesBetween, occurrenceAt, nextOccurrence, isSeriesDate, indexOfDate, dateAtIndex, occurrenceCount, lastDate, isFinished,
  countOn, reminderMoment, reminderSignature, appointmentRights, appointmentProblem, occurrenceProblem, withChanges, cleanFields,
  repeats, isDate, isTime, cleanLine, cleanNote, compareOccurrences, SERIES_FIELDS, OCCURRENCE_FIELDS, APPOINTMENT_REPEATS, APPOINTMENT_REMINDERS,
} from '../public/js/appointments.js';

const base = (extra = {}) => ({
  id: 'a', title: 'Judo', date: '2026-11-02', allDay: false, start: '18:30', end: '19:30', place: '', note: '',
  repeat: null, repeatUntil: null, repeatCount: null, remindBefore: null, exceptions: [], ...extra,
});
const dates = (a, from, to) => occurrencesBetween(a, from, to).map((o) => o.date);

test('répétitions : chaque jour, chaque semaine, toutes les 2 semaines, sans fin', () => {
  // Plus de '2week' écrit par l'application (3 décembre 2026) : des semaines, tous les 2
  assert.deepEqual(APPOINTMENT_REPEATS, ['day', 'week', 'month', 'year']);
  assert.deepEqual(dates(base({ repeat: 'day' }), '2026-11-01', '2026-11-05'), ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05']);
  assert.deepEqual(dates(base({ repeat: 'week' }), '2026-11-01', '2026-11-30'), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
  assert.deepEqual(dates(base({ repeat: 'week', repeatInterval: 2 }), '2026-11-01', '2026-12-31'), ['2026-11-02', '2026-11-16', '2026-11-30', '2026-12-14', '2026-12-28']);
  // Une copie locale d'avant la migration 57 se lit de même
  assert.deepEqual(dates(base({ repeat: '2week' }), '2026-11-01', '2026-12-31'), ['2026-11-02', '2026-11-16', '2026-11-30', '2026-12-14', '2026-12-28']);
  // Une période loin après la première fois : calcul par le rang, pas pas à pas
  assert.deepEqual(dates(base({ repeat: 'week' }), '2036-11-01', '2036-11-10'), ['2036-11-03', '2036-11-10']);
  assert.deepEqual(dates(base(), '2026-11-01', '2026-11-30'), ['2026-11-02'], 'sans répétition : une seule fois');
  assert.deepEqual(dates(base({ repeat: 'week' }), '2026-10-01', '2026-10-31'), [], 'rien avant la première fois');
  assert.deepEqual(dates(base(), '2026-11-05', '2026-11-01'), [], 'période à l\'envers : rien');
});

test('chaque mois : le 31 devient le dernier jour des mois plus courts ; chaque année : le 29 février devient le 28', () => {
  assert.deepEqual(dates(base({ date: '2026-01-31', repeat: 'month' }), '2026-01-01', '2026-07-31'),
    ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31', '2026-06-30', '2026-07-31']);
  assert.deepEqual(dates(base({ date: '2028-01-31', repeat: 'month' }), '2028-02-01', '2028-02-29'), ['2028-02-29'], 'année bissextile');
  assert.deepEqual(dates(base({ date: '2026-01-30', repeat: 'month' }), '2026-02-01', '2026-03-31'), ['2026-02-28', '2026-03-30'], 'le 30 revient au 30');
  assert.deepEqual(dates(base({ date: '2024-02-29', repeat: 'year' }), '2024-01-01', '2029-01-01'), ['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  assert.equal(dateAtIndex('2026-12-15', 'month', 1), '2027-01-15', 'passage d\'année');
  assert.equal(indexOfDate('2026-01-31', 'month', '2026-02-28'), 1);
  assert.equal(indexOfDate('2026-01-31', 'month', '2026-02-27'), -1);
  assert.equal(indexOfDate('2026-11-02', '2week', '2026-11-09'), -1);
});

test('changements d\'heure : aucun jour décalé (fin mars, fin octobre), rappel à la bonne heure locale', () => {
  const tz = process.env.TZ;
  assert.deepEqual(dates(base({ date: '2026-03-27', repeat: 'day' }), '2026-03-27', '2026-03-31'), ['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31']);
  assert.deepEqual(dates(base({ date: '2026-10-19', repeat: 'week' }), '2026-10-19', '2026-11-02'), ['2026-10-19', '2026-10-26', '2026-11-02']);
  // Rappel une heure avant un rendez-vous à 9:00 le jour du changement d'heure
  const at = new Date(reminderMoment({ date: '2026-03-29', allDay: false, start: '09:00' }, 60));
  assert.equal(`${at.getHours()}:${at.getMinutes()}`, '8:0', `heure locale (TZ=${tz ?? 'système'})`);
  assert.equal(at.getDate(), 29);
});

test('fin de la répétition : « le … » (compris), « après N fois » ; nombre de fois et dernière date', () => {
  const until = base({ repeat: 'week', repeatUntil: '2026-11-23' });
  assert.deepEqual(dates(until, '2026-01-01', '2027-12-31'), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23']);
  assert.equal(occurrenceCount(until), 4);
  assert.equal(lastDate(until), '2026-11-23');
  const between = base({ repeat: 'week', repeatUntil: '2026-11-20' });
  assert.equal(lastDate(between), '2026-11-16', 'une date de fin entre deux fois');
  const count = base({ repeat: 'month', date: '2026-01-31', repeatCount: 3 });
  assert.deepEqual(dates(count, '2026-01-01', '2027-12-31'), ['2026-01-31', '2026-02-28', '2026-03-31']);
  assert.equal(occurrenceCount(count), 3);
  assert.equal(occurrenceCount(base({ repeat: 'day' })), null, 'sans fin');
  assert.equal(occurrenceCount(base()), 1);
  assert.equal(isSeriesDate(count, '2026-03-31'), true);
  assert.equal(isSeriesDate(count, '2026-04-30'), false, 'après la dernière fois');
  assert.equal(repeats(base({ repeat: 'week', repeatUntil: '2026-11-02' })), false, 'une seule fois : ne se répète pas');
});

test('exceptions : une fois supprimée, modifiée, déplacée (y compris hors de la période) ; une exception d\'une date qui n\'est pas une fois ne compte pas', () => {
  const a = base({
    repeat: 'week',
    exceptions: [
      { date: '2026-11-09', deleted: true },
      { date: '2026-11-16', newDate: '2026-11-18', start: '10:00', title: 'Judo (gala)' },
      { date: '2026-11-23', place: 'Dojo', end: '' },
      { date: '2026-11-25', newDate: '2026-11-26' }, // pas une fois de la série
    ],
  });
  const got = occurrencesBetween(a, '2026-11-01', '2026-11-30');
  assert.deepEqual(got.map((o) => [o.date, o.start, o.end, o.title, o.place, o.original]), [
    ['2026-11-02', '18:30', '19:30', 'Judo', '', '2026-11-02'],
    ['2026-11-18', '10:00', '19:30', 'Judo (gala)', '', '2026-11-16'],
    ['2026-11-23', '18:30', null, 'Judo', 'Dojo', '2026-11-23'],
    ['2026-11-30', '18:30', '19:30', 'Judo', '', '2026-11-30'],
  ]);
  // Déplacée dans une période qui ne contient pas sa date d'origine
  assert.deepEqual(dates(a, '2026-11-17', '2026-11-19'), ['2026-11-18']);
  assert.deepEqual(dates(a, '2026-11-16', '2026-11-16'), [], 'plus à sa date d\'origine');
  assert.equal(occurrenceAt(a, '2026-11-09'), null, 'supprimée');
  assert.equal(occurrenceAt(a, '2026-11-16').date, '2026-11-18');
  assert.equal(occurrenceAt(a, '2026-11-17'), null, 'pas une fois');
  // Fin modifiée pour une fois « toute la journée »
  const day = base({ repeat: 'week', exceptions: [{ date: '2026-11-09', allDay: true }] });
  const o = occurrenceAt(day, '2026-11-09');
  assert.deepEqual([o.allDay, o.start, o.end], [true, null, null]);
});

test('prochaine fois (vue « Liste ») : aujourd\'hui compris même passée, sinon la suivante ; « Terminé » ; nombre du jour', () => {
  const a = base({ repeat: 'week', exceptions: [{ date: '2026-11-09', deleted: true }] });
  assert.equal(nextOccurrence(a, '2026-11-02').date, '2026-11-02');
  assert.equal(nextOccurrence(a, '2026-11-03').date, '2026-11-16', 'la fois supprimée est sautée');
  assert.equal(nextOccurrence(base({ repeatCount: null }), '2026-11-03'), null, 'passé, sans répétition');
  assert.equal(nextOccurrence(base({ repeat: 'week', repeatCount: 2 }), '2026-11-10'), null, 'série finie');
  const today = occurrenceAt(a, '2026-11-02');
  assert.equal(isFinished(today, '2026-11-02', '19:29'), false);
  assert.equal(isFinished(today, '2026-11-02', '19:30'), true, 'heure de fin passée');
  assert.equal(isFinished({ ...today, end: null }, '2026-11-02', '18:31'), true, 'sans fin : l\'heure de début');
  assert.equal(isFinished({ ...today, allDay: true }, '2026-11-02', '23:59'), false, 'toute la journée : jusqu\'à minuit');
  assert.equal(isFinished(today, '2026-11-03', '00:00'), true, 'jour passé');
  assert.equal(countOn([a, base({ id: 'b', date: '2026-11-02' }), base({ id: 'c', date: '2026-11-03' })], '2026-11-02'), 2);
  assert.equal(countOn([a], '2026-11-09'), 0, 'fois supprimée : pas comptée');
  assert.deepEqual([{ date: 'x', allDay: false, start: '09:00', title: 'b' }, { date: 'x', allDay: true, start: null, title: 'z' }].sort(compareOccurrences).map((o) => o.title), ['z', 'b'], 'toute la journée d\'abord');
});

test('rappels : 15 min, 1 h, la veille ; « Toute la journée » : la veille à 18:00 seulement ; signature', () => {
  assert.deepEqual(APPOINTMENT_REMINDERS, [15, 60, 1440]);
  const o = { date: '2026-11-23', allDay: false, start: '14:30' };
  assert.equal(reminderMoment(o, 15), new Date(2026, 10, 23, 14, 15).getTime());
  assert.equal(reminderMoment(o, 1440), new Date(2026, 10, 22, 14, 30).getTime());
  assert.equal(reminderMoment({ date: '2026-11-23', allDay: true }, 1440), new Date(2026, 10, 22, 18, 0).getTime());
  assert.equal(reminderMoment({ date: '2026-11-23', allDay: true }, 60), null);
  assert.equal(reminderMoment(o, null), null);
  assert.equal(reminderMoment(o, 30), null, 'délai inconnu');
  assert.equal(reminderSignature(o, 15), '2026-11-23 14:30 15');
  assert.notEqual(reminderSignature({ ...o, start: '15:00' }, 15), reminderSignature(o, 15));
});

test('droits : propriétaire, « Peut modifier », « Lecture seule », personne', () => {
  assert.deepEqual(appointmentRights('owner'), { see: true, edit: true, delete: true, share: true, restore: true, leave: false });
  assert.deepEqual(appointmentRights('edit'), { see: true, edit: true, delete: false, share: false, restore: false, leave: true });
  assert.deepEqual(appointmentRights('read'), { see: true, edit: false, delete: false, share: false, restore: false, leave: true });
  assert.deepEqual(appointmentRights(null), { see: false, edit: false, delete: false, share: false, restore: false, leave: false });
});

test('champs : titre, date, heures, lieu, note, répétition, fin, rappel ; nettoyage ; conséquences d\'une modification', () => {
  const ok = withChanges(base(), {});
  assert.equal(appointmentProblem(ok), null);
  const problems = [
    [{ title: '' }, 'ops.rdv.titreManquant'],
    [{ title: 'x'.repeat(201) }, 'ops.rdv.titreTropLong'],
    [{ date: '2026-02-30' }, 'ops.rdv.dateInvalide'],
    [{ start: '25:00' }, 'ops.rdv.debutInvalide'],
    [{ end: '18:00' }, 'ops.rdv.finInvalide'],
    [{ end: '18:30' }, 'ops.rdv.finInvalide'],
    [{ place: 'x'.repeat(201) }, 'ops.rdv.lieuInvalide'],
    [{ note: 'x'.repeat(2001) }, 'ops.rdv.noteInvalide'],
    [{ repeat: 'hour' }, 'ops.rdv.repetitionInvalide'],
    [{ repeat: 'week', repeatUntil: '2026-11-01' }, 'ops.rdv.finRepetitionInvalide'],
    [{ repeat: 'week', repeatCount: 1 }, 'ops.rdv.nombreFoisInvalide'],
    [{ repeat: 'week', repeatCount: 501 }, 'ops.rdv.nombreFoisInvalide'],
    [{ remindBefore: 30 }, 'ops.rdv.rappelInvalide'],
  ];
  for (const [change, key] of problems) assert.equal(appointmentProblem({ ...ok, ...change }), key, JSON.stringify(change));
  assert.equal(appointmentProblem({ ...ok, repeatUntil: '2026-12-01' }), 'ops.rdv.finRepetitionInvalide', 'une fin sans répétition');
  assert.equal(appointmentProblem({ ...ok, repeat: 'week', repeatUntil: '2026-12-01', repeatCount: 3 }), 'ops.rdv.finRepetitionInvalide', 'les deux fins');
  assert.equal(appointmentProblem({ ...ok, allDay: true, start: null, end: null, remindBefore: 60 }), 'ops.rdv.rappelInvalide');
  // « Toute la journée » : plus d'heures, et un rappel qui n'y vaut pas part
  const allDay = withChanges({ ...ok, remindBefore: 60 }, { allDay: true });
  assert.deepEqual([allDay.start, allDay.end, allDay.remindBefore], [null, null, null]);
  assert.equal(appointmentProblem(allDay), null);
  // Plus de répétition : plus de fin ; une fin choisie remplace l'autre
  assert.deepEqual(withChanges(base({ repeat: 'week', repeatCount: 4 }), { repeat: null }).repeatCount, null);
  assert.deepEqual(withChanges(base({ repeat: 'week', repeatCount: 4 }), { repeatUntil: '2026-12-31' }).repeatCount, null);
  assert.deepEqual(withChanges(base({ repeat: 'week', repeatUntil: '2026-12-31' }), { repeatCount: 4 }).repeatUntil, null);
  // Nettoyage : seulement les champs connus ; une ligne sans retour ni caractère de contrôle
  assert.deepEqual(cleanFields({ title: '  Dentiste\nZoé\u0007 ', evil: 1, ownerId: 3 }), { title: 'Dentiste Zoé' });
  assert.deepEqual(cleanFields({ note: 'a\r\nb\u0000' }), { note: 'a\nb' });
  assert.deepEqual(cleanFields({ repeat: '', start: '' }), { repeat: null, start: null });
  assert.deepEqual(cleanFields({ title: 'x', repeat: 'week' }, OCCURRENCE_FIELDS), { title: 'x' }, '« Ce rendez-vous seulement » : pas la répétition');
  assert.ok(!OCCURRENCE_FIELDS.includes('remindBefore') && SERIES_FIELDS.includes('remindBefore'));
  assert.equal(occurrenceProblem({ ...ok, repeat: 'week' }), null, 'une fois n\'a pas de répétition à vérifier');
  assert.equal(cleanLine(42), null);
  assert.equal(cleanNote('  x  '), 'x');
  assert.ok(isDate('2028-02-29') && !isDate('2027-02-29') && !isDate('1800-01-01'));
  assert.ok(isTime('00:00') && !isTime('24:00') && !isTime('9:00'));
});
