// Modifier une connexion d'assistant IA (4 décembre 2026, migration 59) :
// niveau et listes depuis l'écran « Assistants IA ». Restreindre ne demande
// rien ; élargir (passer en écriture, passer à « Toutes… », ajouter une
// liste) redemande le mot de passe et le code, ou la confirmation du
// fournisseur d'identité ; l'écriture seulement si l'application l'avait
// demandée ; le changement vaut dès l'appel suivant de l'assistant ; une
// connexion d'un autre compte répond comme une connexion inconnue.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { PASSWORD, household, connect, claude, data } from './mcp-helpers.js';
import { startTestApp, setupAdmin } from './helpers.js';
import { SECRET, fakeAuthelia, OIDC_CONFIG, signIn, PEOPLE } from './oidc-helpers.js';
import { MIGRATIONS } from '../server/db.js';

const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);
const grantRow = (h, id) => h.app.db.prepare('SELECT scope, all_lists, asked_write, revoked_at FROM oauth_grants WHERE id = ?').get(id);
const grantLists = (h, id) => h.app.db.prepare('SELECT list_id FROM oauth_grant_lists WHERE grant_id = ? ORDER BY list_id').pluck().all(id);
const myConnection = async (client) => (await client.get('/api/me/claude')).body.connections[0];

test('restreindre sans rien redemander, élargir avec le mot de passe ; l\'assistant voit le changement à l\'appel suivant', async (t) => {
  const h = await household(t);
  const { courses, maison } = h.ids;
  const c = claude(h, (await connect(h, h.guillaume, PASSWORD, { scope: 'write', lists: [courses, maison] })).access_token);
  const { id } = await myConnection(h.guillaume);
  assert.equal(grantRow(h, id).asked_write, 1, 'l\'application avait demandé l\'écriture');
  assert.equal(toolError(await c.tool('read_list', { list_id: maison })), null);

  // Ce que montre l'écran : niveau, listes choisies, jamais de jeton
  const shown = await h.guillaume.get(`/api/me/claude/${id}`);
  assert.equal(shown.status, 200);
  assert.equal(shown.body.connection.access, 'write');
  assert.equal(shown.body.connection.askedWrite, true);
  assert.deepEqual(shown.body.connection.listIds, [courses, maison].sort());
  assert.equal(shown.body.confirmWith, 'password');
  assert.doesNotMatch(JSON.stringify(shown.body), /token|hash|client_id|app_key/i);

  // Restreindre : lecture seule et une seule liste, sans mot de passe
  const narrow = await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'read', lists: [courses] });
  assert.equal(narrow.status, 200, narrow.text);
  assert.deepEqual(grantRow(h, id), { scope: 'lists:read', all_lists: 0, asked_write: 1, revoked_at: null });
  assert.deepEqual(grantLists(h, id), [courses]);
  // Même jeton, sans reconnexion : Maison n'est plus permise, l'écriture non plus
  assert.ok(toolError(await c.tool('read_list', { list_id: maison })));
  assert.ok(toolError(await c.tool('add_items', { list_id: courses, items: [{ name: 'Thé' }] })));
  assert.equal(toolError(await c.tool('read_list', { list_id: courses })), null);

  // Élargir : passer en écriture, ajouter une liste, ou passer à « Toutes » : mot de passe exigé
  for (const change of [{ scope: 'write', lists: [courses] }, { scope: 'read', lists: [courses, maison] }, { scope: 'read', lists: 'all' }]) {
    const refused = await h.guillaume.request('PATCH', `/api/me/claude/${id}`, change);
    assert.equal(refused.status, 400, JSON.stringify(change));
    assert.deepEqual(grantRow(h, id), { scope: 'lists:read', all_lists: 0, asked_write: 1, revoked_at: null });
  }
  assert.equal((await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: [courses], password: 'mauvais' })).status, 403);
  assert.equal(grantRow(h, id).scope, 'lists:read');
  const widened = await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: [courses, maison], password: PASSWORD });
  assert.equal(widened.status, 200, widened.text);
  assert.equal(widened.body.connection.access, 'write');
  assert.equal(data(await c.tool('add_items', { list_id: courses, items: [{ name: 'Thé' }] })).created, 1, 'écriture permise de nouveau, même jeton');
  assert.equal(toolError(await c.tool('read_list', { list_id: maison })), null);

  // Journal : élargi ou non, le nombre de listes, jamais leur nom
  const lines = h.app.logs.filter((line) => /claude\.changed/.test(line));
  assert.equal(lines.length, 2);
  assert.match(lines[0], /widened=false/);
  assert.match(lines[1], /widened=true/);
  assert.match(lines[1], /lists=2/);
  for (const line of lines) assert.doesNotMatch(line, /Courses|Maison|MotDePasse/);
  assert.ok(h.app.logs.some((line) => /password_refused/.test(line) && /ai assistant change/.test(line)));
});

