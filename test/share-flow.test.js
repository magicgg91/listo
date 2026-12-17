// Partage aligné (décision du 24 novembre 2026, option « B ») : une seule
// entrée « Partager » dans les menus (propriétaire) ou « Personnes » (les
// autres), un petit choix « Avec des personnes de Listo » / « Par un lien
// temporaire », puis deux feuilles ; plus de partage dans les formulaires
// de liste ; le destinataire d'une liste d'envies reste membre d'office.
//
// Règles pures (public/js/sharing.js), lecture du code des écrans (comme
// les autres tests d'écran), et vérifications sur le serveur : routes
// inchangées, droits inchangés, destinataire gardé.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { shareEntry, peopleSummary, linkSummary, linksActive, linkName, linkExpiryLine, linkOpensLine, linkLastOpened, membersPayload, membersChanged } from '../public/js/sharing.js';
import { emptyState, applyOp } from '../public/js/store.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const uuid = () => crypto.randomUUID();
const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
// Code sans les commentaires de fin de ligne
const code = (file) => read(file).split('\n').map((line) => line.replace(/\/\/.*$/, '')).join('\n');
const HOUR = 60 * 60 * 1000;
const NOW = Date.parse('2026-11-24T10:00:00Z');

test('entrée des menus selon le rôle : « Partager » (propriétaire), « Personnes » (les autres)', () => {
  assert.deepEqual(shareEntry({ owner: true }), { icon: 'users', label: 'Partager' });
  assert.deepEqual(shareEntry({ owner: false }), { icon: 'users', label: 'Personnes' });
  // Note ouverte : son bouton « Personnes » est déjà dans la barre
  assert.equal(shareEntry({ owner: false, withPeople: false }), null);
  assert.deepEqual(shareEntry({ owner: true, withPeople: false }), { icon: 'users', label: 'Partager' });
  // Listes : la même entrée aux deux endroits (menu ⋮ de la liste, ⋯ de la carte), pour chaque rôle
  const actions = code('public/js/screens/list-actions.js');
  assert.match(actions, /const share = \{ \.\.\.shareEntry\(\{ owner: Boolean\(list\.isOwner\) && mayShareOwn\(app\.user\?\.role\) && !isArchivedList\(list\) \}\), onSelect: \(\) => openListShare\(list\.id\) \};/);
  assert.match(actions, /wishes \? null : duplicate,\s*share,\s*mute,/);
  assert.match(actions, /\[duplicate, share, mute, pushMute, leave\] : \[share, mute, pushMute, priceAlert, leave\]/);
  assert.doesNotMatch(actions, /partagerLien|openShareSheet/);
  // Notes : une seule entrée, plus de « Lien public » à part
  const notes = code('public/js/screens/notes.js');
  assert.match(notes, /\(owner \|\| shared\) && !note\.deletedAt \? sharing\(note, owner, withPeople\) : null,/);
  assert.doesNotMatch(notes, /lienPublic'\), onSelect|openNoteLinkSheet/);
  for (const key of ['menu.partagerLien', 'notes.menu.lienPublic', 'notes.menu.partager', 'notes.menu.personnes']) assert.ok(!(key in fr), key);
  // Barre d'une note ouverte : le bouton des personnes ouvre le même parcours
  assert.match(code('public/js/screens/note.js'), /onClick: \(\) => \{ if \(note\(\)\) openNoteShare\(noteId\); \},/);
});

test('choix : la ligne des personnes dit avec qui c\'est partagé', () => {
  const me = { id: 1, displayName: 'Gabriel', isOwner: true, active: true };
  assert.equal(peopleSummary([me], 1), 'Seulement vous');
  assert.equal(peopleSummary([me, { id: 2, displayName: 'Léa', active: true }], 1), 'Léa');
  assert.equal(peopleSummary([me, { id: 3, displayName: 'Zoé', active: true }, { id: 2, displayName: 'Léa', active: true }], 1), 'Léa et Zoé');
  // Un compte désactivé n'est pas compté
  assert.equal(peopleSummary([me, { id: 2, displayName: 'Léa', active: true }, { id: 4, displayName: 'Hugo', active: false }], 1), 'Léa');
  const four = ['Léa', 'Zoé', 'Hugo', 'Marc'].map((displayName, i) => ({ id: i + 2, displayName, active: true }));
  assert.equal(peopleSummary([me, ...four.slice(0, 3)], 1), 'Hugo, Léa et Zoé');
  assert.equal(peopleSummary([me, ...four], 1), 'Hugo, Léa et 2 autres personnes');
  assert.equal(peopleSummary(null, 1), 'Seulement vous');
});

test('choix : la ligne du lien dit son état (aucun, expiration, sans limite, mot de passe), d\'après ce que le téléphone sait déjà', () => {
  assert.deepEqual(linkSummary(null, { now: NOW }), { active: false, text: 'Aucun lien' });
  assert.deepEqual(linkSummary(undefined, { now: NOW }), { active: false, text: 'Aucun lien' });
  // Un seul lien (publicLink { count, expiresAt, until }, server/shares.js linksBadge)
  const one = (ms) => {
    const at = ms === null ? null : new Date(NOW + ms).toISOString();
    return { count: 1, expiresAt: at, until: at };
  };
  // Expiré selon l'heure du téléphone : plus de lien
  assert.deepEqual(linkSummary(one(-1000), { now: NOW }), { active: false, text: 'Aucun lien' });
  assert.equal(linksActive(one(-1000), NOW), false);
  assert.equal(linksActive(one(1000), NOW), true);
  assert.equal(linksActive(null, NOW), false);
  assert.deepEqual(linkSummary(one(6 * 24 * HOUR), { now: NOW }), { active: true, text: 'Lien actif · expire dans 6 jours' });
  assert.equal(linkSummary(one(24 * HOUR), { now: NOW }).text, 'Lien actif · expire dans 24 heures');
  assert.equal(linkSummary(one(5 * HOUR), { now: NOW }).text, 'Lien actif · expire dans 5 heures');
  assert.equal(linkSummary(one(90 * 60 * 1000), { now: NOW }).text, 'Lien actif · expire dans 90 minutes');
  assert.equal(linkSummary(one(1000), { now: NOW }).text, 'Lien actif · expire dans moins d\'une minute');
  assert.deepEqual(linkSummary(one(null), { now: NOW }), { active: true, text: 'Lien actif · sans limite' });
  // Mot de passe : seulement s'il est connu
  assert.equal(linkSummary(one(6 * 24 * HOUR), { now: NOW, isProtected: true }).text, 'Lien actif · expire dans 6 jours · protégé par mot de passe');
  assert.equal(linkSummary(one(null), { now: NOW, isProtected: true }).text, 'Lien actif · sans limite · protégé par mot de passe');
  // Pas de lien : jamais « protégé »
  assert.equal(linkSummary(null, { now: NOW, isProtected: true }).text, 'Aucun lien');
  // Plusieurs liens : leur nombre et le premier qui expire (jamais de mot de passe)
  const iso = (ms) => new Date(NOW + ms).toISOString();
  assert.deepEqual(linkSummary({ count: 3, expiresAt: iso(23 * HOUR), until: null }, { now: NOW, isProtected: true }),
    { active: true, text: '3 liens actifs · le premier expire dans 23 heures' });
  assert.equal(linkSummary({ count: 2, expiresAt: null, until: null }, { now: NOW }).text, '2 liens actifs');
  // Le premier a expiré entre-temps (heure du téléphone), les autres non
  assert.equal(linkSummary({ count: 2, expiresAt: iso(-1000), until: iso(HOUR) }, { now: NOW }).text, '2 liens actifs');
  assert.equal(linksActive({ count: 2, expiresAt: iso(-2000), until: iso(-1000) }, NOW), false);
  // L'écran lit publicLink (envoyé au seul propriétaire) et les derniers liens connus ; vert ET écrit
  const panel = code('public/js/screens/share-panel.js');
  assert.match(panel, /const sameLink = item\.publicLink\?\.count === 1 && live\.length === 1 && live\[0\]\.expiresAt === item\.publicLink\.expiresAt;/);
  assert.match(panel, /const link = linkSummary\(item\.publicLink \?\? null, \{ isProtected: sameLink && Boolean\(live\[0\]\.protected\) \}\);/);
  assert.match(panel, /linkSub\.classList\.toggle\('share-choice__on', link\.active\);/);
  assert.match(read('public/css/app.css'), /\.share-choice__on \{ color: var\(--color-success-ink\); \}/);
});

test('plusieurs liens : nom par défaut, expiration, ouvertures, lus par la feuille des liens', () => {
  // NOW est en heure locale de Paris (TZ du test) : le jour et l'heure affichés en dépendent
  const now = Date.parse('2026-12-14T10:00:00');
  const at = (text) => new Date(text).toISOString();
  const link = { name: null, createdAt: at('2026-12-14T08:00:00'), expiresAt: at('2026-12-21T10:00:00'), protected: false, opens: 0, lastOpenedAt: null };
  assert.equal(linkName(link, now), 'Lien du 14 déc.');
  assert.equal(linkName({ ...link, name: 'Belle-famille' }, now), 'Belle-famille');
  assert.equal(linkName({ ...link, createdAt: at('2025-11-30T08:00:00') }, now), 'Lien du 30 nov. 2025');
  assert.equal(linkExpiryLine(link, now), 'Expire dans 7 jours');
  assert.equal(linkExpiryLine({ ...link, protected: true }, now), 'Expire dans 7 jours · mot de passe');
  assert.equal(linkExpiryLine({ ...link, expiresAt: null }, now), 'Sans limite');
  assert.equal(linkExpiryLine({ ...link, expiresAt: at('2026-12-15T09:00:00') }, now), 'Expire dans 23 heures');
  assert.equal(linkExpiryLine({ ...link, expiresAt: at('2026-12-10T10:00:00') }, now), 'Expiré le 10 déc.');
  assert.equal(linkOpensLine(link, now), 'Jamais ouvert');
  assert.equal(linkOpensLine({ ...link, opens: 12, lastOpenedAt: at('2026-12-13T18:42:00') }, now), 'Ouvert 12 fois · hier à 18:42');
  assert.equal(linkOpensLine({ ...link, opens: 1, lastOpenedAt: at('2026-12-14T09:05:00') }, now), 'Ouvert 1 fois · à 09:05');
  assert.equal(linkOpensLine({ ...link, opens: 3, lastOpenedAt: at('2026-12-08T09:05:00') }, now), 'Ouvert 3 fois · le 8 déc.');
  assert.equal(linkLastOpened(at('2026-12-14T09:05:00'), now, { long: true }), 'aujourd\'hui à 09:05');
  // La feuille : une ligne par lien, « Nouveau lien », plafond, lien expiré grisé ; jamais de curseur automatique
  const share = code('public/js/screens/share.js');
  assert.match(share, /class: `row tap share-link\$\{expired \? ' share-link--expired' : ''\}`/);
  assert.match(share, /disabled: off \|\| full, onClick: \(\) => openCreate\(\)/);
  assert.match(share, /t\('partage\.liens\.compte', \{ count: links\.length, max \}\)/);
  assert.match(share, /post\(url, \{ name: nameInput\.value\.trim\(\) \|\| null, durationHours, protect \}\)/);
  assert.match(share, /del\(shareUrl\)/);
  assert.doesNotMatch(share, /\.focus\(|autofocus|data-initial-focus/);
  // Le mot de passe n'est jamais gardé avec les liens
  assert.match(share, /const withoutPassword = \(\{ password, \.\.\.link \}\) => link;/);
  assert.match(share, /const remember = \(\) => lastKnown\.set\(key, links\.map\(withoutPassword\)\);/);
});

test('feuille des personnes : ce que « OK » envoie (destinataire toujours « Peut modifier ») et seulement si ça change', () => {
  const rights = new Map([[2, 'modification'], [3, 'lecture']]);
  assert.deepEqual(membersPayload({ guests: new Set([2, 3, 4]), rights }), { userIds: [2, 3, 4], access: { 2: 'modification', 3: 'lecture', 4: 'lecture' } });
  // Destinataire d'une liste d'envies : « Peut modifier », même si un autre droit traînait
  assert.deepEqual(membersPayload({ guests: new Set([5, 2]), rights: new Map([[5, 'lecture']]), beneficiaryId: 5 }), { userIds: [5, 2], access: { 5: 'modification', 2: 'lecture' } });
  const members = [{ id: 1, isOwner: true, access: 'modification' }, { id: 2, isOwner: false, access: 'modification' }];
  assert.equal(membersChanged(members, { userIds: [2], access: { 2: 'modification' } }), false);
  assert.equal(membersChanged(members, { userIds: [2], access: { 2: 'lecture' } }), true);
  assert.equal(membersChanged(members, { userIds: [], access: {} }), true);
  assert.equal(membersChanged(members, { userIds: [2, 3], access: { 2: 'modification', 3: 'lecture' } }), true);
  // Le choix : moi verrouillé, le destinataire membre verrouillé, puis les cases
  const picker = code('public/js/screens/share-picker.js');
  assert.match(picker, /const lockedBeneficiary = beneficiaryId !== null && guests\.has\(beneficiaryId\);/);
  assert.match(picker, /return \{ element, payload: \(\) => membersPayload\(\{ guests, rights, beneficiaryId \}\) \};/);
  // « OK » : la route de la liste ou de la note, avec ce contenu ; en ligne seulement ; erreur : message, rien de changé
  const panel = code('public/js/screens/share-panel.js');
  assert.match(panel, /url: `\/api\/lists\/\$\{encodeURIComponent\(listId\)\}\/members`,/);
  assert.match(panel, /url: `\/api\/notes\/\$\{encodeURIComponent\(noteId\)\}\/members`,/);
  assert.match(panel, /beneficiaryId: \(list\) => \(isWishList\(list\) \? list\.forUserId \?\? null : null\),/);
  assert.match(panel, /if \(pendingCount\(\) \|\| !navigator\.onLine\) \{\s*error\.show\(t\('partage\.personnes\.horsLigne'\)\);\s*return;\s*\}\s*await put\(subject\.url, payload\);\s*await refreshData\(\{ quiet: true \}\);\s*sheet\.close\(\);/);
  assert.match(panel, /catch \(err\) \{\s*error\.show\(t\('partage\.personnes\.echec', \{ message: errorMessage\(err\) \}\)\);/);
});

test('formulaires « Nouvelle liste » et « Modifier la liste » : plus de partage ; « Pour qui ? » reste', () => {
  const form = code('public/js/screens/list-form.js');
  assert.doesNotMatch(form, /formulaire\.partage|accessChoice|\/members`|openShareSheet|share__summary|share-label/);
  for (const key of Object.keys(fr)) assert.ok(!key.startsWith('formulaire.partage') && !key.startsWith('formulaire.droit'), key);
  assert.match(form, /forField\.hidden = !isWishList\(listType\);/);
  assert.match(form, /\.\.\.\(isWishList\(listType\) \? \{ forUserId: beneficiaryId\(\) \?\? undefined, forName: forName \?\? undefined, priceWatch: options\.prices, priceEvery \} : \{\}\),/);
});

test('copie locale : une nouvelle liste d\'envies pour Zoé a Zoé comme membre « Peut modifier », comme sur le serveur', () => {
  const state = emptyState();
  state.users = [{ id: 1, displayName: 'Gabriel' }, { id: 7, displayName: 'Zoé' }];
  const user = { id: 1, username: 'gabriel', displayName: 'Gabriel' };
  applyOp(state, { id: 'o1', type: 'list.create', listId: 'l1', name: 'Envies de Zoé', listType: 'wishes', forUserId: 7 }, { user, now: 'x' });
  assert.deepEqual(state.lists.get('l1').members.map((m) => [m.id, m.isOwner, m.access]), [[1, true, 'modification'], [7, false, 'modification']]);
  // Pour moi, ou une liste d'un autre type : moi seul
  applyOp(state, { id: 'o2', type: 'list.create', listId: 'l2', name: 'Mes envies', listType: 'wishes' }, { user, now: 'x' });
  applyOp(state, { id: 'o3', type: 'list.create', listId: 'l3', name: 'Maison', listType: 'tasks', forUserId: 7 }, { user, now: 'x' });
  assert.deepEqual(state.lists.get('l2').members.map((m) => m.id), [1]);
  assert.deepEqual(state.lists.get('l3').members.map((m) => m.id), [1]);
});

async function household(t) {
  const app = await startTestApp(t);
  const owner = await setupAdmin(app);
  const ids = {};
  const clients = {};
  for (const name of ['zoe', 'lea', 'hugo']) {
    ids[name] = await addUser(app.db, { username: name, password: `MotDePasse-${name}` });
    clients[name] = app.client();
    await login(clients[name], name, `MotDePasse-${name}`);
  }
  return { app, owner, ids, clients };
}

test('serveur : une liste d\'envies créée pour Zoé (sans aucun envoi du partage) a Zoé comme membre « Peut modifier »', async (t) => {
  const { owner, ids, clients } = await household(t);
  const listId = uuid();
  const res = await owner.post('/api/ops', { ops: [{ id: uuid(), type: 'list.create', listId, name: 'Envies de Zoé', listType: 'wishes', forUserId: ids.zoe }] });
  assert.equal(res.body.results[0].status, 200);
  const list = (await owner.get('/api/sync')).body.lists.find((l) => l.id === listId);
  assert.deepEqual(list.members.filter((m) => !m.isOwner).map((m) => [m.id, m.access]), [[ids.zoe, 'modification']]);
  assert.ok((await clients.zoe.get('/api/sync')).body.lists.some((l) => l.id === listId), 'Zoé voit sa liste');
});

test('serveur : « OK » de la feuille des personnes (liste d\'envies) garde le destinataire ; le retirer est refusé ; propriétaire seulement', async (t) => {
  const { owner, ids, clients } = await household(t);
  const listId = uuid();
  await owner.post('/api/ops', { ops: [{ id: uuid(), type: 'list.create', listId, name: 'Envies de Zoé', listType: 'wishes', forUserId: ids.zoe }] });
  const url = `/api/lists/${listId}/members`;
  // Ce que la feuille envoie : le destinataire coché (verrouillé), Léa ajoutée en lecture
  const payload = membersPayload({ guests: new Set([ids.zoe, ids.lea]), rights: new Map([[ids.lea, 'lecture']]), beneficiaryId: ids.zoe });
  assert.equal((await owner.request('PUT', url, payload)).status, 200);
  const members = (await owner.get('/api/sync')).body.lists.find((l) => l.id === listId).members;
  assert.deepEqual(members.filter((m) => !m.isOwner).map((m) => [m.id, m.access]).sort(), [[ids.zoe, 'modification'], [ids.lea, 'lecture']].sort());
  assert.equal(membersChanged(members, payload), false, 'rien à renvoyer');
  // Le destinataire ne peut pas être retiré, ni passer en lecture seule
  assert.equal((await owner.request('PUT', url, { userIds: [ids.lea], access: { [ids.lea]: 'lecture' } })).status, 400);
  assert.equal((await owner.request('PUT', url, { userIds: [ids.zoe], access: { [ids.zoe]: 'lecture' } })).status, 400);
  // Un autre membre ne change rien (même avec « Peut modifier »)
  assert.equal((await clients.zoe.request('PUT', url, { userIds: [ids.zoe, ids.hugo] })).status, 403);
  assert.equal((await clients.lea.request('PUT', url, { userIds: [ids.zoe, ids.lea, ids.hugo] })).status, 403);
});

test('serveur : « OK » pour une note : même contenu, route de la note, propriétaire seulement', async (t) => {
  const { owner, ids, clients } = await household(t);
  const noteId = uuid();
  assert.equal((await owner.post('/api/ops', { ops: [{ id: uuid(), type: 'note.create', noteId, title: 'Vacances', body: 'Gîte' }] })).body.results[0].status, 200);
  const payload = membersPayload({ guests: new Set([ids.lea, ids.hugo]), rights: new Map([[ids.lea, 'modification']]) });
  assert.equal((await owner.request('PUT', `/api/notes/${noteId}/members`, payload)).status, 200);
  const note = (await owner.get('/api/sync')).body.notes.find((n) => n.id === noteId);
  assert.deepEqual(note.members.filter((m) => !m.isOwner).map((m) => [m.id, m.access]).sort(), [[ids.lea, 'modification'], [ids.hugo, 'lecture']].sort());
  // Léa (« Peut modifier ») ne gère pas le partage ; Zoé (rien) non plus
  assert.notEqual((await clients.lea.request('PUT', `/api/notes/${noteId}/members`, { userIds: [ids.lea, ids.zoe] })).status, 200);
  assert.equal((await clients.zoe.request('PUT', `/api/notes/${noteId}/members`, { userIds: [ids.zoe] })).status, 404);
});

test('écrans du partage : aucun innerHTML ni style écrit, textes en français et en anglais (mêmes emplacements), fichiers gardés hors ligne', () => {
  for (const file of ['public/js/sharing.js', 'public/js/screens/share-panel.js', 'public/js/screens/share-picker.js', 'public/js/screens/share.js', 'public/js/screens/list-form.js']) {
    assert.doesNotMatch(code(file), /innerHTML|outerHTML|insertAdjacentHTML|\.style\b/, file);
  }
  const keys = Object.keys(fr).filter((key) => key.startsWith('partage.'));
  assert.ok(keys.length >= 70, String(keys.length));
  const slots = (value) => JSON.stringify(value).match(/\{\w+\}/g)?.sort() ?? [];
  for (const key of keys) {
    assert.ok(en[key], `${key} manque en anglais`);
    assert.deepEqual(slots(en[key]), slots(fr[key]), key);
  }
  assert.equal(fr['partage.feuille.titre'], 'Partager par un lien temporaire');
  assert.equal(fr['partage.personnes.titre'], 'Partager avec des personnes');
  const sw = read('public/sw.js');
  for (const file of ['/js/sharing.js', '/js/screens/share-panel.js', '/js/screens/share-picker.js', '/js/screens/share.js']) assert.ok(sw.includes(`'${file}',`), file);
  assert.match(sw, /const VERSION = `v(16[7-9]|1[7-9]\d|[2-9]\d\d)-/);
});
