// Rappels propres à chacun (14 décembre 2026, design/rappels-perso,
// migration 69) : chaque personne qui reçoit les rappels d'une tâche, d'une
// carte ou d'un rendez-vous peut les remplacer pour elle seule (« Comme
// tout le monde », « Mes propres rappels », « Aucun rappel pour moi »).
//
// Vérifié ici : l'opération « reminders.own » (droits, refus sans rien
// écrire), la synchronisation (mes seuls choix, jamais ceux des autres),
// la remise (chacun ses moments, une seule fois ; « Aucun » : rien ; les
// autres gardent les rappels communs ; jamais un moment antérieur au
// choix), le ménage de nuit et l'effacement avec la chose.

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { fakePushService } from './push-helpers.js';

process.env.TZ = 'Europe/Paris';

const uuid = () => crypto.randomUUID();
const at = (day, time, month = 10) => {
  const [hh, mm] = time.split(':').map(Number);
  return new Date(2026, month - 1, day, hh, mm).getTime();
};

// Un foyer : Gabriel (Admin), Léa et Tom (Utilisateurs)
async function household(t) {
  const push = fakePushService();
  const app = await startTestApp(t, { config: { push: true }, pushRequest: push });
  push.clock = app.clock;
  const people = { gabriel: { client: await setupAdmin(app), id: 1 } };
  for (const [username, name] of [['lea', 'Léa'], ['tom', 'Tom']]) {
    const id = await addUser(app.db, { username, password: `MotDePasse-${username}` });
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, username, `MotDePasse-${username}`);
    people[username] = { client, id };
  }
  app.db.prepare('UPDATE users SET projects_enabled = 1').run();
  const one = async (who, op) => {
    const res = await people[who].client.post('/api/ops', { ops: [{ id: uuid(), ...op }] });
    assert.equal(res.status, 200, res.text);
    return res.body.results[0];
  };
  const ok = async (who, op) => {
    const res = await one(who, op);
    assert.equal(res.status, 200, JSON.stringify(res));
    return res;
  };
  const own = (who, targetType, targetId, reminders) => one(who, { type: 'reminders.own', targetType, targetId, reminders });
  const count = (who, targetId) => app.db.prepare("SELECT COUNT(*) FROM inbox WHERE user_id = ? AND category = 'due' AND target_id = ? AND text_key IN ('reminder', 'card.reminder', 'appointment.reminder')")
    .pluck().get(people[who].id, targetId);
  const all = (targetId) => ['gabriel', 'lea', 'tom'].map((who) => count(who, targetId));
  const run = async (ms) => {
    app.clock.now = ms;
    await app.ctx.notify.runReminders();
    await app.ctx.push.idle();
  };
  const share = async (path, access = {}) => {
    const ids = [people.lea.id, people.tom.id];
    const res = await people.gabriel.client.request('PUT', path, { userIds: ids, access: { [people.lea.id]: access.lea ?? 'modification', [people.tom.id]: access.tom ?? 'lecture' } });
    assert.equal(res.status, 200, res.text);
  };
  const sync = async (who) => (await people[who].client.get('/api/sync')).body;
  return { app, people, one, ok, own, count, all, run, share, sync };
}

async function tasksList(h, options = {}) {
  const listId = uuid();
  await h.ok('gabriel', { type: 'list.create', listId, name: 'Maison', listType: 'tasks', dueEnabled: true, ...options });
  await h.share(`/api/lists/${listId}/members`);
  const task = async (fields) => {
    const itemId = uuid();
    await h.ok('gabriel', { type: 'item.create', listId, itemId, name: 'Poubelles', ...fields });
    return itemId;
  };
  return { listId, task };
}

test('migration 69 : table own_reminders contrôlée par la base, effacée avec la chose et avec le compte', async (t) => {
  const h = await household(t);
  const { task } = await tasksList(h);
  const item = await task({ dueDate: '2026-10-18', dueTime: '18:00' });
  const insert = h.app.db.prepare("INSERT INTO own_reminders (target_type, target_id, user_id, reminders, set_at) VALUES (?, ?, ?, ?, 'x')");
  for (const [type, value] of [['liste', 'b0'], ['item', 'x60'], ['item', 'b'], ['item', 'b0,b15,b30,b45,b60,b75,b90']]) {
    assert.throws(() => insert.run(type, item, h.people.lea.id, value), /CHECK/, `${type} ${value}`);
  }
  insert.run('item', item, h.people.lea.id, '');
  insert.run('item', item, h.people.tom.id, 'b60');
  h.app.db.prepare('DELETE FROM users WHERE id = ?').run(h.people.tom.id);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM own_reminders').pluck().get(), 1, 'effacé avec le compte');
  h.app.db.prepare('DELETE FROM items WHERE id = ?').run(item);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM own_reminders').pluck().get(), 0, 'effacé avec la tâche');
});

