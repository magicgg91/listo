// Projets sur ordinateur : plus de bouton « Nouvelle carte » en bas du menu
// de gauche (chaque colonne a son « + Ajouter une carte » : demande du
// 1er janvier 2027) ; la touche N ouvre toujours le champ d'une colonne

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('menu de gauche : pas de « Nouvelle carte », pas de bouton du bas dans un projet ouvert', () => {
  const side = read('public/js/screens/pc-side.js');
  assert.doesNotMatch(side, /nouvelleCarte|startNewCard|newCard/);
  assert.match(side, /const inBoard = onProjects && BOARD_SCREENS\.includes\(selected\.name\);\s*newProject\.hidden = !onProjects \|\| inBoard \|\| !canCreateProjects\(\);/);
  assert.equal(fr['navigation.nouvelleCarte'], undefined);
  assert.equal(en['navigation.nouvelleCarte'], undefined);
});

test('touche N dans un projet ouvert : « + Ajouter une carte » de la colonne où l\'on est, sinon de la première', () => {
  const keys = read('public/js/shortcuts.js');
  assert.match(keys, /const board = \$\('\.kboard'\);\s*const addCard = board\?\.querySelector\('\.kcol:focus-within \[data-add-card\]'\) \?\? board\?\.querySelector\('\[data-add-card\]'\);\s*if \(location\.hash\.startsWith\('#\/projets'\) && addCard\) \{\s*addCard\.click\(\);\s*return true;\s*\}/);
  // Le bouton n'existe que pour qui peut ajouter des cartes
  assert.match(read('public/js/screens/project.js'), /if \(rights\.createCards\) \{\s*if \(adding === column\.id\) \{/);
  assert.equal(fr['raccourcis.projet.nouvelleCarte'], 'Nouvelle carte');
});
