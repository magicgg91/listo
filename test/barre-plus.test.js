// Barre de menu avec « Plus » et ordre des boutons (décisions du
// propriétaire du 2 janvier 2027) : six boutons au plus, « Plus » compris ;
// les écrans qui n'y tiennent pas, ou que la personne y a mis, s'ouvrent
// dans le panneau de « Plus ». Réglage de chaque compte (Réglages › Accueil,
// section « Barre de menu »), gardé dans users.home_layouts (sans
// migration), vérifié par le serveur (opération « account.home ») et
// appliqué par la copie locale. Le rendu réel (panneau, point bleu,
// glisser, clavier) est vérifié dans Chromium.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startTestApp, setupAdmin } from './helpers.js';
import {
  TAB_SCREENS, BAR_ITEMS, BAR_MAX, MORE, defaultHome, normalizeHome, normalizeBar, barLayout, barRows, barOrderChange,
  homeChangeProblem, applyHomeChange, homeToKeep,
} from '../public/js/home-tiles.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';
import { translate } from '../public/js/i18n.js';

const uuid = () => crypto.randomUUID();
const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
async function run(client, op) {
  const { id, ...result } = (await client.post('/api/ops', { ops: [{ id: uuid(), ...op }] })).body.results[0];
  return result;
}
const ALL = { deadlines: true, lists: true, notes: true, projects: true, expenses: true };
const home = (bar, enabled = true) => ({ enabled, start: 'lists', bar });

// --- Règles (home-tiles.js) ---

test('ordre de départ : celui d\'avant, Dépenses avant Réglages ; six boutons au plus, les derniers écrans dans « Plus »', () => {
  assert.deepEqual(TAB_SCREENS, ['home', 'deadlines', 'lists', 'notes', 'projects', 'expenses', 'settings']);
  assert.deepEqual(BAR_ITEMS, [...TAB_SCREENS, MORE]);
  assert.equal(BAR_MAX, 6);
  assert.equal(defaultHome().bar, null);
  // Tout tient : pas de « Plus »
  assert.deepEqual(barLayout(null, null), { bar: ['home', 'deadlines', 'lists', 'notes', 'settings'], more: [] });
  assert.deepEqual(barLayout(null, { ...ALL, expenses: false }), { bar: ['home', 'deadlines', 'lists', 'notes', 'projects', 'settings'], more: [] });
  // Sept écrans : cinq dans la barre, le sixième bouton est « Plus »
  assert.deepEqual(barLayout(null, ALL), { bar: ['home', 'deadlines', 'lists', 'notes', 'projects'], more: ['expenses', 'settings'] });
  // Sans l'Accueil : six écrans, tous dans la barre
  assert.deepEqual(barLayout(home(null, false), ALL), { bar: ['deadlines', 'lists', 'notes', 'projects', 'expenses', 'settings'], more: [] });
  assert.deepEqual(barRows(null, ALL), ['home', 'deadlines', 'lists', 'notes', 'projects', MORE, 'expenses', 'settings']);
});

test('ordre choisi : au-dessus de « Plus » la barre, dessous le panneau ; moins de boutons possible ; Réglages comme les autres', () => {
  const four = ['lists', 'notes', 'deadlines', 'home', MORE, 'projects', 'expenses', 'settings'];
  assert.deepEqual(barLayout(home(four), ALL), { bar: ['lists', 'notes', 'deadlines', 'home'], more: ['projects', 'expenses', 'settings'] });
  // Écrans d'une fonction désactivée : ni dans la barre ni dans le panneau
  assert.deepEqual(barLayout(home(four), { ...ALL, projects: false, expenses: false }), { bar: ['lists', 'notes', 'deadlines', 'home'], more: ['settings'] });
  // Rien dans le panneau : pas de « Plus »
  const noMore = ['lists', 'notes', 'deadlines', 'settings', 'home', MORE, 'projects', 'expenses'];
  assert.deepEqual(barLayout(home(noMore), { ...ALL, projects: false, expenses: false }), { bar: ['lists', 'notes', 'deadlines', 'settings', 'home'], more: [] });
  // Barre pleine : le dernier écran passe en tête du panneau
  const full = ['home', 'deadlines', 'lists', 'notes', 'projects', 'expenses', MORE, 'settings'];
  assert.deepEqual(barLayout(home(full), ALL), { bar: ['home', 'deadlines', 'lists', 'notes', 'projects'], more: ['expenses', 'settings'] });
  // Six écrans et rien dessous : six boutons, sans « Plus »
  assert.deepEqual(barLayout(home(full), { ...ALL, projects: false }), { bar: ['home', 'deadlines', 'lists', 'notes', 'expenses'], more: ['settings'] });
  assert.deepEqual(barLayout(home([...TAB_SCREENS.filter((n) => n !== 'projects'), MORE, 'projects']), { ...ALL, projects: false }),
    { bar: ['home', 'deadlines', 'lists', 'notes', 'expenses', 'settings'], more: [] });
  // Jamais une barre vide : le premier écran du panneau y remonte
  assert.deepEqual(barLayout(home(['projects', MORE, 'lists', 'notes', 'home', 'deadlines', 'expenses', 'settings']), { ...ALL, projects: false }),
    { bar: ['lists'], more: ['notes', 'home', 'deadlines', 'expenses', 'settings'] });
});