test('jamais la connexion d\'un autre compte, jamais une liste dont on n\'est pas membre, l\'écriture seulement si demandée', async (t) => {
  const h = await household(t);
  const { courses, perso } = h.ids;
  await connect(h, h.guillaume, PASSWORD, { scope: 'write', lists: [courses] });
  const { id } = await myConnection(h.guillaume);
  const before = grantRow(h, id);

  // Marie : même réponse qu'une connexion inconnue
  const unknown = await h.marie.get('/api/me/claude/999999');
  for (const res of [await h.marie.get(`/api/me/claude/${id}`), await h.marie.request('PATCH', `/api/me/claude/${id}`, { scope: 'read', lists: 'all' })]) {
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, unknown.body);
  }
  // La liste « Perso » de Marie : refusée, rien d'écrit
  const foreign = await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: [courses, perso], password: PASSWORD });
  assert.equal(foreign.status, 400);
  assert.deepEqual(grantLists(h, id), [courses]);
  // Valeurs invalides
  assert.equal((await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'tout', lists: 'all' })).status, 400);
  assert.equal((await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'read', lists: [] })).status, 400);
  assert.equal((await h.guillaume.request('PATCH', '/api/me/claude/abc', { scope: 'read', lists: 'all' })).status, 404);
  assert.deepEqual(grantRow(h, id), before);

  // Application qui n'avait demandé que la lecture : jamais l'écriture, même avec le mot de passe
  h.app.db.prepare("UPDATE oauth_grants SET scope = 'lists:read', asked_write = 0 WHERE id = ?").run(id);
  assert.equal((await h.guillaume.get(`/api/me/claude/${id}`)).body.connection.askedWrite, false);
  assert.equal((await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: [courses], password: PASSWORD })).status, 400);
  assert.equal(grantRow(h, id).scope, 'lists:read');

  // Connexion déconnectée : introuvable
  assert.equal((await h.guillaume.request('DELETE', `/api/me/claude/${id}`)).status, 200);
  assert.equal((await h.guillaume.request('PATCH', `/api/me/claude/${id}`, { scope: 'read', lists: [courses] })).status, 404);
  assert.equal((await h.guillaume.get(`/api/me/claude/${id}`)).status, 404);
});

test('compte sans « Assistants IA » (case de l\'Admin) : modification refusée', async (t) => {
  const h = await household(t);
  // Une connexion de Marie, puis l'Admin décoche « Assistants IA » : ses connexions sont révoquées
  await connect(h, h.marie, 'MotDePasse-marie', { scope: 'read', lists: 'all' });
  const { id } = await myConnection(h.marie);
  assert.equal((await h.guillaume.request('PATCH', `/api/admin/users/${h.marieId}`, { allowed: { mcp: false } })).status, 200);
  assert.equal((await h.marie.request('PATCH', `/api/me/claude/${id}`, { scope: 'read', lists: [h.ids.perso] })).status, 403);
  assert.equal((await h.marie.get(`/api/me/claude/${id}`)).status, 403);
});

test('migration 59 : asked_write déduit de ce qui a été accordé', () => {
  const sql = MIGRATIONS[58];
  assert.equal(typeof sql, 'string');
  assert.match(sql, /ADD COLUMN asked_write/);
  assert.match(sql, /lists:write/);
});

