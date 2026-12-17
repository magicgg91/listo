// Demande de compte reliée par l'Admin à un compte qui existe déjà
// (décision du propriétaire du 10 décembre 2026) : au lieu de créer un
// deuxième compte, l'Admin choisit « Compte existant ». Le compte garde tout
// (rôle, mot de passe, façon de se connecter). Un compte Admin qui se
// connecte avec son mot de passe n'est relié qu'avec le mot de passe Listo de
// CE compte. Cas d'origine : un Admin « fenris » qui se connecte chez
// Authentik avec « akadmin ».

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupAdmin, addUser, login } from './helpers.js';
import { fakeAuthelia, oidcApp, signIn } from './oidc-helpers.js';

const PEOPLE = {
  akadmin: { sub: 'sub-akadmin', username: 'akadmin', name: 'authentik Default Admin' },
  autre: { sub: 'sub-autre', username: 'marie.d', name: 'Marie' },
  troisieme: { sub: 'sub-trois', username: 'inconnu', name: 'Inconnu' },
};
const ADMIN_PASSWORD = 'MotDePasseAdmin!';
const journal = (app, event) => app.logs.filter((line) => line.includes('[journal]') && line.includes(` ${event} `));
const row = (app, username) => app.db.prepare('SELECT * FROM users WHERE username = ?').get(username);
const userCount = (app) => app.db.prepare('SELECT COUNT(*) FROM users').pluck().get();

// Une demande en attente faite par « who » ; renvoie son numéro
async function pendingRequest(app, fake, admin, who) {
  assert.equal(await signIn(app.client(), fake, who, { link: false }), '/#/connexion?authelia=demande');
  const requests = (await admin.get('/api/admin/users')).body.accountRequests;
  return requests[requests.length - 1].id;
}

test('compte Admin relié avec son mot de passe : aucun compte créé, demande effacée, sa façon de se connecter inchangée ; ensuite il entre directement', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake, { oidcName: 'Authentik' });
  const admin = await setupAdmin(app, { username: 'fenris', password: ADMIN_PASSWORD });
  const requestId = await pendingRequest(app, fake, admin, 'akadmin');
  const fenris = row(app, 'fenris');
  const url = `/api/admin/account-requests/${requestId}/link`;

  // Sans mot de passe, ou avec un mauvais : rien de relié
  assert.equal((await admin.post(url, { userId: fenris.id })).status, 400);
  const wrong = await admin.post(url, { userId: fenris.id, password: 'pas le bon mot de passe' });
  assert.equal(wrong.status, 403, '403 et pas 401 : la session de l\'Admin reste ouverte');
  assert.equal((await admin.get('/api/me')).status, 200);
  assert.equal(row(app, 'fenris').oidc_sub, null);
  assert.equal(journal(app, 'oidc_link_refused').length, 1);

  const res = await admin.post(url, { userId: fenris.id, password: ADMIN_PASSWORD });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.username, 'fenris');
  assert.equal(res.body.user.authelia, true);
  assert.equal(res.body.user.role, 'admin');
  assert.equal(res.body.user.ssoOnly, false, 'façon de se connecter inchangée');
  assert.equal(userCount(app), 1, 'aucun compte créé');
  assert.equal(row(app, 'fenris').oidc_sub, 'sub-akadmin');
  assert.equal(row(app, 'fenris').password_hash, fenris.password_hash);
  assert.deepEqual((await admin.get('/api/admin/users')).body.accountRequests, []);
  assert.match(journal(app, 'account_request_linked')[0], /admin="fenris".*user="fenris"/);
  assert.ok(!app.logs.some((line) => line.includes(ADMIN_PASSWORD)), 'jamais le mot de passe dans les journaux');
  assert.ok(!app.logs.some((line) => line.includes('sub-akadmin')), 'jamais l\'identifiant interne du fournisseur');

  // La personne entre maintenant avec Authentik, sans « Relier votre compte »
  const browser = app.client();
  assert.equal(await signIn(browser, fake, 'akadmin', { link: false }), '/#/listes');
  assert.equal((await browser.get('/api/me')).body.user.username, 'fenris');
  // Et toujours avec son mot de passe Listo
  assert.equal((await login(app.client(), 'fenris', ADMIN_PASSWORD)).status, 200);
  // La demande est traitée : on ne la relie pas deux fois
  assert.equal((await admin.post(url, { userId: fenris.id, password: ADMIN_PASSWORD })).status, 404);
});