test('normalizeBar : inconnus et doublons écartés, écrans manquants ajoutés dans le panneau, sans « Plus » = ordre de départ', () => {
  assert.deepEqual(normalizeBar(['notes', 'abîmé', 'notes', MORE, 'lists']), ['notes', MORE, 'lists', 'home', 'deadlines', 'projects', 'expenses', 'settings']);
  for (const value of [null, undefined, 'notes', 42, {}, ['notes', 'lists']]) assert.equal(normalizeBar(value), null, JSON.stringify(value));
  assert.equal(normalizeHome({ bar: ['abîmé'] }).bar, null);
});

test('barOrderChange : les écrans cachés (fonction désactivée) gardent leur place', () => {
  const features = { ...ALL, projects: false };
  const rows = barRows(null, features).reverse().filter((name) => name !== MORE);
  rows.splice(2, 0, MORE);
  const change = barOrderChange(null, rows);
  assert.ok(change.includes('projects'));
  assert.deepEqual(barRows({ ...defaultHome(), bar: change }, features), rows);
  assert.deepEqual(barRows({ ...defaultHome(), bar: change }, ALL).filter((name) => name !== 'projects'), rows);
});

test('changement « bar » : vérifié (liste des boutons, « Plus » compris, sans doublon), appliqué, gardé seulement s\'il est choisi', () => {
  for (const bad of ['oui', 1, {}, ['lists'], ['lists', 'lists', MORE], ['abîmé', MORE], [...BAR_ITEMS, 'notes']]) {
    assert.equal(homeChangeProblem({ bar: bad }, defaultHome()), 'ops.accueilBarreInvalide', JSON.stringify(bad));
  }
  assert.equal(homeChangeProblem({ bar: null }, defaultHome()), null);
  assert.equal(homeChangeProblem({ bar: ['notes', MORE] }, defaultHome()), null);
  const changed = applyHomeChange(defaultHome(), { bar: ['notes', MORE] });
  const full = ['notes', MORE, 'home', 'deadlines', 'lists', 'projects', 'expenses', 'settings'];
  assert.deepEqual(normalizeHome(changed).bar, full);
  assert.deepEqual(normalizeHome(applyHomeChange(changed, { enabled: false })).bar, full);
  assert.equal(homeToKeep(defaultHome())?.bar, undefined);
  assert.deepEqual(homeToKeep(normalizeHome(changed)).bar, normalizeHome(changed).bar);
});

// --- Serveur (opération « account.home ») ---

test('serveur : ordre refusé s\'il est abîmé, gardé sinon, remis au départ avec null ; le même sur tous les appareils', async (t) => {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app);
  const row = () => JSON.parse(app.db.prepare('SELECT home_layouts FROM users WHERE id = 1').pluck().get() ?? 'null');
  for (const bar of ['oui', ['lists'], ['lists', 'lists', MORE]]) {
    const result = await run(admin, { type: 'account.home', bar });
    assert.equal(result.status, 400);
    assert.equal(result.code, 'ops.accueilBarreInvalide');
  }
  assert.equal(row(), null);
  const bar = ['lists', 'notes', MORE, 'home', 'deadlines', 'projects', 'expenses', 'settings'];
  assert.deepEqual(await run(admin, { type: 'account.home', bar, device: 'pc' }), { status: 200 });
  assert.deepEqual(row().bar, bar);
  assert.equal(row().pc?.bar, undefined);
  assert.deepEqual((await admin.get('/api/sync')).body.home.bar, bar);
  assert.deepEqual(await run(admin, { type: 'account.home', bar: null }), { status: 200 });
  assert.equal(row()?.bar, undefined);
});

