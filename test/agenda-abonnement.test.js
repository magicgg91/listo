// L'Agenda en abonnement (migration 76, server/agenda-feed.js, carte
// « Agenda en abonnement (adresse webcal secrète) », lancée le 21 décembre
// 2026) : une adresse secrète par compte, relue par le calendrier ; le
// jeton jamais en clair (base, journal) ; tout revérifié à chaque lecture ;
// le contenu de l'écran « Agenda », pas plus ; désactivé tant que l'Admin
// ne l'active pas (Administration › Agenda : jamais de variable
// d'environnement, décision du propriétaire du même jour).
//
// L'horloge des tests est le vendredi 16 octobre 2026.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import fr from '../public/js/i18n/fr/agenda.js';
import en from '../public/js/i18n/en/agenda.js';

const uuid = () => crypto.randomUUID();
const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

async function household(t, { enabled = true } = {}) {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app);
  if (enabled) assert.equal((await admin.request('PUT', '/api/admin/agenda', { feedsEnabled: true })).status, 200);
  const people = {};
  for (const [key, name] of [['lea', 'Léa'], ['hugo', 'Hugo'], ['zoe', 'Zoé']]) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}` });
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id };
  }
  app.db.prepare('UPDATE users SET projects_enabled = 1').run();
  const one = async (who, op) => {
    const res = await people[who].client.post('/api/ops', { ops: [{ id: uuid(), ...op }] });
    assert.equal(res.status, 200, res.text);
    return res.body.results[0];
  };
  const visitor = app.client();
  const feedOf = async (who) => (await people[who].client.post('/api/agenda/abonnement')).body.feed;
  // (lignes pliées à 75 octets recollées : la règle du format)
  const fetchFeed = async (url) => {
    const res = await visitor.get(new URL(url).pathname);
    return Object.assign(res, { ics: (res.text ?? '').replace(/\r\n /g, '') });
  };
  return { app, admin, people, one, visitor, feedOf, fetchFeed };
}

// L'Agenda de Léa : un rendez-vous partagé avec Hugo, une série, une tâche
// à heure précise, une tâche cochée, une tâche d'une liste sans « Échéance »,
// une carte d'un projet montré dans l'Agenda, une carte faite, une carte
// d'un projet qui n'y est pas
async function leaAgenda(h) {
  const ids = { judo: uuid(), piscine: uuid(), list: uuid(), courses: uuid(), project: uuid(), hidden: uuid(), card: uuid(), done: uuid(), other: uuid() };
  const ok = async (who, op) => assert.equal((await h.one(who, op)).status, 200, `${op.type} ${JSON.stringify(op).slice(0, 80)}`);
  await ok('lea', { type: 'appointment.create', appointmentId: ids.judo, fields: { title: 'Judo de Hugo', date: '2026-10-19', allDay: false, start: '18:30', end: '19:30', place: 'Gymnase', note: 'Kimono', repeat: 'week', remindBefore: 60 } });
  await ok('lea', { type: 'appointment.create', appointmentId: ids.piscine, fields: { title: 'Piscine', date: '2026-10-21', allDay: true } });
  await ok('lea', { type: 'list.create', listId: ids.list, name: 'Maison', listType: 'tasks', dueEnabled: true });
  await ok('lea', { type: 'item.create', listId: ids.list, itemId: uuid(), name: 'Payer la cantine', dueDate: '2026-10-20' });
  await ok('lea', { type: 'item.create', listId: ids.list, itemId: uuid(), name: 'Dentiste', dueDate: '2026-10-22', dueTime: '09:00' });
  const checked = uuid();
  await ok('lea', { type: 'item.create', listId: ids.list, itemId: checked, name: 'Déjà faite', dueDate: '2026-10-18' });
  await ok('lea', { type: 'item.check', listId: ids.list, itemId: checked, checked: true });
  await ok('lea', { type: 'list.create', listId: ids.courses, name: 'Courses', listType: 'shopping' });
  await ok('lea', { type: 'item.create', listId: ids.courses, itemId: uuid(), name: 'Lait' });
  await ok('lea', { type: 'project.create', projectId: ids.project, name: 'Rénovation' });
  await ok('lea', { type: 'project.create', projectId: ids.hidden, name: 'Secret' });
  const col = (projectId) => h.app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(projectId);
  await ok('lea', { type: 'card.create', projectId: ids.project, cardId: ids.card, columnId: col(ids.project), title: 'Peinture du salon' });
  await ok('lea', { type: 'card.update', cardId: ids.card, due: { date: '2026-10-23', time: '14:00' } });
  await ok('lea', { type: 'card.create', projectId: ids.project, cardId: ids.done, columnId: col(ids.project), title: 'Carte faite' });
  await ok('lea', { type: 'card.update', cardId: ids.done, due: { date: '2026-10-24' } });
  await ok('lea', { type: 'card.done', cardId: ids.done, done: true });
  await ok('lea', { type: 'card.create', projectId: ids.hidden, cardId: ids.other, columnId: col(ids.hidden), title: 'Carte cachée' });
  await ok('lea', { type: 'card.update', cardId: ids.other, due: { date: '2026-10-24' } });
  await ok('lea', { type: 'project.state', projectId: ids.project, inDeadlines: true });
  return ids;
}

test('Administration › Agenda : désactivé au départ ; l\'Admin seul l\'active ; désactivé, adresse et réglage répondent 404 ; les adresses remarchent après réactivation', async (t) => {
  const h = await household(t, { enabled: false });
  const flag = async (who) => (await h.people[who].client.get('/api/me')).body.user.agendaFeed;
  assert.deepEqual((await h.admin.get('/api/admin/agenda')).body, { feedsEnabled: false });
  assert.equal(await flag('lea'), false);
  assert.equal((await h.people.lea.client.get('/api/agenda/abonnement')).status, 404);
  assert.equal((await h.people.lea.client.post('/api/agenda/abonnement')).status, 404);
  assert.equal((await h.visitor.get(`/agenda/${'a'.repeat(43)}.ics`)).status, 404);
  // Seul l'Admin touche à l'interrupteur ; une valeur qui n'est pas vrai/faux est refusée
  assert.equal((await h.people.lea.client.request('PUT', '/api/admin/agenda', { feedsEnabled: true })).status, 403);
  assert.equal((await h.visitor.request('PUT', '/api/admin/agenda', { feedsEnabled: true })).status, 401);
  assert.equal((await h.admin.request('PUT', '/api/admin/agenda', { feedsEnabled: 'on' })).status, 400);
  assert.equal((await h.admin.get('/api/admin/agenda')).body.feedsEnabled, false);
  // Activé : tout de suite, pour tous ; gardé en base (survit à un redémarrage)
  assert.deepEqual((await h.admin.request('PUT', '/api/admin/agenda', { feedsEnabled: true })).body, { feedsEnabled: true });
  assert.equal(await flag('lea'), true);
  assert.equal(h.app.db.prepare('SELECT feeds_enabled FROM agenda_settings WHERE id = 1').pluck().get(), 1);
  assert.ok(h.app.logs.some((line) => line.includes('admin_agenda_feeds_changed') && line.includes('yes')));
  const feed = await h.feedOf('lea');
  assert.equal((await h.fetchFeed(feed.url)).status, 200);
  // Désactivé : l'adresse et le réglage répondent 404, l'adresse reste en base
  assert.equal((await h.admin.request('PUT', '/api/admin/agenda', { feedsEnabled: false })).status, 200);
  assert.ok(h.app.logs.some((line) => line.includes('admin_agenda_feeds_changed') && line.includes('no')));
  assert.equal((await h.fetchFeed(feed.url)).status, 404);
  assert.equal((await h.people.lea.client.get('/api/agenda/abonnement')).status, 404);
  assert.equal(await flag('lea'), false);
  // Réactivé : la même adresse remarche
  assert.equal((await h.admin.request('PUT', '/api/admin/agenda', { feedsEnabled: true })).status, 200);
  assert.equal((await h.fetchFeed(feed.url)).status, 200);
  // Plus de variable d'environnement
  assert.doesNotMatch(read('server/config.js'), /LISTO_ICAL/);
});

test('une adresse par compte : créée, réaffichée à son propriétaire seul, nouvelle (l\'ancienne cesse de marcher), retirée ; jeton jamais en clair', async (t) => {
  const h = await household(t);
  assert.equal((await h.people.lea.client.get('/api/me')).body.user?.agendaFeed ?? (await h.people.lea.client.get('/api/me')).body.agendaFeed, true);
  assert.deepEqual((await h.people.lea.client.get('/api/agenda/abonnement')).body, { feed: null });
  const first = await h.feedOf('lea');
  assert.match(first.url, /^http:\/\/[^/]+\/agenda\/[A-Za-z0-9_-]{43}\.ics$/);
  assert.equal(first.reads, 0);
  assert.equal(first.lastReadAt, null);
  // Réaffichée telle quelle ; jamais à quelqu'un d'autre
  assert.equal((await h.people.lea.client.get('/api/agenda/abonnement')).body.feed.url, first.url);
  assert.deepEqual((await h.people.hugo.client.get('/api/agenda/abonnement')).body, { feed: null });
  // Jeton jamais en clair : ni en base, ni dans le journal
  const token = first.url.match(/\/agenda\/(.+)\.ics$/)[1];
  const row = h.app.db.prepare('SELECT * FROM agenda_feeds WHERE user_id = ?').get(h.people.lea.id);
  assert.equal(row.token_hash, crypto.createHash('sha256').update(token).digest('hex'));
  assert.ok(!JSON.stringify(row).includes(token));
  assert.ok(h.app.logs.some((line) => line.includes('agenda_feed_created')));
  assert.ok(!h.app.logs.join('\n').includes(token));
  assert.equal((await h.fetchFeed(first.url)).status, 200);
  // Nouvelle adresse : l'ancienne répond 404 aussitôt, compteurs remis à zéro
  const second = await h.feedOf('lea');
  assert.notEqual(second.url, first.url);
  assert.equal(second.reads, 0);
  assert.equal((await h.fetchFeed(first.url)).status, 404);
  assert.equal((await h.fetchFeed(second.url)).status, 200);
  const after = (await h.people.lea.client.get('/api/agenda/abonnement')).body.feed;
  assert.equal(after.reads, 1);
  assert.equal(after.lastReadAt, new Date(h.app.clock.now).toISOString());
  assert.ok(h.app.logs.some((line) => line.includes('agenda_feed_replaced')));
  // Retirée
  assert.deepEqual((await h.people.lea.client.del('/api/agenda/abonnement')).body, { feed: null });
  assert.equal((await h.fetchFeed(second.url)).status, 404);
  assert.ok(h.app.logs.some((line) => line.includes('agenda_feed_removed')));
  assert.ok(!h.app.logs.join('\n').includes(second.url.match(/\/agenda\/(.+)\.ics$/)[1]));
  // Sans session : rien
  assert.equal((await h.visitor.post('/api/agenda/abonnement')).status, 401);
});

test('le contenu : rendez-vous (série, lieu), tâches et cartes de l\'Agenda, sans ce qui est fait, sans alarme ni personne du partage', async (t) => {
  const h = await household(t);
  const ids = await leaAgenda(h);
  const res = await h.fetchFeed((await h.feedOf('lea')).url);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/calendar; charset=utf-8/);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const ics = res.ics;
  assert.ok(res.text.split('\r\n').every((line) => Buffer.byteLength(line) <= 75), 'lignes de 75 octets au plus');
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nX-WR-CALNAME:Listo\r\n/);
  assert.match(ics, /\r\nREFRESH-INTERVAL;VALUE=DURATION:PT1H\r\n/);
  // Rendez-vous : la série entière, avec son lieu et son adresse dans Listo
  assert.match(ics, new RegExp(`UID:${ids.judo}@listo\\r\\nDTSTAMP:[0-9TZ]+\\r\\nRRULE:FREQ=WEEKLY;INTERVAL=1\\r\\nDTSTART:20261019T183000\\r\\nDTEND:20261019T193000\\r\\nSUMMARY:Judo de Hugo\\r\\nLOCATION:Gymnase\\r\\nDESCRIPTION:Kimono\\r\\nURL:http://[^/]+/#/agenda/rendez-vous/${ids.judo}\\r\\n`));
  assert.match(ics, /DTSTART;VALUE=DATE:20261021\r\nDTEND;VALUE=DATE:20261022\r\nSUMMARY:Piscine/);
  // Tâches : sur la journée, ou une demi-heure à leur heure
  assert.match(ics, /DTSTART;VALUE=DATE:20261020\r\nDTEND;VALUE=DATE:20261021\r\nSUMMARY:Payer la cantine\r\nDESCRIPTION:Tâche de la liste «\u00a0Maison\u00a0»\r\nURL:http:\/\/[^/]+\/#\/listes\//);
  assert.match(ics, /DTSTART:20261022T090000\r\nDURATION:PT30M\r\nSUMMARY:Dentiste\r\n/);
  // Carte d'un projet montré dans l'Agenda, avec sa colonne
  assert.match(ics, new RegExp(`UID:carte-${ids.card}@listo\\r\\nDTSTAMP:[0-9TZ]+\\r\\nDTSTART:20261023T140000\\r\\nDURATION:PT30M\\r\\nSUMMARY:Peinture du salon\\r\\nDESCRIPTION:Carte du projet «\u00a0Rénovation\u00a0»\\\\, colonne «\u00a0[^»]+\u00a0»\\r\\nURL:http://[^/]+/#/projets/${ids.project}/cartes/${ids.card}\\r\\n`));
  // Jamais : ce qui est fait, un projet absent de l'Agenda, les courses, une alarme
  for (const absent of ['Déjà faite', 'Carte faite', 'Carte cachée', 'Lait', 'BEGIN:VALARM']) assert.ok(!ics.includes(absent), absent);
  // Jamais le nom d'une personne (partage, attribution)
  for (const name of ['Léa', 'Hugo ', 'Zoé']) assert.ok(!ics.includes(name), name);
  // Langue du compte : en anglais, les textes du calendrier aussi
  h.app.db.prepare("UPDATE users SET locale = 'en' WHERE id = ?").run(h.people.lea.id);
  const english = (await h.fetchFeed((await h.people.lea.client.get('/api/agenda/abonnement')).body.feed.url)).ics;
  assert.match(english, /DESCRIPTION:Task from the list “Maison”/);
});

