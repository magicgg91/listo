// Dépenses à partager, partie 6 : lien public d'un groupe (carte
// « Dépenses 6/10 »). /p/<jeton> en lecture seule pour les personnes sans
// compte : soldes, virements proposés, dépenses. Réponse construite champ
// par champ, jeton jamais en clair, expiration, mot de passe, arrêt ;
// groupe dans la corbeille, propriétaire désactivé ou sans les dépenses : la
// réponse d'un lien inconnu.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login, createClient } from './helpers.js';

const uuid = () => crypto.randomUUID();
const pass = (name) => `MotDePasse-${name}`;
const HOUR = 60 * 60 * 1000;

async function ok(client, op) {
  const res = await client.post('/api/ops', { ops: [{ id: uuid(), ...op }] });
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.results[0].status, 200, `${op.type} : ${res.body.results[0].error}`);
}
const visitor = (h, ip = '203.0.113.7') => createClient(h.app.base, { ip });

async function setup(t) {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app, { username: 'g.admin' });
  const h = { app, admin, ids: {} };
  for (const [name, display] of [['lea', 'Léa'], ['hugo', 'Hugo']]) {
    h.ids[name] = await addUser(app.db, { username: `${name}.login`, password: pass(name), displayName: display });
    h[name] = app.client();
    await login(h[name], `${name}.login`, pass(name));
    await ok(h[name], { type: 'account.features', expenses: true });
  }
  const [groupId, me, paul] = [uuid(), uuid(), uuid()];
  await ok(h.lea, { type: 'expenseGroup.create', groupId, personId: me, name: 'Annecy' });
  await ok(h.lea, { type: 'expensePerson.add', groupId, personId: paul, name: 'Paul' });
  assert.equal((await h.lea.request('PUT', `/api/expense-groups/${groupId}/members`, { userIds: [h.ids.hugo], access: { [h.ids.hugo]: 'modification' } })).status, 200);
  // Léa paie 90 € pour les trois (Hugo, Paul et elle) ; Paul rembourse 10 € à Léa
  const sync = (await h.lea.get('/api/sync')).body.expenseGroups.find((g) => g.id === groupId);
  const hugo = sync.people.find((p) => p.userId === h.ids.hugo).id;
  await ok(h.lea, { type: 'expense.create', groupId, expenseId: uuid(), fields: { title: 'Resto du lac', date: '2026-12-12', total: 9000, split: 'equal', paid: [{ personId: me, amount: 9000 }], shares: [me, paul, hugo].map((id) => ({ personId: id, value: 1 })) } });
  await ok(h.lea, { type: 'repayment.create', groupId, repaymentId: uuid(), fields: { from: paul, to: me, amount: 1000, date: '2026-12-13' } });
  Object.assign(h, { groupId, me, paul, hugoPerson: hugo, base: `/api/expense-groups/${groupId}/shares` });
  return h;
}
async function createLink(h, body = {}) {
  const res = await h.lea.request('POST', h.base, body);
  assert.equal(res.status, 201, res.text);
  return { share: res.body.share, token: res.body.share.url.split('/p/')[1] };
}

