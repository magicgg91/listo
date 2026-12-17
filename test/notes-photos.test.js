// Photos jointes à une note (16 décembre 2026, migration 73, maquettes
// design/notes-photos) : envoi (PUT /api/notes/:noteId/photos/:photoId),
// lecture (GET), retrait par la file (opération note.photo.delete). Contrôle
// du fichier comme pour les cartes (JPEG seulement, métadonnées retirées),
// 10 photos par note, 5 Mo par fichier ; droits comme le texte :
// propriétaire et « Peut modifier » ajoutent et retirent, « Lecture seule »
// voit ; non-membre et Admin : 404 ; corbeille (propriétaire seul),
// effacement pour de bon (fichier effacé), synchronisation sans numéro de
// compte, ni nouveauté ni notification.
//
// Foyer : Léa (propriétaire), Marc (« Peut modifier »), Zoé (« Lecture
// seule »), Paul (n'a rien), Gabriel (Admin, n'a rien).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login, createClient, ORIGIN } from './helpers.js';
import { PHOTOS_PER_NOTE_MAX, NOTE_PHOTO_MAX_BYTES } from '../public/js/notes.js';

const uuid = () => crypto.randomUUID();

// --- Petit fichier JPEG (structure seulement), avec des métadonnées ---
const u16 = (n) => Buffer.from([n >> 8, n & 0xff]);
const block = (marker, payload) => Buffer.concat([Buffer.from([0xff, marker]), u16(payload.length + 2), payload]);
const EXIF = block(0xe1, Buffer.from('Exif\0\0MM\0*GPSLatitude=48.8566N;Model=Telephone-de-Lea', 'latin1'));
export function jpeg({ width = 640, height = 480 } = {}) {
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    block(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')),
    EXIF,
    block(0xdb, Buffer.alloc(65, 1)),
    block(0xc0, Buffer.from([8, height >> 8, height & 0xff, width >> 8, width & 0xff, 1, 1, 0x11, 0])),
    block(0xc4, Buffer.alloc(20, 2)),
    block(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0xff, 0x00, 0x34]),
    Buffer.from([0xff, 0xd9]),
  ]);
}

