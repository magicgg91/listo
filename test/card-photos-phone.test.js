// Photos des cartes côté téléphone (8 décembre 2026, migration 60) : copie
// locale (addLocalCardPhoto, opération photo.delete, duplication sans
// photos), file d'attente (élément « cardPhoto » envoyé par
// putCardPhoto ; photo retirée plus loin dans la file : jamais envoyée),
// et de bout en bout avec le vrai serveur : une photo prise hors ligne
// arrive sur la carte au retour du réseau.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { emptyState, loadSync, applyOp } from '../public/js/store.js';
import { addLocalCardPhoto } from '../public/js/project-store.js';
import { PHOTOS_PER_CARD_MAX } from '../public/js/projects.js';
import { createQueue } from '../public/js/queue.js';
import { memoryLocal } from '../public/js/localdb.js';
import { startTestApp, setupAdmin, addUser, login, ORIGIN } from './helpers.js';

const uuid = () => crypto.randomUUID();
const NOW = '2026-12-08T10:00:00.000Z';
const ME = { id: 3, displayName: 'Hugo' };

// Petit JPEG valide (structure seulement)
const u16 = (n) => Buffer.from([n >> 8, n & 0xff]);
const block = (marker, payload) => Buffer.concat([Buffer.from([0xff, marker]), u16(payload.length + 2), payload]);
const JPEG = Buffer.concat([
  Buffer.from([0xff, 0xd8]),
  block(0xdb, Buffer.alloc(65, 1)),
  block(0xc0, Buffer.from([8, 0, 8, 0, 8, 1, 1, 0x11, 0])),
  block(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0x34]),
  Buffer.from([0xff, 0xd9]),
]);

// Un projet tel que le serveur le décrit : Hugo est Contributeur ; k1 est
// sa carte, k2 celle de Léa (il ne peut pas la modifier)
function sample(role = 'contributor') {
  const state = emptyState();
  const card = (id, extra = {}) => ({
    id, projectId: 'p1', columnId: 'c1', position: 1024, title: id, labelIds: [], assigneeIds: [], createdByMe: false, createdByName: 'Léa',
    createdAt: NOW, updatedAt: NOW, updatedByName: null, deletedAt: null, deletedByName: null, deletedColumnName: null, photos: [], ...extra,
  });
  loadSync(state, {
    serverTime: NOW, listIds: [], lists: [], items: [], stores: [], aisles: [], history: [],
    features: { notes: true, projects: true },
    projects: [{
      id: 'p1', name: 'Salle de bain', role, priorityEnabled: false, createdAt: NOW, updatedAt: NOW, deletedAt: null,
      members: [{ id: 2, displayName: 'Léa', active: true, role: 'owner' }, { id: 3, displayName: 'Hugo', active: true, role }],
      columns: [{ id: 'c1', name: 'À faire', color: 'gris', position: 1024 }], labels: [], cardIds: ['k1', 'k2'],
    }],
    projectIds: ['p1'],
    cards: [
      card('k1', { createdByMe: true, photos: [{ id: 'f1', byMe: false, byName: 'Léa', at: NOW, width: 640, height: 480, bytes: 1000 }] }),
      card('k2', { position: 2048 }),
    ],
    projectMine: {},
  });
  return state;
}
const apply = (state, op, user = ME) => applyOp(state, { id: uuid(), ...op }, { user, now: NOW });
const photoIds = (state, cardId) => state.cards.get(cardId).photos.map((photo) => photo.id);

test('copie locale : une photo en attente s\'affiche aussitôt, mêmes règles que le serveur', () => {
  const state = sample();
  assert.equal(addLocalCardPhoto(state, { cardId: 'k1', photoId: 'f2', seq: 7, at: NOW }, ME), true);
  const added = state.cards.get('k1').photos.at(-1);
  assert.deepEqual(added, { id: 'f2', localSeq: 7, byMe: true, byName: 'Hugo', at: NOW });
  // Déjà là (la file est relue au démarrage) : pas de doublon
  assert.equal(addLocalCardPhoto(state, { cardId: 'k1', photoId: 'f2', seq: 7 }, ME), false);
  // Carte qu'il ne peut pas modifier, carte inconnue ou supprimée : rien
  assert.equal(addLocalCardPhoto(state, { cardId: 'k2', photoId: 'f3', seq: 8 }, ME), false);
  assert.equal(addLocalCardPhoto(state, { cardId: 'k9', photoId: 'f3', seq: 8 }, ME), false);
  apply(state, { type: 'card.delete', cardId: 'k1' });
  assert.equal(addLocalCardPhoto(state, { cardId: 'k1', photoId: 'f3', seq: 8 }, ME), false);
  // « Lecture seule » : jamais
  const reader = sample('reader');
  assert.equal(addLocalCardPhoto(reader, { cardId: 'k1', photoId: 'f3', seq: 8 }, ME), false);
  // Dix au plus
  const full = sample();
  for (let n = 2; n <= PHOTOS_PER_CARD_MAX; n += 1) assert.equal(addLocalCardPhoto(full, { cardId: 'k1', photoId: `f${n}`, seq: n }, ME), true);
  assert.equal(full.cards.get('k1').photos.length, PHOTOS_PER_CARD_MAX);
  assert.equal(addLocalCardPhoto(full, { cardId: 'k1', photoId: 'f99', seq: 99 }, ME), false);
});