test('tâches : chacun ses rappels, une seule fois ; « Aucun » : rien ; les autres gardent les rappels communs ; revenir à « Comme tout le monde »', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const { task } = await tasksList(h);
  const a = await task({ dueDate: '2026-10-18', dueTime: '18:00', reminders: ['b60'] });
  // Léa : la veille à 18:00 et à l'heure ; Tom (« Lecture seule ») : aucun
  const res = await h.own('lea', 'item', a, ['b0', 'd1@18:00']);
  assert.equal(res.status, 200, JSON.stringify(res));
  assert.deepEqual(res.ownReminders, ['d1@18:00', 'b0'], 'du plus tôt au plus tard');
  assert.equal((await h.own('tom', 'item', a, [])).status, 200, 'lecture seule comprise');
  await h.run(at(17, '18:00'));
  assert.deepEqual(h.all(a), [0, 1, 0], 'la veille : Léa seule');
  await h.run(at(18, '17:00'));
  assert.deepEqual(h.all(a), [1, 1, 0], '1 h avant : Gabriel seul (rappels communs)');
  await h.run(at(18, '18:00'));
  assert.deepEqual(h.all(a), [1, 2, 0], 'à l\'heure : Léa');
  await h.run(at(18, '18:05'));
  assert.deepEqual(h.all(a), [1, 2, 0], 'une seule fois ; Tom : jamais rien');
  // Les rappels communs ne changent pas
  assert.equal(h.app.db.prepare('SELECT reminders FROM items WHERE id = ?').pluck().get(a), 'b60');

  // Revenir à « Comme tout le monde » : de nouveau les rappels communs
  h.app.clock.now = at(19, '09:00');
  const b = await task({ dueDate: '2026-10-20', dueTime: '18:00', reminders: ['b60'] });
  await h.own('tom', 'item', b, []);
  assert.equal((await h.own('tom', 'item', b, null)).ownReminders, null);
  assert.equal(h.app.db.prepare("SELECT COUNT(*) FROM own_reminders WHERE target_id = ?").pluck().get(b), 0);
  await h.run(at(20, '17:00'));
  assert.deepEqual(h.all(b), [1, 1, 1]);

  // Sans rappels communs : mes propres rappels partent quand même, à moi seul
  const c = await task({ dueDate: '2026-10-21', dueTime: '09:00' });
  await h.own('tom', 'item', c, ['b15']);
  await h.run(at(21, '08:45'));
  assert.deepEqual(h.all(c), [0, 0, 1]);
});

test('tâches : jamais un moment antérieur au choix ; un moment déjà remis ne repart pas ; tâche qui se répète : la fois suivante avec mes rappels', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const { task } = await tasksList(h);
  const a = await task({ dueDate: '2026-10-18', dueTime: '18:00', reminders: ['b1440'] });
  await h.run(at(17, '18:00'));
  assert.deepEqual(h.all(a), [1, 1, 1]);
  // Léa choisit ensuite « la veille à 18:00 » (même moment, déjà remis) et
  // « 1 h avant », à 17:30 le jour même : un moment de 17:00 serait passé
  h.app.clock.now = at(18, '16:30');
  await h.own('lea', 'item', a, ['d1@18:00', 'b60']);
  await h.run(at(18, '17:00'));
  assert.deepEqual(h.all(a), [1, 2, 1], '1 h avant : Léa');
  h.app.clock.now = at(18, '17:30');
  await h.own('tom', 'item', a, ['b60', 'b0']);
  await h.run(at(18, '17:31'));
  assert.deepEqual(h.all(a), [1, 2, 1], '17:00 était passé quand Tom a choisi');
  await h.run(at(18, '18:00'));
  assert.deepEqual(h.all(a), [1, 2, 2], 'à l\'heure : Tom');

  // Tâche de chaque semaine : cochée, la fois suivante garde mes rappels
  h.app.clock.now = at(19, '09:00');
  const w = await task({ dueDate: '2026-10-21', dueTime: '18:00', repeat: 'week:3', reminders: ['b1440'] });
  await h.own('lea', 'item', w, ['b0']);
  await h.run(at(20, '18:00'));
  await h.run(at(21, '18:00'));
  assert.deepEqual(h.all(w), [1, 1, 1], 'Gabriel et Tom la veille, Léa à l\'heure');
  h.app.clock.now = at(21, '19:00');
  await h.ok('gabriel', { type: 'item.check', itemId: w, checked: true });
  assert.equal(h.app.db.prepare('SELECT due_date FROM items WHERE id = ?').pluck().get(w), '2026-10-28');
  await h.run(at(27, '18:00'));
  await h.run(at(28, '18:00'));
  assert.deepEqual(h.all(w), [2, 2, 2]);
});