test('mêmes droits que la synchronisation : un rendez-vous partagé y est, plus après le retrait du partage ; chacun son agenda', async (t) => {
  const h = await household(t);
  const ids = await leaAgenda(h);
  const share = await h.people.lea.client.request('PUT', `/api/appointments/${ids.piscine}/members`, { userIds: [h.people.hugo.id] });
  assert.equal(share.status, 200, share.text);
  const hugo = await h.feedOf('hugo');
  let ics = (await h.fetchFeed(hugo.url)).ics;
  assert.ok(ics.includes('SUMMARY:Piscine'));
  for (const absent of ['Judo de Hugo', 'Payer la cantine', 'Peinture du salon']) assert.ok(!ics.includes(absent), absent);
  const unshare = await h.people.lea.client.request('PUT', `/api/appointments/${ids.piscine}/members`, { userIds: [] });
  assert.equal(unshare.status, 200, unshare.text);
  ics = (await h.fetchFeed(hugo.url)).ics;
  assert.ok(!ics.includes('Piscine'));
  // Liste archivée : ses tâches quittent l'Agenda, donc le calendrier
  assert.equal((await h.one('lea', { type: 'list.archive', listId: ids.list, archived: true })).status, 200);
  ics = (await h.fetchFeed((await h.feedOf('lea')).url)).ics;
  assert.ok(!ics.includes('Payer la cantine'));
  assert.ok(ics.includes('Judo de Hugo'));
});

