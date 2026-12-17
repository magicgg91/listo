// Colonnes de la tuile « Un projet » cliquables (décision du propriétaire du
// 2 décembre 2026 ; kit 16.60) : chaque pastille de colonne est un bouton
// qui ouvre le projet sur CETTE colonne (téléphone : la colonne montrée ;
// ordinateur : la colonne amenée en vue), sans curseur ni champ ouvert ;
// « +N » ouvre le projet comme son titre. Passage de relais à usage unique
// (app.openProjectColumn, lu une fois par screens/project.js, effacé par
// l'Accueil) ; une colonne supprimée entre-temps : la première, sans rien
// dire. Au repos, la tuile ne change pas (vérifié au pixel près dans
// Chromium, à part).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startColumn } from '../public/js/project-view.js';
import { translate } from '../public/js/i18n.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
// Corps d'une fonction de l'écran (du mot « function nom( » à sa fin)
const functionSource = (source, name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  const end = source.indexOf('\n}\n', start);
  return source.slice(start, end + 2);
};

test('pastilles : des boutons (type="button") au nom lu, qui ouvrent le projet sur leur colonne ; « +N » ouvre le projet', () => {
  const home = code('public/js/screens/home.js');
  assert.doesNotMatch(home, /innerHTML|insertAdjacentHTML|outerHTML/);
  // Groupe nommé « Colonnes » (plus une liste : des boutons)
  assert.match(home, /h\('div', \{ class: 'tile__cols', role: 'group', 'aria-label': t\('projets\.carte\.colonnes'\) \},/);
  assert.doesNotMatch(home, /h\('li', \{ class: `colchip/);
  // Une pastille : bouton, même contenu qu'avant (point, nom, nombre)
  assert.match(home, /h\('button', \{\s*class: `colchip c-\$\{column\.color\}`, type: 'button',\s*'aria-label': t\('accueil\.projets\.colonne\.ouvrir', \{ column: column\.name, name: project\.name, count: cards \}\),\s*onClick: \(\) => openColumn\(column\),\s*\},\s*h\('span', \{ class: 'coldot', 'aria-hidden': 'true' \}\), column\.name, ' ', h\('b', \{\}, String\(cards\)\)\)/);
  // Le relais, puis le projet (aucun curseur, aucun champ)
  assert.match(home, /const openColumn = \(column\) => \{\s*app\.openProjectColumn = \{ projectId: project\.id, columnId: column\.id \};\s*navigate\('project', \{ id: project\.id \}\);\s*\};/);
  // « +N » : bouton qui ouvre le projet, comme le titre ; son nom le dit
  assert.match(home, /h\('button', \{ class: 'colchip colchip--more', type: 'button', hidden: true, 'data-project': project\.name, onClick: open \}\)/);
  assert.match(home, /more\.setAttribute\('aria-label', t\('accueil\.projets\.colonnes\.autres', \{ name: more\.dataset\.project, count: chips\.length - shown \}\)\);/);
  // fitChips mesure toujours les enfants du groupe (pastilles et « +N »)
  assert.match(home, /const chips = \[\.\.\.list\.children\]\.filter\(\(el\) => !el\.classList\.contains\('colchip--more'\)\);/);
});

test('noms lus des pastilles, en français et en anglais (nom, projet, nombre de cartes, pluriels)', () => {
  assert.equal(translate('fr', 'accueil.projets.colonne.ouvrir', { column: 'À faire', name: 'Travaux maison', count: 2 }), 'Ouvrir la colonne À faire de Travaux maison (2 cartes)');
  assert.equal(translate('fr', 'accueil.projets.colonne.ouvrir', { column: 'Fait', name: 'Travaux maison', count: 1 }), 'Ouvrir la colonne Fait de Travaux maison (1 carte)');
  assert.equal(translate('fr', 'accueil.projets.colonne.ouvrir', { column: 'Fait', name: 'Travaux maison', count: 0 }), 'Ouvrir la colonne Fait de Travaux maison (0 carte)');
  assert.equal(translate('en', 'accueil.projets.colonne.ouvrir', { column: 'To do', name: 'Home repairs', count: 2 }), 'Open the To do column of Home repairs (2 cards)');
  assert.equal(translate('en', 'accueil.projets.colonne.ouvrir', { column: 'Done', name: 'Home repairs', count: 1 }), 'Open the Done column of Home repairs (1 card)');
  assert.equal(translate('en', 'accueil.projets.colonne.ouvrir', { column: 'Done', name: 'Home repairs', count: 0 }), 'Open the Done column of Home repairs (0 cards)');
  assert.equal(translate('fr', 'accueil.projets.colonnes.autres', { name: 'Travaux maison', count: 1 }), 'Ouvrir Travaux maison (1 autre colonne)');
  assert.equal(translate('en', 'accueil.projets.colonnes.autres', { name: 'Home repairs', count: 3 }), 'Open Home repairs (3 more columns)');
  for (const key of ['accueil.projets.colonne.ouvrir', 'accueil.projets.colonnes.autres']) assert.ok(fr[key] && en[key], key);
});

test('relais app.openProjectColumn : lu une seule fois, pour CE projet seulement ; effacé par l\'Accueil', () => {
  const screen = code('public/js/screens/project.js');
  const source = functionSource(screen, 'takeColumnHandOff');
  // La vraie fonction de l'écran, avec un faux « app »
  const app = { openProjectColumn: { projectId: 'p1', columnId: 'c2' } };
  const take = new Function('app', `${source}\nreturn takeColumnHandOff;`)(app);
  assert.equal(take('p1'), 'c2', 'lu à l\'arrivée dans le projet');
  assert.equal(app.openProjectColumn, null, 'effacé aussitôt');
  assert.equal(take('p1'), null, 'une seule fois');
  app.openProjectColumn = { projectId: 'p1', columnId: 'c2' };
  assert.equal(take('p2'), null, 'pas pour un autre projet');
  assert.equal(app.openProjectColumn, null, 'effacé même pour un autre projet');
  app.openProjectColumn = { projectId: 'p1', columnId: 42 };
  assert.equal(take('p1'), null, 'une valeur abîmée est ignorée');
  // Lu au démarrage de l'écran, sur le téléphone et sur l'ordinateur
  assert.equal((screen.match(/let columnAsked = takeColumnHandOff\(projectId\);/g) ?? []).length, 2);
  // Déclaré avec les autres relais ; posé seulement par la tuile et par
  // l'écran « Projets » (5 décembre 2026) ; effacé par l'Accueil
  assert.match(code('public/js/app.js'), /openProjectColumn: null,/);
  const home = code('public/js/screens/home.js');
  assert.match(home, /app\.openProjectAdd = null;\s*app\.openListAdd = null;\s*app\.openProjectColumn = null;/);
  const writers = fs.readdirSync(new URL('../public/js/screens/', import.meta.url))
    .filter((file) => /app\.openProjectColumn = \{/.test(code(`public/js/screens/${file}`)));
  assert.deepEqual(writers, ['home.js', 'projects.js']);
});

test('téléphone : la colonne demandée est montrée (et retenue) ; ordinateur : amenée en vue ; aucun curseur', () => {
  const screen = code('public/js/screens/project.js');
  assert.match(screen, /if \(columnAsked\) \{\s*const asked = startColumn\(p, columnAsked\);\s*columnAsked = null;\s*if \(asked\) \{\s*columnId = asked\.id;\s*saveProjectColumn\(projectId, asked\.id\);\s*\}\s*\}/);
  assert.match(screen, /if \(columnAsked\) \{\s*const asked = startColumn\(p, columnAsked\);\s*columnAsked = null;\s*if \(asked\) \{\s*requestAnimationFrame\(\(\) => board\.querySelector\(`\.kcol__cards\[data-column="\$\{CSS\.escape\(asked\.id\)\}"\]`\)\?\.closest\('\.kcol'\)\s*\?\.scrollIntoView\(\{ block: 'nearest', inline: 'nearest' \}\)\);\s*\}\s*\}/);
  // Aucun focus près du relais des colonnes (seul le « + » met le curseur)
  for (const block of screen.match(/if \(columnAsked\) \{[\s\S]*?\n {4}\}/g) ?? []) assert.doesNotMatch(block, /focus|adding/);
});

test('colonne supprimée entre-temps : la première, sans rien dire ; projet sans colonne : rien', () => {
  const project = { columns: [{ id: 'b', position: 2 }, { id: 'a', position: 1 }, { id: 'c', position: 3 }] };
  assert.equal(startColumn(project, 'c').id, 'c');
  assert.equal(startColumn(project, 'disparue').id, 'a', 'la première par position');
  assert.equal(startColumn({ columns: [] }, 'c'), null);
});

test('kit 16.60 : mêmes règles dans les deux feuilles ; au repos rien ne change ; zone touchée de 44 px ; appuyée ou survolée', () => {
  const section = (css) => css.slice(css.indexOf('/* 16.60'), css.indexOf('/* 16.61'));
  const app = read('public/css/listo.css');
  assert.ok(app.includes('/* 16.60'));
  assert.equal(section(app), section(read('design/listo.css')));
  const css = section(app);
  // Le bouton ne change pas l'aspect de la pastille (ni bordure ni marge)
  assert.match(css, /\.tile__cols > \.colchip \{ position: relative; margin: 0; border: 0; \}/);
  assert.match(app, /\.colchip \{ display: inline-flex; align-items: center; gap: 6px; height: 26px;/);
  // 6 + 26 + 12 = 44 px de haut (sans souris) ; avec une souris, rien en plus
  assert.match(css, /\.tile__cols > \.colchip::after \{ content: ""; position: absolute; inset: -6px -3px -12px; \}/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) \{\n  \.app--pc \.tile__cols > \.colchip::after \{ inset: 0 -3px; \}\n\}/);
  assert.match(css, /\.tile__cols > \.colchip:active \{ background: var\(--color-border\); \}/);
  assert.match(css, /\.app--pc \.tile__cols > \.colchip:hover \{ background: var\(--color-border\); \}/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,6}\b|rgb\(/i);
});