test('copie locale : retirer une photo (droit de modifier la carte) ; une copie de carte part sans photos', () => {
  const state = sample();
  addLocalCardPhoto(state, { cardId: 'k1', photoId: 'f2', seq: 7 }, ME);
  apply(state, { type: 'photo.delete', cardId: 'k1', photoId: 'f2' });
  assert.deepEqual(photoIds(state, 'k1'), ['f1'], 'photo en attente retirée');
  apply(state, { type: 'photo.delete', cardId: 'k1', photoId: 'f1' });
  assert.deepEqual(photoIds(state, 'k1'), [], 'photo envoyée retirée');
  // « Lecture seule » : rien ne change
  const reader = sample('reader');
  apply(reader, { type: 'photo.delete', cardId: 'k1', photoId: 'f1' });
  assert.deepEqual(photoIds(reader, 'k1'), ['f1']);
  // Dupliquer : la copie n'a aucune photo
  const copy = sample();
  apply(copy, { type: 'card.duplicate', cardId: 'k1', newCardId: 'k3', title: 'Copie' });
  assert.deepEqual(photoIds(copy, 'k3'), []);
  assert.deepEqual(photoIds(copy, 'k1'), ['f1'], 'l\'originale garde les siennes');
});

// File d'attente avec un faux réseau qui note les envois
function fakeQueue() {
  const calls = [];
  const dropped = [];
  const queue = createQueue({
    storage: memoryLocal(),
    transport: {
      sendOps: async (ops) => { calls.push(['ops', ops.map((op) => op.type)]); return ops.map(() => ({ status: 200 })); },
      putPhoto: async () => calls.push(['photo']),
      deletePhoto: async () => calls.push(['photoDelete']),
      putCardPhoto: async (cardId, photoId) => calls.push(['cardPhoto', cardId, photoId]),
    },
    timers: { setTimeout: () => 1, clearTimeout: () => {} },
    delay: () => 1000,
    events: { dropped: (entry) => dropped.push(entry) },
  });
  return { queue, calls, dropped };
}

test('file d\'attente : la photo d\'une carte part par putCardPhoto, dans l\'ordre', async () => {
  const { queue, calls } = fakeQueue();
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'card.create', cardId: 'k1' } });
  await queue.add({ kind: 'cardPhoto', cardId: 'k1', photoId: 'f1', blob: JPEG });
  assert.equal(await queue.flush(), 'done');
  assert.deepEqual(calls, [['ops', ['card.create']], ['cardPhoto', 'k1', 'f1']]);
  assert.equal(queue.count(), 0);
});

test('file d\'attente : une photo retirée plus loin dans la file n\'est jamais envoyée', async () => {
  const { queue, calls, dropped } = fakeQueue();
  await queue.add({ kind: 'cardPhoto', cardId: 'k1', photoId: 'f1', blob: JPEG });
  await queue.add({ kind: 'cardPhoto', cardId: 'k1', photoId: 'f2', blob: JPEG });
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'photo.delete', cardId: 'k1', photoId: 'f1' } });
  assert.equal(await queue.flush(), 'done');
  assert.deepEqual(calls, [['cardPhoto', 'k1', 'f2'], ['ops', ['photo.delete']]], 'f1 abandonnée, f2 envoyée');
  assert.deepEqual(dropped.map((entry) => entry.photoId), ['f1']);
});

test('de bout en bout : photo prise hors ligne, puis retirée hors ligne ; le serveur suit', async (t) => {
  const app = await startTestApp(t);
  await setupAdmin(app);
  const leaId = await addUser(app.db, { username: 'lea', password: 'MotDePasse-lea' });
  app.db.prepare('UPDATE users SET projects_enabled = 1, display_name = ? WHERE id = ?').run('Léa', leaId);
  const lea = app.client();
  await login(lea, 'lea', 'MotDePasse-lea');
  const cookie = () => [...lea.jar].map(([n, v]) => `${n}=${v}`).join('; ');
  const net = { online: false };
  const call = async (method, url, body, type) => {
    if (!net.online) throw Object.assign(new Error('Impossible de joindre Listo.'), { status: undefined });
    const res = await fetch(`${app.base}${url}`, { method, headers: { cookie: cookie(), origin: ORIGIN, 'content-type': type }, body });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(data?.error ?? 'refus'), { status: res.status });
    return data;
  };
  const queue = createQueue({
    storage: memoryLocal(),
    transport: {
      sendOps: async (ops) => (await call('POST', '/api/ops', JSON.stringify({ ops }), 'application/json')).results,
      putCardPhoto: (cardId, photoId, jpeg) => call('PUT', `/api/cards/${cardId}/photos/${photoId}`, jpeg, 'image/jpeg'),
    },
    timers: { setTimeout: () => 1, clearTimeout: () => {} },
    delay: () => 1000,
  });
  // Projet et carte créés hors ligne, deux photos, la première retirée
  const [projectId, columnId, cardId, keep, removed] = [uuid(), uuid(), uuid(), uuid(), uuid()];
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'project.create', projectId, name: 'Salle de bain', columns: [{ columnId, name: 'À faire' }] } });
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'card.create', projectId, cardId, columnId, title: 'Carrelage' } });
  await queue.add({ kind: 'cardPhoto', cardId, photoId: removed, blob: JPEG });
  await queue.add({ kind: 'cardPhoto', cardId, photoId: keep, blob: JPEG });
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'photo.delete', cardId, photoId: removed } });
  assert.equal(await queue.flush(), 'offline');
  assert.equal(queue.count(), 5, 'tout attend');
  net.online = true;
  assert.equal(await queue.flush(), 'done');
  assert.equal(queue.count(), 0);
  const rows = app.db.prepare('SELECT id FROM card_photos WHERE card_id = ?').pluck().all(cardId);
  assert.deepEqual(rows, [keep], 'seule la photo gardée est sur le serveur');
  const sync = (await lea.get('/api/sync')).body;
  assert.deepEqual(sync.cards.find((card) => card.id === cardId).photos.map((photo) => photo.id), [keep]);
});
