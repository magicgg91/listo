// Dépenses à partager, partie 1 : la fonction et son interrupteur (carte
// « Dépenses 1/10 : fonction et interrupteur », maquette validée le 1er
// janvier 2027). Une fonction « Dépenses », désactivée au départ, dans
// Réglages › Fonctions ; une case « Dépenses » de l'Admin (cochée pour un
// Admin et un Utilisateur, pas pour un invité) ; l'écran #/depenses
// seulement quand elle est utilisée ; pas de bouton dans le bandeau du bas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import { startTestApp, setupAdmin, addUser, login, databaseAt, tempDir } from './helpers.js';
import { MIGRATIONS, migrate, schemaVersion } from '../server/db.js';
import { PERMISSIONS, SWITCHED_PERMISSIONS, defaultAllowed, normalizeAllowed, applyAllowedChange, permissionsFor } from '../public/js/access.js';
import {
  FEATURE_DEFAULTS, FEATURE_ROUTES, usedFeatures, featuresChangeProblem, offeredFeatures, screenAllowed, expensesOn,
} from '../public/js/features.js';
import { ROUTES } from '../public/js/router.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const pass = (name) => `MotDePasse-${name}`;
const uuid = () => crypto.randomUUID();

async function ops(client, list) {
  const res = await client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
  assert.equal(res.status, 200, res.text);
  return res.body.results;
}
const one = async (client, op) => (await ops(client, [op]))[0];

// --- Règles pures ---

test('règles : « Dépenses » désactivée au départ ; case de l\'Admin cochée pour la famille, pas pour un invité ; cochée, allumée aussitôt pour un invité', () => {
  assert.equal(FEATURE_DEFAULTS.expenses, false);
  assert.ok(PERMISSIONS.includes('expenses'));
  assert.ok(SWITCHED_PERMISSIONS.includes('expenses'), 'une case ET un interrupteur, comme Projets');
  assert.ok(permissionsFor('user').includes('expenses'));
  assert.ok(permissionsFor('guest').includes('expenses'));
  assert.equal(defaultAllowed('user').expenses, true);
  assert.equal(defaultAllowed('guest').expenses, false);
  assert.equal(normalizeAllowed({ expenses: false }, 'admin').expenses, true, 'un Admin a tout');
  // Utilisée = autorisée ET allumée
  for (const allowed of [true, false]) {
    for (const on of [true, false]) {
      assert.equal(usedFeatures({ expenses: on }, { ...defaultAllowed('user'), expenses: allowed }).expenses, allowed && on);
      assert.equal(expensesOn(usedFeatures({ expenses: on }, { ...defaultAllowed('guest'), expenses: allowed }, 'guest')), allowed && on);
    }
  }
  assert.equal(featuresChangeProblem({ expenses: true }, { ...defaultAllowed('guest') }, 'guest'), 'ops.fonctionNonAutorisee');
  assert.equal(featuresChangeProblem({ expenses: true }, defaultAllowed('user'), 'user'), null);
  assert.equal(featuresChangeProblem({ expenses: 'oui' }, defaultAllowed('user'), 'user'), 'ops.fonctionsInvalides');
  assert.deepEqual(applyAllowedChange('guest', defaultAllowed('guest'), { expenses: true }).turnOn, ['expenses']);
  assert.deepEqual(applyAllowedChange('user', { ...defaultAllowed('user'), expenses: false }, { expenses: true }).turnOn, [], 'un Utilisateur l\'allume lui-même');
  // Proposée dans Réglages › Fonctions seulement si l'Admin l'autorise
  assert.ok(offeredFeatures(defaultAllowed('user'), 'user').includes('expenses'));
  assert.ok(!offeredFeatures(defaultAllowed('guest'), 'guest').includes('expenses'));
  // L'écran suit la fonction
  assert.deepEqual(FEATURE_ROUTES.expenses, ['expenses', 'expenseGroup', 'expenseSettings']);
  assert.equal(screenAllowed('expenses', { ...FEATURE_DEFAULTS }), false);
  assert.equal(screenAllowed('expenses', { ...FEATURE_DEFAULTS, expenses: true }), true);
});

// --- Base ---

test('migration 80 : expenses_enabled à 0 pour tous ; expenses_allowed à 1 pour la famille, 0 pour un invité déjà créé ; 0 ou 1 seulement', (t) => {
  const file = path.join(tempDir(t), 'listo.db');
  const old = databaseAt(file, 79);
  old.prepare("INSERT INTO users (username, display_name, password_hash, role, guest) VALUES ('a', 'A', 'x', 'admin', 0), ('b', 'B', 'y', 'user', 0), ('c', 'C', 'z', 'user', 1)").run();
  const before = old.prepare('SELECT * FROM users ORDER BY id').all();
  old.close();
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  migrate(db);
  t.after(() => db.close());
  assert.equal(MIGRATIONS.length, 83);
  assert.equal(schemaVersion(db), 83);
  const after = db.prepare('SELECT * FROM users ORDER BY id').all();
  assert.deepEqual(after.map(({ expenses_enabled, expenses_allowed, ...rest }) => rest), before, 'rien d\'autre ne change');
  assert.deepEqual(after.map((user) => [user.expenses_enabled, user.expenses_allowed]), [[0, 1], [0, 1], [0, 0]]);
  for (const column of ['expenses_enabled', 'expenses_allowed']) {
    assert.throws(() => db.prepare(`UPDATE users SET ${column} = 2 WHERE id = 2`).run(), /CHECK/, column);
  }
});

// --- Serveur ---