test('lien public d\'un groupe : page en lecture seule, soldes, virements et dépenses, champ par champ', async (t) => {
  const h = await setup(t);
  const { share, token } = await createLink(h, { name: 'Pour Paul' });
  assert.ok(share.expiresAt, '24 heures par défaut');
  // Le propriétaire voit le badge ; Hugo (Peut modifier) ne voit ni le badge ni les liens
  const mine = (await h.lea.get('/api/sync')).body.expenseGroups.find((g) => g.id === h.groupId);
  assert.deepEqual(mine.publicLink, { count: 1, expiresAt: share.expiresAt, until: share.expiresAt });
  const his = (await h.hugo.get('/api/sync')).body.expenseGroups.find((g) => g.id === h.groupId);
  assert.equal('publicLink' in his, false);
  assert.equal((await h.hugo.get(h.base)).status, 404);
  assert.equal((await h.hugo.request('POST', h.base, {})).status, 404);
  const v = visitor(h);
  const page = await v.request('GET', `/p/${token}`);
  assert.equal(page.status, 200);
  assert.match(page.text, /data-kind="expense"/);
  assert.match(page.text, /<title>Listo · Dépenses partagées<\/title>/);
  assert.ok(!page.text.includes('Annecy'), 'la page ne contient rien du groupe');
  const en = await v.request('GET', `/p/${token}`, undefined, { 'accept-language': 'en-US' });
  assert.match(en.text, /<title>Listo · Shared expenses<\/title>/);
  const data = (await v.get(`/api/public/${token}`)).body;
  assert.deepEqual(Object.keys(data).sort(), ['expiresAt', 'group']);
  assert.deepEqual(Object.keys(data.group).sort(), ['balances', 'currency', 'expenses', 'name', 'people', 'repayments', 'transfers']);
  assert.deepEqual(data.group.people, [{ ref: 1, name: 'Léa', account: true }, { ref: 2, name: 'Paul', account: false }, { ref: 3, name: 'Hugo', account: true }]);
  assert.deepEqual(data.group.balances, [{ person: 1, amount: 5000 }, { person: 2, amount: -2000 }, { person: 3, amount: -3000 }]);
  assert.deepEqual(data.group.transfers, [{ from: 3, to: 1, amount: 3000 }, { from: 2, to: 1, amount: 2000 }]);
  assert.deepEqual(data.group.expenses, [{ title: 'Resto du lac', date: '2026-12-12', total: 9000, paid: [{ person: 1, amount: 9000 }], shares: [{ person: 1, amount: 3000 }, { person: 2, amount: 3000 }, { person: 3, amount: 3000 }] }]);
  assert.deepEqual(data.group.repayments, [{ from: 2, to: 1, amount: 1000, date: '2026-12-13' }]);
  const text = JSON.stringify(data);
  for (const secret of [h.groupId, h.me, h.paul, h.hugoPerson, '"id"', 'owner', 'members', 'lea.login', 'createdBy', 'Pour Paul', 'access']) assert.ok(!text.includes(secret), secret);
  // Ni photo, ni souhait, ni écriture
  assert.equal((await v.get(`/api/public/${token}/photos/${uuid()}`)).status, 404);
  assert.equal((await v.post(`/api/public/${token}/souhaits/${uuid()}`, { firstName: 'Ana' })).status, 404);
  assert.equal((await v.request('PUT', `/api/public/${token}`, { title: 'x' })).status, 404);
  // Une ouverture comptée (une par navigateur et par heure)
  await v.get(`/api/public/${token}`);
  assert.equal((await h.lea.get(h.base)).body.shares[0].opens, 1);
  // Le jeton n'est jamais écrit en clair : ni en base, ni dans le journal
  const tables = h.app.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").pluck().all();
  for (const table of tables) assert.ok(!JSON.stringify(h.app.db.prepare(`SELECT * FROM ${table}`).all()).includes(token), table);
  const journal = h.app.logs.join('\n');
  assert.ok(!journal.includes(token));
  assert.match(journal, new RegExp(`expense_link_created user="lea\\.login" group="${h.groupId}" share=1 ip="[^"]+" duration="24 h" password_protected=false`));
  assert.ok(!/Annecy|Resto|Paul/.test(journal), 'jamais un nom ni un titre');
});