test('revérifié à chaque lecture : Agenda désactivé (personne ou Admin), compte désactivé ou effacé : 404 ; jeton mal formé : 404', async (t) => {
  const h = await household(t);
  await leaAgenda(h);
  const feed = await h.feedOf('lea');
  assert.equal((await h.fetchFeed(feed.url)).status, 200);
  // La personne désactive l'Agenda : 404, et le réglage répond 403
  assert.equal((await h.one('lea', { type: 'account.features', deadlines: false })).status, 200);
  assert.equal((await h.fetchFeed(feed.url)).status, 404);
  assert.equal((await h.people.lea.client.get('/api/agenda/abonnement')).status, 403);
  assert.equal((await h.people.lea.client.post('/api/agenda/abonnement')).status, 403);
  assert.equal((await h.one('lea', { type: 'account.features', deadlines: true })).status, 200);
  assert.equal((await h.fetchFeed(feed.url)).status, 200);
  // Compte désactivé, puis effacé
  h.app.db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(h.people.lea.id);
  assert.equal((await h.fetchFeed(feed.url)).status, 404);
  h.app.db.prepare('UPDATE users SET active = 1 WHERE id = ?').run(h.people.lea.id);
  assert.equal((await h.fetchFeed(feed.url)).status, 200);
  // Compte effacé (Hugo, sans données) : son adresse part avec lui
  const hugo = await h.feedOf('hugo');
  h.app.db.prepare('DELETE FROM users WHERE id = ?').run(h.people.hugo.id);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM agenda_feeds WHERE user_id = ?').pluck().get(h.people.hugo.id), 0, 'effacée avec le compte');
  assert.equal((await h.fetchFeed(hugo.url)).status, 404);
  // Mal formé, inconnu, sans .ics : la même réponse
  for (const path of [`/agenda/${'a'.repeat(43)}.ics`, '/agenda/court.ics', `/agenda/${'a'.repeat(43)}`, '/agenda/%2e%2e.ics']) {
    const res = await h.visitor.get(path);
    assert.equal(res.status, 404, path);
    assert.equal(res.text, 'Not found', path);
  }
});

