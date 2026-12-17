// Page « Importer mes données » (Mon compte › Mes données ; maquettes
// design/import-donnees/) : textes de l'aperçu, place de la ligne dans Mon
// compte, adresse, parent, kit 16.87, fichiers servis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { namesText, countsText, projectsText } from '../public/js/import-summary.js';
import { setLocale, loadLocale } from '../public/js/i18n.js';
import { matchRoute } from '../public/js/router.js';
import { parentOf } from '../public/js/parents.js';

const code = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('Aperçu : noms « déjà là » et nombres accordés', () => {
  setLocale('fr');
  assert.equal(namesText({ count: 2, names: ['Courses', 'Pharmacie'] }), 'Courses et Pharmacie');
  assert.equal(namesText({ count: 1, names: [''] }), 'Sans titre');
  assert.equal(namesText({ count: 7, names: ['A', 'B', 'C', 'D', 'E'] }), 'A, B, C, D, E et 2 autres');
  assert.equal(namesText({ count: 6, names: ['A', 'B', 'C', 'D', 'E'] }), 'A, B, C, D, E et 1 autre');
  assert.equal(countsText({ lists: 3, notes: 1 }), '3 listes et 1 note');
  assert.equal(countsText({ lists: 1, notes: 2, projects: 1, appointments: 6 }), '1 liste, 2 notes, 1 projet et 6 rendez-vous');
  assert.equal(countsText({}), '');
  assert.equal(projectsText({ projects: 1, cards: 18, comments: 42 }), '1 projet, 18 cartes et 42 commentaires');
});

test('En anglais', async (t) => {
  await loadLocale('en');
  setLocale('en');
  t.after(() => setLocale('fr'));
  assert.equal(countsText({ lists: 3, notes: 1 }), '3 lists and 1 note');
  assert.equal(namesText({ count: 7, names: ['A', 'B', 'C', 'D', 'E'] }), 'A, B, C, D, E, and 2 more');
});

test('Mon compte › « Mes données » ; adresse #/reglages/compte/import ; parent Mon compte ; kit 16.87 ; fichiers servis', () => {
  assert.deepEqual(matchRoute('#/reglages/compte/import'), { name: 'importData', params: {} });
  assert.deepEqual(parentOf({ name: 'importData', params: {} }), { name: 'account', params: {} });
  const account = code('public/js/screens/account.js');
  // Sous « Exporter mes données »
  assert.ok(account.indexOf("navigate('importData')") > account.indexOf("navigate('exportData')"));
  assert.match(code('public/js/app.js'), /case 'importData': mount\(\(\) => renderImport\(\)\); break;/);
  const block = (file) => code(file).match(/\/\* 16\.87[\s\S]*?(?=\n\/\* |$)/)[0].trimEnd();
  assert.equal(block('design/listo.css'), block('public/css/listo.css'));
  assert.match(block('public/css/listo.css'), /\.import__action \{/);
  const sw = code('public/sw.js');
  for (const file of ['/js/screens/import.js', '/js/import-summary.js', '/js/i18n/fr/import.js', '/js/i18n/en/import.js']) assert.ok(sw.includes(`'${file}'`), file);
});

test('Page : fichier envoyé tel quel après un geste ; jamais innerHTML ; hors ligne indisponible ; annulation par le numéro d\'import', () => {
  const screen = code('public/js/screens/import.js');
  assert.doesNotMatch(screen, /innerHTML/);
  assert.match(screen, /request\('POST', '\/api\/me\/import\/fichier', undefined, \{ raw: file, rawType: 'application\/zip' \}\)/);
  assert.match(screen, /post\('\/api\/me\/import', \{ ticket: preview\.ticket \}\)/);
  assert.match(screen, /post\('\/api\/me\/import\/annuler', \{ import: result\.import \}\)/);
  assert.match(screen, /if \(!navigator\.onLine\)/);
  // Pas de curseur automatique ni de sélecteur ouvert sans geste
  assert.doesNotMatch(screen, /\.focus\(/);
  assert.match(screen, /onClick: choose/);
});
