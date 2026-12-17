// Lien d'un souhait dans la liste (version A choisie par le propriétaire le
// 15 décembre 2026, maquettes design/lien-repere/) : un bouton rond au bout
// de la ligne, avant la photo, qui ouvre le site dans un nouvel onglet sans
// ouvrir la fiche. Pour tous ceux qui voient la liste, et sur le lien
// public. Seulement une adresse http ou https (cleanLink).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';
import { cleanLink } from '../public/js/wishes.js';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const list = read('../public/js/screens/list.js');
const pub = read('../public/js/public.js');
const kit = read('../design/listo.css');
const css = read('../public/css/listo.css');

test('textes : nom lu du bouton, en français et en anglais', () => {
  assert.equal(fr['liste.envies.lien.ouvrir'], 'Ouvrir le lien de {name}');
  assert.equal(en['liste.envies.lien.ouvrir'], 'Open the link for {name}');
  assert.equal(fr['lienpublic.lien.ouvrir'], 'Ouvrir le lien de {name}');
  assert.equal(en['lienpublic.lien.ouvrir'], 'Open the link for {name}');
});

test('application : bouton au bout de la ligne, liste d\'envies et adresse http ou https seulement', () => {
  const start = list.indexOf('const wishLinkButton = (item) => {');
  assert.ok(start > 0);
  const fn = list.slice(start, list.indexOf('};', start));
  assert.ok(fn.includes("isWishList(view?.list) ? cleanLink(item.link ?? '') : null"));
  // Un vrai lien : nouvel onglet, sans transmettre d'où l'on vient
  assert.match(fn, /h\('a', \{ class: 'item__link', href, target: '_blank', rel: 'noopener noreferrer nofollow', 'aria-label': t\('liste\.envies\.lien\.ouvrir', \{ name: item\.name \}\) \}/);
  // Jamais de gestionnaire de clic : le lien n'ouvre pas la fiche
  assert.ok(!/onClick/.test(fn));
  // Dans le contenu commun de la ligne (modifiable et lecture seule), entre
  // le bouton de la fiche et la photo
  const content = list.slice(list.indexOf('const itemContent = (item, meta, canEdit = true) => ['));
  const body = content.indexOf("h('button', { class: 'item__body'");
  const link = content.indexOf('wishLinkButton(item),');
  const photo = content.indexOf("class: 'item__photo'");
  assert.ok(body > 0 && link > body && photo > link);
});

test('lien public : le même bouton, pour le visiteur', () => {
  assert.ok(pub.includes("const wishLink = listType === 'wishes' ? cleanLink(item.link ?? '') : null;"));
  assert.match(pub, /wishLink \? h\('a', \{ class: 'item__link', href: wishLink, target: '_blank', rel: 'noopener noreferrer nofollow', 'aria-label': t\('lienpublic\.lien\.ouvrir', \{ name: item\.name \}\) \}/);
  const row = pub.slice(pub.indexOf('function itemRow('));
  assert.ok(row.indexOf('wishLink ? h(') < row.indexOf("class: 'item__photo'"));
});

test('seules les adresses http et https deviennent un bouton', () => {
  assert.equal(cleanLink('https://www.exemple.fr/produit'), 'https://www.exemple.fr/produit');
  assert.ok(cleanLink('http://exemple.fr/a'));
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://exemple.fr/x', 'exemple.fr', '', 'https://moi:secret@exemple.fr/']) {
    assert.equal(cleanLink(bad), null, bad);
  }
});

test('kit 16.91 : zone touchée de 44 px, rond de 32 px, dans les deux feuilles de style', () => {
  for (const sheet of [kit, css]) {
    const start = sheet.indexOf('/* 16.91 ');
    assert.ok(start > 0);
    const end = sheet.indexOf('\n/* ', start + 1);
    const block = sheet.slice(start, end < 0 ? undefined : end);
    assert.match(block, /\.item__link \{[^}]*width: 44px; height: 44px;/);
    assert.match(block, /\.item__link-dot \{[^}]*width: 32px; height: 32px;/);
    // Couleurs du kit seulement (clair et sombre suivent les variables)
    assert.ok(!/#[0-9a-f]{3,6}\b/i.test(block));
    // Survol seulement avec une souris (jamais collé sur un téléphone)
    assert.match(block, /@media \(hover: hover\) \{ \.item__link:hover/);
  }
});
