// « Importer mes données » (Mon compte › Mes données ; décisions du
// propriétaire du 14 décembre 2026) : le fichier .zip de l'export
// (server/export.js), relu par server/unzip.js et server/data-import.js,
// envoyé puis importé par server/routes/data-import.js.
//
// Points sensibles vérifiés :
// - seulement ce dont la personne était propriétaire ; jamais ce que
//   d'autres lui partageaient ; jamais une réservation ;
// - rien n'est écrit avant « Importer » ; déjà là = pas recopié ;
// - tout est partagé avec personne ; les personnes ne sont jamais devinées ;
// - fichier lu seulement après la vérification de la connexion ; ticket lié
//   au compte ; fichier effacé après l'import ;
// - « Annuler l'import » : tout à la corbeille, 15 minutes ;
// - fichiers refusés : pas un .zip, pas un export, version plus récente ;
// - limites par heure ; journal sans contenu.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login, ORIGIN } from './helpers.js';
import { createZipWriter, readZip } from '../server/zip.js';
import { openZip, UnzipError } from '../server/unzip.js';
import { planDataImport } from '../server/data-import.js';
import { DATA_IMPORT_READS_PER_HOUR, IMPORT_KEEP_MS } from '../server/routes/data-import.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const uuid = () => crypto.randomUUID();
// Petit JPEG valable, avec des métadonnées EXIF (structure seulement, comme
// dans test/photos.test.js)
const u16 = (n) => Buffer.from([n >> 8, n & 0xff]);
const block = (marker, payload) => Buffer.concat([Buffer.from([0xff, marker]), u16(payload.length + 2), payload]);
const JPEG = Buffer.concat([
  Buffer.from([0xff, 0xd8]),
  block(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')),
  block(0xe1, Buffer.from('Exif\0\0MM\0*GPSLatitude=48.85N', 'latin1')),
  block(0xdb, Buffer.alloc(65, 1)),
  block(0xc0, Buffer.from([8, 0, 32, 0, 48, 1, 1, 0x11, 0])),
  block(0xc4, Buffer.alloc(20, 2)),
  block(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0x34, 0x56, 0x78]),
  Buffer.from([0xff, 0xd9]),
]);

// Fichier .zip en mémoire, fabriqué par server/zip.js
async function zipOf(files) {
  const chunks = [];
  const out = {
    destroyed: false,
    write(buffer) {
      chunks.push(Buffer.from(buffer));
      return true;
    },
    once() {}, on() {}, off() {},
  };
  const zip = createZipWriter(out);
  for (const [name, content] of Object.entries(files)) await zip.add(name, Buffer.from(content), { store: name.endsWith('.jpg') });
  await zip.finish();
  return Buffer.concat(chunks);
}

// Envoi du fichier comme le fait la page (corps brut)
async function upload(app, client, body, { origin = ORIGIN } = {}) {
  const headers = { 'content-type': 'application/zip' };
  if (origin) headers.origin = origin;
  if (client?.jar.size) headers.cookie = [...client.jar].map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(`${app.base}/api/me/import/fichier`, { method: 'POST', headers, body });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // pas du JSON
  }
  return { status: res.status, body: json, text };
}

// Export de Léa (comme le téléchargement de la page)
async function exportOf(app, client, password) {
  const ticket = await client.post('/api/me/export/ticket', { password, photos: true });
  assert.equal(ticket.status, 200, ticket.text);
  const headers = { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN, cookie: [...client.jar].map(([k, v]) => `${k}=${v}`).join('; ') };
  const res = await fetch(`${app.base}/api/me/export/download`, { method: 'POST', headers, body: new URLSearchParams({ ticket: ticket.body.ticket }).toString() });
  assert.equal(res.status, 200);
  return Buffer.from(await res.arrayBuffer());
}