test('session ouverte avec le fournisseur d\'identité : élargir demande sa confirmation (une fois), restreindre non', async (t) => {
  const fake = fakeAuthelia({ users: PEOPLE });
  const app = await startTestApp(t, { config: { ...OIDC_CONFIG, mcp: true }, oidcRequest: fake.request, oidcClientSecret: SECRET });
  await setupAdmin(app);
  const browser = app.client();
  assert.equal(await signIn(browser, fake, 'adminmfa'), '/#/listes');
  const listId = crypto.randomUUID();
  await browser.post('/api/ops', { ops: [{ id: crypto.randomUUID(), type: 'list.create', listId, name: 'Courses', listType: 'shopping' }] });

  // Une connexion, autorisée avec la confirmation du fournisseur
  const reg = await fetch(`${app.base}/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Popote', redirect_uris: ['https://claude.ai/api/mcp/auth_callback'] }) });
  const clientId = (await reg.json()).client_id;
  const verifier = crypto.randomBytes(32).toString('base64url');
  const authorize = await fetch(`${app.base}/oauth/authorize?${new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: 'https://claude.ai/api/mcp/auth_callback', code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', state: 'x', scope: 'lists:read lists:write', resource: 'http://listo.test/mcp' })}`, { redirect: 'manual' });
  const requestId = authorize.headers.get('location').match(/autoriser\/([A-Za-z0-9_-]{22})$/)[1];
  const confirm = async (query, person = 'adminmfa') => {
    const start = await browser.request('GET', `/oidc/connexion?${query}`, undefined, {}, { redirect: 'manual' });
    const back = fake.authorize(start.headers.get('location'), person);
    return (await browser.request('GET', `/oidc/retour?code=${back.code}&state=${back.state}`, undefined, {}, { redirect: 'manual' })).headers.get('location');
  };
  assert.equal(await confirm(`confirmer=${requestId}`), `/#/autoriser/${requestId}?authelia=confirme`);
  assert.equal((await browser.post(`/api/oauth/demandes/${requestId}/accord`, { scope: 'read', lists: [listId] })).status, 200);
  const { id } = await myConnection(browser);

  const shown = (await browser.get(`/api/me/claude/${id}`)).body;
  assert.equal(shown.confirmWith, 'authelia');
  assert.equal(shown.confirmed, false);
  // Élargir sans confirmation : refusé, même avec un mot de passe
  const refused = await browser.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: [listId], password: 'MotDePasseAdmin!' });
  assert.equal(refused.status, 403);
  assert.equal(refused.body.confirm, true);
  // La confirmation d'une demande d'autorisation ne sert pas pour une connexion, ni l'inverse
  assert.equal(await confirm(`modifier=${id}`, 'admin2fa'), `/#/reglages/assistants/${id}?authelia=non-confirme`);
  assert.equal((await browser.get(`/api/me/claude/${id}`)).body.confirmed, false);
  assert.equal(await confirm(`modifier=${id}`), `/#/reglages/assistants/${id}?authelia=confirme`);
  assert.equal((await browser.get(`/api/me/claude/${id}`)).body.confirmed, true);
  const ok = await browser.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: [listId] });
  assert.equal(ok.status, 200, ok.text);
  assert.equal(ok.body.connection.access, 'write');
  // Une seule fois : élargir encore redemande la confirmation
  assert.equal((await browser.request('PATCH', `/api/me/claude/${id}`, { scope: 'write', lists: 'all' })).status, 403);
  // Restreindre : rien de demandé
  assert.equal((await browser.request('PATCH', `/api/me/claude/${id}`, { scope: 'read', lists: [listId] })).status, 200);
  // Adresse de confirmation invalide, ou depuis une session par mot de passe : erreur
  assert.equal((await browser.request('GET', '/oidc/connexion?modifier=abc', undefined, {}, { redirect: 'manual' })).headers.get('location'), '/#/connexion?authelia=erreur');
  assert.equal((await app.client().request('GET', `/oidc/connexion?modifier=${id}`, undefined, {}, { redirect: 'manual' })).headers.get('location'), '/#/connexion?authelia=erreur');
  assert.ok(app.logs.some((line) => /oidc_confirmation/.test(line) && /ai assistant change/.test(line)));
});
