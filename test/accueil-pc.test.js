// Accueil de l'ordinateur (décision du propriétaire du 1er décembre 2026,
// option « A », docs/cadrage-accueil-perso.md) : « Moitié » = une colonne,
// « Pleine largeur » = deux, dans la grille de trois colonnes, à toutes
// les largeurs (plus de quatrième colonne à partir de 1 441 px) ; jamais de
// trou : la tuile d'avant s'étire, et la
// dernière tuile de la dernière ligne aussi, même une « Moitié » seule
// (décision du propriétaire : « jamais de trou »).
// Règle pure (pcTileSpans, pcRows), contrôles des écrans et du kit, et
// vérification que le téléphone ne lit rien de tout ça. Les captures avant /
// après (téléphone identique au pixel près) sont faites à part, dans
// Chromium. (pcTileSpans prend un nombre de colonnes : ses cas à quatre
// colonnes vérifient seulement que la règle reste juste pour une autre grille.)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  HOME_TILES, defaultHome, fullTiles, shownTiles, tileLayout, layoutRows,
  pcTileSpans, pcRows, PC_COLUMNS,
} from '../public/js/home-tiles.js';
import { setLocale, translate } from '../public/js/i18n.js';

setLocale('fr');
const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');

// Disposition lisible : une ligne par rangée, « nom+colonnes », « * » pour
// une tuile étirée
const rowsOf = (names, wide, columns) => pcRows(pcTileSpans(names, wide, columns), columns)
  .map((row) => row.map((tile) => `${tile.name}${tile.span}${tile.stretched ? '*' : ''}`));
const DEFAULT = fullTiles(defaultHome()); // Agenda, À offrir, Projets
const ALL = [...HOME_TILES];

test('ordinateur : réglages de départ, trois lignes pleines à trois colonnes', () => {
  assert.equal(PC_COLUMNS, 3);
  // Trois colonnes par défaut
  assert.deepEqual(pcTileSpans(ALL, DEFAULT), pcTileSpans(ALL, DEFAULT, 3));
  assert.deepEqual(rowsOf(ALL, DEFAULT, 3), [['deadlines2', 'lists1'], ['notes1', 'gifts2'], ['account1', 'projects2']]);
  // Rien n'est étiré
  assert.ok(pcTileSpans(ALL, DEFAULT, 3).every((tile) => !tile.stretched));
});

test('règle générale : réglages de départ dans une grille de quatre colonnes, Compte et Projets s\'étirent', () => {
  assert.deepEqual(rowsOf(ALL, DEFAULT, 4), [['deadlines2', 'lists1', 'notes1'], ['gifts2', 'account2*'], ['projects4*']]);
});

test('ordinateur : une tuile de deux colonnes qui ne tient pas au bout de la ligne, la tuile d\'avant s\'étire', () => {
  // Trois colonnes : deux « Moitié », puis une « Pleine largeur »
  assert.deepEqual(rowsOf(['lists', 'notes', 'deadlines', 'account'], ['deadlines'], 3), [['lists1', 'notes2*'], ['deadlines2', 'account1']]);
  // Deux « Pleine largeur » qui se suivent
  assert.deepEqual(rowsOf(['deadlines', 'gifts', 'lists'], ['deadlines', 'gifts'], 3), [['deadlines3*'], ['gifts2', 'lists1']]);
  // Une « Moitié », puis une « Pleine largeur » : côte à côte, sans rien étirer
  assert.deepEqual(rowsOf(['lists', 'deadlines'], ['deadlines'], 3), [['lists1', 'deadlines2']]);
  // Quatre colonnes : trois « Moitié », puis une « Pleine largeur »
  assert.deepEqual(rowsOf(['lists', 'notes', 'account', 'deadlines', 'gifts', 'projects'], ['deadlines', 'gifts', 'projects'], 4),
    [['lists1', 'notes1', 'account2*'], ['deadlines2', 'gifts2'], ['projects4*']]);
  // Quatre colonnes : une « Moitié » et une « Pleine largeur », puis une autre « Pleine largeur »
  assert.deepEqual(rowsOf(['lists', 'deadlines', 'gifts', 'notes', 'account'], ['deadlines', 'gifts'], 4),
    [['lists1', 'deadlines3*'], ['gifts2', 'notes1', 'account1']]);
  // La « Moitié » ne prend jamais toute la ligne parce qu'une « Pleine largeur » la suit
  assert.deepEqual(rowsOf(['account', 'projects'], ['projects'], 4), [['account1', 'projects3*']]);
});