// Foyer : Gabriel (Admin), Léa, Paul, et Marie (qui importe)
async function household(t) {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app);
  const ids = { gabriel: app.db.prepare("SELECT id FROM users WHERE username = 'gabriel'").pluck().get() };
  const people = { gabriel };
  for (const [key, name] of [['lea', 'Léa'], ['paul', 'Paul'], ['marie', 'Marie']]) {
    ids[key] = await addUser(app.db, { username: `${key}.login`, password: `MotDePasse-${key}`, displayName: name });
    people[key] = app.client();
    await login(people[key], `${key}.login`, `MotDePasse-${key}`);
  }
  const ops = async (client, list) => {
    const results = (await client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) })).body.results;
    assert.ok(results.every((r) => r.status === 200), JSON.stringify(results));
    return results;
  };
  const L = { maison: uuid(), courses: uuid(), vieille: uuid(), envies: uuid(), cadeaux: uuid(), paulListe: uuid() };
  const I = { arroser: uuid(), garage: uuid(), sous: uuid(), cafe: uuid(), velo: uuid(), livre: uuid(), lait: uuid() };
  const project = uuid();
  const columns = [{ columnId: uuid(), name: 'À faire' }, { columnId: uuid(), name: 'Fait' }];
  const card = uuid();
  const paulNote = uuid();
  const leaNote = uuid();
  for (const who of ['lea', 'paul', 'marie']) await ops(people[who], [{ type: 'account.features', projects: true }]);
  await ops(people.lea, [
    { type: 'list.create', listId: L.maison, name: 'Maison', listType: 'tasks', dueEnabled: true, subtasksEnabled: true, assignEnabled: true },
    { type: 'item.create', listId: L.maison, itemId: I.arroser, name: 'Arroser les plantes', dueDate: '2026-10-20', repeat: 'day' },
    { type: 'item.create', listId: L.maison, itemId: I.garage, name: 'Ranger le garage', assignedTo: ids.lea },
    { type: 'item.create', listId: L.maison, itemId: I.sous, name: 'Trier', parentId: I.garage },
    { type: 'list.create', listId: L.courses, name: 'Courses', listType: 'shopping' },
    { type: 'item.create', listId: L.courses, itemId: I.cafe, name: 'Café en grains', quantity: '2' },
    { type: 'item.create', listId: L.courses, itemId: I.lait, name: 'Lait' },
    { type: 'item.check', itemId: I.lait, checked: true },
    { type: 'list.create', listId: L.vieille, name: 'Vieille liste', listType: 'tasks' },
    { type: 'list.archive', listId: L.vieille, archived: true },
    { type: 'list.create', listId: L.cadeaux, name: 'Mes envies', listType: 'wishes', forUserId: ids.paul },
    { type: 'item.create', listId: L.cadeaux, itemId: I.livre, name: 'Livre', link: 'https://exemple.fr/livre', priceCents: 1500 },
    { type: 'note.create', noteId: leaNote, title: 'Recette crêpes', body: 'Farine, œufs, lait' },
    { type: 'project.create', projectId: project, name: 'Rénovation', columns },
    { type: 'label.create', projectId: project, labelId: uuid(), name: 'Urgent', color: 'rouge' },
    { type: 'card.create', projectId: project, cardId: card, columnId: columns[0].columnId, title: 'Peinture', description: 'Blanc **cassé**' },
    { type: 'card.update', projectId: project, cardId: card, due: { date: '2026-11-02' } },
    { type: 'comment.create', cardId: card, commentId: uuid(), text: 'Pensez au rouleau' },
    { type: 'appointment.create', appointmentId: uuid(), fields: { title: 'Judo', date: '2026-10-19', allDay: false, start: '18:30', end: '19:30', place: 'Gymnase', repeat: 'week' } },
  ]);
  // Paul commente la carte de Léa (projet partagé), et partage sa liste et
  // une note avec Léa
  assert.equal((await people.lea.request('PUT', `/api/projects/${project}/members`, { userIds: [ids.paul], access: { [ids.paul]: 'modification' } })).status, 200);
  await ops(people.paul, [
    { type: 'comment.create', cardId: card, commentId: uuid(), text: 'Je passe samedi' },
    { type: 'list.create', listId: L.paulListe, name: 'Liste de Paul', listType: 'tasks' },
    { type: 'note.create', noteId: paulNote, title: 'Note de Paul', body: 'à moi' },
  ]);
  assert.equal((await people.paul.request('PUT', `/api/lists/${L.paulListe}/members`, { userIds: [ids.lea], access: { [ids.lea]: 'modification' } })).status, 200);
  assert.equal((await people.paul.request('PUT', `/api/notes/${paulNote}/members`, { userIds: [ids.lea], access: { [ids.lea]: 'lecture' } })).status, 200);
  // Photo de la carte (comme un envoi de l'application)
  const cardPhoto = await fetch(`${app.base}/api/cards/${card}/photos/${uuid()}`, {
    method: 'PUT', body: JPEG,
    headers: { 'content-type': 'image/jpeg', origin: ORIGIN, cookie: [...people.lea.jar].map(([k, v]) => `${k}=${v}`).join('; ') },
  });
  assert.equal(cardPhoto.status, 200);
  // Photo de la note (comme un envoi de l'application)
  const notePhoto = await fetch(`${app.base}/api/notes/${leaNote}/photos/${uuid()}`, {
    method: 'PUT', body: JPEG,
    headers: { 'content-type': 'image/jpeg', origin: ORIGIN, cookie: [...people.lea.jar].map(([k, v]) => `${k}=${v}`).join('; ') },
  });
  assert.equal(notePhoto.status, 200);
  // Photo du café
  fs.writeFileSync(path.join(app.photosDir, `${I.cafe}.jpg`), JPEG);
  app.db.prepare('UPDATE items SET photo_at = ? WHERE id = ?').run(new Date(app.clock.now).toISOString(), I.cafe);
  // Envies de Gabriel pour Léa, partagées avec Paul ; Paul réserve le vélo
  await ops(gabriel, [
    { type: 'list.create', listId: L.envies, name: 'Envies de Léa', listType: 'wishes', forUserId: ids.lea },
    { type: 'item.create', listId: L.envies, itemId: I.velo, name: 'Vélo' },
  ]);
  assert.equal((await gabriel.request('PUT', `/api/lists/${L.envies}/members`, { userIds: [ids.lea, ids.paul], access: { [ids.paul]: 'modification' } })).status, 200);
  return { app, ids, ops, L, I, project, card, columns, ...people };
}

