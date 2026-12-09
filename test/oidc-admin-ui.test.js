// Écran Administration › Connexion (public/js/screens/admin-oidc.js) :
// vérifications par lecture du code (pas de navigateur dans les tests).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const screen = fs.readFileSync(new URL('../public/js/screens/admin-oidc.js', import.meta.url), 'utf8');
const admin = fs.readFileSync(new URL('../public/js/screens/admin.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

test('Onglet « Connexion » dans Administration, fichier gardé hors ligne', () => {
  assert.match(admin, /key: 'connexion'/);
  assert.match(admin, /loadOidc\(panel, footer/);
  assert.match(sw, /'\/js\/screens\/admin-oidc\.js'/);
});

test('Connexion désactivée : champs masqués (décision du propriétaire)', () => {
  assert.match(screen, /fields\.hidden = !enabled/);
  assert.match(screen, /side\.hidden = !enabled/);
  assert.match(screen, /test\.hidden = !enabled/);
});

test('La clé secrète tapée n\'est jamais gardée sur l\'appareil', () => {
  // Brouillon (confirmation chez le fournisseur) : sans la clé
  assert.match(screen, /const \{ secret: typed, \.\.\.kept \} = change;\n\s*writeDraft\(\{ \.\.\.kept, secretTyped: Boolean\(typed\) \}\)/);
  assert.ok(!/localStorage/.test(screen));
  // Jamais de HTML écrit tel quel
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(screen));
});

test('Enregistrer redemande le mot de passe ou la confirmation du fournisseur', () => {
  assert.match(screen, /location\.assign\('\/oidc\/connexion\?administration'\)/);
  assert.match(screen, /password: password\.input\.value/);
  assert.match(screen, /autocomplete: 'current-password'/);
});
