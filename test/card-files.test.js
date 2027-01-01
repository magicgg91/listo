// Fichiers joints aux cartes (29 décembre 2026, migration 78) : envoi
// (PUT /api/cards/:cardId/files/:fileId?name=…), téléchargement (GET,
// toujours en pièce jointe, type neutre, nosniff, sandbox), PDF ouvert dans
// le navigateur (GET …/pdf, seulement un PDF), retrait par la file
// (opération file.delete). Tout type accepté, 10 Mo, 20 par carte ; nom
// nettoyé, famille lue dans le contenu ; droits des quatre rôles, non-membre
// et Admin non membre (404) ; synchronisation, historique ; carte effacée
// pour de bon (fichier effacé) ; outils des assistants IA (read_card,
// read_card_file, add_card_file, remove_card_file) ; export et import.
//
// Foyer : Léa (propriétaire), Zoé (« Peut modifier »), Hugo (Contributeur),
// Marc (« Lecture seule »), Paul (n'a rien), Gabriel (Admin, n'a rien).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login, tempDir, databaseAt, ORIGIN } from './helpers.js';
import { connect, claude, data } from './mcp-helpers.js';
import { openDatabase, schemaVersion } from '../server/db.js';
import { fileKindOf, contentDisposition } from '../server/card-files.js';
import { FILE_BY_ASSISTANT_MAX } from '../server/mcp-projects.js';
import { FILES_PER_CARD_MAX, CARD_FILE_MAX_BYTES, CARD_EVENT_TYPES, cleanFileName, fileFamily } from '../public/js/projects.js';

const uuid = () => crypto.randomUUID();
const PEOPLE = [['lea', 'Léa'], ['zoe', 'Zoé'], ['hugo', 'Hugo'], ['marc', 'Marc'], ['paul', 'Paul']];
const PDF = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n', 'latin1');
const SCRIPT = Buffer.from('#!/bin/sh\necho "Bonjour"\n', 'utf8');
const toolError = (res) => (res.body.result?.isError ? res.body.result.content[0].text : null);

async function household(t, { mcp = false } = {}) {
  const app = await startTestApp(t, mcp ? { config: { mcp: true } } : {});
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1 } };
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
    return res.body.results[0];
  };
  const projectId = uuid();
  assert.equal((await one('lea', { type: 'project.create', projectId, name: 'Salle de bain' })).status, 200);
  const shared = await people.lea.client.request('PUT', `/api/projects/${projectId}/members`, {
    userIds: [people.zoe.id, people.hugo.id, people.marc.id],
    access: { [people.zoe.id]: 'modification', [people.hugo.id]: 'contribution', [people.marc.id]: 'lecture' },
  });
  assert.equal(shared.status, 200, shared.text);
  const col = app.db.prepare('SELECT id FROM project_columns WHERE project_id = ? ORDER BY position').pluck().get(projectId);
  const card = async (who = 'lea') => {
    const cardId = uuid();
    assert.equal((await one(who, { type: 'card.create', projectId, cardId, columnId: col, title: 'Choisir le carrelage' })).status, 200);
    return cardId;
  };
  const headers = (who) => ({ origin: ORIGIN, cookie: [...people[who].client.jar].map(([n, v]) => `${n}=${v}`).join('; ') });
  const upload = async (who, cardId, { name = 'devis.pdf', body = PDF, fileId = uuid() } = {}) => {
    const res = await fetch(`${app.base}/api/cards/${cardId}/files/${fileId}?name=${encodeURIComponent(name)}`, {
      method: 'PUT', headers: { ...headers(who), 'content-type': 'application/octet-stream' }, body,
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: res.status, body: json, fileId };
  };
  const download = async (who, cardId, fileId, suffix = '') => {
    const res = await fetch(`${app.base}/api/cards/${cardId}/files/${fileId}${suffix}`, { headers: headers(who) });
    return { status: res.status, headers: res.headers, body: Buffer.from(await res.arrayBuffer()) };
  };
  const sync = async (who) => (await people[who].client.get('/api/sync')).body;
  return { app, people, one, projectId, col, card, upload, download, sync };
}