test('Utilisateur et Invité : reliés sans mot de passe ; compte déjà relié, compte inconnu, mauvaise demande : refusés', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake);
  const admin = await setupAdmin(app);
  const marieId = await addUser(app.db, { username: 'marie', password: 'MotDePasse-marie' });
  const guestId = await addUser(app.db, { username: 'invite', password: 'MotDePasse-invite', guest: 1 });
  const first = await pendingRequest(app, fake, admin, 'autre');
  const res = await admin.post(`/api/admin/account-requests/${first}/link`, { userId: marieId });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'user');
  assert.equal(await signIn(app.client(), fake, 'autre', { link: false }), '/#/listes');

  const second = await pendingRequest(app, fake, admin, 'troisieme');
  const url = `/api/admin/account-requests/${second}/link`;
  // Compte déjà relié à un autre compte du fournisseur : il faut d'abord le délier
  const taken = await admin.post(url, { userId: marieId });
  assert.equal(taken.status, 409);
  assert.match(taken.body.error, /Déliez-le d'abord/);
  assert.equal((await admin.post(url, { userId: 999 })).status, 404);
  assert.equal((await admin.post(url, { userId: 'x' })).status, 404);
  assert.equal((await admin.post(url, {})).status, 404);
  assert.equal((await admin.post('/api/admin/account-requests/999/link', { userId: guestId })).status, 404);
  // Invité : relié sans mot de passe, reste invité
  const guest = await admin.post(url, { userId: guestId });
  assert.equal(guest.status, 200);
  assert.equal(guest.body.user.role, 'guest');
  assert.equal(userCount(app), 3, 'aucun compte créé');
});

test('réservé à l\'Admin ; 404 sans fournisseur ; même origine exigée', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake);
  const admin = await setupAdmin(app);
  const marieId = await addUser(app.db, { username: 'marie', password: 'MotDePasse-marie' });
  const requestId = await pendingRequest(app, fake, admin, 'akadmin');
  const marie = app.client();
  await login(marie, 'marie', 'MotDePasse-marie');
  // Un Utilisateur ne peut pas relier une demande à son propre compte
  assert.equal((await marie.post(`/api/admin/account-requests/${requestId}/link`, { userId: marieId })).status, 403);
  assert.equal(row(app, 'marie').oidc_sub, null);
  // Requête d'un autre site : refusée
  const foreign = await admin.request('POST', `/api/admin/account-requests/${requestId}/link`, { userId: marieId }, { Origin: 'https://ailleurs.exemple' });
  assert.equal(foreign.status, 403);
  assert.equal(row(app, 'marie').oidc_sub, null);
  // Fournisseur désactivé : la route n'existe pas
  const { startTestApp } = await import('./helpers.js');
  const off = await startTestApp(t);
  const offAdmin = await setupAdmin(off);
  assert.equal((await offAdmin.post('/api/admin/account-requests/1/link', { userId: 1 })).status, 404);
});

test('mauvais mots de passe répétés : bloqué comme une connexion (compte visé)', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake);
  const admin = await setupAdmin(app);
  const requestId = await pendingRequest(app, fake, admin, 'akadmin');
  const userId = row(app, 'gabriel').id;
  const statuses = [];
  for (let i = 0; i < 12; i += 1) statuses.push((await admin.post(`/api/admin/account-requests/${requestId}/link`, { userId, password: `faux-${i}-mot-de-passe` })).status);
  assert.ok(statuses.includes(429), `bloqué après plusieurs essais (${statuses.join(',')})`);
  // Même le bon mot de passe est refusé pendant le blocage
  assert.equal((await admin.post(`/api/admin/account-requests/${requestId}/link`, { userId, password: ADMIN_PASSWORD })).status, 429);
  assert.equal(row(app, 'gabriel').oidc_sub, null);
});

