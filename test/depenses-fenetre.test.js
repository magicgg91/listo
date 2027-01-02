// Fenêtre « Nouvelle dépense » compacte (maquette C « Mélange », 2 janvier
// 2027) : garde-fous sur la structure de l'écran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('fenêtre Nouvelle dépense : deux champs par ligne, libellés lus, date sans jour de la semaine', () => {
  const js = read('public/js/screens/expense-sheet.js');
  assert.match(js, /h\('div', \{ class: 'exp-pair' \}, title\.field, amount\.field\)/);
  assert.match(js, /h\('div', \{ class: 'exp-pair exp-pair--date' \}, dateField\.field, payerField\.field\)/);
  assert.match(js, /placeholder: t\('depenses\.depense\.titre'\)/);
  assert.match(js, /placeholder: t\('depenses\.depense\.montant'\)/);
  assert.match(js, /const label = compactDateLabel\(date\);/);
  // « Payé par » devant le nom : pour les yeux seulement, le libellé du champ le dit déjà
  assert.match(js, /h\('span', \{ class: 'exp-payer__pre', 'aria-hidden': 'true' \}, t\('depenses\.depense\.payePar'\)\)/);
  // Les libellés restent dans la page (nom lu des champs), cachés à l'œil
  const css = read('public/css/listo.css');
  assert.match(css, /\.exp-sheet--compact \.field__label \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect\(0 0 0 0\); white-space: nowrap; \}/);
  assert.equal(css.includes('.exp-pair {'), read('design/listo.css').includes('.exp-pair {'));
});

test('fenêtre Nouvelle dépense : disquette en haut sur le téléphone, bouton en bas sur l\'ordinateur', () => {
  const js = read('public/js/screens/expense-sheet.js');
  assert.match(js, /tools: pc \? null : h\('button', \{ class: 'icon-btn icon-btn--primary', type: 'submit', form: formId, 'aria-label': saveLabel \}, icon\('disquette'\)\)/);
  assert.match(js, /pc \? h\('button', \{ class: 'btn btn--primary btn--block', type: 'submit' \}, saveLabel\) : null/);
  // L'erreur en tête de la fenêtre, près de la disquette
  assert.match(js, /onSubmit: save \},\n    error\.note,/);
  // Le remboursement garde sa fenêtre
  assert.doesNotMatch(read('public/js/screens/expense-repayment.js'), /exp-sheet--compact/);
});