test('tâches : attribuée = seules les personnes choisies peuvent faire un choix ; refus sans rien écrire', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const { task } = await tasksList(h, { assignEnabled: true });
  const a = await task({ dueDate: '2026-10-18', dueTime: '18:00', reminders: ['b0'], assignMode: 'one', assignedTo: h.people.lea.id });
  const refused = await h.own('tom', 'item', a, ['b60']);
  assert.deepEqual([refused.status, refused.code], [403, 'ops.rappelsPasPourVous']);
  assert.equal((await h.own('lea', 'item', a, ['b60'])).status, 200);
  await h.run(at(18, '17:00'));
  await h.run(at(18, '18:00'));
  assert.deepEqual(h.all(a), [0, 1, 0], 'Léa seule, avec ses rappels');
  // Sans échéance, autre type de liste, archivée, non-membre, règles invalides
  const none = await task({});
  for (const [who, type, id, reminders, status, code] of [
    ['lea', 'item', none, ['b60'], 400, 'ops.rappelsPersoSansEcheance'],
    ['lea', 'item', a, ['b60', 'b60'], 400, 'ops.rappelsIdentiques'],
    ['lea', 'item', a, ['b0', 'b15', 'b30'], 400, 'ops.rappelInvalide'],
    ['lea', 'item', a, undefined, 400, 'ops.rappelsPersoInvalides'],
    ['lea', 'liste', a, [], 400, 'ops.rappelsPersoInvalides'],
    ['lea', 'item', uuid(), [], 404, undefined],
  ]) {
    const res = await h.own(who, type, id, reminders);
    assert.equal(res.status, status, JSON.stringify([type, reminders, res]));
    if (code) assert.equal(res.code, code);
  }
  const dated = await task({ dueDate: '2026-10-25' });
  const res = await h.own('lea', 'item', dated, ['b60']);
  assert.deepEqual([res.status, res.code], [400, 'ops.rappelSansHeure'], 'sans heure : pas de « avant »');
  assert.equal((await h.own('lea', 'item', dated, ['d1@18:00'])).status, 200, 'sans heure : la veille à 18:00');
  // L'Admin non membre d'une liste de Léa : le même 404 qu'une tâche inconnue
  const leaList = uuid();
  await h.ok('lea', { type: 'list.create', listId: leaList, name: 'À moi', listType: 'tasks', dueEnabled: true });
  const mine = uuid();
  await h.ok('lea', { type: 'item.create', listId: leaList, itemId: mine, name: 'Dentiste', dueDate: '2026-10-25' });
  const admin = await h.own('gabriel', 'item', mine, []);
  const unknown = await h.own('gabriel', 'item', uuid(), []);
  assert.deepEqual([admin.status, admin.error], [unknown.status, unknown.error]);
  // Liste archivée : refusé
  await h.ok('lea', { type: 'list.archive', listId: leaList, archived: true });
  const archived = await h.own('lea', 'item', mine, []);
  assert.deepEqual([archived.status, archived.code], [403, 'ops.listeArchivee']);
  // Rien d'écrit par ces refus : le seul choix est celui de Léa sur « dated » et « a »
  assert.deepEqual(h.app.db.prepare('SELECT target_id, user_id FROM own_reminders ORDER BY target_id').all().map((r) => r.user_id), [h.people.lea.id, h.people.lea.id]);
});

