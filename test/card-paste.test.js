// Coller dans une carte ouverte, sur ordinateur (9 décembre 2026,
// public/js/card-paste.js) : un lien, un texte (fin de la description) ou
// une image (photo), sans choisir d'endroit, jamais dans un champ.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pasteKind, appendedDescription, pasteInField } from '../public/js/card-paste.js';
import { CARD_DESCRIPTION_MAX } from '../public/js/projects.js';
import { translate } from '../public/js/i18n.js';

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, '..', file), 'utf8');

test('collage : une adresse http ou https seule = lien ; autre texte = description ; image seule = photo', () => {
  assert.equal(pasteKind({ text: 'https://exemple.fr/carrelage' }), 'link');
  assert.equal(pasteKind({ text: '  http://exemple.fr  \n' }), 'link');
  assert.equal(pasteKind({ text: 'Voir https://exemple.fr' }), 'text');
  assert.equal(pasteKind({ text: 'https://a.fr https://b.fr' }), 'text');
  assert.equal(pasteKind({ text: 'javascript:alert(1)' }), 'text');
  assert.equal(pasteKind({ text: 'ftp://exemple.fr' }), 'text');
  assert.equal(pasteKind({ text: 'Format 30 × 60, mat' }), 'text');
  // Une capture d'écran (image sans texte) : une photo
  assert.equal(pasteKind({ hasImage: true, text: '' }), 'photo');
  // Un tableur copie aussi une image : le texte passe d'abord
  assert.equal(pasteKind({ hasImage: true, text: 'A1\tB1' }), 'text');
  // Rien d'utile : rien
  assert.equal(pasteKind({ text: '   \n' }), null);
  assert.equal(pasteKind({}), null);
});

test('collage : le texte va à la fin de la description, sur une nouvelle ligne, jamais au-delà de la taille permise', () => {
  assert.equal(appendedDescription('', 'Bonjour'), 'Bonjour');
  assert.equal(appendedDescription('Ligne 1', 'Ligne 2'), 'Ligne 1\nLigne 2');
  assert.equal(appendedDescription('Ligne 1\n\n  ', '\n\nLigne 2\r\nLigne 3\n'), 'Ligne 1\nLigne 2\nLigne 3');
  assert.equal(appendedDescription(null, '- [ ] case'), '- [ ] case');
  assert.equal(appendedDescription('x'.repeat(CARD_DESCRIPTION_MAX - 2), 'ab'), null);
  assert.equal(appendedDescription('x'.repeat(CARD_DESCRIPTION_MAX - 3), 'ab').length, CARD_DESCRIPTION_MAX);
});

test('collage : un champ de saisie garde son collage habituel', () => {
  const el = (match) => ({ closest: (selector) => (match && selector.includes(match) ? {} : null) });
  assert.equal(pasteInField(el('input')), true);
  assert.equal(pasteInField(el('textarea')), true);
  assert.equal(pasteInField(el('contenteditable')), true);
  assert.equal(pasteInField(el(null)), false);
  assert.equal(pasteInField(null), false);
});

test('collage : seulement dans la fenêtre de la carte (ordinateur), pour qui peut la modifier, avec « Annuler »', () => {
  const card = read('public/js/screens/project-card.js');
  // Un seul écouteur, posé avec la fenêtre et retiré à sa fermeture
  assert.equal(card.match(/document\.addEventListener\('paste', onPaste\)/g).length, 1);
  assert.match(card, /leaving\.push\(\(\) => document\.removeEventListener\('paste', onPaste\)\);/);
  assert.match(card, /if \(!dialogEl\?\.isConnected \|\| pasteInField\(target\)\) return;/);
  assert.match(card, /if \(!f \|\| !rightsOn\(f\.card, f\.project\)\.edit\) return;/);
  // Limites, version de la description, conflit en attente, annulation
  assert.match(card, /LINKS_PER_CARD_MAX\) return toast\(t\('projets\.lien\.limite'/);
  assert.match(card, /PHOTOS_PER_CARD_MAX\) return toast\(t\('projets\.photo\.limite'/);
  assert.match(card, /if \(app\.data\.cardConflicts\.get\(cardId\)\) return toast\(t\('projets\.coller\.aVerifier'\)\);/);
  assert.match(card, /saveCardDescription\(cardId, \{ description: next, baseVersion: card\.descriptionVersion \}\)/);
  assert.match(card, /if \(!now \|\| now\.description !== next\) return toast\(t\('projets\.coller\.annulerImpossible'\)\);/);
  for (const key of ['lien', 'photo', 'texte', 'aVerifier', 'tropLong', 'annulerImpossible']) {
    assert.notEqual(translate('fr', `projets.coller.${key}`), `projets.coller.${key}`);
    assert.notEqual(translate('en', `projets.coller.${key}`), `projets.coller.${key}`);
  }
  // Le service worker garde le nouveau fichier
  assert.match(read('public/sw.js'), /'\/js\/card-paste\.js',/);
});
