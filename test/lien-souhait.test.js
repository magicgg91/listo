// Poubelle rouge pour le lien d'un souhait (version B choisie par le
// propriétaire le 15 décembre 2026, maquettes design/lien-souhait/) :
// au bout d'« Ouvrir le lien », dans la fiche de qui peut modifier ; vide le
// champ sans question, « Annuler » le remet, rien n'est retiré avant
// d'enregistrer (même enregistrement qu'un champ vidé à la main, déjà
// vérifié côté serveur dans test/wishes.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const sheet = fs.readFileSync(new URL('../public/js/screens/item-sheet.js', import.meta.url), 'utf8');
const kit = fs.readFileSync(new URL('../design/listo.css', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/css/listo.css', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../public/js/ui.js', import.meta.url), 'utf8');

test('textes : nom lu et message, en français et en anglais', () => {
  assert.equal(fr['liste.envies.effacerLien'], 'Effacer le lien');
  assert.equal(fr['liste.envies.lienEfface'], 'Lien effacé');
  assert.equal(en['liste.envies.effacerLien'], 'Remove link');
  assert.equal(en['liste.envies.lienEfface'], 'Link removed');
});

test('la poubelle est au bout d\'« Ouvrir le lien », dans la fiche modifiable seulement', () => {
  const edit = sheet.slice(sheet.indexOf('function openItemSheet('));
  assert.ok(edit.includes("h('div', { class: 'link-row' }, openLink, clearLink)"));
  // Bouton-icône avec un nom lu (jamais une icône muette)
  assert.match(sheet, /class: 'icon-btn link-row__clear', type: 'button', 'aria-label': t\('liste\.envies\.effacerLien'\) \}, icon\('trash'\)/);
  // Placée juste sous le champ « Lien » de la fiche
  assert.ok(sheet.includes('wishes ? [linkField.field, linkRow, prices.top, priceField.field'));
  // La fiche en lecture seule garde « Ouvrir le lien » seul, sans poubelle
  const readOnly = sheet.slice(sheet.indexOf('function openItemView('));
  assert.ok(readOnly.includes('linkButton('));
  assert.ok(!readOnly.includes('link-row__clear'));
});

test('la ligne suit le champ : cachée sans adresse http ou https', () => {
  assert.match(sheet, /const safe = cleanLink\(linkInput\.value\);\s*linkRow\.hidden = !safe;/);
  assert.ok(sheet.includes("linkInput.addEventListener('input', paintLinkRow)"));
  // Lien ouvert dans un nouvel onglet sans transmettre d'où l'on vient
  assert.match(sheet, /const openLink = h\('a', \{[^}]*target: '_blank', rel: 'noopener noreferrer'/);
});

test('effacer : sans question, « Annuler » remet le lien, jamais de curseur automatique', () => {
  const start = sheet.indexOf("clearLink.addEventListener('click'");
  const click = sheet.slice(start, sheet.indexOf('    });\n', sheet.indexOf('focusAction: byKeyboard', start)));
  assert.ok(!click.includes('confirmDialog'), 'pas de confirmation');
  assert.ok(click.includes("linkInput.value = ''"));
  assert.ok(click.includes("toast(t('liste.envies.lienEfface'), {"));
  assert.ok(click.includes("action: t('liste.annuler')"));
  assert.ok(click.includes('linkInput.value = before'));
  // Jamais de focus dans la fiche (pas de clavier qui s'ouvre) ; au
  // clavier seulement, le focus passe sur le bouton « Annuler » du message
  assert.ok(!/\.focus\(/.test(click));
  assert.ok(click.includes('focusAction: byKeyboard'));
  assert.ok(ui.includes("if (focusAction) el.querySelector('.toast__action')?.focus();"));
  // Rien n'est envoyé ici : seul « Enregistrer » envoie le lien vidé
  assert.ok(!/actions\.|applyOps|api\(/.test(click));
});

test('style : dans le kit et dans la copie de l\'application, variables du kit seulement', () => {
  for (const file of [kit, css]) {
    assert.ok(file.includes('/* 16.89 Poubelle du lien d\'un souhait'));
    assert.match(file, /\.link-row__clear \{[^}]*color: var\(--color-danger-ink\)/);
    assert.ok(file.includes('.link-row[hidden] { display: none; }'));
  }
  const block = kit.slice(kit.indexOf('/* 16.89'), kit.indexOf('/* ---------- 17.'));
  assert.ok(!/#[0-9a-f]{3,6}\b/i.test(block), 'aucune couleur écrite en dur');
});
