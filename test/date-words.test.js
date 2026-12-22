// Dates comprises dans le texte (public/js/date-words.js) : formes lues en
// français et en anglais, ce qui n'est jamais lu, dates passées et
// impossibles. Aujourd'hui fixé au mardi 22 décembre 2026.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readDateWords } from '../public/js/date-words.js';

const today = '2026-12-22'; // un mardi
const fr = (text) => readDateWords(text, { locale: 'fr', today });
const en = (text) => readDateWords(text, { locale: 'en', today });
const short = (r) => r && [r.name, r.date, r.time, r.words];

test('français : jours relatifs et jours de la semaine, avec ou sans heure', () => {
  assert.deepEqual(short(fr('Appeler le plombier demain 18h')), ['Appeler le plombier', '2026-12-23', '18:00', 'demain 18h']);
  assert.deepEqual(short(fr('Dentiste jeudi 15h')), ['Dentiste', '2026-12-24', '15:00', 'jeudi 15h']);
  assert.deepEqual(short(fr('Devis cuisine vendredi')), ['Devis cuisine', '2026-12-25', null, 'vendredi']);
  assert.deepEqual(short(fr('Courses aujourd\u2019hui')), ['Courses', '2026-12-22', null, 'aujourd\u2019hui']);
  assert.deepEqual(short(fr('Rappeler Léa après-demain à 9h30')), ['Rappeler Léa', '2026-12-24', '09:30', 'après-demain à 9h30']);
  assert.deepEqual(short(fr('Rappeler Léa après demain')), ['Rappeler Léa', '2026-12-24', null, 'après demain']);
  // Le jour même compte ; « prochain » passe à la semaine suivante
  assert.equal(fr('Sport mardi').date, '2026-12-22');
  assert.equal(fr('Sport mardi prochain').date, '2026-12-29');
  assert.equal(fr('Réunion Lundi 18:30').time, '18:30');
  assert.deepEqual(short(fr('Repas à midi')), ['Repas', null, '12:00', 'à midi']);
  assert.deepEqual(short(fr('Repas demain midi')), ['Repas', '2026-12-23', '12:00', 'demain midi']);
});

test('français : dans N jours, le 24, 24/12, 24 décembre', () => {
  assert.equal(fr('Vidange dans 3 jours').date, '2026-12-25');
  assert.equal(fr('Vidange dans 2 semaines').date, '2027-01-05');
  assert.equal(fr('Vidange dans une semaine').date, '2026-12-29');
  assert.equal(fr('Loyer le 5').date, '2027-01-05'); // passé ce mois-ci : le mois suivant
  assert.equal(fr('Loyer le 24').date, '2026-12-24');
  assert.equal(fr('Noël 24/12').date, '2026-12-24');
  assert.equal(fr('Soldes 10/01').date, '2027-01-10'); // passé : l'année suivante
  assert.equal(fr('Mariage 12/06/2027 à 15h').time, '15:00');
  assert.equal(fr('Mariage 12/06/2027').date, '2027-06-12');
  assert.equal(fr('Anniversaire 3 mars').date, '2027-03-03');
  assert.equal(fr('Fête le 1er janvier').date, '2027-01-01');
  assert.equal(fr('Vœux 31 déc. 20h').date, '2026-12-31');
  assert.equal(fr('Vœux 31 déc. 20h').time, '20:00');
});

test('anglais : today, tomorrow, weekdays, in N days, Dec 24, 12/24, 6pm', () => {
  assert.deepEqual(short(en('Lunch with Léa tomorrow 12:30')), ['Lunch with Léa', '2026-12-23', '12:30', 'tomorrow 12:30']);
  assert.deepEqual(short(en('Call the plumber tomorrow at 6pm')), ['Call the plumber', '2026-12-23', '18:00', 'tomorrow at 6pm']);
  assert.equal(en('Dentist thursday 3 pm').time, '15:00');
  assert.equal(en('Dentist on fri').date, '2026-12-25');
  assert.equal(en('Gym next tuesday').date, '2026-12-29');
  assert.equal(en('Oil change in 3 days').date, '2026-12-25');
  assert.equal(en('Oil change in a week').date, '2026-12-29');
  assert.equal(en('Party Dec 31 at 8:30pm').time, '20:30');
  assert.equal(en('Party December 31st').date, '2026-12-31');
  assert.equal(en('Sales 1/10').date, '2027-01-10'); // mois / jour
  assert.equal(en('Rent on the 5th').date, '2027-01-05');
  assert.equal(en('Lunch at noon').time, '12:00');
  assert.equal(en('Midnight snack 12am'), null); // une heure seule demande « at »
  assert.equal(en('Snack at 12am').time, '00:00');
});

test('rien n\'est lu : texte sans date, date au milieu, nom vide, date impossible, mots d\'une autre langue', () => {
  for (const text of ['Changer l\'ampoule', 'Demain dès l\'aube', 'Lire 3 chapitres', 'demain', 'demain 18h', 'Rapport 31/02', 'Réunion 2h', 'Film vendredi 13', 'Rappel 25h', 'Rendez-vous demain 18']) {
    assert.equal(fr(text), null, text);
  }
  // L'anglais n'est pas lu dans un compte en français, et l'inverse
  assert.equal(fr('Call tomorrow'), null);
  assert.equal(en('Appeler demain'), null);
  assert.equal(en('Report 31/12'), null); // 31 n'est pas un mois
});

// --- Écrans : où la date est lue (vérifié sur le code) ---
import fs from 'node:fs';
const code = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split('\n').map((line) => line.replace(/\/\/.*$/, '')).join('\n');

test('écrans : nouveau rendez-vous seulement, tâches avec « Échéance », projets avec « Échéances » ; jamais courses ni envies', () => {
  const rdv = code('public/js/screens/appointment.js');
  assert.match(rdv, /const guess = editing \? null : createDateGuess\(/);
  assert.match(rdv, /title: guess\?\.current\(\)\?\.name \?\? titleInput\.value/);
  const list = code('public/js/screens/list.js');
  assert.match(list, /const guessesDates = \(\) => Boolean\(view\) && usesDue\(view\.list\) && view\.list\.dueEnabled !== false;/);
  assert.match(list, /const due = !whole && guessesDates\(\) \? readDate\(\) : null;/);
  const project = code('public/js/screens/project.js');
  assert.match(project, /const due = deadlinesOn\(p\) \? guess\.read\(field\.value\) : null;/);
  assert.match(project, /if \(due && cardId\) await projectActions\.setCardDue\(cardId, \{ date: due\.date, time: due\.time \?\? null \}\);/);
  // ✕ ne prend pas le curseur, et ne le retire pas au champ
  const guess = code('public/js/date-guess.js');
  assert.match(guess, /onPointerdown: keepFocus, onMousedown: keepFocus/);
  assert.doesNotMatch(guess, /\.focus\(/);
  // Service worker : les deux fichiers sont servis hors ligne
  const sw = code('public/sw.js');
  assert.match(sw, /'\/js\/date-guess\.js'/);
  assert.match(sw, /'\/js\/date-words\.js'/);
});
