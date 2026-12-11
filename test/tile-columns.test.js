// Contenu des tuiles larges de l'Accueil de l'ordinateur sur 2 ou 3
// colonnes (décisions du propriétaire du 11 décembre 2026, maquettes
// design/accueil-perso/colonnes/) : règles pures (tile-columns.js), et
// garde-fous sur l'écran et le kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { contentColumns, filledCount, countBeforeMore, linesWithMore, columnsLayout } from '../public/js/tile-columns.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('colonnes de contenu : la largeur de la tuile sur l\'ordinateur, toujours 1 sur le téléphone', () => {
  assert.deepEqual([1, 2, 3].map((span) => contentColumns(span, true)), [1, 2, 3]);
  assert.deepEqual([1, 2, 3].map((span) => contentColumns(span, false)), [1, 1, 1]);
  assert.equal(contentColumns(undefined, true), 1);
  assert.equal(contentColumns(undefined, false), 1);
});

test('on remplit : le nombre choisi arrondi pour finir la dernière rangée ; 1 colonne : comme avant', () => {
  assert.deepEqual([2, 3, 5, 7].map((n) => filledCount(n, 1)), [2, 3, 5, 7]);
  assert.deepEqual([2, 3, 5, 7].map((n) => filledCount(n, 2)), [2, 4, 6, 8]);
  assert.deepEqual([2, 3, 5, 7].map((n) => filledCount(n, 3)), [3, 3, 6, 9]);
  assert.equal(filledCount(0, 3), 0);
  // « Mes projets » : trois lignes, « Tous les projets » compris
  assert.deepEqual([linesWithMore(3, 1), linesWithMore(3, 2), linesWithMore(3, 3)], [3, 4, 3]);
});

test('« N autres » dans la dernière case : au moins le nombre choisi, les cases remplies', () => {
  // 1 colonne : comme avant (le nombre choisi, « N autres » dessous)
  assert.equal(countBeforeMore(5, 1, 14), 5);
  assert.equal(countBeforeMore(5, 1, 3), 3);
  // Exemples du propriétaire : 3 + 1 en 2 colonnes ; 5 + 1 et 8 + 1 en 3
  assert.equal(countBeforeMore(3, 2, 14), 3);
  assert.equal(countBeforeMore(5, 3, 14), 5);
  assert.equal(countBeforeMore(8, 3, 14), 8);
  // « 8 + N autres » en 2 colonnes : au moins les 8, cases remplies (9 + 1)
  assert.equal(countBeforeMore(8, 2, 14), 9);
  assert.equal(countBeforeMore(5, 2, 14), 5);
  assert.equal(countBeforeMore(3, 3, 14), 5);
  // Ce qui reste tient dans les cases : tout, sans « N autres »
  assert.equal(countBeforeMore(5, 2, 6), 6);
  assert.equal(countBeforeMore(5, 3, 4), 4);
  assert.equal(countBeforeMore(5, 3, 0), 0);
});

test('disposition : colonne par colonne, jamais une colonne vide ; 1 colonne ou 1 ligne : l\'une sous l\'autre', () => {
  assert.deepEqual(columnsLayout(6, 2), { rows: 3, cols: 2 });
  assert.deepEqual(columnsLayout(6, 3), { rows: 2, cols: 3 });
  assert.deepEqual(columnsLayout(9, 3), { rows: 3, cols: 3 });
  assert.deepEqual(columnsLayout(5, 3), { rows: 2, cols: 3 });
  // Peu de lignes : les colonnes remplies se partagent la largeur
  assert.deepEqual(columnsLayout(4, 3), { rows: 2, cols: 2 });
  assert.deepEqual(columnsLayout(2, 3), { rows: 1, cols: 2 });
  assert.deepEqual(columnsLayout(3, 2), { rows: 2, cols: 2 });
  for (let n = 2; n <= 12; n += 1) {
    for (const c of [2, 3]) {
      const { rows, cols } = columnsLayout(n, c);
      assert.ok(cols <= c && rows * cols >= n && rows * (cols - 1) < n, `${n} en ${c}`);
    }
  }
  assert.equal(columnsLayout(1, 3), null);
  assert.equal(columnsLayout(6, 1), null);
  // au-delà des classes du kit : l'une sous l'autre
  assert.deepEqual(columnsLayout(16, 2), { rows: 8, cols: 2 });
  assert.equal(columnsLayout(17, 2), null);
});

test('écran et kit : classes du kit (jamais de style posé par le code), grille seulement sur l\'ordinateur, « Une note » inchangée', () => {
  const home = read('public/js/screens/home.js');
  assert.match(home, /tile__rows--r\$\{layout\.rows\} tile__rows--c\$\{layout\.cols\}/);
  assert.doesNotMatch(home, /\.style\b|style:/);
  assert.match(home, /contentColumns\(span, pc\)/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /16\.79/);
    assert.match(css, /\.app--pc \.tile__rows--cols \{ display: grid; grid-auto-flow: column;/);
    assert.doesNotMatch(css, /(^|\n)\.tile__rows--/);
    for (let i = 1; i <= 8; i += 1) assert.match(css, new RegExp(`\\.app--pc \\.tile__rows--r${i} \\{ grid-template-rows: repeat\\(${i}, auto\\); \\}`));
    assert.match(css, /\.app--pc \.tile__rows--c3 \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
    // « Une note » : coupée au bord du texte (plus de sixième ligne dans la marge)
    assert.match(css, /\.tile__note \{[^}]*padding: 8px 12px 0; border: 0; border-bottom: 8px solid transparent;/);
  }
  assert.match(read('public/sw.js'), /'\/js\/tile-columns\.js'/);
});