test('limites : 120 lectures par heure et par adresse, 60 essais manqués par heure et par IP, 10 créations par heure', async (t) => {
  const h = await household(t);
  const feed = await h.feedOf('lea');
  for (let i = 0; i < 120; i += 1) assert.equal((await h.fetchFeed(feed.url)).status, 200);
  assert.equal((await h.fetchFeed(feed.url)).status, 429);
  h.app.clock.now += 60 * 60 * 1000 + 1;
  assert.equal((await h.fetchFeed(feed.url)).status, 200);
  for (let i = 0; i < 60; i += 1) assert.equal((await h.visitor.get(`/agenda/${'b'.repeat(43)}.ics`)).status, 404);
  assert.equal((await h.visitor.get(`/agenda/${'b'.repeat(43)}.ics`)).status, 429);
  assert.equal((await h.fetchFeed(feed.url)).status, 429, 'même une bonne adresse, depuis cette IP');
  for (let i = 0; i < 9; i += 1) assert.equal((await h.people.hugo.client.post('/api/agenda/abonnement')).status, 200);
  assert.equal((await h.people.hugo.client.post('/api/agenda/abonnement')).status, 200);
  const refused = await h.people.hugo.client.post('/api/agenda/abonnement');
  assert.equal(refused.status, 429);
  assert.equal(refused.body.error, 'Trop d\'adresses créées. Réessayez dans une heure.');
});

