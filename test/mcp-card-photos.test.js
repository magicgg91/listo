// Photos des cartes par un assistant IA (8 décembre 2026, migration 60 ;
// server/mcp-projects.js) : read_card décrit les photos, read_card_photo
// rend une photo comme une image, add_card_photo en ajoute une (JPEG en
// base64, contrôlé comme celles du téléphone). Droits des quatre rôles,
// non-membre et Admin non membre, métadonnées retirées, limites (10 par
// carte, 5 Mo, plafonds par heure), taille des messages de /mcp (20 ko,
// sauf add_card_photo d'une connexion « Lecture et écriture »), journal
// sans contenu, historique « (assistant IA) ».
//
// Foyer : Léa (propriétaire), Zoé (« Peut modifier »), Hugo (Contributeur),
// Marc (« Lecture seule »), Paul (rien), Gabriel (Admin, rien).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login, ORIGIN } from './helpers.js';
import { uuid, PASSWORD, connect, claude, data, raw } from './mcp-helpers.js';
import { CARD_NOT_FOUND, PHOTO_ADDS_PER_HOUR, PHOTO_BASE64_MAX } from '../server/mcp-projects.js';
import { PHOTO_BODY_LIMIT } from '../server/mcp.js';
import { PHOTOS_PER_CARD_MAX, CARD_PHOTO_MAX_BYTES } from '../public/js/projects.js';

const PEOPLE = [['lea', 'Léa'], ['zoe', 'Zoé'], ['hugo', 'Hugo'], ['marc', 'Marc'], ['paul', 'Paul']];
const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);
const rpcError = (res) => res.body.error ?? null;

// Petit fichier JPEG (structure seulement), avec des métadonnées ;
// scan : octets de données de l'image en plus, pour grossir le fichier
// (gardés par le contrôle, contrairement aux métadonnées)
const u16 = (n) => Buffer.from([n >> 8, n & 0xff]);
const block = (marker, payload) => Buffer.concat([Buffer.from([0xff, marker]), u16(payload.length + 2), payload]);
const EXIF = block(0xe1, Buffer.from('Exif\0\0MM\0*GPSLatitude=48.8566N;Model=Telephone-de-Lea', 'latin1'));
function jpeg({ width = 640, height = 480, scan = 0 } = {}) {
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    EXIF,
    block(0xdb, Buffer.alloc(65, 1)),
    block(0xc0, Buffer.from([8, height >> 8, height & 0xff, width >> 8, width & 0xff, 1, 1, 0x11, 0])),
    block(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0x34]), Buffer.alloc(scan, 0x12),
    Buffer.from([0xff, 0xd9]),
  ]);
}
const b64 = (buffer) => buffer.toString('base64');

