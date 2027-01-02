// Outils du compte (choix du 2 janvier 2027, « Assistants IA 7/7 »,
// server/mcp-account.js) : page Notifications (lire, marquer lues, effacer) et
// réglages du compte. Jamais la sécurité du compte ni l'Administration.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MARIE_PASSWORD, household, connect, claude, data } from './mcp-helpers.js';
import { READ_ONLY_GRANT } from '../server/mcp-tools.js';
import { ACCOUNT_TOOL_NAMES, ACCOUNT_NEEDS_ALL_LISTS } from '../server/mcp-account.js';

const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);

async function setup(t) {
  const h = await household(t);
  let appNumber = 0;
  const as = async (choice = {}) => {
    const token = (await connect(h, h.marie, MARIE_PASSWORD, { scope: 'write', ...choice })).access_token;
    h.app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++appNumber}`);
    return claude(h, token);
  };
  return { ...h, as };
}

test('outils du compte : décrits ; jamais mot de passe, double authentification, sessions ni Administration', async (t) => {
  const f = await setup(t);
  const { tools } = (await (await f.as()).rpc('tools/list')).body.result;
  assert.deepEqual(tools.filter((tool) => ACCOUNT_TOOL_NAMES.includes(tool.name)).map((tool) => tool.name), ['read_inbox', 'mark_inbox_read', 'delete_inbox', 'read_my_account', 'update_my_account']);
  for (const tool of tools) assert.doesNotMatch(tool.name, /password|2fa|session|admin|export|token|key/);
  const update = tools.find((tool) => tool.name === 'update_my_account');
  assert.deepEqual(Object.keys(update.inputSchema.properties), ['features', 'home', 'news', 'notifications', 'locale']);
});

test('Notifications : lire (mêmes lignes que l\'application), marquer lues, effacer ; « Certaines listes » refusée', async (t) => {
  const f = await setup(t);
  const marie = await f.as();
  const page = (await f.marie.get('/api/inbox')).body;
  assert.ok(page.rows.length >= 1, 'le partage de « Courses »');
  const read = data(await marie.tool('read_inbox'));
  assert.deepEqual(read.rows.map((row) => row.id), page.rows.map((row) => row.id));
  assert.equal(read.unread, page.unread);
  assert.equal(data(await marie.tool('mark_inbox_read', { ids: [page.rows[0].id] })).status, 'read');
  assert.equal((await f.marie.get('/api/inbox')).body.rows[0].read, true);
  assert.equal(data(await marie.tool('read_inbox', { unread_only: true })).rows.some((row) => row.id === page.rows[0].id), false);
  assert.equal((await marie.rpc('tools/call', { name: 'delete_inbox', arguments: { ids: [1], all: true } })).body.error.code, -32602);
  assert.equal(data(await marie.tool('delete_inbox', { all: true })).status, 'deleted');
  assert.deepEqual((await f.marie.get('/api/inbox')).body.rows, []);
  assert.equal(toolError(await (await f.as({ scope: 'read' })).tool('mark_inbox_read', { all: true })), READ_ONLY_GRANT);
  assert.equal(toolError(await (await f.as({ lists: [f.ids.perso] })).tool('read_inbox')), ACCOUNT_NEEDS_ALL_LISTS);
});

test('réglages : lire, changer fonctions, Accueil, nouveautés, notifications et langue ; refus nommés', async (t) => {
  const f = await setup(t);
  const marie = await f.as();
  const before = data(await marie.tool('read_my_account'));
  assert.equal(before.locale, null);
  assert.equal(before.features.find((x) => x.name === 'notes').enabled, true);
  const out = data(await marie.tool('update_my_account', {
    features: { notes: false }, home: { start: 'notes', tabbar: true }, news: { checks: true }, notifications: { due: false }, locale: 'en',
  }));
  assert.deepEqual(out.updated, ['features', 'home', 'news', 'notifications', 'locale']);
  assert.equal(out.account.features.find((x) => x.name === 'notes').enabled, false);
  assert.equal(out.account.home.start, 'notes');
  assert.equal(out.account.home.tabbar, true);
  assert.equal(out.account.news.checks, true);
  assert.equal(out.account.notifications.due, false);
  assert.equal(f.app.db.prepare('SELECT locale FROM users WHERE id = ?').pluck().get(f.marieId), 'en');
  // Un refus arrête l'écriture et dit ce qui a déjà été écrit
  f.app.db.prepare('UPDATE users SET locale = NULL WHERE id = ?').run(f.marieId);
  const refused = toolError(await marie.tool('update_my_account', { locale: 'fr', news: { enabled: false }, home: { start: 'nulle-part' } }));
  assert.match(refused, /^home : .*L'écriture s'est arrêtée là\. Rien n'a été écrit\./);
  assert.equal(f.app.db.prepare('SELECT locale FROM users WHERE id = ?').pluck().get(f.marieId), null, 'la langue, après, n\'est pas écrite');
  // Après une partie écrite : dite dans le refus
  assert.match(toolError(await marie.tool('update_my_account', { features: { notes: true }, home: { order: ['nulle-part'] } })), /^home : .*Déjà écrit : features\./);
  assert.equal((await marie.rpc('tools/call', { name: 'update_my_account', arguments: { features: { admin: true } } })).body.error.code, -32602);
  assert.equal((await marie.rpc('tools/call', { name: 'update_my_account', arguments: { locale: 'de' } })).body.error.code, -32602);
  assert.equal(toolError(await (await f.as({ scope: 'read' })).tool('update_my_account', { locale: 'fr' })), READ_ONLY_GRANT);
});