const countOf = (app, sql, ...args) => app.db.prepare(sql).pluck().get(...args);

test('unzip : lit ce que server/zip.js écrit ; refuse un fichier abîmé ou trop gros', async (t) => {
  const zip = await zipOf({ 'listo.json': '{"a":1}', 'photos/x.jpg': JPEG, 'dossier/é.md': 'bonjour' });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unzip-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'a.zip');
  fs.writeFileSync(file, zip);
  const reader = openZip(file);
  assert.deepEqual(reader.names().sort(), ['dossier/é.md', 'listo.json', 'photos/x.jpg']);
  assert.equal(reader.read('listo.json', 100).toString(), '{"a":1}');
  assert.deepEqual(reader.read('photos/x.jpg', 10_000), JPEG);
  assert.equal(reader.read('absent', 100), null);
  assert.throws(() => reader.read('dossier/é.md', 3), UnzipError);
  reader.close();
  // Somme de contrôle fausse : un octet du contenu rangé changé
  const broken = Buffer.from(zip);
  broken[broken.indexOf(JPEG) + 20] ^= 0xff;
  fs.writeFileSync(file, broken);
  const bad = openZip(file);
  assert.throws(() => bad.read('photos/x.jpg', 10_000), UnzipError);
  bad.close();
  fs.writeFileSync(file, 'pas un zip du tout, assez long pour passer le premier contrôle');
  assert.throws(() => openZip(file), UnzipError);
});

