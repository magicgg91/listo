// Tests du schéma de la base de données.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import Database from 'better-sqlite3';
import { openDatabase, schemaVersion, MIGRATIONS } from '../server/db.js';
import { tempDir } from './helpers.js';

// Les tables du cahier des charges déjà créées : applied_ops (étape 4 :
// opérations déjà appliquées, pour qu'un renvoi ne soit jamais appliqué deux
// fois) et store_members (étape 6 : magasins regroupés par un « multi »).
// public_shares arrivera avec le lien public (étape 10).
const TABLES = [
  'users', 'recovery_codes', 'sessions', 'stores', 'store_members',
  'aisles', 'lists', 'list_members', 'items', 'item_history', 'applied_ops', 'public_shares',
  'list_events', 'list_reads', // nouveautés (migration 16)
  // autorisation OAuth pour Claude (migration 17)
  'oauth_clients', 'oauth_requests', 'oauth_grants', 'oauth_grant_lists', 'oauth_codes', 'oauth_tokens',
  'reservations', 'reservation_states', // listes d'envies (migration 19)
  'visitor_reservations', // réservations des visiteurs du lien public (migration 20)
  // notifications push (migration 23)
  'push_subscriptions', 'push_settings', 'push_list_mutes', 'push_digests',
  'item_reminders', // rappels des tâches, un par moment et par personne (migration 58, remplace push_reminders de la migration 26 ; user_id : migration 69)
  'own_reminders', // rappels propres à chacun (migration 69)
  'account_requests', // demandes de compte par Authelia (migration 29)
  'notes', 'note_user_state', // notes (migration 36)
  'note_members', 'note_public_shares', // partage des notes (migration 37)
  'inbox', // page Notifications (migration 38)
  'gift_bought', // « Acheté » de la liste automatique « À offrir » (migration 39)
  'labels', 'note_labels', // étiquettes des notes (migration 42)
  // projets (migration 43)
  'projects', 'project_members', 'project_columns', 'project_labels', 'cards', 'card_labels', 'card_assignees', 'card_events', 'project_user_state',
  'card_links', 'card_reminders', // détails des cartes (migration 44)
  'card_comments', 'card_follows', // commentaires et cartes suivies (migration 45)
  'card_photos', // photos des cartes (migration 60)
  'note_photos', // photos des notes (migration 73)
  'card_relations', // relations entre cartes (migration 74)
  'agenda_feeds', 'agenda_settings', // Agenda en abonnement : une adresse secrète par compte, interrupteur de l'Admin (migration 76)
  'api_settings', 'api_keys', 'api_key_lists', 'api_key_projects', // clés d'API : interrupteur de l'Admin, clés et leur portée (migration 77)
  'card_files', // fichiers joints aux cartes (migration 78)
  'aisle_lanes', // numéros d'allée par magasin (migration 79)
  'oidc_settings', // connexion par un fournisseur d'identité réglée par l'Admin (migration 61)
  // rendez-vous de l'Agenda (migration 55)
  'appointments', 'appointment_members', 'appointment_exceptions', 'appointment_user_state', 'appointment_reminders',
  // suivi des prix des listes d'envies (migration 70)
  'price_watch', 'price_history', 'price_sites', 'price_alerts',
  // Migration 71 : nom de navigateur du suivi des prix (Administration)
  'price_settings',
  // dépenses à partager (migration 81)
  'expense_groups', 'expense_group_members', 'expense_people', 'expenses', 'expense_paid', 'expense_shares', 'expense_repayments', 'expense_group_state',
  'expense_public_shares', // lien public d'un groupe de dépenses (migration 82)
];

// Base en mémoire avec un compte et une liste, pour les tests
function sampleDb() {
  const db = openDatabase(':memory:');
  db.prepare("INSERT INTO users (id, username, display_name, password_hash) VALUES (1, 'gabriel', 'Gabriel', 'x')").run();
  db.prepare("INSERT INTO lists (id, name, type, owner_id) VALUES ('liste-1', 'Courses', 'shopping', 1)").run();
  return db;
}

test('les cinquante-sept tables du cahier des charges sont créées (plus de catégories : migration 32 ; page Notifications : migration 38 ; « À offrir » : migration 39 ; étiquettes : migration 42 ; projets : migrations 43 à 45 ; rendez-vous : migration 55 ; photos des cartes : migration 60 ; connexion par un fournisseur : migration 61 ; suivi des prix : migrations 70 et 71)', () => {
  const db = openDatabase(':memory:');
  // (sqlite_sequence : table interne de SQLite, qui retient le dernier numéro
  // du journal des nouveautés, AUTOINCREMENT)
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").pluck().all();
  for (const table of TABLES) assert.ok(names.includes(table), `table ${table} manquante`);
  assert.equal(names.length, TABLES.length);
  assert.equal(schemaVersion(db), MIGRATIONS.length);
});

test('les clés étrangères sont activées', () => {
  const db = sampleDb();
  assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
  // Un article qui pointe vers une liste inexistante est refusé
  assert.throws(
    () => db.prepare("INSERT INTO items (id, list_id, name, created_by) VALUES ('a', 'inconnue', 'Lait', 1)").run(),
    /FOREIGN KEY/
  );
});

test('un élément utilisé ne peut pas être effacé (compte)', () => {
  const db = sampleDb();
  assert.throws(() => db.prepare('DELETE FROM users WHERE id = 1').run(), /FOREIGN KEY/);
});

test('les index demandés existent', () => {
  const db = openDatabase(':memory:');
  const cols = (index) => db.prepare(`PRAGMA index_info(${index})`).all().map((c) => c.name);
  assert.deepEqual(cols('items_list_updated'), ['list_id', 'updated_at']);
  assert.deepEqual(cols('list_members_user'), ['user_id']);
});