test('Admin « … seulement » (sans mot de passe utilisable) : relié sans mot de passe', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake);
  const admin = await setupAdmin(app);
  // Deuxième Admin, « … seulement » : il ne se connecte jamais avec son mot de passe
  const otherId = await addUser(app.db, { username: 'admin2', password: 'MotDePasse-admin2', role: 'admin' });
  app.db.prepare('UPDATE users SET sso_only = 1 WHERE id = ?').run(otherId);
  const requestId = await pendingRequest(app, fake, admin, 'akadmin');
  const res = await admin.post(`/api/admin/account-requests/${requestId}/link`, { userId: otherId });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.ssoOnly, true);
});

test('compte d\'un AUTRE Admin : relié sans son mot de passe mais en attente ; il confirme avec le sien à sa connexion ; rien n\'est ouvert avant', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake);
  const admin = await setupAdmin(app);
  const otherId = await addUser(app.db, { username: 'admin2', password: 'MotDePasse-admin2', role: 'admin' });
  const requestId = await pendingRequest(app, fake, admin, 'akadmin');
  assert.equal((await admin.get('/api/me')).body.user.accountRequests, 1);

  // Pas de mot de passe demandé à l'Admin qui relie : le lien est préparé
  const res = await admin.post(`/api/admin/account-requests/${requestId}/link`, { userId: otherId });
  assert.equal(res.status, 200);
  assert.equal(res.body.waiting, true);
  assert.equal(row(app, 'admin2').oidc_sub, null, 'rien de relié avant sa confirmation');
  assert.equal(journal(app, 'account_request_link_prepared').length, 1);
  const [listed] = (await admin.get('/api/admin/users')).body.accountRequests;
  assert.deepEqual(listed.linkTo, { id: otherId, displayName: 'admin2' });
  assert.equal((await admin.get('/api/me')).body.user.accountRequests, 0, 'pas de pastille : rien à faire pour l\'Admin');
  // La demande n'est plus une demande ordinaire : ni acceptée, ni reliée de nouveau
  assert.equal((await admin.post(`/api/admin/account-requests/${requestId}/accept`, { username: 'nouveau1', displayName: 'X' })).status, 404);
  assert.equal((await admin.post(`/api/admin/account-requests/${requestId}/link`, { userId: otherId })).status, 404);
  // Une deuxième demande vers le même compte : refusée tant que la première attend
  const second = await pendingRequest(app, fake, admin, 'autre');
  const twice = await admin.post(`/api/admin/account-requests/${second}/link`, { userId: otherId });
  assert.equal(twice.status, 409);

  // La personne se connecte : « Relier votre compte », sans session avant le mot de passe
  const browser = app.client();
  assert.equal(await signIn(browser, fake, 'akadmin', { link: false }), '/#/connexion?authelia=relier');
  assert.equal((await browser.get('/api/me')).status, 401);
  assert.match(journal(app, 'oidc_link_password_requested')[0], /user="admin2".*step="prepared by an admin"/);
  // Le mot de passe de l'Admin qui a relié ne sert à rien : c'est celui de ce compte
  assert.equal((await browser.post('/api/login/relier', { password: ADMIN_PASSWORD })).status, 401);
  const ok = await browser.post('/api/login/relier', { password: 'MotDePasse-admin2' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.username, 'admin2');
  assert.equal(row(app, 'admin2').oidc_sub, 'sub-akadmin');
  assert.equal(app.db.prepare("SELECT COUNT(*) FROM account_requests WHERE oidc_sub = 'sub-akadmin'").pluck().get(), 0, 'demande traitée');
  // Fois suivante : directement
  assert.equal(await signIn(app.client(), fake, 'akadmin', { link: false }), '/#/listes');
  assert.ok(!app.logs.some((line) => line.includes('MotDePasse-admin2')));
});