// --- Écrans ---

test('barre : bouton « Plus » (menu, état ouvert, point bleu lu), panneau aux boutons de la barre, Dépenses écran de la barre sans « ‹ »', () => {
  const tabbar = code('public/js/tabbar.js');
  assert.match(tabbar, /\['expenses', 'euro', \(\) => t\('navigation\.depenses'\)\],\s*\['settings',/);
  assert.match(tabbar, /'aria-haspopup': 'menu'/);
  assert.match(tabbar, /speakAs\(more, marked \? t\('navigation\.plus\.point'\) : null\);/);
  assert.match(tabbar, /openTabPanel\(/);
  const ui = code('public/js/ui.js');
  assert.match(ui, /export function openTabPanel\(items, \{ label, anchor, dock, onClose \}\)/);
  assert.match(ui, /panel\.style\.setProperty\('--cols', String\(Math\.min\(items\.length, 5\)\)\)/);
  assert.doesNotMatch(ui, /innerHTML/);
  // Les boutons du panneau sont ceux de la barre : mêmes classes, même
  // taille de police (.tabbar--N), largeur d'un bouton de la barre, sans
  // cadre ni fond d'icône (demande du 2 janvier 2027)
  assert.match(ui, /class: 'tabplus__item tabbar__tab',/);
  assert.match(ui, /h\('span', \{ class: 'tabbar__ico' \}, icon\(item\.icon\), item\.marks \?\? null\), h\('span', \{ class: 'tabbar__label' \}, item\.label\)/);
  assert.match(ui, /class: `tabplus glass\$\{size \? ` \$\{size\}` : ''\}`/);
  assert.match(ui, /panel\.style\.setProperty\('--case', `\$\{Math\.round\(anchor\.getBoundingClientRect\(\)\.width\)\}px`\)/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /grid-template-columns: repeat\(var\(--cols, 1\), var\(--case, 64px\)\)/, file);
    assert.doesNotMatch(css, /\.tabplus__(item|ico|name) \{/, file);
  }
  assert.doesNotMatch(read('public/js/screens/expenses.js'), /goParent|topbar__back/);
  // « À jour » et la cloche dans l'en-tête du téléphone, comme Notes ou Projets
  assert.match(read('public/js/screens/expenses.js'), /h\('header', \{ class: 'topbar topbar--plain topbar--status' \},\s*h\('div', \{ class: 'topbar__main' \}, h\('h1', \{ class: 'topbar__title' \}, t\('depenses\.titre'\)\)\),\s*syncPill\(\(\) => refreshData\(\{ full: true \}\), \{ inBar: true \}\),\s*topBell\(onLeave\),/);
  for (const key of ['navigation.plus', 'navigation.plus.point', 'navigation.depenses']) assert.ok(fr[key] && en[key], key);
});

test('Réglages › Accueil : section « Barre de menu » (poignée nommée, menu Monter / Descendre / Mettre dans « Plus »), envoyée pour tous les appareils', () => {
  const screen = code('public/js/screens/home-settings.js');
  assert.match(screen, /replace\(body, enabledPart\(home\), barPart\(home, features\),/);
  assert.match(screen, /'aria-label': t\('reglages\.accueil\.barreMenu\.deplacer', \{ name: label \}\)/);
  assert.match(screen, /actions\.setHome\(\{ bar: change \}\);/);
  for (const key of ['reglages.accueil.barreMenu', 'reglages.accueil.barreMenu.deplacer', 'reglages.accueil.barreMenu.menu', 'reglages.accueil.barreMenu.monter',
    'reglages.accueil.barreMenu.descendre', 'reglages.accueil.barreMenu.versPlus', 'reglages.accueil.barreMenu.versBarre',
    'reglages.accueil.barreMenu.dansPlus', 'reglages.accueil.barreMenu.dansBarre']) {
    assert.ok(typeof fr[key] === 'string' && typeof en[key] === 'string', key);
  }
  assert.equal(translate('fr', 'reglages.accueil.barreMenu.nombre', { count: 5, max: 6 }), '5 boutons sur 6');
  assert.equal(translate('en', 'reglages.accueil.barreMenu.dedans', { count: 1 }), '1 screen');
});