test('fichiers : famille lue dans le contenu, nom nettoyé, en-tête de téléchargement', () => {
  assert.equal(fileKindOf(PDF), 'pdf');
  assert.equal(fileKindOf(SCRIPT), 'text');
  assert.equal(fileKindOf(Buffer.from('café\n', 'utf8')), 'text');
  assert.equal(fileKindOf(Buffer.from([0x63, 0x61, 0xe9])), 'other', 'pas de l\'UTF-8');
  assert.equal(fileKindOf(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00])), 'other', 'un octet nul');
  assert.equal(cleanFileName('../../etc/passwd'), 'passwd');
  assert.equal(cleanFileName('C:\\Users\\lea\\devis.PDF'), 'devis.PDF');
  assert.equal(cleanFileName('a\u202egpj.exe'), 'agpj.exe', 'inversion du sens retirée');
  assert.equal(cleanFileName('  \n '), null);
  assert.equal(cleanFileName('..'), null);
  const long = cleanFileName(`${'x'.repeat(200)}.sh`);
  assert.equal([...long].length, 120);
  assert.ok(long.endsWith('.sh'));
  assert.equal(fileFamily({ kind: 'text', name: 'install.sh' }), 'script');
  assert.equal(fileFamily({ kind: 'text', name: 'notes.txt' }), 'text');
  assert.equal(fileFamily({ kind: 'pdf', name: 'x.pdf' }), 'pdf');
  const header = contentDisposition('attachment', 'Devis "final"\r\n€.pdf');
  assert.doesNotMatch(header, /[\r\n]/);
  assert.match(header, /^attachment; filename="Devis _final____.pdf"; filename\*=UTF-8''Devis%20%22final%22%0D%0A%E2%82%AC\.pdf$/);
});