async function household(t) {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1 } };
  for (const [key, name] of [['lea', 'Léa'], ['marc', 'Marc'], ['zoe', 'Zoé'], ['paul', 'Paul']]) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}` });
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id };
  }
  const ops = async (who, list) => {
    const res = await people[who].client.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
    assert.equal(res.status, 200, res.text);
    return res.body.results;
  };
  const one = async (who, op) => (await ops(who, [op]))[0];
  const noteId = uuid();
  assert.equal((await one('lea', { type: 'note.create', noteId, title: 'Vacances', body: 'Gîte à Erquy' })).status, 200);
  const shared = await people.lea.client.request('PUT', `/api/notes/${noteId}/members`, {
    userIds: [people.marc.id, people.zoe.id],
    access: { [people.marc.id]: 'modification', [people.zoe.id]: 'lecture' },
  });
  assert.equal(shared.status, 200, shared.text);
  const headers = (who, extra = {}) => ({ origin: ORIGIN, cookie: [...people[who].client.jar].map(([n, v]) => `${n}=${v}`).join('; '), ...extra });
  const upload = async (who, id = noteId, photoId = uuid(), body = jpeg()) => {
    const res = await fetch(`${app.base}/api/notes/${id}/photos/${photoId}`, { method: 'PUT', headers: headers(who, { 'content-type': 'image/jpeg' }), body });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: res.status, body: json, photoId };
  };
  const download = async (who, id, photoId) => {
    const res = await fetch(`${app.base}/api/notes/${id}/photos/${photoId}`, { headers: headers(who) });
    return { status: res.status, headers: res.headers, body: Buffer.from(await res.arrayBuffer()) };
  };
  const sync = async (who) => (await people[who].client.get('/api/sync')).body;
  const noteIn = async (who) => (await sync(who)).notes?.find((n) => n.id === noteId);
  return { app, people, ops, one, noteId, upload, download, sync, noteIn };
}

test('photos d\'une note : envoi, métadonnées retirées, lecture par les membres seulement', async (t) => {
  const h = await household(t);
  const sent = await h.upload('lea');
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.equal(sent.body.photo.id, sent.photoId);
  assert.equal(sent.body.photo.byName, 'Léa');
  assert.equal(sent.body.photo.byMe, true);
  assert.deepEqual([sent.body.photo.width, sent.body.photo.height], [640, 480]);
  assert.equal('created_by' in sent.body.photo, false);

  const file = path.join(h.app.notePhotosDir, `${sent.photoId}.jpg`);
  const stored = fs.readFileSync(file);
  for (const secret of ['Exif', 'GPS', 'Telephone']) assert.equal(stored.includes(Buffer.from(secret)), false, `« ${secret} » retiré`);

  // Tous les membres la voient (« Lecture seule » comprise) ; les autres : 404
  for (const who of ['lea', 'marc', 'zoe']) {
    const got = await h.download(who, h.noteId, sent.photoId);
    assert.equal(got.status, 200, who);
    assert.equal(got.headers.get('content-type'), 'image/jpeg');
    assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(got.body.equals(stored));
  }
  for (const who of ['paul', 'gabriel']) assert.equal((await h.download(who, h.noteId, sent.photoId)).status, 404, who);
  // Photo cherchée DANS la note : une autre note visible ne la donne pas
  const other = uuid();
  await h.one('lea', { type: 'note.create', noteId: other, title: 'Autre', body: '' });
  assert.equal((await h.download('lea', other, sent.photoId)).status, 404);
  assert.equal((await h.download('lea', h.noteId, 'pas-un-uuid')).status, 404);

  // Synchronisation : la photo, décrite champ par champ, pour chaque membre
  const forZoe = await h.noteIn('zoe');
  assert.deepEqual(forZoe.photos.map((p) => [p.id, p.byName, p.byMe]), [[sent.photoId, 'Léa', false]]);
  assert.equal(JSON.stringify(forZoe.photos).includes(`"${h.people.lea.id}"`), false);
  assert.equal((await h.sync('paul')).notes?.some((n) => n.id === h.noteId) ?? false, false);
});

test('photos d\'une note : droits comme le texte (Lecture seule, non-membre, Admin)', async (t) => {
  const h = await household(t);
  // « Peut modifier » ajoute ; « Lecture seule » non (403) ; les autres : 404
  const byMarc = await h.upload('marc');
  assert.equal(byMarc.status, 200, JSON.stringify(byMarc.body));
  assert.equal(byMarc.body.photo.byName, 'Marc');
  assert.equal((await h.upload('zoe')).status, 403);
  assert.equal((await h.upload('paul')).status, 404);
  assert.equal((await h.upload('gabriel')).status, 404);
  // Rien n'a été écrit pour un refus
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM note_photos').pluck().get(), 1);
  assert.equal(fs.readdirSync(h.app.notePhotosDir).length, 1);

  // Retrait : « Lecture seule » refusé, non-membre 404, « Peut modifier » oui
  const remove = (who) => h.one(who, { type: 'note.photo.delete', noteId: h.noteId, photoId: byMarc.photoId });
  assert.equal((await remove('zoe')).status, 403);
  assert.equal((await remove('paul')).status, 404);
  assert.equal((await remove('gabriel')).status, 404);
  assert.equal(fs.existsSync(path.join(h.app.notePhotosDir, `${byMarc.photoId}.jpg`)), true);
  assert.equal((await remove('lea')).status, 200);
  assert.equal(fs.existsSync(path.join(h.app.notePhotosDir, `${byMarc.photoId}.jpg`)), false, 'fichier effacé');
  assert.deepEqual((await h.noteIn('marc')).photos, []);
  // Rejouée : rien ne change
  assert.equal((await remove('marc')).status, 200);
});

test('photos d\'une note : fichier contrôlé, 10 au plus, envoi rejoué, identifiant pris', async (t) => {
  const h = await household(t);
  // Pas un JPEG : refusé, rien gardé
  const bad = await h.upload('lea', h.noteId, uuid(), Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'));
  assert.equal(bad.status, 400);
  // Trop gros : refusé avant d'être lu en entier
  const big = await h.upload('lea', h.noteId, uuid(), Buffer.alloc(NOTE_PHOTO_MAX_BYTES + 10, 0xff));
  assert.equal(big.status, 413);
  assert.equal(fs.readdirSync(h.app.notePhotosDir).length, 0);

  // Rejouée : même réponse heureuse, une seule ligne
  const first = await h.upload('lea');
  assert.equal(first.status, 200);
  assert.equal((await h.upload('lea', h.noteId, first.photoId)).status, 200);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM note_photos').pluck().get(), 1);
  // Identifiant déjà pris par une autre note : 409
  const other = uuid();
  await h.one('lea', { type: 'note.create', noteId: other, title: 'Autre', body: '' });
  assert.equal((await h.upload('lea', other, first.photoId)).status, 409);

  for (let i = 1; i < PHOTOS_PER_NOTE_MAX; i += 1) assert.equal((await h.upload('marc')).status, 200);
  const full = await h.upload('lea');
  assert.equal(full.status, 400);
  assert.match(full.body.error, /10 photos/);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM note_photos WHERE note_id = ?').pluck().get(h.noteId), PHOTOS_PER_NOTE_MAX);
});

test('photos d\'une note : corbeille, restauration, effacement pour de bon', async (t) => {
  const h = await household(t);
  const sent = await h.upload('lea');
  const file = path.join(h.app.notePhotosDir, `${sent.photoId}.jpg`);
  assert.equal((await h.one('lea', { type: 'note.delete', noteId: h.noteId })).status, 200);
  // Dans la corbeille : propriétaire seul la voit, personne n'ajoute
  assert.equal((await h.download('lea', h.noteId, sent.photoId)).status, 200);
  assert.equal((await h.download('marc', h.noteId, sent.photoId)).status, 404);
  assert.equal((await h.upload('lea')).status, 404);
  assert.equal((await h.one('lea', { type: 'note.restore', noteId: h.noteId })).status, 200);
  assert.equal((await h.download('marc', h.noteId, sent.photoId)).status, 200, 'revenue avec la note');

  await h.one('lea', { type: 'note.delete', noteId: h.noteId });
  // Le ménage ne prend pas un fichier trop récent : on le vieillit
  const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  fs.utimesSync(file, old, old);
  assert.equal((await h.one('lea', { type: 'note.purge', noteIds: [h.noteId] })).purged, 1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM note_photos').pluck().get(), 0);
  assert.equal(fs.existsSync(file), false, 'fichier effacé avec la note');
});

test('photos d\'une note : ni nouveauté ni notification', async (t) => {
  const h = await household(t);
  const before = h.app.db.prepare('SELECT COUNT(*) FROM inbox').pluck().get();
  const version = h.app.db.prepare('SELECT version FROM notes WHERE id = ?').pluck().get(h.noteId);
  const sent = await h.upload('marc');
  await h.one('marc', { type: 'note.photo.delete', noteId: h.noteId, photoId: sent.photoId });
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM inbox').pluck().get(), before);
  assert.equal(h.app.db.prepare('SELECT version FROM notes WHERE id = ?').pluck().get(h.noteId), version, 'version du texte inchangée');
});

test('photos d\'une note : lien public, seulement avec un lien valable et pour CETTE note', async (t) => {
  const h = await household(t);
  const sent = await h.upload('lea');
  const link = await h.people.lea.client.request('POST', `/api/notes/${h.noteId}/shares`, { durationHours: 2 });
  assert.equal(link.status, 201, link.text);
  const token = link.body.share.url.split('/p/')[1];
  const visitor = createClient(h.app.base, { ip: '203.0.113.7' });
  const data = (await visitor.get(`/api/public/${token}`)).body;
  // Champ par champ : adresse par le jeton, largeur, hauteur ; jamais qui ni quand
  assert.deepEqual(data.note.photos, [{ url: `/api/public/${token}/photos/${sent.photoId}`, width: 640, height: 480 }]);
  assert.ok(!JSON.stringify(data).includes('Léa'));
  const got = await fetch(`${h.app.base}${data.note.photos[0].url}`, { headers: { 'x-forwarded-for': '203.0.113.7' } });
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('content-type'), 'image/jpeg');
  assert.match(got.headers.get('cache-control'), /no-store/);
  // Une photo d'une autre note (même du même propriétaire) : 404
  const other = uuid();
  await h.one('lea', { type: 'note.create', noteId: other, title: 'Autre', body: '' });
  const elsewhere = await h.upload('lea', other);
  assert.equal((await visitor.get(`/api/public/${token}/photos/${elsewhere.photoId}`)).status, 404);
  // Lien expiré : plus de photo
  h.app.clock.now += 2 * 60 * 60 * 1000 + 1;
  assert.equal((await visitor.get(`/api/public/${token}/photos/${sent.photoId}`)).status, 404);

  // Lien protégé : la photo demande le mot de passe
  const locked = await h.people.lea.client.request('POST', `/api/notes/${h.noteId}/shares`, { protect: true, durationHours: null });
  const lockedToken = locked.body.share.url.split('/p/')[1];
  const stranger = createClient(h.app.base, { ip: '198.51.100.4' });
  assert.equal((await stranger.get(`/api/public/${lockedToken}/photos/${sent.photoId}`)).status, 401);
  assert.equal((await stranger.post(`/api/public/${lockedToken}/acces`, { password: locked.body.share.password })).status, 200);
  assert.equal((await stranger.get(`/api/public/${lockedToken}/photos/${sent.photoId}`)).status, 200);
});
