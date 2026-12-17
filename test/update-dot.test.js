// Point « mise à jour disponible » sur Réglages (décisions du propriétaire du
// 14 décembre 2026, maquettes design/maj-disponible) : l'Admin seulement,
// jusqu'à l'installation, une demande par heure au plus, jamais hors ligne,
// rien pour « Quoi de neuf ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const OLD = 'a'.repeat(40);
const NEW = 'b'.repeat(40);
const HOUR = 60 * 60 * 1000;

// Faux navigateur : réseau et fetch comptés
const calls = [];
let answer = { state: 'ok', current: OLD, latest: NEW, upToDate: false };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true, writable: true });
globalThis.fetch = async (url) => {
  calls.push(url);
  return { ok: true, status: 200, json: async () => answer };
};

const dot = await import('../public/js/update-dot.js');
const { updateAvailable, checkUpdate, noteUpdateResult, updateShown, onUpdateChange, settingsName } = dot;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('règle : seulement une version plus récente donne le point', () => {
  assert.equal(updateAvailable({ state: 'ok', latest: NEW, upToDate: false }), true);
  assert.equal(updateAvailable({ state: 'ok', latest: OLD, upToDate: true }), false);
  // Réponse abîmée : pas de point
  assert.equal(updateAvailable({ state: 'ok', latest: 'pas-un-commit', upToDate: false }), false);
  // Rien à installer
  assert.equal(updateAvailable({ state: 'desactive' }), false);
  assert.equal(updateAvailable({ state: 'developpement' }), false);
  // Vérification impossible : on garde ce qui était montré
  assert.equal(updateAvailable({ state: 'indisponible' }), null);
  assert.equal(updateAvailable(null), null);
});

test('un compte qui n\'est pas Admin ne demande jamais rien et ne voit pas de point', async () => {
  calls.length = 0;
  checkUpdate({ role: 'user' }, 1_000_000);
  checkUpdate({ role: 'guest' }, 1_000_000);
  checkUpdate(null, 1_000_000);
  await settle();
  assert.equal(calls.length, 0);
  assert.equal(updateShown(), false);
});

test('Admin : point montré, une demande par heure au plus, jamais hors ligne', async () => {
  calls.length = 0;
  const seen = [];
  const stop = onUpdateChange((shown) => seen.push(shown));
  const admin = { role: 'admin' };
  const t0 = 10 * HOUR;
  checkUpdate(admin, t0);
  await settle();
  assert.deepEqual(calls, ['/api/admin/update-check']);
  assert.equal(updateShown(), true);
  assert.deepEqual(seen, [true]);
  assert.equal(settingsName(), 'Réglages, mise à jour disponible');

  // Moins d'une heure après : rien de redemandé
  checkUpdate(admin, t0 + HOUR - 1);
  await settle();
  assert.equal(calls.length, 1);

  // Hors ligne : rien de demandé, le point reste
  navigator.onLine = false;
  checkUpdate(admin, t0 + 2 * HOUR);
  await settle();
  assert.equal(calls.length, 1);
  assert.equal(updateShown(), true);
  navigator.onLine = true;

  // Vérification impossible : le point reste
  answer = { state: 'indisponible' };
  checkUpdate(admin, t0 + 3 * HOUR);
  await settle();
  assert.equal(calls.length, 2);
  assert.equal(updateShown(), true);

  // Nouvelle version installée : « à jour », le point s'en va
  answer = { state: 'ok', current: NEW, latest: NEW, upToDate: true };
  checkUpdate(admin, t0 + 4 * HOUR);
  await settle();
  assert.equal(updateShown(), false);
  assert.equal(settingsName(), 'Réglages');
  assert.deepEqual(seen, [true, false]);

  // « Vérifier maintenant » (Réglages, À propos) : la réponse suit tout de suite
  noteUpdateResult({ state: 'ok', latest: OLD, upToDate: false });
  assert.equal(updateShown(), true);

  // Déconnexion : plus de point
  checkUpdate(null);
  assert.equal(updateShown(), false);
  stop();
});

test('écrans : point sur Réglages dans la barre de menu et le menu de gauche, nom lu, rien d\'autre', () => {
  const read = (file) => fs.readFileSync(new URL(`../public/js/${file}`, import.meta.url), 'utf8');
  const tabbar = read('tabbar.js');
  assert.match(tabbar, /name === 'settings' \? updateDot/);
  assert.match(tabbar, /speakAs\(buttons\.get\('settings'\), updateShown\(\) \? settingsName\(\) : null\)/);
  const side = read('screens/pc-side.js');
  assert.match(side, /settingsButton\.append\(updateDot\)/);
  assert.match(side, /settingsButton\.setAttribute\('aria-label', settingsName\(\)\)/);
  assert.match(side, /stopUpdate\(\);/);
  // Demandé à chaque écran et à chaque contrôle de fraîcheur, oublié à la déconnexion
  const app = read('app.js');
  assert.equal((app.match(/checkUpdate\(app\.user\)/g) ?? []).length, 2);
  assert.match(app, /checkUpdate\(null\)/);
  // Seule update-dot.js demande la vérification en dehors des écrans
  // Réglages, À propos et Quoi de neuf, qui lui donnent leur réponse
  for (const file of ['screens/settings.js', 'screens/changelog.js']) {
    const source = read(file);
    const asks = (source.match(/\/api\/admin\/update-check/g) ?? []).length;
    const notes = (source.match(/noteUpdateResult\(answer\)/g) ?? []).length;
    assert.equal(asks, notes, file);
  }
  // Rien pour « Quoi de neuf » : le point ne lit jamais le journal
  assert.doesNotMatch(read('update-dot.js'), /changelog/i);
  // Style : kit 16.86, mêmes règles dans les deux feuilles
  const kit = fs.readFileSync(new URL('../design/listo.css', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../public/css/listo.css', import.meta.url), 'utf8');
  for (const sheet of [kit, css]) assert.match(sheet, /16\.86 Point « mise à jour disponible »[\s\S]*\.update-dot \{ position: absolute;/);
  // Textes dans les deux langues
  assert.match(read('i18n/fr/navigation.js'), /'navigation\.reglages\.maj': 'Réglages, mise à jour disponible'/);
  assert.match(read('i18n/en/navigation.js'), /'navigation\.reglages\.maj': 'Settings, update available'/);
});