test('fichiers : envoi, téléchargement protégé, PDF dans le navigateur, membres seulement', async (t) => {
  const h = await household(t);
  const cardId = await h.card();
  const sent = await h.upload('lea', cardId, { name: 'Devis plombier.pdf' });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.deepEqual(sent.body.file, { id: sent.fileId, name: 'Devis plombier.pdf', kind: 'pdf', bytes: PDF.length, byMe: true, byName: 'Léa', at: sent.body.file.at });
  // Gardé sous son identifiant, jamais sous le nom envoyé
  assert.deepEqual(fs.readdirSync(h.app.cardFilesDir), [`${sent.fileId}.bin`]);

  for (const who of ['lea', 'zoe', 'hugo', 'marc']) {
    const got = await h.download(who, cardId, sent.fileId);
    assert.equal(got.status, 200, who);
    assert.ok(got.body.equals(PDF));
    assert.equal(got.headers.get('content-type'), 'application/octet-stream');
    assert.match(got.headers.get('content-disposition'), /^attachment; filename="Devis plombier.pdf"/);
    assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
    assert.match(got.headers.get('content-security-policy'), /^sandbox; default-src 'none'$/);
    assert.equal(got.headers.get('cache-control'), 'no-store');
  }
  // PDF dans le lecteur du navigateur : type PDF, jamais dans un cadre
  const pdf = await h.download('marc', cardId, sent.fileId, '/pdf');
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.match(pdf.headers.get('content-disposition'), /^inline; /);
  assert.equal(pdf.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(pdf.headers.get('content-security-policy'), "frame-ancestors 'none'");
  // Un script n'est jamais servi en ligne
  const script = await h.upload('lea', cardId, { name: 'install.sh', body: SCRIPT });
  assert.equal(script.body.file.kind, 'text');
  assert.equal((await h.download('lea', cardId, script.fileId, '/pdf')).status, 404);
  // Un faux PDF (nommé .pdf, contenu HTML) : un texte, jamais servi comme PDF
  const fake = await h.upload('lea', cardId, { name: 'piege.pdf', body: Buffer.from('<script>alert(1)</script>') });
  assert.equal(fake.body.file.kind, 'text');
  assert.equal((await h.download('lea', cardId, fake.fileId, '/pdf')).status, 404);

  for (const who of ['paul', 'gabriel']) assert.equal((await h.download(who, cardId, sent.fileId)).status, 404, who);
  const other = await h.card();
  assert.equal((await h.download('lea', other, sent.fileId)).status, 404, 'cherché DANS la carte');
  assert.equal((await h.download('lea', cardId, 'pas-un-uuid')).status, 404);
});

test('fichiers : droits d\'ajout et de retrait des quatre rôles', async (t) => {
  const h = await household(t);
  const leaCard = await h.card('lea');
  const hugoCard = await h.card('hugo');
  assert.equal((await h.upload('lea', leaCard)).status, 200);
  assert.equal((await h.upload('zoe', leaCard)).status, 200);
  assert.equal((await h.upload('hugo', hugoCard)).status, 200);
  const refused = await h.upload('hugo', leaCard);
  assert.equal(refused.status, 403);
  assert.equal(refused.body.code, 'ops.carteModifierSiennes');
  assert.equal((await h.upload('marc', leaCard)).status, 403);
  assert.equal((await h.upload('paul', leaCard)).status, 404);
  assert.equal((await h.upload('gabriel', leaCard)).status, 404);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_files').pluck().get(), 3);
  assert.equal(fs.readdirSync(h.app.cardFilesDir).length, 3, 'aucun fichier pour un refus');

  const fileId = h.app.db.prepare('SELECT id FROM card_files WHERE card_id = ? ORDER BY created_at LIMIT 1').pluck().get(leaCard);
  assert.equal((await h.one('marc', { type: 'file.delete', cardId: leaCard, fileId })).status, 403);
  assert.equal((await h.one('hugo', { type: 'file.delete', cardId: leaCard, fileId })).status, 403);
  assert.equal((await h.one('paul', { type: 'file.delete', cardId: leaCard, fileId })).status, 404);
  assert.equal((await h.one('zoe', { type: 'file.delete', cardId: hugoCard, fileId })).status, 404, 'cherché dans la carte');
  assert.equal((await h.one('zoe', { type: 'file.delete', cardId: leaCard, fileId })).status, 200);
  assert.equal(fs.existsSync(path.join(h.app.cardFilesDir, `${fileId}.bin`)), false, 'fichier effacé');
  assert.equal((await h.one('zoe', { type: 'file.delete', cardId: leaCard, fileId })).status, 200, 'rejouée : rien ne change');
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_files').pluck().get(), 2);
});

test('fichiers : nom exigé, vide refusé, 10 Mo, 20 par carte, envoi rejoué', async (t) => {
  const h = await household(t);
  const cardId = await h.card();
  const noName = await h.upload('lea', cardId, { name: '' });
  assert.equal(noName.status, 400);
  assert.equal(noName.body.code, 'ops.fichierNomInvalide');
  assert.equal((await h.upload('lea', cardId, { name: '..' })).status, 400);
  assert.equal((await h.upload('lea', cardId, { body: Buffer.alloc(0) })).status, 400);
  assert.equal((await h.upload('lea', cardId, { body: Buffer.alloc(CARD_FILE_MAX_BYTES + 1, 0x41) })).status, 413);
  assert.equal((await h.upload('lea', cardId, { fileId: 'pas-un-uuid' })).status, 400);
  const big = await h.upload('lea', cardId, { name: 'grand.bin', body: Buffer.alloc(CARD_FILE_MAX_BYTES, 0x00) });
  assert.equal(big.status, 200, '10 Mo tout juste');
  assert.equal(big.body.file.kind, 'other');
  // Chemin dans le nom : seul le dernier morceau reste
  const odd = await h.upload('lea', cardId, { name: '../../secrets/clé.txt', body: Buffer.from('x') });
  assert.equal(odd.body.file.name, 'clé.txt');

  const first = await h.upload('lea', cardId);
  assert.equal((await h.upload('lea', cardId, { fileId: first.fileId })).status, 200, 'rejoué');
  const other = await h.card();
  assert.equal((await h.upload('lea', other, { fileId: first.fileId })).status, 409);
  for (let n = h.app.db.prepare('SELECT COUNT(*) FROM card_files WHERE card_id = ?').pluck().get(cardId); n < FILES_PER_CARD_MAX; n += 1) {
    assert.equal((await h.upload('lea', cardId)).status, 200);
  }
  const full = await h.upload('lea', cardId);
  assert.equal(full.status, 400);
  assert.equal(full.body.code, 'ops.fichiersCarteLimite');
});

test('fichiers : synchronisation, historique, carte supprimée, restaurée, effacée, dupliquée', async (t) => {
  const h = await household(t);
  const cardId = await h.card();
  const sent = await h.upload('zoe', cardId, { name: 'notes.txt', body: Buffer.from('Carrelage gris\n') });
  const synced = (await h.sync('marc')).cards.find((c) => c.id === cardId);
  assert.deepEqual(synced.files.map((f) => [f.id, f.name, f.kind, f.byName, f.byMe]), [[sent.fileId, 'notes.txt', 'text', 'Zoé', false]]);
  assert.equal(Object.keys(synced.files[0]).sort().join(), 'at,byMe,byName,bytes,id,kind,name');
  assert.equal((await h.sync('zoe')).cards.find((c) => c.id === cardId).files[0].byMe, true);

  assert.equal((await h.one('lea', { type: 'file.delete', cardId, fileId: sent.fileId })).status, 200);
  const again = await h.upload('lea', cardId, { name: 'notes.txt', body: Buffer.from('v2') });
  const history = await h.people.marc.client.get(`/api/projects/${h.projectId}/cards/${cardId}/history`);
  assert.equal(history.status, 200);
  const lines = history.body.lines.filter((line) => line.type === 'file' || line.type === 'unfile');
  assert.deepEqual(lines.map((line) => [line.type, line.params.file]), [['file', 'notes.txt'], ['unfile', 'notes.txt'], ['file', 'notes.txt']]);

  // Dupliquée : les fichiers ne sont pas copiés
  const copyId = uuid();
  assert.equal((await h.one('lea', { type: 'card.duplicate', cardId, newCardId: copyId })).status, 200);
  const copy = (await h.sync('lea')).cards.find((c) => c.id === copyId);
  assert.deepEqual(copy.files, []);

  // Supprimée : plus servi ni envoyé ; restaurée : il revient
  assert.equal((await h.one('lea', { type: 'card.delete', cardId })).status, 200);
  assert.equal((await h.download('lea', cardId, again.fileId)).status, 404);
  assert.equal((await h.upload('lea', cardId)).status, 404);
  assert.equal((await h.one('lea', { type: 'card.restore', cardId })).status, 200);
  assert.equal((await h.download('marc', cardId, again.fileId)).status, 200);

  // Effacée pour de bon : la ligne et le fichier partent
  assert.equal((await h.one('lea', { type: 'card.delete', cardId })).status, 200);
  const purged = await h.people.lea.client.post(`/api/projects/${h.projectId}/cards/purge`, { cardIds: [cardId] });
  assert.equal(purged.status, 200, purged.text);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_files').pluck().get(), 0);
  assert.equal(fs.existsSync(path.join(h.app.cardFilesDir, `${again.fileId}.bin`)), false);
});

test('fichiers : projets désactivés, refus sans rien écrire', async (t) => {
  const h = await household(t);
  const cardId = await h.card();
  const sent = await h.upload('lea', cardId);
  h.app.db.prepare('UPDATE users SET projects_enabled = 0 WHERE id = ?').run(h.people.marc.id);
  assert.equal((await h.download('marc', cardId, sent.fileId)).status, 403);
  h.app.db.prepare('UPDATE users SET projects_enabled = 0 WHERE id = ?').run(h.people.zoe.id);
  assert.equal((await h.upload('zoe', cardId)).status, 403);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_files').pluck().get(), 1);
});

test('fichiers : assistants IA (lister, lire un texte, joindre, retirer), mêmes droits', async (t) => {
  const h = await household(t, { mcp: true });
  const leaCard = await h.card('lea');
  const script = await h.upload('lea', leaCard, { name: 'install.sh', body: SCRIPT });
  const pdf = await h.upload('lea', leaCard);
  const { clientId } = await connect({ app: h.app }, h.people.paul.client, h.people.paul.password);
  let appNumber = 0;
  const as = async (who, scope = 'write') => {
    const token = (await connect({ app: h.app }, h.people[who].client, h.people[who].password, { scope }, { clientId })).access_token;
    h.app.db.prepare("UPDATE oauth_grants SET app_key = ? WHERE app_key LIKE 'dcr:%'").run(`test-${++appNumber}`);
    return claude({ app: h.app }, token);
  };

  const marc = await as('marc', 'read');
  const card = data(await marc.tool('read_card', { card_id: leaCard })).card;
  assert.deepEqual(card.files.map((f) => [f.name, f.kind, f.added_by]), [['install.sh', 'text', 'Léa'], ['devis.pdf', 'pdf', 'Léa']]);
  assert.equal(Object.keys(card.files[0]).sort().join(), 'added_at,added_by,bytes,id,kind,name');
  const read = data(await marc.tool('read_card_file', { card_id: leaCard, file_id: script.fileId }));
  assert.equal(read.file.text, SCRIPT.toString('utf8'));
  assert.equal(read.file.truncated, false);
  assert.match(toolError(await marc.tool('read_card_file', { card_id: leaCard, file_id: pdf.fileId })), /pas un texte/);
  assert.match(toolError(await marc.tool('add_card_file', { card_id: leaCard, name: 'x.txt', text: 'x' })), /./, 'lecture seule');

  const lea = await as('lea');
  const added = data(await lea.tool('add_card_file', { card_id: leaCard, name: 'liste.md', text: '- carrelage\n- joints\n' }));
  assert.equal(added.file.kind, 'text');
  assert.equal(added.file.name, 'liste.md');
  const binary = data(await lea.tool('add_card_file', { card_id: leaCard, name: 'plan.pdf', data: PDF.toString('base64') }));
  assert.equal(binary.file.kind, 'pdf');
  assert.equal(h.app.db.prepare("SELECT source FROM card_events WHERE type = 'file' ORDER BY id DESC LIMIT 1").pluck().get(), 'mcp');
  assert.match(toolError(await lea.tool('add_card_file', { card_id: leaCard, name: 'x.txt', text: 'a'.repeat(FILE_BY_ASSISTANT_MAX + 1) })), /trop lourd/);

  // Hugo (Contributeur) ne modifie pas la carte de Léa
  const hugo = await as('hugo');
  assert.match(toolError(await hugo.tool('remove_card_file', { card_id: leaCard, file_id: script.fileId })), /./);
  assert.ok(h.app.db.prepare('SELECT 1 FROM card_files WHERE id = ?').get(script.fileId));
  const removed = data(await lea.tool('remove_card_file', { card_id: leaCard, file_id: script.fileId }));
  assert.equal(removed.removed, 1);
  assert.equal(h.app.db.prepare('SELECT COUNT(*) FROM card_files WHERE id = ?').pluck().get(script.fileId), 0);
  assert.equal(fs.existsSync(path.join(h.app.cardFilesDir, `${script.fileId}.bin`)), false);
  assert.match(toolError(await lea.tool('remove_card_file', { card_id: leaCard, file_id: script.fileId })), /introuvable/);
  // Paul ne voit pas la carte
  const paul = await as('paul');
  assert.match(toolError(await paul.tool('read_card_file', { card_id: leaCard, file_id: pdf.fileId })), /Carte introuvable/);
});

test('fichiers : export avec les photos et les fichiers, puis import', async (t) => {
  const h = await household(t);
  const cardId = await h.card();
  await h.upload('lea', cardId, { name: 'notes.txt', body: Buffer.from('Carrelage gris\n') });
  const summary = (await h.people.lea.client.get('/api/me/export')).body;
  assert.equal(summary.files, 1);
  assert.ok(summary.fileBytes > 0);
  const { planExport } = await import('../server/export.js');
  const lea = h.app.db.prepare("SELECT * FROM users WHERE username = 'lea'").get();
  const without = planExport(h.app.ctx, lea, { photos: false });
  const json = JSON.parse(without.find((e) => e.name === 'listo.json').text);
  const exported = json.projects[0].columns.flatMap((c) => c.cards).find((c) => c.title === 'Choisir le carrelage');
  assert.deepEqual(exported.files, [{ name: 'notes.txt', path: null, bytes: 15 }]);
  assert.ok(!without.some((e) => e.file));
  const withFiles = planExport(h.app.ctx, lea, { photos: true });
  const entry = withFiles.find((e) => e.file);
  assert.match(entry.name, /^fichiers\/Salle de bain\/Choisir le carrelage\/notes\.txt$/);
  const md = withFiles.find((e) => e.name.endsWith('Salle de bain.md')).text;
  assert.match(md, /#### Fichiers\n\n- \.\.\/fichiers\/Salle de bain\/Choisir le carrelage\/notes\.txt/);

  // Aller-retour : l'export de Léa, importé par Paul (qui ne voyait rien)
  const ticket = await h.people.lea.client.post('/api/me/export/ticket', { password: h.people.lea.password, photos: true });
  assert.equal(ticket.status, 200, ticket.text);
  const cookie = (who) => [...h.people[who].client.jar].map(([k, v]) => `${k}=${v}`).join('; ');
  const zip = await fetch(`${h.app.base}/api/me/export/download`, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN, cookie: cookie('lea') },
    body: new URLSearchParams({ ticket: ticket.body.ticket }).toString(),
  });
  assert.equal(zip.status, 200);
  const preview = await fetch(`${h.app.base}/api/me/import/fichier`, {
    method: 'POST', headers: { 'content-type': 'application/zip', origin: ORIGIN, cookie: cookie('paul') }, body: Buffer.from(await zip.arrayBuffer()),
  });
  const previewBody = await preview.json();
  assert.equal(preview.status, 200, JSON.stringify(previewBody));
  const done = await h.people.paul.client.post('/api/me/import', { ticket: previewBody.ticket });
  assert.equal(done.status, 200, done.text);
  const imported = h.app.db.prepare(`SELECT card_files.* FROM card_files JOIN cards ON cards.id = card_files.card_id
    JOIN projects ON projects.id = cards.project_id WHERE projects.owner_id = ?`).all(h.people.paul.id);
  assert.deepEqual(imported.map((f) => [f.name, f.kind, f.bytes, f.created_by]), [['notes.txt', 'text', 15, h.people.paul.id]]);
  assert.equal(fs.readFileSync(path.join(h.app.cardFilesDir, `${imported[0].id}.bin`), 'utf8'), 'Carrelage gris\n');
});

