// Connexion sur ordinateur (décision du propriétaire du 10 décembre 2026,
// variante A, design/connexion/ordinateur/) : les écrans sans menu de
// gauche (connexion, « Bienvenue sur Listo », changement de mot de passe
// imposé, « Autoriser un assistant IA ») sont posés dans .shell--solo, une
// carte au centre à partir de 1 024 px. Le téléphone ne change pas
// (captures avant/après identiques au pixel près). Vérifications sur le code.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('mount() pose .shell--solo seulement pour un écran sans menu (withSide: false)', () => {
  const app = read('public/js/app.js');
  assert.match(app, /h\('div', \{ class: withSide \? 'shell' : 'shell shell--solo' \}, h\('main', \{ class: 'shell__main' \}, col\)\)/);
  // Les écrans sans menu : connexion, Bienvenue, mot de passe imposé, assistant IA
  assert.match(app, /case 'authorize': mount\(\(\) => renderClaudeConsent\(params\.id\), \{ withSide: false \}\)/);
});

test('kit 16.75 : la carte au centre n\'existe que sur ordinateur, identique dans les deux CSS', () => {
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    const at = css.indexOf('/* 16.75');
    assert.ok(at > 0, file);
    const section = css.slice(at, css.indexOf('/* ', at + 10));
    assert.match(section, /@media \(min-width: 1024px\) \{/, file);
    assert.match(section, /\.shell--solo \.shell__col \{[^}]*width: 440px;/, file);
    // Aucune règle .shell--solo hors de la requête de l'ordinateur
    const outside = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media \(min-width: 1024px\) \{[\s\S]*?\n\}/g, '');
    assert.doesNotMatch(outside, /\.shell--solo/, file);
  }
});