test('lien en attente : annulé par l\'Admin, compte relié ailleurs entre-temps, compte désactivé, compte qui n\'est plus Admin', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await oidcApp(t, fake);
  const admin = await setupAdmin(app);
  const otherId = await addUser(app.db, { username: 'admin2', password: 'MotDePasse-admin2', role: 'admin' });
  const requestId = await pendingRequest(app, fake, admin, 'akadmin');
  const url = `/api/admin/account-requests/${requestId}`;

  // Annulé : la demande redevient ordinaire ; la personne attend toujours
  assert.equal((await admin.post(`${url}/link`, { userId: otherId })).body.waiting, true);
  assert.equal((await admin.post(`${url}/cancel-link`)).status, 204);
  assert.equal((await admin.post(`${url}/cancel-link`)).status, 404, 'plus rien à annuler');
  assert.equal((await admin.get('/api/admin/users')).body.accountRequests[0].linkTo, null);
  assert.equal(await signIn(app.client(), fake, 'akadmin', { link: false }), '/#/connexion?authelia=attente');
  assert.equal(row(app, 'admin2').oidc_sub, null);

  // Compte désactivé : refusé
  await admin.post(`${url}/link`, { userId: otherId });
  app.db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(otherId);
  assert.equal(await signIn(app.client(), fake, 'akadmin', { link: false }), '/#/connexion?authelia=refuse');
  app.db.prepare('UPDATE users SET active = 1 WHERE id = ?').run(otherId);

  // Plus un Admin qui se connecte avec son mot de passe (« … seulement ») : relié aussitôt
  app.db.prepare('UPDATE users SET sso_only = 1 WHERE id = ?').run(otherId);
  assert.equal(await signIn(app.client(), fake, 'akadmin', { link: false }), '/#/listes');
  assert.equal(row(app, 'admin2').oidc_sub, 'sub-akadmin');

  // Relié ailleurs entre-temps : le lien en attente est oublié
  const thirdId = await addUser(app.db, { username: 'admin3', password: 'MotDePasse-admin3', role: 'admin' });
  const other = await pendingRequest(app, fake, admin, 'autre');
  await admin.post(`/api/admin/account-requests/${other}/link`, { userId: thirdId });
  app.db.prepare("UPDATE users SET oidc_sub = 'sub-ailleurs' WHERE id = ?").run(thirdId);
  assert.equal(await signIn(app.client(), fake, 'autre', { link: false }), '/#/connexion?authelia=attente');
  assert.equal((await admin.get('/api/admin/users')).body.accountRequests[0].linkTo, null);

  // Compte supprimé : la demande redevient ordinaire (migration 62, ON DELETE SET NULL)
  const fourthId = await addUser(app.db, { username: 'admin4', password: 'MotDePasse-admin4', role: 'admin' });
  await admin.post(`/api/admin/account-requests/${other}/link`, { userId: fourthId });
  assert.equal((await admin.del(`/api/admin/users/${fourthId}`)).status, 204);
  assert.equal((await admin.get('/api/admin/users')).body.accountRequests[0].linkTo, null);
});

test('écran : « Nouveau compte | Compte existant », comptes pas encore reliés, mot de passe pour un Admin seulement', async () => {
  const fs = await import('node:fs');
  const code = fs.readFileSync(new URL('../public/js/screens/admin.js', import.meta.url), 'utf8');
  const sheet = code.slice(code.indexOf('function openAcceptSheet('), code.indexOf('// Demande de compte refusée'));
  assert.match(sheet, /administration\.demande\.nouveau/);
  assert.match(sheet, /administration\.demande\.existant/);
  assert.match(sheet, /users\.filter\(\(user\) => !user\.authelia\)/, 'seulement les comptes pas encore reliés');
  assert.match(sheet, /user\?\.role === 'admin' && user\.passwordLogin/, 'Admin qui se connecte avec son mot de passe');
  assert.match(sheet, /adminWithPassword\(user\) && user\.id === app\.user\.id/, 'mot de passe demandé pour son propre compte seulement');
  assert.match(sheet, /administration\.demande\.relier\.plusTard/, 'un autre Admin confirmera lui-même');
  assert.match(sheet, /\/link`/);
  assert.match(code, /openAcceptSheet\(request, users, reload\)/);
});