test("l'identifiant est unique, sans tenir compte des majuscules", () => {
  const db = sampleDb();
  assert.throws(
    () => db.prepare("INSERT INTO users (username, display_name, password_hash) VALUES ('Gabriel', 'G', 'x')").run(),
    /UNIQUE/
  );
});

test('un compte a le rôle « user » par défaut, et seulement admin ou user', () => {
  const db = sampleDb();
  assert.equal(db.prepare('SELECT role FROM users WHERE id = 1').pluck().get(), 'user');
  assert.throws(
    () => db.prepare("INSERT INTO users (username, display_name, password_hash, role) VALUES ('b', 'B', 'x', 'chef')").run(),
    /CHECK/
  );
});

test('les longueurs maximales sont vérifiées (nom 100, quantité 30, note 500)', () => {
  const db = sampleDb();
  const insert = db.prepare('INSERT INTO items (id, list_id, name, quantity, note, created_by) VALUES (?, ?, ?, ?, ?, 1)');
  insert.run('ok', 'liste-1', 'a'.repeat(100), 'q'.repeat(30), 'n'.repeat(500));
  assert.throws(() => insert.run('nom', 'liste-1', 'a'.repeat(101), '', ''), /CHECK/);
  assert.throws(() => insert.run('qte', 'liste-1', 'Lait', 'q'.repeat(31), ''), /CHECK/);
  assert.throws(() => insert.run('note', 'liste-1', 'Lait', '', 'n'.repeat(501)), /CHECK/);
  assert.throws(() => insert.run('vide', 'liste-1', '', '', ''), /CHECK/);
});

test("les dates par défaut sont au format ISO, en UTC", () => {
  const db = sampleDb();
  const row = db.prepare("SELECT created_at, updated_at, deleted_at FROM lists WHERE id = 'liste-1'").get();
  assert.match(row.created_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.equal(row.deleted_at, null);
});

test('rouvrir une base existante ne refait pas les migrations et garde les données', (t) => {
  const file = path.join(tempDir(t), 'data', 'listo.db');
  const first = openDatabase(file);
  first.prepare("INSERT INTO stores (name) VALUES ('Marché')").run();
  first.close();

  const second = openDatabase(file);
  assert.equal(schemaVersion(second), MIGRATIONS.length);
  assert.equal(second.prepare("SELECT COUNT(*) FROM stores WHERE name = 'Marché'").pluck().get(), 1);
  second.close();
});

test("une base de l'étape 1 est mise à jour sans perte (migration 2)", (t) => {
  const file = path.join(tempDir(t), 'listo.db');
  // Base créée avec seulement la migration 1, comme à l'étape 1
  const old = new Database(file);
  old.exec(MIGRATIONS[0]);
  old.pragma('user_version = 1');
  old.prepare("INSERT INTO users (username, display_name, password_hash) VALUES ('marie', 'Marie', 'x')").run();
  old.close();

  const db = openDatabase(file);
  assert.equal(schemaVersion(db), MIGRATIONS.length);
  assert.deepEqual(db.prepare('SELECT username, totp_last_step FROM users').get(), { username: 'marie', totp_last_step: null });
  db.close();
});

// --- Données de départ (migration 3) ---

const seedCounts = (db) => ['stores', 'aisles']
  .map((table) => db.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get());

test('les données de départ sont créées au premier démarrage', () => {
  const db = openDatabase(':memory:');
  assert.deepEqual(db.prepare('SELECT name FROM stores ORDER BY name').pluck().all(), ['Carrefour', 'E.Leclerc', 'Lidl']);
  assert.deepEqual(db.prepare('SELECT name FROM aisles ORDER BY name').pluck().all(), [
    'Boissons', 'Boucherie', 'Boulangerie', 'Crèmerie', 'Entretien', 'Fromages', 'Fruits et légumes',
    'Hygiène', 'Poissonnerie', 'Surgelés', 'Épicerie salée', 'Épicerie sucrée',
  ]);
});

test("les données de départ ne sont créées qu'une fois, même après un redémarrage", (t) => {
  const file = path.join(tempDir(t), 'listo.db');
  const first = openDatabase(file);
  const counts = seedCounts(first);
  assert.deepEqual(counts, [3, 12]);
  // L'Admin modifie les données de départ : il supprime un magasin et renomme un rayon
  first.prepare("DELETE FROM stores WHERE name = 'Lidl'").run();
  first.prepare("UPDATE aisles SET name = 'Hygiène et beauté' WHERE name = 'Hygiène'").run();
  first.close();

  // Deux redémarrages : rien n'est recréé, les modifications sont gardées
  for (let i = 0; i < 2; i++) {
    const again = openDatabase(file);
    assert.deepEqual(seedCounts(again), [2, 12]);
    assert.equal(again.prepare("SELECT COUNT(*) FROM stores WHERE name = 'Lidl'").pluck().get(), 0);
    assert.equal(again.prepare("SELECT COUNT(*) FROM aisles WHERE name = 'Hygiène'").pluck().get(), 0);
    again.close();
  }
});

test("une base de l'étape 2 reçoit les données de départ lors de sa mise à jour", (t) => {
  const file = path.join(tempDir(t), 'listo.db');
  const old = new Database(file);
  old.exec(MIGRATIONS[0]);
  old.exec(MIGRATIONS[1]);
  old.pragma('user_version = 2');
  old.prepare("INSERT INTO users (username, display_name, password_hash, role) VALUES ('gabriel', 'G', 'x', 'admin')").run();
  old.close();

  const db = openDatabase(file);
  assert.deepEqual(seedCounts(db), [3, 12]);
  assert.deepEqual(db.prepare('SELECT username, must_change_password FROM users').get(), { username: 'gabriel', must_change_password: 0 });
  db.close();
});