test('aller-retour : ce qui était à Léa arrive chez Marie, rien de ce qu\'on partageait avec Léa', async (t) => {
  const f = await household(t);
  const file = await exportOf(f.app, f.lea, 'MotDePasse-lea');
  const reservationsBefore = countOf(f.app, 'SELECT COUNT(*) FROM reservations');
  const listsBefore = countOf(f.app, 'SELECT COUNT(*) FROM lists');

  // Aperçu : rien n'est écrit
  const preview = await upload(f.app, f.marie, file);
  assert.equal(preview.status, 200, preview.text);
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM lists'), listsBefore);
  assert.equal(preview.body.exportedBy, 'Léa');
  assert.deepEqual(preview.body.add, { lists: 4, archived: 1, notes: 1, projects: 1, cards: 1, comments: 2, appointments: 1, expenseGroups: 0, photos: 3 });
  assert.deepEqual(preview.body.shared, { lists: 2, notes: 1, projects: 0, appointments: 0, expenseGroups: 0 });
  assert.equal(preview.body.already.lists.count, 0);
  assert.ok(typeof preview.body.ticket === 'string' && preview.body.ticket.length > 20);

  // Un autre compte ne peut pas se servir du ticket
  assert.equal((await f.paul.post('/api/me/import', { ticket: preview.body.ticket })).status, 404);

  const done = await f.marie.post('/api/me/import', { ticket: preview.body.ticket });
  assert.equal(done.status, 200, done.text);
  assert.deepEqual(done.body.created, { lists: 4, notes: 1, projects: 1, appointments: 1, expenseGroups: 0, photos: 3, files: 0 });
  assert.equal(done.body.skipped, 0);

  // Chez Marie, à elle, partagé avec personne
  const mine = f.app.db.prepare('SELECT id, name, type, archived_at, for_user_id, for_name FROM lists WHERE owner_id = ? AND deleted_at IS NULL ORDER BY name').all(f.ids.marie);
  assert.deepEqual(mine.map((l) => l.name), ['Courses', 'Maison', 'Mes envies', 'Vieille liste']);
  for (const list of mine) assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM list_members WHERE list_id = ?', list.id), 1);
  assert.ok(mine.find((l) => l.name === 'Vieille liste').archived_at);
  // Envies pour Paul : un simple prénom, jamais le compte de Paul
  const wishes = mine.find((l) => l.name === 'Mes envies');
  assert.equal(wishes.for_user_id, null);
  assert.equal(wishes.for_name, 'Paul');
  const livre = f.app.db.prepare('SELECT link, price_cents FROM items WHERE list_id = ?').get(wishes.id);
  assert.deepEqual({ ...livre }, { link: 'https://exemple.fr/livre', price_cents: 1500 });
  // Éléments : cochés, répétition, photo ; attributions laissées de côté
  const maison = mine.find((l) => l.name === 'Maison');
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM items WHERE list_id = ? AND assigned_to IS NOT NULL', maison.id), 0);
  assert.equal(f.app.db.prepare('SELECT repeat FROM items WHERE list_id = ? AND name = ?').pluck().get(maison.id, 'Arroser les plantes'), 'day');
  // Sous-tâche sous sa principale
  const garage = f.app.db.prepare('SELECT id FROM items WHERE list_id = ? AND name = ?').pluck().get(maison.id, 'Ranger le garage');
  assert.equal(f.app.db.prepare('SELECT parent_id FROM items WHERE list_id = ? AND name = ?').pluck().get(maison.id, 'Trier'), garage);
  const courses = mine.find((l) => l.name === 'Courses');
  assert.equal(f.app.db.prepare('SELECT checked FROM items WHERE list_id = ? AND name = ?').pluck().get(courses.id, 'Lait'), 1);
  const cafe = f.app.db.prepare('SELECT id, photo_at, quantity FROM items WHERE list_id = ? AND name = ?').get(courses.id, 'Café en grains');
  assert.equal(cafe.quantity, '2');
  assert.ok(cafe.photo_at);
  // Photo contrôlée comme celles de l'application : métadonnées retirées
  const saved = fs.readFileSync(path.join(f.app.photosDir, `${cafe.id}.jpg`));
  assert.ok(!saved.includes(Buffer.from('GPSLatitude')));
  // Rien de ce que d'autres partageaient avec Léa
  assert.equal(countOf(f.app, "SELECT COUNT(*) FROM lists WHERE owner_id = ? AND name IN ('Envies de Léa', 'Liste de Paul')", f.ids.marie), 0);
  assert.equal(countOf(f.app, "SELECT COUNT(*) FROM notes WHERE owner_id = ? AND title = 'Note de Paul'", f.ids.marie), 0);
  // Jamais une réservation
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM reservations'), reservationsBefore);

  // Projet : colonnes, étiquette, carte, échéance, commentaires importés
  const project = f.app.db.prepare('SELECT id FROM projects WHERE owner_id = ? AND name = ?').get(f.ids.marie, 'Rénovation');
  assert.ok(project);
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM project_members WHERE project_id = ?', project.id), 0);
  assert.deepEqual(f.app.db.prepare('SELECT name FROM project_columns WHERE project_id = ? ORDER BY position').pluck().all(project.id), ['À faire', 'Fait']);
  const card = f.app.db.prepare('SELECT id, description, due_date FROM cards WHERE project_id = ?').get(project.id);
  assert.equal(card.description, 'Blanc **cassé**');
  assert.equal(card.due_date, '2026-11-02');
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM card_photos WHERE card_id = ?', card.id), 1);
  const comments = f.app.db.prepare('SELECT body, imported_author, user_id FROM card_comments WHERE card_id = ? ORDER BY created_at, rowid').all(card.id);
  assert.deepEqual(comments.map((c) => [c.body, c.imported_author, c.user_id]), [['Pensez au rouleau', 'Léa', f.ids.marie], ['Je passe samedi', 'Paul', f.ids.marie]]);
  // Note et rendez-vous
  assert.equal(countOf(f.app, "SELECT COUNT(*) FROM notes WHERE owner_id = ? AND title = 'Recette crêpes' AND body = 'Farine, œufs, lait'", f.ids.marie), 1);
  const marieNote = f.app.db.prepare("SELECT id FROM notes WHERE owner_id = ? AND title = 'Recette crêpes'").pluck().get(f.ids.marie);
  const notePhoto = f.app.db.prepare('SELECT id, created_by FROM note_photos WHERE note_id = ?').all(marieNote);
  assert.equal(notePhoto.length, 1);
  assert.equal(notePhoto[0].created_by, f.ids.marie);
  assert.ok(!fs.readFileSync(path.join(f.app.notePhotosDir, `${notePhoto[0].id}.jpg`)).includes(Buffer.from('GPSLatitude')));
  assert.equal(countOf(f.app, "SELECT COUNT(*) FROM appointments WHERE owner_id = ? AND title = 'Judo' AND repeat = 'week' AND start_time = '18:30'", f.ids.marie), 1);

  // Le fichier temporaire est effacé, le ticket ne sert plus
  assert.equal((await f.marie.post('/api/me/import', { ticket: preview.body.ticket })).status, 404);

  // Deuxième fois : tout est déjà là
  const again = await upload(f.app, f.marie, file);
  assert.equal(again.status, 200);
  assert.deepEqual(again.body.add, { lists: 0, archived: 0, notes: 0, projects: 0, cards: 0, comments: 0, appointments: 0, expenseGroups: 0, photos: 0 });
  assert.equal(again.body.already.lists.count, 4);
  assert.deepEqual(again.body.already.notes.names, ['Recette crêpes']);
  assert.equal(again.body.already.appointments, 1);
  const none = await f.marie.post('/api/me/import', { ticket: again.body.ticket });
  assert.equal(none.status, 400);
  assert.equal(none.body.code, 'import.rien');

  // Journal : des nombres, jamais un nom
  const lines = f.app.logs.filter((l) => l.includes('data_import'));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /lists=4/);
  assert.doesNotMatch(lines.join('\n'), /Rénovation|Courses|crêpes|Judo|Paul|Léa/);
});

