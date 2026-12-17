// Fiche d'un élément en fenêtre au centre sur ordinateur (16 décembre 2026,
// maquettes design/fenetre-centrale/, version B validée par le
// propriétaire) : plus de tiroir à droite ; une grande fenêtre au centre,
// large comme la carte d'un projet, sur deux colonnes de même largeur,
// réparties selon le type. Le téléphone ne change pas (captures avant et
// après identiques, voir le résumé de la PR). Vérifications sur le code.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const ui = read('public/js/ui.js');
const sheet = read('public/js/screens/item-sheet.js');
const kit = read('public/css/listo.css');
const design = read('design/listo.css');
const app = read('public/css/app.css');
// La section 16.94 seule : jusqu'à la section suivante (16.95), sinon la 17
const section = (css) => {
  const start = css.indexOf('/* 16.94 ');
  const ends = ['/* 16.95 ', '/* ---------- 17.'].map((mark) => css.indexOf(mark, start)).filter((i) => i > 0);
  return css.slice(start, ends.length ? Math.min(...ends) : undefined);
};

test('plus aucun tiroir à droite : openSheet ne connaît que la grande fenêtre et la fenêtre centrée', () => {
  assert.match(ui, /class: `pc-panel \$\{pc === 'window' \? 'pc-window' : `pc-modal/);
  for (const [name, text] of [['ui.js', ui], ['item-sheet.js', sheet], ['app.css', app]]) {
    assert.doesNotMatch(text, /pc: 'drawer'|'pc-drawer'|\.pc-drawer[ ,{:)]/, name);
  }
  assert.doesNotMatch(kit, /^\.pc-drawer/m);
  // Les trois anciens tiroirs : fiche à modifier, fiche à consulter, historique du prix
  assert.equal(sheet.match(/pc: 'window'/g)?.length, 3);
});