test('lien public d\'un groupe : corbeille, expiration, arrêt, propriétaire sans les dépenses : la même page ; mot de passe', async (t) => {
  const h = await setup(t);
  const { share, token } = await createLink(h, { durationHours: 2 });
  const v = visitor(h);
  const unknown = await v.request('GET', `/p/${'A'.repeat(43)}`);
  const same = async () => {
    const res = await visitor(h, '198.51.100.9').request('GET', `/p/${token}`);
    assert.equal(res.status, 404);
    assert.equal(res.text, unknown.text, 'même page, au caractère près');
    assert.equal((await visitor(h, '198.51.100.10').get(`/api/public/${token}`)).status, 404);
  };
  // Corbeille, puis restauration
  await ok(h.lea, { type: 'expenseGroup.delete', groupId: h.groupId });
  await same();
  await ok(h.lea, { type: 'expenseGroup.restore', groupId: h.groupId });
  assert.equal((await v.get(`/api/public/${token}`)).status, 200);
  // L'Admin retire les dépenses à Léa : plus de lien (arrêté)
  assert.equal((await h.admin.request('PATCH', `/api/admin/users/${h.ids.lea}`, { allowed: { expenses: false } })).status, 200);
  await same();
  assert.match(h.app.logs.join('\n'), /expense_link_stopped admin="g\.admin" user="lea\.login" ip="[^"]+" count=1 reason="expenses no longer allowed by the admin"/);
  assert.equal((await h.admin.request('PATCH', `/api/admin/users/${h.ids.lea}`, { allowed: { expenses: true } })).status, 200);
  await same();
  // Nouveau lien, expiré par l'horloge du serveur
  const second = await createLink(h, { durationHours: 2 });
  assert.equal((await v.get(`/api/public/${second.token}`)).status, 200);
  h.app.clock.now += 2 * HOUR + 1;
  assert.equal((await visitor(h, '198.51.100.20').get(`/api/public/${second.token}`)).status, 404);
  // Protégé : mot de passe montré une seule fois, 5 essais
  const third = await createLink(h, { protect: true, durationHours: null });
  assert.match(third.share.password, /^.{16}$/);
  const w = visitor(h, '192.0.2.44');
  assert.equal((await w.get(`/api/public/${third.token}`)).status, 401);
  assert.equal((await w.post(`/api/public/${third.token}/acces`, { password: 'faux' })).status, 401);
  const right = visitor(h, '192.0.2.45');
  assert.equal((await right.post(`/api/public/${third.token}/acces`, { password: third.share.password })).status, 200);
  assert.equal((await right.get(`/api/public/${third.token}`)).status, 200);
  const journal = h.app.logs.join('\n');
  assert.match(journal, /expense_link_password_refused share=3/);
  assert.match(journal, /expense_link_opened share=3/);
  assert.ok(!journal.includes(third.share.password));
  // Arrêter : le cookie ouvert ne sert plus
  assert.equal((await h.lea.del(`${h.base}/${third.share.id}`)).status, 200);
  assert.equal((await right.get(`/api/public/${third.token}`)).status, 404);
  assert.notEqual(share.id, third.share.id);
});

test('lien public d\'un groupe : un invité n\'en crée pas ; un compte désactivé arrête ses liens', async (t) => {
  const h = await setup(t);
  const { token } = await createLink(h);
  const res = await h.admin.request('PATCH', `/api/admin/users/${h.ids.lea}`, { active: false });
  assert.equal(res.status, 200, res.text);
  assert.equal((await visitor(h).get(`/api/public/${token}`)).status, 404);
  assert.match(h.app.logs.join('\n'), /expense_link_stopped .*reason="account disabled"/);
  // Un invité (dépenses ouvertes par l'Admin) : 403 sur son propre groupe
  const guest = await h.admin.post('/api/admin/users', { username: 'max.login', displayName: 'Max', role: 'guest', password: pass('max'), allowed: { expenses: true } });
  assert.equal(guest.status, 201, guest.text);
  h.app.db.prepare('UPDATE users SET must_change_password = 0 WHERE id = ?').run(guest.body.user.id);
  const max = h.app.client();
  await login(max, 'max.login', pass('max'));
  await ok(max, { type: 'account.features', expenses: true });
  const groupId = uuid();
  await ok(max, { type: 'expenseGroup.create', groupId, personId: uuid(), name: 'Max' });
  assert.equal((await max.request('POST', `/api/expense-groups/${groupId}/shares`, {})).status, 403);
});
