// Administration sans onglets (22 décembre 2026, maquette design/admin-refonte) :
// un accueil en trois groupes (Foyer, Courses, Serveur), une page par
// rubrique (Comptes, Étiquettes des notes, Magasins, Rayons, Articles),
// Connexion et Suivi des prix en blocs repliables, l'abonnement du
// calendrier en interrupteur. Changement d'affichage seulement : les routes
// du serveur sont les mêmes. Rendu et parcours vérifiés aussi dans Chromium.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { matchRoute } from '../public/js/router.js';
import { parentOf, backLabelKey } from '../public/js/parents.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const code = (file) => read(file).split('\n').map((line) => line.replace(/\/\/.*$/, '')).join('\n');

test('plus d\'onglets : six pages (Comptes, Étiquettes, Magasins, Rayons, Articles, Clés d\'API), chacune avec son contenu', () => {
  const admin = code('public/js/screens/admin.js');
  const block = admin.slice(admin.indexOf('export const PAGES = ['), admin.indexOf('];', admin.indexOf('export const PAGES = [')));
  assert.deepEqual([...block.matchAll(/\{ key: '([a-z-]+)'/g)].map((m) => m[1]), ['comptes', 'etiquettes', 'magasins', 'rayons', 'noms', 'cles-api']);
  assert.match(block, /\{ key: 'magasins', get label\(\) \{ return t\('administration\.magasins'\); \}, api: 'stores', get placeholder\(\) \{ return t\('administration\.magasins\.nouveau'\); \} \}/);
  assert.match(block, /\{ key: 'rayons', get label\(\) \{ return t\('administration\.rayons'\); \}, api: 'aisles', get placeholder\(\) \{ return t\('administration\.rayons\.nouveau'\); \} \}/);
  // Même contenu qu'avant : comptes, étiquettes, articles, magasins et rayons
  assert.match(admin, /if \(tab\.key === 'noms'\) return loadNames\(panel, \(\) => alive\);\s*if \(tab\.key === 'cles-api'\) return loadApiKeys\(panel, \(\) => alive\);\s*return loadReferences\(tab, panel, \(\) => alive\);/);
  // Le titre de la page est son nom ; plus aucune barre d'onglets
  assert.match(admin, /h\('h1', \{ class: 'topbar__title' \}, tab\.label\)/);
  assert.doesNotMatch(admin, /tabBar|tabs--sub|lastShopping|role: 'tab/);
  assert.doesNotMatch(read('public/css/app.css'), /tabs--sub/);
  assert.equal(fr['administration.comptes.titre'], 'Comptes');
  assert.equal(fr['administration.etiquettes.titre'], 'Étiquettes des notes');
  assert.equal(en['administration.etiquettes.titre'], 'Note labels');
  for (const key of Object.keys(fr)) assert.doesNotMatch(key, /^administration\.onglets\./, key);
  assert.doesNotMatch(admin, /categor|Catégor/i, 'aucune trace des catégories dans l\'écran');
  assert.doesNotMatch(admin, /innerHTML|insertAdjacentHTML|\.focus\(\)/);
});

test('accueil : trois groupes, lignes vers les pages avec un nombre, deux blocs repliables, un interrupteur, aucun texte d\'explication', () => {
  const home = code('public/js/screens/admin-home.js');
  assert.deepEqual([...home.matchAll(/t\('administration\.groupe\.([a-z]+)'\)/g)].map((m) => m[1]), ['foyer', 'courses', 'serveur']);
  assert.deepEqual([...home.matchAll(/pageRow\('[a-z-]+', [^,]+(?:\([^)]*\))?[^,]*, '([a-z-]+)'/g)].map((m) => m[1]), ['comptes', 'etiquettes', 'magasins', 'rayons', 'noms', 'cles-api']);
  // Les nombres viennent des routes de l'Admin d'avant (aucune nouvelle route)
  for (const url of ['/api/admin/users', '/api/admin/labels', '/api/admin/stores', '/api/admin/aisles', '/api/admin/names', '/api/admin/oidc', '/api/admin/prices', '/api/admin/cles-api']) assert.ok(home.includes(`fill('${url}'`), url);
  assert.equal(fr['administration.noms.nombre'].other, '{count} articles enregistrés');
  assert.equal(en['administration.magasins.nombre'].one, '{count} store');
  // Blocs : un vrai bouton (aria-expanded, aria-controls), un seul ouvert à la fois
  assert.match(home, /class: 'row admin-fold__head', type: 'button', 'aria-expanded': 'false', 'aria-controls': bodyId/);
  assert.match(home, /for \(const other of blocks\) if \(other !== block && other\.isOpen\(\)\) other\.setOpen\(false\);/);
  assert.match(home, /key: 'connexion', iconName: 'shield'/);
  assert.match(home, /key: 'prix', iconName: 'euro'/);
  assert.match(home, /agendaRow\(isAlive\)/);
  // Aucun texte d'explication (décision du propriétaire) : plus d'introductions
  for (const key of ['administration.connexion.intro', 'administration.prix.intro', 'administration.prix.note', 'administration.rubriques']) {
    assert.equal(fr[key], undefined, key);
    assert.equal(en[key], undefined, key);
  }
  assert.doesNotMatch(home, /innerHTML|insertAdjacentHTML|\.focus\(\)|\.select\(\)/);
  // Kit 17.01 : chevron retourné ET fond marqué quand le bloc est ouvert
  const css = read('public/css/listo.css');
  assert.match(css, /\.admin-fold__head\[aria-expanded="true"\] \{ background: var\(--color-neutral-soft\); \}/);
  assert.match(css, /\.admin-fold__head\[aria-expanded="true"\] \.admin-fold__chev \{ transform: rotate\(180deg\); \}/);
});

test('adresses : l\'accueil, une page par rubrique ; les anciennes (courses, connexion, prix, agenda) mènent à l\'accueil, bloc déplié', () => {
  assert.deepEqual(matchRoute('#/administration'), { name: 'adminHome', params: {} });
  for (const tab of ['comptes', 'etiquettes', 'magasins', 'rayons', 'noms', 'courses', 'connexion', 'prix', 'agenda']) {
    assert.deepEqual(matchRoute(`#/administration/${tab}`), { name: 'admin', params: { tab } });
  }
  const admin = code('public/js/screens/admin.js');
  assert.match(admin, /if \(!tab\) return renderAdminHome\(onLeave, \{ open: tabKey \}\);/);
  // Flèche « < » : une page → l'accueil ; l'accueil (quelle que soit son adresse) → Réglages
  for (const tab of ['comptes', 'etiquettes', 'magasins', 'rayons', 'noms', 'cles-api']) {
    assert.deepEqual(parentOf({ name: 'admin', params: { tab } }), { name: 'adminHome', params: {} });
  }
  for (const tab of ['courses', 'connexion', 'prix', 'agenda']) {
    assert.deepEqual(parentOf({ name: 'admin', params: { tab } }), { name: 'settings', params: {} });
  }
  assert.deepEqual(parentOf({ name: 'adminHome', params: {} }), { name: 'settings', params: {} });
  assert.deepEqual(parentOf({ name: 'adminAccount', params: { id: '3' } }), { name: 'admin', params: { tab: 'comptes' } });
  assert.equal(backLabelKey({ name: 'adminHome' }), 'navigation.retour.administration');
  assert.equal(fr['navigation.retour.administration'], 'Retour à l\'Administration');
  // Réglages › Administration mène à l'accueil ; réservé aux Admin
  assert.match(code('public/js/screens/settings.js'), /onClick: \(\) => navigate\('adminHome'\) \}/);
  assert.match(read('public/js/app.js'), /if \(\(name === 'adminHome' \|\| name === 'admin' \|\| name === 'adminAccount'\) && app\.user\.role !== 'admin'\) \{\s*navigate\('settings', \{\}, \{ replace: true \}\);/);
  assert.doesNotMatch(admin, /localStorage|sessionStorage/);
});

test('droits inchangés : un compte non Admin n\'a pas accès ; les actions de chaque choix répondent comme avant', async (t) => {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app, { username: 'admin' });
  await addUser(app.db, { username: 'lea', password: 'MotDePasse-lea' });
  const lea = app.client();
  await login(lea, 'lea', 'MotDePasse-lea');
  // L'écran n'est pas proposé à un autre compte (app.js), et le serveur refuse
  for (const url of ['/api/admin/stores', '/api/admin/aisles', '/api/admin/names', '/api/admin/users']) {
    assert.equal((await lea.get(url)).status, 403, url);
  }
  // Magasins : créer, renommer
  const store = (await admin.post('/api/admin/stores', { name: 'Biocoop' })).body.item;
  assert.equal((await admin.request('PATCH', `/api/admin/stores/${store.id}`, { name: 'Biocoop Centre' })).status, 200);
  // Rayons : créer, renommer
  const aisle = (await admin.post('/api/admin/aisles', { name: 'Vrac' })).body.item;
  assert.equal((await admin.request('PATCH', `/api/admin/aisles/${aisle.id}`, { name: 'Épicerie en vrac' })).status, 200);
  // Articles : un nom enregistré par un ajout, puis corriger, modifier le rayon, retirer
  const listId = crypto.randomUUID();
  await lea.post('/api/ops', { ops: [
    { id: crypto.randomUUID(), type: 'list.create', listId, name: 'Courses', listType: 'shopping' },
    { id: crypto.randomUUID(), type: 'item.create', listId, itemId: crypto.randomUUID(), name: 'Tomatte' },
  ] });
  assert.equal((await admin.post('/api/admin/names/rename', { from: 'tomatte', to: 'Tomate' })).status, 200);
  assert.equal((await admin.post('/api/admin/names/aisle', { from: 'tomate', aisleId: aisle.id })).status, 200);
  assert.equal((await admin.post('/api/admin/names/remove', { from: 'tomate' })).status, 204);
  const names = (await admin.get('/api/admin/stores')).body.items.map((s) => s.name);
  assert.ok(names.includes('Biocoop Centre'));
  assert.ok((await admin.get('/api/admin/aisles')).body.items.some((a) => a.name === 'Épicerie en vrac'));
});