test('ordinateur : la dernière ligne, sa dernière tuile s\'étire jusqu\'au bout, même une « Moitié » seule', () => {
  // Deux « Moitié » : la dernière s'étire
  assert.deepEqual(rowsOf(['deadlines', 'lists', 'notes', 'account'], ['deadlines'], 3), [['deadlines2', 'lists1'], ['notes1', 'account2*']]);
  assert.deepEqual(rowsOf(['lists', 'notes', 'account', 'gifts', 'deadlines', 'projects'], [], 4), [['lists1', 'notes1', 'account1', 'gifts1'], ['deadlines1', 'projects3*']]);
  // Une « Pleine largeur » seule : toute la ligne
  assert.deepEqual(rowsOf(['deadlines', 'lists', 'projects'], ['deadlines', 'projects'], 3), [['deadlines2', 'lists1'], ['projects3*']]);
  // Une « Moitié » seule : elle s'étire aussi, jamais de trou
  assert.deepEqual(rowsOf(['deadlines', 'lists', 'account'], ['deadlines'], 3), [['deadlines2', 'lists1'], ['account3*']]);
  assert.deepEqual(rowsOf(['deadlines', 'lists', 'notes', 'gifts', 'account'], ['deadlines', 'gifts'], 4), [['deadlines2', 'lists1', 'notes1'], ['gifts2', 'account2*']]);
  // Sur le téléphone, une « Moitié » seule prend toute la ligne (inchangé) ;
  // sur l'ordinateur, elle partage la ligne quand elle y tient
  assert.deepEqual(layoutRows(tileLayout(['deadlines', 'account'], ['deadlines'])).map((row) => row.map((tile) => `${tile.name}${tile.alone ? '*' : ''}`)),
    [['deadlines'], ['account*']]);
  assert.deepEqual(rowsOf(['deadlines', 'account'], ['deadlines'], 3), [['deadlines2', 'account1']]);
  assert.deepEqual(rowsOf(['deadlines', 'gifts', 'account'], ['deadlines', 'gifts'], 4), [['deadlines2', 'gifts2'], ['account4*']]);
});

test('ordinateur : une seule tuile', () => {
  for (const columns of [3, 4]) {
    assert.deepEqual(rowsOf(['account'], [], columns), [[`account${columns}*`]]);
    assert.deepEqual(rowsOf(['account'], ['account'], columns), [[`account${columns}*`]]);
  }
  assert.deepEqual(pcTileSpans([], DEFAULT, 3), []);
  assert.deepEqual(pcRows([], 3), []);
});

test('ordinateur : tout en « Moitié », tout en « Pleine largeur »', () => {
  assert.deepEqual(rowsOf(ALL, [], 3), [['deadlines1', 'lists1', 'notes1'], ['gifts1', 'account1', 'projects1']]);
  assert.deepEqual(rowsOf(ALL, ALL, 3), ALL.map((name) => [`${name}3*`]));
  assert.deepEqual(rowsOf(ALL, ALL, 4), [['deadlines2', 'lists2'], ['notes2', 'gifts2'], ['account2', 'projects2']]);
});

test('ordinateur : tuiles masquées et fonctions non utilisées', () => {
  const features = { deadlines: true, lists: true, notes: false, projects: false };
  // Notes et Projets non utilisés : Agenda et Listes, puis À offrir et Compte
  const names = shownTiles(defaultHome(), features);
  assert.deepEqual(names, ['deadlines', 'lists', 'gifts', 'account']);
  assert.deepEqual(rowsOf(names, DEFAULT, 3), [['deadlines2', 'lists1'], ['gifts2', 'account1']]);
  // Sans cadeau réservé (« À offrir » absente) : Compte seule sur sa ligne, étirée
  assert.deepEqual(rowsOf(names.filter((name) => name !== 'gifts'), DEFAULT, 3), [['deadlines2', 'lists1'], ['account3*']]);
  // Agenda masqué
  const hidden = shownTiles({ ...defaultHome(), hidden: ['deadlines'] }, { ...features, projects: true });
  assert.deepEqual(rowsOf(hidden, DEFAULT, 3), [['lists1', 'gifts2'], ['account1', 'projects2']]);
  assert.deepEqual(rowsOf(hidden, DEFAULT, 4), [['lists1', 'gifts2', 'account1'], ['projects4*']]);
});