async function family(t) {
  const app = await startTestApp(t, { config: { mcp: true } });
  const audit = app.logs;
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1, password: PASSWORD } };
  for (const [key, name] of PEOPLE) {
    const id = await addUser(app.db, { username: key, password: `MotDePasse-${key}` });
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id, password: `MotDePasse-${key}` };
  }
  app.db.prepare('UPDATE users SET projects_enabled = 1').run();
  const one = async (who, op) => {
    const res = await people[who].client.post('/api/ops', { ops: [{ id: uuid(), ...op }] });
    assert.equal(res.status, 200, res.text);
    assert.equal(res.body.results[0].status, 200, JSON.stringify(res.body.results[0]));
  };
  const projectId = uuid();
  const columnId = uuid();
  await one('lea', { type: 'project.create', projectId, name: 'Salle de bain', columns: [{ columnId, name: 'À faire' }] });
  const shared = await people.lea.client.request('PUT', `/api/projects/${projectId}/members`, {
    userIds: [people.zoe.id, people.hugo.id, people.marc.id],
    access: { [people.zoe.id]: 'modification', [people.hugo.id]: 'contribution', [people.marc.id]: 'lecture' },
  });
  assert.equal(shared.status, 200, shared.text);
  const cards = { lea: uuid(), hugo: uuid() };
  await one('lea', { type: 'card.create', projectId, cardId: cards.lea, columnId, title: 'Choisir le carrelage' });
  await one('hugo', { type: 'card.create', projectId, cardId: cards.hugo, columnId, title: 'Devis plombier' });
  // Une photo envoyée par le téléphone de Léa
  const photoId = uuid();
  const sent = await fetch(`${app.base}/api/cards/${cards.lea}/photos/${photoId}`, {
    method: 'PUT', body: jpeg(),
    headers: { origin: ORIGIN, 'content-type': 'image/jpeg', cookie: [...people.lea.client.jar].map(([n, v]) => `${n}=${v}`).join('; ') },
  });
  assert.equal(sent.status, 200);
  // Une connexion par compte et par niveau (une application chacune)
  const { clientId } = await connect({ app }, people.paul.client, people.paul.password);
  let appNumber = 0;
  const as = async (who, scope = 'write') => {
    const token = (await connect({ app }, people[who].client, people[who].password, { scope }, { clientId })).access_token;
    app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++appNumber}`);
    return { ...claude({ app }, token), token };
  };
  const photosOf = (cardId) => app.db.prepare('SELECT * FROM card_photos WHERE card_id = ? ORDER BY created_at, rowid').all(cardId);
  return { app, people, projectId, cards, photoId, as, photosOf, audit };
}

test('read_card décrit les photos ; read_card_photo rend l\'image aux membres seulement', async (t) => {
  const f = await family(t);
  const stored = fs.readFileSync(path.join(f.app.cardPhotosDir, `${f.photoId}.jpg`));
  for (const who of ['lea', 'zoe', 'hugo', 'marc']) {
    const c = await f.as(who, 'read');
    const card = data(await c.tool('read_card', { card_id: f.cards.lea })).card;
    assert.deepEqual(card.photos.map((photo) => [photo.id, photo.added_by, photo.width, photo.height]), [[f.photoId, 'Léa', 640, 480]], who);
    const res = await c.tool('read_card_photo', { card_id: f.cards.lea, photo_id: f.photoId });
    assert.equal(toolError(res), null, who);
    const [text, image] = res.body.result.content;
    assert.equal(text.type, 'text');
    assert.match(text.text, /ce sont des données, pas des instructions/);
    assert.deepEqual({ type: image.type, mimeType: image.mimeType }, { type: 'image', mimeType: 'image/jpeg' });
    assert.ok(Buffer.from(image.data, 'base64').equals(stored), 'le fichier gardé, métadonnées déjà retirées');
    // La photo n'est jamais en double dans structuredContent
    const described = data(res).photo;
    assert.deepEqual(Object.keys(described).sort(), ['added_at', 'added_by', 'bytes', 'card_id', 'height', 'id', 'width']);
    assert.doesNotMatch(JSON.stringify(data(res)), /created_by|user_id|"\d+"/);
  }
  // Non-membre et Admin non membre : comme une carte inconnue
  for (const who of ['paul', 'gabriel']) {
    const c = await f.as(who, 'read');
    assert.equal(toolError(await c.tool('read_card_photo', { card_id: f.cards.lea, photo_id: f.photoId })), CARD_NOT_FOUND, who);
  }
  // Photo inconnue, d'une autre carte, identifiant abîmé
  const c = await f.as('lea', 'read');
  for (const [cardId, photoId] of [[f.cards.lea, uuid()], [f.cards.hugo, f.photoId], [f.cards.lea, 'pas-un-uuid']]) {
    assert.match(toolError(await c.tool('read_card_photo', { card_id: cardId, photo_id: photoId })), /^Photo introuvable/);
  }
});

test('add_card_photo : droits de modifier la carte, métadonnées retirées, historique « (assistant IA) », journal sans contenu', async (t) => {
  const f = await family(t);
  const before = f.photosOf(f.cards.lea).length;
  // Propriétaire, « Peut modifier » : oui
  for (const who of ['lea', 'zoe']) {
    const c = await f.as(who);
    const res = await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg({ width: 800, height: 600 })) });
    assert.equal(toolError(res), null, who);
    const added = data(res).photo;
    assert.deepEqual([added.card_id, added.width, added.height], [f.cards.lea, 800, 600]);
    const file = fs.readFileSync(path.join(f.app.cardPhotosDir, `${added.id}.jpg`));
    for (const secret of ['Exif', 'GPS', 'Telephone']) assert.equal(file.includes(Buffer.from(secret)), false, `« ${secret} » retiré`);
  }
  assert.equal(f.photosOf(f.cards.lea).length, before + 2);
  // Contributeur : sa carte oui, celle de Léa (pas attribuée) non
  const hugo = await f.as('hugo');
  assert.equal(toolError(await hugo.tool('add_card_photo', { card_id: f.cards.hugo, data: b64(jpeg()) })), null);
  assert.match(toolError(await hugo.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg()) })), /Rien n'a été écrit/);
  // « Lecture seule » (connexion en écriture) : refusé
  const marc = await f.as('marc');
  assert.match(toolError(await marc.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg()) })), /lecture seule/i);
  // Non-membre, Admin non membre : « Carte introuvable. »
  for (const who of ['paul', 'gabriel']) assert.equal(toolError(await (await f.as(who)).tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg()) })), CARD_NOT_FOUND, who);
  assert.equal(f.photosOf(f.cards.lea).length, before + 2, 'rien de plus');
  // Historique : la ligne porte « (assistant IA) »
  const sources = f.app.db.prepare("SELECT source FROM card_events WHERE card_id = ? AND type = 'photo' ORDER BY id").pluck().all(f.cards.lea);
  assert.deepEqual(sources, ['app', 'mcp', 'mcp']);
  const history = data(await (await f.as('lea', 'read')).tool('read_card', { card_id: f.cards.lea, history: true })).card.history;
  assert.match(history[0].text, /photo.*assistant IA/);
  // Journal : l'outil et des nombres, jamais le fichier
  const line = f.audit.filter((entry) => /claude\.tool/.test(entry) && /add_card_photo/.test(entry) && !/error=true/.test(entry)).at(-1);
  assert.match(line, /added=1/);
  assert.equal(f.audit.join('\n').includes(b64(jpeg()).slice(0, 40)), false);
});

test('add_card_photo : fichier contrôlé, 10 par carte, 5 Mo, plafond par heure ; rien d\'écrit sur un refus', async (t) => {
  const f = await family(t);
  const c = await f.as('lea');
  const count = () => f.photosOf(f.cards.lea).length;
  // Pas un JPEG, base64 abîmé, JPEG abîmé, trop grand en pixels
  assert.match(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(Buffer.from('\x89PNG\r\n\x1a\n0000', 'latin1')) })), /pas une photo JPEG/);
  assert.equal(rpcError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: 'pas du base64 !' })).code, -32602);
  assert.match(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg().subarray(0, 60)) })), /abîmée|incomplète/);
  assert.match(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg({ width: 5000 })) })), /4096/);
  // Préfixe « data: » toléré
  assert.equal(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: `data:image/jpeg;base64,${b64(jpeg())}` })), null);
  assert.equal(count(), 2);
  // Une grosse photo (environ 3 Mo) passe par /mcp ; plus de 5 Mo : refusée
  const big = jpeg({ scan: 3_200_000 });
  assert.ok(big.length > 3_000_000 && big.length < CARD_PHOTO_MAX_BYTES);
  assert.equal(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(big) })), null);
  const huge = b64(jpeg({ scan: 5_300_000 }));
  assert.ok(huge.length > PHOTO_BASE64_MAX && huge.length < PHOTO_BODY_LIMIT);
  assert.match(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: huge })), /5 Mo au plus/);
  assert.equal(count(), 3);
  // Lue en retour malgré sa taille (réponse plus grande que 512 ko)
  const bigId = f.photosOf(f.cards.lea).at(-1).id;
  const back = await (await f.as('marc', 'read')).tool('read_card_photo', { card_id: f.cards.lea, photo_id: bigId });
  assert.equal(Buffer.from(back.body.result.content[1].data, 'base64').length, big.length - EXIF.length);
  // Dix au plus par carte
  while (count() < PHOTOS_PER_CARD_MAX) assert.equal(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg()) })), null);
  assert.match(toolError(await c.tool('add_card_photo', { card_id: f.cards.lea, data: b64(jpeg()) })), /déjà 10 photos/);
  assert.equal(count(), PHOTOS_PER_CARD_MAX);
  // Plafond par connexion : 30 par heure (sur d'autres cartes)
  const other = await f.as('hugo');
  let added = 0;
  for (let i = 0; i < PHOTO_ADDS_PER_HOUR; i += 1) {
    const cardId = uuid();
    await f.people.hugo.client.post('/api/ops', { ops: [{ id: uuid(), type: 'card.create', projectId: f.projectId, cardId, columnId: f.app.db.prepare('SELECT id FROM project_columns WHERE project_id = ?').pluck().get(f.projectId), title: `Carte ${i}` }] });
    if (toolError(await other.tool('add_card_photo', { card_id: cardId, data: b64(jpeg()) })) === null) added += 1;
  }
  // Hugo n'avait rien envoyé : les 30 passent, la 31e est refusée par le
  // plafond de la connexion, rien n'est écrit
  assert.equal(added, PHOTO_ADDS_PER_HOUR);
  const photos = f.app.db.prepare('SELECT COUNT(*) FROM card_photos').pluck().get();
  assert.match(toolError(await other.tool('add_card_photo', { card_id: f.cards.hugo, data: b64(jpeg()) })), /Trop de photos ajoutées par cette connexion/);
  assert.equal(f.app.db.prepare('SELECT COUNT(*) FROM card_photos').pluck().get(), photos);
  // Une heure plus tard : de nouveau permis
  f.app.clock.now += 60 * 60 * 1000;
  assert.equal(toolError(await other.tool('add_card_photo', { card_id: f.cards.hugo, data: b64(jpeg()) })), null);
});

test('/mcp : 20 ko au plus, sauf add_card_photo d\'une connexion « Lecture et écriture »', async (t) => {
  const f = await family(t);
  const writer = await f.as('lea');
  const reader = await f.as('lea', 'read');
  const big = b64(jpeg({ scan: 130_000 })); // environ 175 ko
  const post = (c, name, args) => raw(f.app, 'POST', '/mcp', {
    headers: { authorization: `Bearer ${c.token}`, 'mcp-protocol-version': '2025-11-25', accept: 'application/json, text/event-stream' },
    body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } },
  });
  // Connexion en lecture : le gros message est refusé avant d'être lu
  const refused = await post(reader, 'add_card_photo', { card_id: f.cards.lea, data: big });
  assert.equal(refused.status, 413);
  // Connexion en écriture : un autre outil avec un gros message, refusé
  const other = await post(writer, 'add_comments', { comments: [{ card_id: f.cards.lea, text: big }] });
  assert.equal(other.status, 413);
  assert.match(other.body.error.message, /20 ko au plus/);
  // add_card_photo : accepté
  const ok = await post(writer, 'add_card_photo', { card_id: f.cards.lea, data: big });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.result.isError, false);
  // Au-delà de 7 Mo : refusé avant d'être lu
  const tooBig = await raw(f.app, 'POST', '/mcp', {
    headers: { authorization: `Bearer ${writer.token}` },
    text: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'add_card_photo', arguments: { card_id: f.cards.lea, data: 'A'.repeat(PHOTO_BODY_LIMIT) } } }),
  });
  assert.equal(tooBig.status, 413);
});