test('kit 16.94 : le même dans design/ et public/, fenêtre de 940 px en haut à 56 px, deux colonnes égales', () => {
  const part = section(kit);
  assert.ok(part.length > 200);
  assert.equal(section(design).trim(), part.trim());
  assert.match(kit, /\.pc-window \{ position: absolute; top: 56px; left: 50%; z-index: 11; width: 940px; max-width: calc\(100% - 2 \* var\(--pc-gutter, 24px\)\); max-height: calc\(100% - 112px\); transform: translateX\(-50%\);/);
  assert.match(part, /\.pc-panel__body > \.pc-cols \{ display: grid; flex: 1 1 auto; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/);
  // Chaque colonne défile seule ; celle de droite sur fond gris
  assert.match(part, /\.pc-cols__main, \.pc-cols__side \{[^}]*overflow-y: auto;/);
  assert.match(part, /\.pc-cols__side \{ border-left: 1px solid var\(--color-border\); background: var\(--color-bg\); \}/);
  // Colonne de droite vide : une seule colonne
  assert.match(part, /\.pc-cols:not\(:has\(> \.pc-cols__side > :not\(\[hidden\]\)\)\) \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  // Sous-page : toute la fenêtre
  assert.match(part, /\.pc-cols > \.subpage\.is-current \{ grid-column: 1 \/ -1;/);
  // Message sous la fenêtre, jamais sur « Enregistrer »
  assert.match(part, /\.app--pc > \.toast--under \{ bottom: 4px; \}/);
  assert.match(ui, /if \(layer === pcLayer && layer\.querySelector\(':scope > \.pc-window'\)\) el\.classList\.add\('toast--under'\);/);
  // Pas de couleur en dur ; rien pour le téléphone (seulement de nouvelles classes ou .app--pc)
  assert.doesNotMatch(part, /#[0-9a-f]{3,6}\b/i);
  for (const rule of part.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean)) {
    assert.match(rule, /pc-cols|pc-window|\.app--pc/, rule);
  }
});

test('fiche à modifier (ordinateur) : deux colonnes réparties selon le type, sous-pages à part', () => {
  assert.match(sheet, /const form = pc\s*\? h\('form', \{ class: 'pc-cols', id: formId, novalidate: true \}, columns\(\)\)/);
  // souhait : nom, lien, prix et suivi à gauche ; priorité, note, photo, réservation à droite
  // tâche : nom, note, photo à gauche ; quantité, priorité, échéance… à droite
  // article : nom, note, code-barres à gauche ; quantité, rayon ou magasin, photo à droite
  assert.match(sheet, /const main = wishes \? \[wishFields\]\s*: shopping \? \[noteField, eanFields\]\s*: \[noteField, photoField\];/);
  assert.match(sheet, /const side = wishes \? \[settings, noteField, photoField, reservation\?\.el\]\s*: shopping \? \[quantityField, aisleField, storeField, photoField\]\s*: \[quantityField, settings\];/);
  assert.match(sheet, /const wishFields = wishes \? \[linkField\.field, linkRow, prices\.top, priceField\.field, prices\.card\] : null;/);
  assert.match(sheet, /h\('div', \{ class: 'pc-cols__main' \}, conflict, nameField\.field, main, error\.note, dirtyNote\),\s*h\('div', \{ class: 'pc-cols__side' \}, side\),\s*pages,/);
  // Les sous-pages ne sont jamais dans une colonne : elles prennent toute la fenêtre
  assert.match(sheet, /const pages = subpages\.map\(\(entry\) => entry\.page\);\s*const settings = \(classicFields \?\? \[\]\)\.filter\(\(el\) => !pages\.includes\(el\)\);/);
  // La fenêtre ne rétrécit pas en entrant dans une sous-page, et revient en la quittant
  assert.match(sheet, /function enterSub\(entry\) \{\s*currentSub = entry;\s*holdHeight\(true\);/);
  assert.match(sheet, /showSheetActions\(true\);\s*holdHeight\(false\);/);
  assert.match(sheet, /if \(panel\) panel\.style\.minHeight = held \? `\$\{panel\.offsetHeight\}px` : '';/);
});

test('téléphone : la fiche à modifier garde son ordre d\'avant, sur une colonne', () => {
  assert.match(sheet, /: h\('form', \{ class: 'stack', id: formId, novalidate: true \},\s*conflict,\s*nameField\.field,\s*wishes \? \[wishFields, priceHistorySub\.page\] : quantityField,\s*noteField,\s*classicFields,\s*eanFields,\s*photoField,\s*aisleField,\s*storeField,\s*reservation\?\.el,\s*error\.note\);/);
  // Rayon et magasin : seulement là où ils existaient (hors « multi », « multi »)
  assert.match(sheet, /const aisleField = isShopping \?/);
  assert.match(sheet, /const storeField = multi \?/);
  // Quantité : jamais pour un souhait, pour une tâche seulement si elle en avait une
  assert.match(sheet, /const quantityField = wishes \|\| \(tasks && !item\.quantity\) \? null/);
});

test('fiche à consulter : même répartition sur ordinateur, ordre d\'avant sur le téléphone', () => {
  assert.match(sheet, /const body = pc \? h\('div', \{ class: 'pc-cols' \}, mainCol, sideCol\) : h\('div', \{ class: 'stack' \}\);/);
  assert.match(sheet, /replace\(mainCol, banner, nameValue,\s*wishes \? wishValues : shopping \? \[noteValue, eanValue\] : \[noteValue, photoValue\]\);/);
  assert.match(sheet, /replace\(sideCol, wishes \? \[settings, noteValue, photoValue, reservation\?\.el\]\s*: shopping \? \[quantityValue, aisleValue, storeValue, photoValue\]\s*: \[quantityValue, settings\]\);/);
  assert.match(sheet, /replace\(body, banner, nameValue, quantityValue, wishValues, noteValue, settings, eanValue, photoValue, aisleValue, storeValue, reservation\?\.el\);/);
});