test('ordinateur : jamais de trou, ordre gardé, une tuile ne rétrécit jamais (toutes les largeurs, plusieurs ordres)', () => {
  const orders = [ALL, [...ALL].reverse(), ['lists', 'deadlines', 'account', 'projects', 'notes', 'gifts']];
  for (const columns of [3, 4]) {
    for (const order of orders) {
      for (let mask = 0; mask < 2 ** order.length; mask += 1) {
        const wide = order.filter((_, i) => mask & (1 << i));
        for (let n = 1; n <= order.length; n += 1) {
          const names = order.slice(0, n);
          const placed = pcTileSpans(names, wide, columns);
          assert.deepEqual(placed.map((tile) => tile.name), names);
          placed.forEach((tile) => {
            const chosen = wide.includes(tile.name) ? 2 : 1;
            assert.ok(tile.span >= chosen && tile.span <= columns);
            assert.equal(tile.stretched, tile.span > chosen);
          });
          const rows = pcRows(placed, columns);
          // Chaque ligne pleine, la dernière comprise
          rows.forEach((row) => {
            const used = row.reduce((sum, tile) => sum + tile.span, 0);
            assert.equal(used, columns, JSON.stringify({ columns, names, wide, row }));
          });
          // Seules s'étirent la dernière tuile d'une ligne
          rows.forEach((row) => row.slice(0, -1).forEach((tile) => assert.equal(tile.stretched, false)));
        }
      }
    }
  }
});

test('ordinateur : un nombre de colonnes abîmé reprend trois colonnes', () => {
  for (const columns of [0, -1, 2.5, Number.NaN, '4', undefined]) {
    assert.deepEqual(pcTileSpans(ALL, DEFAULT, columns).map((tile) => tile.span), [2, 1, 1, 2, 1, 2]);
  }
});

// --- Écrans ---

