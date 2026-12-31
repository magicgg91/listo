// Projets sur ordinateur : le champ « + Ajouter une carte » d'une colonne se
// referme après l'ajout (bouton ou Entrée) et après un clic ou un toucher à
// côté, comme « Annuler » (demande du 31 décembre 2026)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('ajout d\'une carte : le champ se referme, le focus revient sur « + Ajouter une carte »', () => {
  const source = read('public/js/screens/project.js');
  // Le titre est lu (et le champ vidé) avant la fermeture, puis la carte est créée
  assert.match(source, /async function addCard\(columnId, field, guess\) \{\s*const added = addDatedCard\(project\(\), columnId, field, guess\);\s*closeAdding\(\{ refocus: true \}\);\s*await added;\s*\}/);
  // Annuler et Échap passent par la même fermeture
  assert.match(source, /onClick: \(\) => closeAdding\(\{ refocus: true \}\) \}, t\('projets\.annuler'\)/);
  assert.match(source, /if \(event\.key === 'Escape'\) \{\s*event\.preventDefault\(\);\s*closeAdding\(\{ refocus: true \}\);/);
  // Retour au bouton de la colonne, jamais à un champ
  assert.match(source, /const addButton = board\.querySelector\(`\[data-add-card="\$\{CSS\.escape\(columnId\)\}"\]`\);\s*addButton\?\.focus\(\);/);
  assert.match(source, /h\('button', \{ class: 'kcol__add', type: 'button', 'data-add-card': column\.id,/);
  // La carte créée redessine la colonne : le bouton garde le focus
  assert.match(source, /const heldAdd = board\.contains\(document\.activeElement\) \? document\.activeElement\.dataset\?\.addCard \?\? null : null;/);
  assert.match(source, /if \(heldAdd\) board\.querySelector\(`\[data-add-card="\$\{CSS\.escape\(heldAdd\)\}"\]`\)\?\.focus\(\{ preventScroll: true \}\);/);
});

test('clic ou toucher à côté : comme « Annuler », sauf le geste qui vient d\'ouvrir le champ', () => {
  const source = read('public/js/screens/project.js');
  assert.match(source, /const closeOutside = \(event\) => \{\s*if \(!adding \|\| event\.timeStamp < addingSince\) return;\s*const form = board\.querySelector\('\.kcol__form'\);\s*if \(form && event\.target instanceof Node && form\.contains\(event\.target\)\) return;\s*closeAdding\(\);\s*\};/);
  assert.match(source, /if \(adding !== shownAdding\) \{\s*shownAdding = adding;\s*addingSince = performance\.now\(\);\s*\}/);
  // Écouté sur le document et sur l'écran (Safari : toucher d'une zone vide), retiré en quittant
  assert.match(source, /document\.addEventListener\('click', closeOutside\);\s*onLeave\(\(\) => document\.removeEventListener\('click', closeOutside\)\);/);
  assert.match(source, /h\('div', \{ class: 'screen kproject', onClick: closeOutside \},/);
});