test('écrans : la ligne et le bouton seulement si l\'Admin l\'a activé, textes fr/en, jamais de HTML ni de curseur automatique', () => {
  const screen = read('public/js/screens/agenda-feed.js');
  assert.match(screen, /export const agendaFeedOffered = \(\) => app\.user\?\.agendaFeed === true;/);
  // « S'abonner sur cet appareil » : la même adresse en webcal://
  assert.match(screen, /export const webcalUrl = \(url\) => url\.replace\(\/\^https\?:\\\/\\\/\/, 'webcal:\/\/'\);/);
  assert.match(screen, /href: webcalUrl\(feed\.url\)/);
  assert.match(read('public/js/screens/calendar-export.js'), /agendaFeedOffered\(\) \? agendaFeedRow\(\) : null/);
  assert.match(read('public/js/screens/deadlines.js'), /const feedButton = pc && agendaFeedOffered\(\) \? agendaFeedButton\(\) : null;/);
  assert.doesNotMatch(screen, /innerHTML|\.focus\(\)/);
  for (const key of Object.keys(fr).filter((k) => k.startsWith('agenda.abonnement.'))) assert.ok(en[key], key);
  assert.equal(Object.keys(fr).filter((k) => k.startsWith('agenda.abonnement.')).length, Object.keys(en).filter((k) => k.startsWith('agenda.abonnement.')).length);
  // Nouveau fichier servi : dans le service worker
  assert.match(read('public/sw.js'), /'\/js\/screens\/agenda-feed\.js',/);
  assert.match(read('public/sw.js'), /'\/js\/screens\/admin-agenda\.js',/);
  // Administration › Agenda : un onglet, un interrupteur, jamais de curseur automatique
  const admin = read('public/js/screens/admin-agenda.js');
  assert.match(admin, /role: 'switch'/);
  assert.doesNotMatch(admin, /innerHTML|\.focus\(\)|\.select\(\)/);
  assert.match(read('public/js/screens/admin.js'), /if \(tab\.key === 'agenda'\) return loadAgendaAdmin\(panel, \(\) => alive\);/);
});