test('relations entre cartes (migration 74) : exportées (Markdown et listo.json), recréées entre les nouvelles cartes, une fois par paire', async (t) => {
  const f = await household(t);
  const [murs, sol] = [uuid(), uuid()];
  await f.ops(f.lea, [
    { type: 'card.create', projectId: f.project, cardId: murs, columnId: f.columns[0].columnId, title: 'Murs' },
    { type: 'card.create', projectId: f.project, cardId: sol, columnId: f.columns[1].columnId, title: 'Sol' },
    { type: 'relation.create', projectId: f.project, cardId: f.card, relationId: uuid(), otherCardId: murs, relation: 'subcard' },
    { type: 'relation.create', projectId: f.project, cardId: sol, relationId: uuid(), otherCardId: f.card, relation: 'blockedBy' },
  ]);
  const file = await exportOf(f.app, f.lea, 'MotDePasse-lea');
  const files = readZip(file);
  const md = Object.entries(files).find(([name]) => name.endsWith('Rénovation.md'))[1].toString('utf8');
  assert.match(md, /#### Relations\n\n- Bloque : Sol\n- Sous-carte : Murs\n/);
  assert.match(md, /- Bloquée par : Peinture/);
  const json = JSON.parse(files['listo.json'].toString('utf8'));
  const cards = json.projects.find((p) => p.name === 'Rénovation').columns.flatMap((c) => c.cards);
  assert.deepEqual(cards.find((c) => c.title === 'Peinture').relations, [{ type: 'blocks', card: sol }, { type: 'subcard', card: murs }]);
  assert.deepEqual(cards.find((c) => c.title === 'Murs').relations, [{ type: 'parent', card: f.card }]);

  const preview = await upload(f.app, f.marie, file);
  assert.equal(preview.status, 200, preview.text);
  const done = await f.marie.post('/api/me/import', { ticket: preview.body.ticket });
  assert.equal(done.status, 200, done.text);
  assert.equal(done.body.skipped, 0);
  const projectId = f.app.db.prepare('SELECT id FROM projects WHERE owner_id = ? AND deleted_at IS NULL').pluck().get(f.ids.marie);
  const title = (id) => f.app.db.prepare('SELECT title FROM cards WHERE id = ?').pluck().get(id);
  const rows = f.app.db.prepare('SELECT from_card, to_card, kind FROM card_relations WHERE project_id = ?').all(projectId)
    .map((row) => `${title(row.from_card)} ${row.kind} ${title(row.to_card)}`).sort();
  assert.deepEqual(rows, ['Peinture blocks Sol', 'Peinture parent Murs']);
});

test('carte qui se répète (migration 75) : exportée (Markdown et listo.json), reprise avec sa date et sa case « Fait », sans revenir à la date suivante', async (t) => {
  const f = await household(t);
  await f.ops(f.lea, [
    { type: 'card.update', projectId: f.project, cardId: f.card, due: { date: '2026-10-20', repeat: 'month:20' } },
  ]);
  const file = await exportOf(f.app, f.lea, 'MotDePasse-lea');
  const files = readZip(file);
  const md = Object.entries(files).find(([name]) => name.endsWith('Rénovation.md'))[1].toString('utf8');
  assert.match(md, /- Le 20 de chaque mois\n/);
  const json = JSON.parse(files['listo.json'].toString('utf8'));
  const card = json.projects.find((p) => p.name === 'Rénovation').columns.flatMap((c) => c.cards).find((c) => c.title === 'Peinture');
  assert.equal(card.repeat, 'month:20');
  const preview = await upload(f.app, f.marie, file);
  assert.equal(preview.status, 200, preview.text);
  const done = await f.marie.post('/api/me/import', { ticket: preview.body.ticket });
  assert.equal(done.status, 200, done.text);
  const row = f.app.db.prepare("SELECT cards.due_date, cards.repeat FROM cards JOIN projects ON projects.id = cards.project_id WHERE projects.owner_id = ? AND cards.title = 'Peinture'").get(f.ids.marie);
  assert.deepEqual({ ...row }, { due_date: '2026-10-20', repeat: 'month:20' });
});

test('Annuler l\'import : tout à la corbeille, pendant 15 minutes seulement', async (t) => {
  const f = await household(t);
  const file = await exportOf(f.app, f.lea, 'MotDePasse-lea');
  const first = await upload(f.app, f.marie, file);
  const done = await f.marie.post('/api/me/import', { ticket: first.body.ticket });
  assert.equal(done.status, 200);
  // Un autre compte : rien
  assert.equal((await f.paul.post('/api/me/import/annuler', { import: done.body.import })).status, 404);
  const undone = await f.marie.post('/api/me/import/annuler', { import: done.body.import });
  assert.equal(undone.status, 200);
  assert.equal(undone.body.trashed, 7);
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM lists WHERE owner_id = ? AND deleted_at IS NULL', f.ids.marie), 0);
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM projects WHERE owner_id = ? AND deleted_at IS NULL', f.ids.marie), 0);
  assert.equal((await f.marie.post('/api/me/import/annuler', { import: done.body.import })).status, 404);
  assert.ok(f.app.logs.some((l) => l.includes('data_import_cancelled') && l.includes('count=7')));

  // Trop tard : 15 minutes passées
  const second = await upload(f.app, f.paul, file);
  const later = await f.paul.post('/api/me/import', { ticket: second.body.ticket });
  assert.equal(later.status, 200);
  f.app.clock.now += IMPORT_KEEP_MS + 1000;
  const tooLate = await f.paul.post('/api/me/import/annuler', { import: later.body.import });
  assert.equal(tooLate.status, 404);
  assert.equal(tooLate.body.code, 'import.annulerTrop');
});

test('fichiers refusés : pas un .zip, pas un export de Listo, version plus récente, abîmé', async (t) => {
  const f = await household(t);
  const cases = [
    [Buffer.from('bonjour'), 'import.erreur.pasZip'],
    [await zipOf({ 'autre.txt': 'rien' }), 'import.erreur.pasListo'],
    [await zipOf({ 'listo.json': '{"format":"autre","version":1}' }), 'import.erreur.pasListo'],
    [await zipOf({ 'listo.json': '{"format":"listo-export","version":99}' }), 'import.erreur.tropRecent'],
    [await zipOf({ 'listo.json': '{pas du json' }), 'import.erreur.abime'],
  ];
  for (const [body, code] of cases) {
    const res = await upload(f.app, f.marie, body);
    assert.equal(res.status, 400, code);
    assert.equal(res.body.code, code);
  }
  // Rien d'écrit
  assert.equal(countOf(f.app, 'SELECT COUNT(*) FROM lists WHERE owner_id = ?', f.ids.marie), 0);
});

test('connexion vérifiée avant de lire le fichier ; même origine exigée ; limite par heure', async (t) => {
  const f = await household(t);
  const anonymous = await upload(f.app, null, Buffer.from('x'.repeat(1000)));
  assert.equal(anonymous.status, 401);
  const otherSite = await upload(f.app, f.marie, Buffer.from('x'), { origin: 'https://ailleurs.example' });
  assert.equal(otherSite.status, 403);
  for (let i = 0; i < DATA_IMPORT_READS_PER_HOUR; i += 1) await upload(f.app, f.marie, Buffer.from('bonjour'));
  const limited = await upload(f.app, f.marie, Buffer.from('bonjour'));
  assert.equal(limited.status, 429);
});

test('fonctions non utilisées : laissées de côté', () => {
  const json = {
    format: 'listo-export', version: 1,
    lists: [{ name: 'A', type: 'tasks', mine: true, items: [] }],
    notes: [{ title: 'N', text: 'x', access: 'owner' }],
    projects: [{ name: 'P', role: 'owner', columns: [] }],
    agenda: [{ title: 'R', date: '2026-10-01', access: 'owner' }, { title: 'S', date: '2026-10-02', access: 'edit' }],
  };
  const plan = planDataImport(json, { lists: [], notes: [], projects: [], appointments: [] }, { lists: true, notes: false, projects: false, agenda: false });
  assert.equal(plan.lists.length, 1);
  assert.deepEqual(plan.unused, { lists: 0, notes: 1, projects: 1, appointments: 1, expenseGroups: 0 });
  assert.deepEqual(plan.shared, { lists: 0, notes: 0, projects: 0, appointments: 1, expenseGroups: 0 });
});

test('textes : mêmes noms en français et en anglais', () => {
  const frKeys = Object.keys(fr).filter((k) => k.startsWith('import.')).sort();
  const enKeys = Object.keys(en).filter((k) => k.startsWith('import.')).sort();
  assert.ok(frKeys.length > 30);
  assert.deepEqual(frKeys, enKeys);
  // readZip (server/zip.js) reste celui des tests de l'export
  assert.equal(typeof readZip, 'function');
});