test('Accueil : l\'ordinateur suit pcTileSpans, le téléphone garde tileLayout et tile--wide', () => {
  const home = code('public/js/screens/home.js');
  // Téléphone : la même disposition qu'avant
  assert.match(home, /const layout = pc \? pcLayout\(names, home\) : tileLayout\(names, fullTiles\(home\)\);/);
  assert.match(home, /else present\.forEach\(\(\[, el, wide\]\) => el\.classList\.toggle\('tile--wide', wide\)\);/);
  // Ordinateur : la place de chaque tuile, et le contenu d'une tuile large dès deux colonnes
  assert.match(home, /if \(pc\) present\.forEach\(\(\[, el, , span\]\) => \{ if \(span > 1\) el\.classList\.add\(`tile--span\$\{span\}`\); \}\);/);
  assert.match(home, /return pcTileSpans\(names, normalizeHome\(home\)\.widths, PC_COLUMNS\)\.map\(\(\{ name, span \}\) => \(\{ name, span, wide: span >= 2 \}\)\);/);
  assert.match(home, /const present = layout\.map\(\(\{ name, wide, span \}\) => \[name, buildOf\(name\)\(wide\), wide, span\]\)\.filter\(\(\[, el\]\) => el\);/);
  // Toujours trois colonnes : plus de quatrième colonne ni d'écoute de la largeur
  assert.doesNotMatch(home, /matchMedia|PC_WIDE/);
  // Ni curseur, ni défilement forcé, ni HTML
  assert.doesNotMatch(home, /\.focus\(|scrollTo|scrollIntoView|innerHTML|style: /);
  // Plus de largeur « choisie » lue à part sur ordinateur
  assert.doesNotMatch(home, /tileWidth\(/);
});

test('kit : la grille de l\'ordinateur et ses classes, sans rien changer au téléphone', () => {
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    // Les colonnes de la grille : celles de pcLayout (home.js)
    assert.match(css, /\.app--pc \.tiles \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
    // Trois colonnes à toutes les largeurs (plus de quatrième colonne)
    assert.doesNotMatch(css, /\.app--pc \.tiles \{ grid-template-columns: repeat\(4/);
    assert.doesNotMatch(css, /1441px|\.tile--span4/);
    // Les colonnes prises : seulement sur ordinateur
    for (const span of [2, 3]) assert.ok(css.includes(`.app--pc .tile--span${span} { grid-column: span ${span}; }`), `${file} ${span}`);
    for (const line of css.split('\n').filter((rule) => /\.tile--span\d \{/.test(rule))) assert.match(line, /^\.app--pc \.tile--span\d \{/, line);
    // Le téléphone : inchangé
    assert.match(css, /\.tile--wide \{ grid-column: 1 \/ -1; \}\n\.app--pc \.tile--wide \{ grid-column: auto; \}/);
    assert.match(css, /\.home-preview__grid \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); gap: 6px; \}/);
    // L'« Aperçu » de l'ordinateur
    for (const rule of ['.home-preview__grid--pc { grid-template-columns: repeat(3, minmax(0, 1fr)); }', '.home-preview__tile--span2 { grid-column: span 2; }', '.home-preview__tile--span3 { grid-column: span 3; }', '.home-preview__tile--span2.home-preview__tile--stretched::after {', '.home-preview__tile--span3.home-preview__tile--stretched::after {', '.home-preview__tile--span3.home-preview__tile--stretched2::after { left: calc(33.33% + 4px); }']) assert.ok(css.includes(rule), `${file} ${rule}`);
  }
  assert.match(read('design/README.md'), /\.home-preview__grid--pc/);
  const sw = read('public/sw.js');
  assert.ok(Number(/const VERSION = `v(\d+)-/.exec(sw)?.[1]) >= 199);
});

test('Réglages › Accueil : l\'« Aperçu » de l\'ordinateur dessine sa grille, celui du téléphone est inchangé', () => {
  const settings = code('public/js/screens/home-settings.js');
  // (deux Accueils, 10 décembre 2026 : l'aperçu suit l'Accueil choisi par
  // « Téléphone | Ordinateur » ; modifiable sur l'ordinateur lui-même)
  assert.match(settings, /if \(editingPc\(\)\) return pcEditPart\(home, names\);\s*if \(device === 'pc'\) return pcPreviewPart\(home, names\);/);
  // Téléphone : la même disposition qu'avant
  assert.match(settings, /const rows = layoutRows\(tileLayout\(names, fullTiles\(home\)\)\);/);
  assert.match(settings, /h\('div', \{ class: 'home-preview__grid', 'aria-hidden': 'true' \}/);
  // Ordinateur : trois colonnes, chaque tuile sur 1, 2 ou 3 colonnes, lu en
  // une phrase, dessin caché aux lecteurs d'écran
  assert.match(settings, /const rows = pcRows\(pcTileSpans\(names, home\.widths, PC_COLUMNS\), PC_COLUMNS\);/);
  assert.match(settings, /h\('div', \{ class: 'home-preview__grid home-preview__grid--pc', 'aria-hidden': 'true' \}/);
  // Tuile étirée : pointillé sur ses colonnes en plus (deux : --stretched2)
  assert.match(settings, /const extra = tile\.span - Math\.min\(tileWidth\(home, tile\.name\), PC_COLUMNS\);/);
  assert.match(settings, /tile\.stretched \? ` home-preview__tile--stretched\$\{extra === 2 \? ' home-preview__tile--stretched2' : ''\}` : ''/);
  assert.doesNotMatch(settings, /innerHTML|insertAdjacentHTML|style: /);
  const pcPart = settings.slice(settings.indexOf('const pcPreviewPart'), settings.indexOf('const choiceText'));
  assert.ok(pcPart.length > 100);
  assert.doesNotMatch(pcPart, /\.focus\(|scrollTo|scrollIntoView/);
});

test('textes : l\'« Aperçu » de l\'ordinateur, en français et en anglais', () => {
  assert.equal(translate('fr', 'reglages.accueil.apercu.colonnes', { name: 'Agenda', count: 2 }), 'Agenda sur 2 colonnes');
  assert.equal(translate('fr', 'reglages.accueil.apercu.colonnes', { name: 'Compte', count: 1 }), 'Compte sur 1 colonne');
  assert.equal(translate('en', 'reglages.accueil.apercu.colonnes', { name: 'Agenda', count: 2 }), 'Agenda across 2 columns');
  assert.equal(translate('fr', 'reglages.accueil.apercu.etireePc'), 'Étirée pour ne laisser aucun trou');
  assert.equal(translate('en', 'reglages.accueil.apercu.etireePc'), 'Stretched to leave no gap');
  assert.equal(translate('fr', 'reglages.accueil.apercu.cote', { names: 'Agenda sur 2 colonnes et Listes sur 1 colonne' }), 'Agenda sur 2 colonnes et Listes sur 1 colonne côte à côte');
  // Chaque tuile d'une ligne dit ses colonnes ; une ligne d'une seule tuile sur toute la largeur : « sur toute la largeur »
  const settings = code('public/js/screens/home-settings.js');
  assert.match(settings, /const partOf = \(tile\) => t\('reglages\.accueil\.apercu\.colonnes', \{ name: nameOf\(tile\), count: tile\.span \}\);/);
  assert.match(settings, /return row\[0\]\.span === PC_COLUMNS \? t\('reglages\.accueil\.apercu\.pleine', \{ name: nameOf\(row\[0\]\) \}\) : partOf\(row\[0\]\);/);
});
