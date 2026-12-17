// Photos des notes, côté téléphone : copie locale (addLocalNotePhoto,
// opération note.photo.delete) et file d'attente (élément « notePhoto »
// envoyé par putNotePhoto ; jamais envoyé quand la photo est retirée ou la
// note effacée plus loin dans la file).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { emptyState, applyOp, addLocalNotePhoto } from '../public/js/store.js';
import { PHOTOS_PER_NOTE_MAX } from '../public/js/notes.js';
import { createQueue } from '../public/js/queue.js';
import { memoryLocal } from '../public/js/localdb.js';

const uuid = () => crypto.randomUUID();
const NOW = '2026-12-16T10:00:00.000Z';
const ME = { id: 3, displayName: 'Hugo' };
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

// Une note telle que le serveur la décrit, avec une photo déjà envoyée
function sample(access = 'edit') {
  const state = emptyState();
  state.notes.set('n1', {
    id: 'n1', title: 'Vacances', body: 'Valise', access, version: 1, createdAt: NOW, updatedAt: NOW, deletedAt: null,
    labelIds: [], members: [], photos: [{ id: 'f1', byMe: false, byName: 'Léa', at: NOW, width: 640, height: 480, bytes: 1000 }],
  });
  return state;
}
const apply = (state, op) => applyOp(state, { id: uuid(), ...op }, { user: ME, now: NOW });
const photoIds = (state) => state.notes.get('n1').photos.map((photo) => photo.id);

test('copie locale : une photo en attente s\'affiche aussitôt, mêmes règles que le serveur', () => {
  const state = sample();
  assert.equal(addLocalNotePhoto(state, { noteId: 'n1', photoId: 'f2', seq: 7, at: NOW }, ME), true);
  assert.deepEqual(state.notes.get('n1').photos.at(-1), { id: 'f2', localSeq: 7, byMe: true, byName: 'Hugo', at: NOW });
  // Déjà là (la file est relue au démarrage) : pas de doublon
  assert.equal(addLocalNotePhoto(state, { noteId: 'n1', photoId: 'f2', seq: 7 }, ME), false);
  // Note inconnue : rien
  assert.equal(addLocalNotePhoto(state, { noteId: 'n9', photoId: 'f3', seq: 8 }, ME), false);
  // « Lecture seule » : jamais
  assert.equal(addLocalNotePhoto(sample('read'), { noteId: 'n1', photoId: 'f3', seq: 8 }, ME), false);
  // Le propriétaire : oui
  assert.equal(addLocalNotePhoto(sample('owner'), { noteId: 'n1', photoId: 'f3', seq: 8 }, ME), true);
  // Note dans la corbeille : rien
  const trashed = sample('owner');
  trashed.notes.set('n1', { ...trashed.notes.get('n1'), deletedAt: NOW });
  assert.equal(addLocalNotePhoto(trashed, { noteId: 'n1', photoId: 'f3', seq: 8 }, ME), false);
  // Dix au plus
  const full = sample();
  for (let n = 2; n <= PHOTOS_PER_NOTE_MAX; n += 1) assert.equal(addLocalNotePhoto(full, { noteId: 'n1', photoId: `f${n}`, seq: n }, ME), true);
  assert.equal(full.notes.get('n1').photos.length, PHOTOS_PER_NOTE_MAX);
  assert.equal(addLocalNotePhoto(full, { noteId: 'n1', photoId: 'f99', seq: 99 }, ME), false);
});

test('copie locale : retirer une photo (droit de modifier la note seulement)', () => {
  const state = sample();
  addLocalNotePhoto(state, { noteId: 'n1', photoId: 'f2', seq: 7 }, ME);
  apply(state, { type: 'note.photo.delete', noteId: 'n1', photoId: 'f2' });
  assert.deepEqual(photoIds(state), ['f1'], 'photo en attente retirée');
  apply(state, { type: 'note.photo.delete', noteId: 'n1', photoId: 'f1' });
  assert.deepEqual(photoIds(state), [], 'photo envoyée retirée');
  // « Lecture seule » : rien ne change
  const reader = sample('read');
  apply(reader, { type: 'note.photo.delete', noteId: 'n1', photoId: 'f1' });
  assert.deepEqual(photoIds(reader), ['f1']);
  // Une nouvelle note commence sans photo
  const fresh = emptyState();
  apply(fresh, { type: 'note.create', noteId: 'n2', title: 'Neuve', body: '' });
  assert.deepEqual(fresh.notes.get('n2').photos, []);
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
      putCardPhoto: async () => calls.push(['cardPhoto']),
      putNotePhoto: async (noteId, photoId) => calls.push(['notePhoto', noteId, photoId]),
    },
    timers: { setTimeout: () => 1, clearTimeout: () => {} },
    delay: () => 1000,
    events: { dropped: (entry) => dropped.push(entry) },
  });
  return { queue, calls, dropped };
}

test('file d\'attente : la photo d\'une note part par putNotePhoto, dans l\'ordre', async () => {
  const { queue, calls } = fakeQueue();
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'note.create', noteId: 'n1' } });
  await queue.add({ kind: 'notePhoto', noteId: 'n1', photoId: 'f1', blob: JPEG });
  assert.equal(await queue.flush(), 'done');
  assert.deepEqual(calls, [['ops', ['note.create']], ['notePhoto', 'n1', 'f1']]);
  assert.equal(queue.count(), 0);
});

test('file d\'attente : une photo retirée, ou dont la note est effacée, plus loin dans la file n\'est jamais envoyée', async () => {
  const { queue, calls, dropped } = fakeQueue();
  await queue.add({ kind: 'notePhoto', noteId: 'n1', photoId: 'f1', blob: JPEG });
  await queue.add({ kind: 'notePhoto', noteId: 'n1', photoId: 'f2', blob: JPEG });
  await queue.add({ kind: 'notePhoto', noteId: 'n2', photoId: 'f3', blob: JPEG });
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'note.photo.delete', noteId: 'n1', photoId: 'f1' } });
  await queue.add({ kind: 'op', op: { id: uuid(), type: 'note.purge', noteIds: ['n2'] } });
  assert.equal(await queue.flush(), 'done');
  assert.deepEqual(calls, [['notePhoto', 'n1', 'f2'], ['ops', ['note.photo.delete', 'note.purge']]]);
  assert.deepEqual(dropped.map((entry) => entry.photoId).sort(), ['f1', 'f3']);
});