test('synchronisation : mes seuls choix ; jamais ceux des autres, ni sur le lien public', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const { listId, task } = await tasksList(h);
  const a = await task({ dueDate: '2026-10-18', dueTime: '18:00', reminders: ['b60'] });
  const before = { gabriel: await h.sync('gabriel'), tom: await h.sync('tom') };
  await h.own('lea', 'item', a, ['d2@07:45']);
  assert.deepEqual((await h.sync('lea')).ownReminders, { item: { [a]: ['d2@07:45'] }, card: {}, appointment: {} });
  for (const who of ['gabriel', 'tom']) {
    const after = await h.sync(who);
    assert.deepEqual(after.ownReminders, { item: {}, card: {}, appointment: {} }, who);
    assert.doesNotMatch(JSON.stringify(after), /d2@07:45|07:45/, who);
    assert.deepEqual(after.items.find((i) => i.id === a), before[who].items.find((i) => i.id === a), `${who} : la tâche est identique`);
  }
  const share = await h.people.gabriel.client.request('POST', `/api/lists/${listId}/shares`, {});
  const token = share.body.share.url.split('/p/')[1];
  const page = (await h.app.client().get(`/api/public/${token}`)).body;
  assert.doesNotMatch(JSON.stringify(page), /d2@|07:45|own/i);
});

test('cartes : chacun ses rappels ; attribuée = les personnes attribuées ; option « Échéances » désactivée : refus', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const projectId = uuid();
  await h.ok('gabriel', { type: 'project.create', projectId, name: 'Maison' });
  await h.share(`/api/projects/${projectId}/members`);
  const columnId = h.app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(projectId);
  const card = async (due) => {
    const cardId = uuid();
    await h.ok('gabriel', { type: 'card.create', projectId, cardId, columnId, title: 'Carte' });
    if (due) await h.ok('gabriel', { type: 'card.update', cardId, due });
    return cardId;
  };
  const k = await card({ date: '2026-10-18', time: '18:00', reminders: ['b0'] });
  assert.equal((await h.own('lea', 'card', k, ['b60'])).status, 200);
  assert.equal((await h.own('tom', 'card', k, [])).status, 200, 'lecture seule comprise');
  await h.run(at(18, '17:00'));
  await h.run(at(18, '18:00'));
  assert.deepEqual(h.all(k), [1, 1, 0]);
  await h.run(at(18, '18:05'));
  assert.deepEqual(h.all(k), [1, 1, 0], 'une fois chacun');
  assert.deepEqual((await h.sync('lea')).ownReminders.card, { [k]: ['b60'] });
  assert.deepEqual((await h.sync('gabriel')).ownReminders.card, {});
  // Attribuée à Léa : Tom refusé
  const k2 = await card({ date: '2026-10-19', time: '18:00', reminders: ['b0'] });
  await h.ok('gabriel', { type: 'card.assign', cardId: k2, userIds: [h.people.lea.id] });
  const refused = await h.own('tom', 'card', k2, []);
  assert.deepEqual([refused.status, refused.code], [403, 'ops.rappelsPasPourVous']);
  // Sans échéance
  const k3 = await card(null);
  assert.equal((await h.own('lea', 'card', k3, [])).code, 'ops.rappelsPersoSansEcheance');
  // Option « Échéances » désactivée
  await h.ok('gabriel', { type: 'project.update', projectId, deadlinesEnabled: false });
  assert.equal((await h.own('lea', 'card', k, null)).status, 400);
  assert.equal(h.app.db.prepare("SELECT COUNT(*) FROM own_reminders WHERE target_type = 'card'").pluck().get(), 2, 'rien d\'effacé');
});

test('rendez-vous : chacun ses rappels pour chaque fois ; « Aucun » ; non-membre et Admin : 404', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const judo = uuid();
  await h.ok('gabriel', { type: 'appointment.create', appointmentId: judo, fields: { title: 'Judo', date: '2026-10-19', allDay: false, start: '18:30', end: '19:30', repeat: 'week', reminders: ['b30'] } });
  await h.share(`/api/appointments/${judo}/members`);
  assert.equal((await h.own('lea', 'appointment', judo, ['d1@18:00'])).status, 200);
  assert.equal((await h.own('tom', 'appointment', judo, [])).status, 200);
  await h.run(at(18, '18:00'));
  assert.deepEqual(h.all(judo), [0, 1, 0], 'la veille : Léa');
  await h.run(at(19, '18:00'));
  assert.deepEqual(h.all(judo), [1, 1, 0], '30 min avant : Gabriel');
  await h.run(at(25, '18:00'));
  await h.run(at(26, '18:00'));
  assert.deepEqual(h.all(judo), [2, 2, 0], 'la fois suivante aussi');
  // « Toute la journée » : jamais « avant le début »
  const fete = uuid();
  await h.ok('gabriel', { type: 'appointment.create', appointmentId: fete, fields: { title: 'Fête', date: '2026-10-30', allDay: true } });
  await h.share(`/api/appointments/${fete}/members`);
  assert.equal((await h.own('lea', 'appointment', fete, ['b60'])).code, 'ops.rappelSansHeure');
  assert.equal((await h.own('lea', 'appointment', fete, ['d0@08:00'])).status, 200);
  await h.run(at(30, '08:00'));
  assert.deepEqual(h.all(fete), [0, 1, 0]);
  // Rendez-vous de Léa, pas partagé : Gabriel (Admin) = le même 404 qu'un inconnu
  const rdv = uuid();
  await h.ok('lea', { type: 'appointment.create', appointmentId: rdv, fields: { title: 'Dentiste', date: '2026-10-31', allDay: false, start: '14:30', end: '15:00' } });
  const admin = await h.own('gabriel', 'appointment', rdv, []);
  const unknown = await h.own('gabriel', 'appointment', uuid(), []);
  assert.equal(admin.status, 404);
  assert.deepEqual([admin.status, admin.error], [unknown.status, unknown.error]);
});