test('serveur : l\'Utilisateur allume et éteint « Dépenses » ; l\'invité attend la case de l\'Admin, qui l\'allume aussitôt ; journal', async (t) => {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app, { username: 'g.admin' });
  await addUser(app.db, { username: 'lea.login', password: pass('lea'), displayName: 'Léa' });
  const lea = app.client();
  await login(lea, 'lea.login', pass('lea'));
  // Départ : désactivée, proposée (case cochée)
  let me = (await lea.get('/api/me')).body.user;
  assert.equal(me.features.expenses, false);
  assert.equal(me.allowed.expenses, true);
  assert.equal((await one(lea, { type: 'account.features', expenses: true })).status, 200);
  assert.equal((await lea.get('/api/sync')).body.features.expenses, true);
  assert.equal((await one(lea, { type: 'account.features', expenses: false })).status, 200);
  assert.equal((await lea.get('/api/me')).body.user.features.expenses, false);

  // Invité : rien d'autorisé ; il ne peut pas l'allumer
  const created = await gabriel.post('/api/admin/users', { username: 'max.login', displayName: 'Max', role: 'guest', password: pass('max') });
  assert.equal(created.status, 201, created.text);
  assert.equal(created.body.user.allowed.expenses, false);
  app.db.prepare('UPDATE users SET must_change_password = 0 WHERE id = ?').run(created.body.user.id);
  const max = app.client();
  await login(max, 'max.login', pass('max'));
  const refused = await one(max, { type: 'account.features', expenses: true });
  assert.deepEqual([refused.status, refused.error], [403, fr['ops.fonctionNonAutorisee']]);
  // L'Admin coche « Dépenses » : allumée aussitôt ; décochée, plus utilisée
  const res = await gabriel.request('PATCH', `/api/admin/users/${created.body.user.id}`, { allowed: { expenses: true } });
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.user.allowed.expenses, true);
  me = (await max.get('/api/me')).body.user;
  assert.equal(me.features.expenses, true);
  assert.match(app.logs.join('\n'), /admin_access_changed admin="g\.admin" user="max\.login" ip="[^"]+" lists=0 agenda=0 notes=0 projects=0 create=0 expenses=1 mcp=0 api=0 previous="[^"]*expenses=0[^"]*" turned_on="expenses"/);
  assert.equal((await gabriel.request('PATCH', `/api/admin/users/${created.body.user.id}`, { allowed: { expenses: false } })).status, 200);
  assert.equal((await max.get('/api/sync')).body.features.expenses, false);
  // Une autre personne que l'Admin ne coche rien
  assert.equal((await lea.request('PATCH', `/api/admin/users/${created.body.user.id}`, { allowed: { expenses: true } })).status, 403);
});

// --- Écrans ---

test('écrans : #/depenses, parent l\'Accueil ; un bouton de la barre de menu (dans la barre ou dans « Plus ») ; entrée du menu de gauche selon la fonction ; textes fr/en', () => {
  assert.ok(ROUTES.some((route) => route.name === 'expenses' && route.path === '/depenses'));
  assert.match(read('public/js/parents.js'), /\n {2}expenses: 'home',\n/);
  assert.match(read('public/js/app.js'), /case 'expenses': mount\(\(onLeave\) => renderExpenses\(onLeave\)\); break;/);
  // Depuis le 2 janvier 2027 (barre de menu avec « Plus ») : un bouton de la
  // barre, sans « ‹ » sur le téléphone
  assert.match(read('public/js/tabbar.js'), /\['expenses', 'euro', \(\) => t\('navigation\.depenses'\)\],/);
  assert.doesNotMatch(read('public/js/screens/expenses.js'), /goParent/);
  const side = read('public/js/screens/pc-side.js');
  assert.match(side, /const expensesLink = fixedLink\('expenses', 'euro', t\('navigation\.depenses'\), expensesNews, expensesCount\);/);
  assert.match(side, /expensesLink\.hidden = !expensesUsed;/);
  // Réglages › Fonctions et page d'un compte (Administration)
  assert.match(read('public/js/screens/features.js'), /expenses: \{ name: \(\) => t\('reglages\.fonctions\.depenses'\), sub: \(\) => t\('reglages\.fonctions\.depenses\.detail'\) \},/);
  assert.match(read('public/js/screens/admin.js'), /expenses: \{ title: 'administration\.fonctions\.depenses', user: 'administration\.fonctions\.depenses\.detail', guest: 'administration\.fonctions\.depenses\.detail\.invite' \},/);
  // L'écran : aucun texte écrit en dur, aucun innerHTML
  const screen = read('public/js/screens/expenses.js');
  assert.doesNotMatch(screen, /innerHTML/);
  for (const key of [...screen.matchAll(/t\('([^']+)'/g)].map((m) => m[1])) assert.ok(fr[key] && en[key], key);
  for (const key of ['navigation.depenses', 'reglages.fonctions.depenses', 'reglages.fonctions.depenses.detail', 'reglages.fonctions.detail.avecDepenses', 'reglages.fonctions.detail.depenses',
    'administration.fonctions.depenses', 'administration.fonctions.depenses.detail', 'administration.fonctions.depenses.detail.invite', 'administration.acces.depenses']) {
    assert.ok(typeof fr[key] === 'string' && typeof en[key] === 'string', key);
  }
  assert.equal(fr['reglages.fonctions.detail.avecDepenses'].replace('{features}', fr['reglages.fonctions.detail']), 'Agenda, Notes, Projets, Dépenses');
  assert.equal(en['reglages.fonctions.detail.avecDepenses'].replace('{features}', en['reglages.fonctions.detail']), 'Agenda, Notes, Projects, Expenses');
});
