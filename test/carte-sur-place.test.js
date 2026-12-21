// Carte de projet sur ordinateur (21 décembre 2026, suite de la fenêtre
// unique) : l'échéance et « Mes rappels » se règlent sur place, dans la
// colonne de droite, sans fenêtre par-dessus ; le téléphone garde ses
// feuilles. Test par lecture du code (le comportement a été essayé dans un
// navigateur).

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const source = read('public/js/screens/project-card.js');
const panel = source.slice(source.indexOf('export function openProjectCardPanel'));
const phone = source.slice(source.indexOf('export function renderProjectCard'), source.indexOf('export function openProjectCardPanel'));

test('ordinateur : échéance et « Mes rappels » sur place, Échap referme d\'abord le formulaire', () => {
  // Un seul formulaire d'échéance pour la feuille et la colonne
  assert.match(source, /export function openDueSheet\(cardId\) \{[\s\S]*?const form = dueForm\(start, \{ onDone: \(\) => sheet\?\.close\(\) \}\);/);
  assert.match(panel, /\? dueForm\(f, \{ onDone: done, customBox \}\)\n\s+: mineForm\(f\.card, \{ onDone: done, customBox \}\);/);
  // Ni feuille d'échéance ni feuille « Mes rappels » depuis la fenêtre de la carte
  assert.doesNotMatch(panel, /openDueSheet|openCardMine|openOwnReminders/);
  assert.match(panel, /dueValue\(card, project, dueEdit\)/);
  assert.match(panel, /sideMineButton\(card, \(\) => openEditor\('mine'\)\)/);
  // « Personnalisé… » dans la colonne, Échap : d'abord lui, puis le
  // formulaire, puis celui des relations (migration 74)
  assert.match(panel, /customBox = inlineCustomBox\(\);/);
  assert.match(panel, /panel\.setBack\(\(\) => customBox\?\.close\(\) \|\| closeEditor\(true\) \|\| relations\.back\(\)\);/);
  // Droits perdus ou rappels plus pour moi : formulaire fermé
  assert.match(panel, /editing === 'due' && !\(can\.edit && deadlinesOn\(project\)\)\) \|\| \(editing === 'mine' && !mineShown\(card, project\)\)/);
  // « Mes rappels » : enregistré par « OK » seulement, pas de libellé en double
  const mine = source.slice(source.indexOf('function mineForm'), source.indexOf('const phoneField'));
  assert.match(mine, /withLabel: false/);
  assert.match(mine, /actions\.setOwnReminders\('card', card\.id, update\.value\);/);
  // Colonne élargie pendant un formulaire (kit 16.97)
  assert.match(read('public/css/listo.css'), /\.kdialog--editing \{ grid-template-columns: minmax\(0, 1fr\) 384px; \}/);
});

test('téléphone : inchangé (feuilles « Échéance » et « Mes rappels »)', () => {
  assert.match(phone, /phoneField\('calendar', t\('projets\.echeance'\), dueValue\(card, project\)\)/);
  assert.match(phone, /phoneMineField\(card\)/);
  assert.match(source, /const open = edit \?\? \(\(\) => openDueSheet\(card\.id\)\);/);
  assert.match(source, /onClick: \(\) => openCardMine\(card\),\n\}, h\('span', \{ class: 'kfield__name' \}/);
});