test('ménage : le choix d\'une personne qui ne reçoit plus ces rappels est effacé ; les autres sont gardés', async (t) => {
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const { listId, task } = await tasksList(h, { assignEnabled: true });
  const a = await task({ dueDate: '2026-10-18', dueTime: '18:00' });
  const b = await task({ dueDate: '2026-10-18', dueTime: '18:00' });
  await h.own('lea', 'item', a, []);
  await h.own('tom', 'item', a, []);
  await h.own('tom', 'item', b, ['b15']);
  // Tom quitte la liste ; la tâche b est attribuée à Léa
  assert.equal((await h.people.tom.client.post(`/api/lists/${listId}/leave`, {})).status, 200);
  await h.ok('gabriel', { type: 'item.update', itemId: b, assignMode: 'one', assignedTo: h.people.lea.id });
  assert.equal(h.app.ctx.lists.purgeOwnReminders(), 2);
  assert.deepEqual(h.app.db.prepare('SELECT target_id, user_id FROM own_reminders').all(), [{ target_id: a, user_id: h.people.lea.id }]);
});

test('fichier .ics et export : chacun ses rappels à lui ; l\'import n\'en reprend rien', async (t) => {
  const { planExport } = await import('../server/export.js');
  const h = await household(t);
  h.app.clock.now = at(16, '14:00');
  const judo = uuid();
  await h.ok('gabriel', { type: 'appointment.create', appointmentId: judo, fields: { title: 'Judo', date: '2026-10-19', allDay: false, start: '18:30', end: '19:30', reminders: ['b30'] } });
  await h.share(`/api/appointments/${judo}/members`);
  assert.equal((await h.own('lea', 'appointment', judo, ['b120'])).status, 200);
  assert.equal((await h.own('tom', 'appointment', judo, [])).status, 200);
  const ics = async (who) => {
    const res = await h.people[who].client.get(`/api/appointments/${judo}/calendar.ics`);
    assert.equal(res.status, 200);
    return res.text;
  };
  const gabriel = await ics('gabriel');
  assert.match(gabriel, /TRIGGER:-PT30M/);
  const lea = await ics('lea');
  assert.match(lea, /TRIGGER:-PT120M/);
  assert.ok(!lea.includes('TRIGGER:-PT30M'), 'Léa : ses rappels, pas les communs');
  assert.ok(!(await ics('tom')).includes('VALARM'), 'Tom : aucun rappel');
  // Export : myReminders seulement pour qui a fait un choix, jamais ceux des autres
  const jsonOf = (who) => {
    const user = h.app.db.prepare('SELECT * FROM users WHERE id = ?').get(h.people[who].id);
    const file = planExport(h.app.ctx, user).find((f) => f.name === 'listo.json');
    return JSON.parse(file.text);
  };
  const find = (json) => JSON.stringify(json).match(/"myReminders":\[[^\]]*\]/g) ?? [];
  assert.deepEqual(find(jsonOf('gabriel')), []);
  assert.deepEqual(find(jsonOf('lea')), ['"myReminders":["b120"]']);
  assert.deepEqual(find(jsonOf('tom')), ['"myReminders":[]']);
  // L'import ne lit jamais myReminders
  const { readFileSync } = await import('node:fs');
  assert.ok(!readFileSync(new URL('../server/data-import.js', import.meta.url), 'utf8').includes('myReminders'));
});
