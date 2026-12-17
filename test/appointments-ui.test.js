// Rendez-vous de l'Agenda, écrans et règles durables (docs/cadrage-agenda.md,
// étape 2) : jamais de HTML ni de curseur mis tout seul ; textes posés par
// textContent ; « + » et touche R ; kit (section 16.56, identique dans les
// deux feuilles de style) ; icônes du sprite ; fichiers du service worker ;
// une seule lecture des colonnes des fonctions (server/features.js) ; un
// module de règles pur, partagé par le téléphone et le serveur.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
// Le code sans ses commentaires (les règles portent sur le code)
const code = (file) => read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const SCREENS = ['public/js/screens/appointment.js', 'public/js/screens/appointment-trash.js', 'public/js/appointment-store.js', 'public/js/appointment-actions.js', 'public/js/appointments.js'];

test('écrans : jamais de HTML, jamais de curseur mis tout seul, aucun style en ligne', () => {
  for (const file of SCREENS) {
    const source = code(file);
    assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, file);
    assert.doesNotMatch(source, /\.focus\(/, `${file} : aucun focus donné tout seul`);
    assert.doesNotMatch(source, /\.style\.|style:/, file);
  }
  // Le lieu n'est jamais un lien
  assert.doesNotMatch(code('public/js/screens/appointment.js'), /h\('a'/);
});

test('règles pures : appointments.js n\'importe ni écran, ni réseau, ni base ; partagé par le serveur et le téléphone', () => {
  const rules = code('public/js/appointments.js');
  // Un seul import : les règles communes des rappels (public/js/reminders.js,
  // pures elles aussi : textes par i18n.js, ni écran, ni réseau, ni base ;
  // 4 décembre 2026)
  const imports = rules.match(/^import .*$/gm) ?? [];
  assert.deepEqual(imports.map((line) => line.match(/from '([^']+)'/)?.[1]), ['./reminders.js'], 'seulement reminders.js');
  assert.deepEqual((code('public/js/reminders.js').match(/^import .*$/gm) ?? []).map((line) => line.match(/from '([^']+)'/)?.[1]), ['./i18n.js']);
  for (const file of ['server/appointments.js', 'server/notify.js', 'public/js/appointment-store.js', 'public/js/deadlines.js']) assert.match(read(file), /appointments\.js'/, file);
});

test('une seule lecture des colonnes : agenda_allowed dans server/features.js seulement (migrations à part) ; l\'interrupteur users.deadlines_enabled non plus ailleurs', () => {
  const files = fs.readdirSync(new URL('../server/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `server/${f}`);
  for (const file of [...files, ...fs.readdirSync(new URL('../server/routes/', import.meta.url)).map((f) => `server/routes/${f}`)]) {
    if (['server/features.js', 'server/db.js'].includes(file)) continue;
    assert.doesNotMatch(code(file), /agenda_allowed/, file);
  }
  // (projects.deadlines_enabled est l'option « Échéances » d'un projet, une autre colonne)
  for (const file of ['server/appointments.js', 'server/inbox.js', 'server/events.js', 'server/directory.js', 'server/routes/appointments.js']) assert.doesNotMatch(code(file), /deadlines_enabled/, file);
  assert.match(read('server/features.js'), /agenda: 'agenda_allowed'/);
});

test('Agenda : « + » rond dans la barre du haut, « Nouveau rendez-vous » et touche R sur ordinateur ; seulement Agenda utilisé', () => {
  const screen = code('public/js/screens/deadlines.js');
  assert.match(screen, /class: 'icon-btn icon-btn--accent rdv-plus', type: 'button', 'aria-label': t\('agenda\.rdv\.nouveau'\), 'aria-haspopup': 'dialog'/);
  assert.match(screen, /class: 'btn btn--primary rdv-new-pc', type: 'button', 'data-shortcut': 'r', 'aria-keyshortcuts': 'R'/);
  assert.match(screen, /plusButton\.hidden = !withAppointments\(\);/);
  assert.match(screen, /date: view === 'calendar' \? calendarState\(todayKey\(\)\)\.selected : todayKey\(\)/, 'le jour choisi dans le calendrier');
  const keys = code('public/js/shortcuts.js');
  assert.match(keys, /r: \(\) => \{\s*const button = \$\('\.pc-head \[data-shortcut="r"\]'\);\s*if \(!visible\(button\)\) return false;/);
  assert.match(keys, /agendaShown\(\) \? \{ group: t\('raccourcis\.agenda'\)/);
});

test('ligne d\'un rendez-vous : barre et icône, heure en pastille, « Terminé » en mots (jamais la couleur seule), point des nouveautés, nom lu entier', () => {
  const row = code('public/js/screens/appointment.js');
  assert.match(row, /class: `item item--rdv\$\{past \? ' is-past' : ''\}`/);
  assert.match(row, /icon\('calendar-clock'\)/);
  assert.match(row, /t\('agenda\.rdv\.termine'\)/);
  assert.match(row, /'news-badge news-badge--dot'/);
  assert.match(row, /'aria-label': t\('agenda\.rdv\.lu\.ouvrir'/);
  // Formulaire : Personnes seulement pour le propriétaire qui n'est pas un invité
  assert.match(row, /const withPeople = !onlyThis && scope !== 'following' && owner && mayShareOwn\(app\.user\?\.role\);/);
  assert.match(row, /peoplePicker\(\{ me: app\.user, users: app\.data\.users \?\? \[\], members: editing\?\.members \?\? \[\], appointment: true, initialFocus: false \}\)/);
  // Fiche : boutons selon le droit ; « Lecture seule » : une phrase ; quitter
  assert.match(row, /rights\.edit\s*\?/);
  assert.match(row, /rights\.delete \?/);
  assert.match(row, /rights\.leave \?/);
});

test('kit : section 16.56 (suite) identique dans design/listo.css et public/css/listo.css ; icônes dans les trois sprites ; service worker', () => {
  const design = read('design/listo.css');
  const app = read('public/css/listo.css');
  const start = app.indexOf('/* 16.56 (suite) Rendez-vous');
  const section = app.slice(start, app.indexOf('.app--pc .rdv-mark .icon', start));
  assert.ok(start > 0 && section.length > 1000);
  assert.ok(design.includes(section), 'même section dans design/listo.css');
  for (const cls of ['.item--rdv', '.rdv-mark', '.rdv-form', '.rdv-detail', '.rdv-choice', '.rdv-actions', '.rdv-plus', '.rdv-new-pc', '.is-past']) assert.ok(section.includes(cls), cls);
  assert.doesNotMatch(section, /#[0-9a-f]{3,6}\b/i, 'variables du kit seulement');
  for (const file of ['public/index.html', 'design/icons-sprite.html', 'design/components.html']) {
    for (const name of ['calendar-clock', 'map-pin']) assert.match(read(file), new RegExp(`<symbol id="i-${name}" viewBox="0 0 24 24">`), `${file} ${name}`);
  }
  const sw = read('public/sw.js');
  for (const file of ['/js/appointments.js', '/js/appointment-store.js', '/js/appointment-actions.js', '/js/screens/appointment.js', '/js/screens/appointment-trash.js']) assert.ok(sw.includes(`'${file}'`), file);
});

test('textes : en français et en anglais, mêmes formes du pluriel', () => {
  const keys = Object.keys(fr).filter((key) => key.startsWith('agenda.rdv.') || key.startsWith('agenda.corbeille.') || key.startsWith('ops.rdv') || key.startsWith('alertes.rdv.') || key.startsWith('inbox.rdv.'));
  assert.ok(keys.length > 150);
  for (const key of keys) {
    assert.ok(en[key], key);
    assert.equal(typeof en[key], typeof fr[key], key);
  }
  assert.equal(fr['agenda.rdv.repetition.mois'].one, 'Chaque mois (le {count}er)');
});