test('migration 78 : card_files, historique gardé, types file et unfile acceptés', (t) => {
  const file = path.join(tempDir(t), 'listo.db');
  const db = databaseAt(file, 77);
  db.prepare("INSERT INTO users (username, display_name, password_hash) VALUES ('lea', 'Léa', 'x')").run();
  db.prepare("INSERT INTO projects (id, owner_id, name, created_at, updated_at, changed_at) VALUES ('p', 1, 'P', 'x', 'x', 'x')").run();
  db.prepare("INSERT INTO project_columns VALUES ('c', 'p', 'C', 'c', 'gris', 1, 'x', 'x')").run();
  db.prepare("INSERT INTO cards (id, project_id, column_id, position, title, created_at, updated_at) VALUES ('k', 'p', 'c', 1, 'T', 'x', 'x')").run();
  db.prepare("INSERT INTO card_events (id, project_id, card_id, user_id, type, created_at) VALUES (41, 'p', 'k', 1, 'relate', 'x')").run();
  assert.throws(() => db.prepare("INSERT INTO card_events (project_id, card_id, type, created_at) VALUES ('p', 'k', 'file', 'x')").run(), /CHECK/);
  db.close();
  const migrated = openDatabase(file);
  t.after(() => migrated.close());
  assert.equal(schemaVersion(migrated), 83);
  assert.deepEqual(migrated.prepare('SELECT id, type FROM card_events').all(), [{ id: 41, type: 'relate' }]);
  for (const type of ['file', 'unfile']) migrated.prepare("INSERT INTO card_events (project_id, card_id, type, created_at) VALUES ('p', 'k', ?, 'x')").run(type);
  migrated.prepare("INSERT INTO card_files (id, card_id, created_by, created_at, name, kind, bytes) VALUES ('f', 'k', 1, 'x', 'a.txt', 'text', 10)").run();
  assert.throws(() => migrated.prepare("INSERT INTO card_files (id, card_id, created_at, name, kind, bytes) VALUES ('g', 'k', 'x', 'a', 'exe', 10)").run(), /CHECK/);
  assert.throws(() => migrated.prepare("INSERT INTO card_files (id, card_id, created_at, name, kind, bytes) VALUES ('g', 'k', 'x', 'a', 'other', 10485761)").run(), /CHECK/);
  migrated.prepare("DELETE FROM cards WHERE id = 'k'").run();
  assert.equal(migrated.prepare('SELECT COUNT(*) FROM card_files').pluck().get(), 0, 'effacé avec sa carte');
  assert.ok(CARD_EVENT_TYPES.includes('file') && CARD_EVENT_TYPES.includes('unfile'));
});

test('écran : fichiers dans « Pièces jointes », « Fichier » grisé hors ligne, texte brut, 10 Mo vérifiés avant l\'envoi', () => {
  const read = (name) => fs.readFileSync(path.join(import.meta.dirname, '..', name), 'utf8');
  const attach = read('public/js/screens/card-photos.js');
  assert.match(attach, /if \(filesOf\(found\)\.length < FILES_PER_CARD_MAX\) \{/);
  assert.match(attach, /disabled: offline,/);
  assert.match(attach, /if \(file\.size > CARD_FILE_MAX_BYTES\) \{/);
  assert.match(attach, /text\.textContent = new TextDecoder/);
  assert.doesNotMatch(attach, /innerHTML/);
  assert.match(attach, /can \? \{ icon: 'trash', label: t\('projets\.fichier\.retirer'\)/);
  assert.match(read('public/js/screens/project.js'), /marks\.files \? h\('span', \{ class: 'kcount' \}, icon\('file'/);
  for (const name of ['public/index.html', 'design/icons-sprite.html', 'design/components.html']) assert.match(read(name), /<symbol id="i-file" /, name);
  for (const name of ['design/listo.css', 'public/css/listo.css']) assert.match(read(name), /\.kfile-text \{/, name);
});
