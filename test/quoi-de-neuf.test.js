// « Quoi de neuf » (décisions du propriétaire du 10 décembre 2026) : journal
// des mises à jour (public/changelog.json), page Réglages › À propos ›
// Quoi de neuf, pastille, bandeau de l'Accueil, et pour l'Admin ce
// qu'apporte la version suivante. Règles dans public/js/changelog.js,
// serveur dans server/changelog.js (migration 63).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import {
  cleanChangelog, entriesFor, latestFor, newestVersion, upcomingEntries, changelogNews,
  changelogChangeProblem, applyChangelogChange, itemText, TEXT_MAX,
} from '../public/js/changelog.js';
import { createChangelog, loadChangelog } from '../server/changelog.js';
import { upcomingFrom, UPCOMING_MAX } from '../server/update-check.js';
import { openDatabase } from '../server/db.js';
import { emptyState, applyOp } from '../public/js/store.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');

const item = (extra = {}) => ({ kind: 'new', fr: 'Une ligne', en: 'A line', ...extra });
const sample = () => ({
  entries: [
    { version: 12, date: '2026-12-10', items: [item({ admin: true, fr: 'Pour l\'Admin', en: 'For the Admin' })] },
    { version: 11, date: '2026-12-09', items: [item(), item({ kind: 'fix' })] },
    { version: 9, date: '2026-12-01', items: [item({ kind: 'better' })] },
  ],
});

// --- Règles pures ---
test('règles : journal contrôlé et recopié champ par champ, jamais de HTML', () => {
  const entries = cleanChangelog(sample());
  assert.equal(entries.length, 3);
  // Champs en plus écartés, « admin » toujours un booléen
  const extra = cleanChangelog({ entries: [{ version: 1, date: '2026-10-16', extra: 1, items: [{ ...item(), html: '<b>x</b>' }] }] });
  assert.deepEqual(extra, [{ version: 1, date: '2026-10-16', items: [{ kind: 'new', admin: false, fr: 'Une ligne', en: 'A line' }] }]);
  // La moindre erreur : tout le journal refusé
  const bad = [
    null, {}, { entries: 'x' },
    { entries: [{ version: 0, date: '2026-10-16', items: [item()] }] },
    { entries: [{ version: 1, date: '16/10/2026', items: [item()] }] },
    { entries: [{ version: 1, date: '2026-02-31x', items: [item()] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [item({ kind: 'oops' })] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [item({ fr: '<img src=x>' })] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [item({ en: '' })] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [item({ fr: 'x'.repeat(TEXT_MAX + 1) })] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [item({ admin: 'oui' })] }] },
    { entries: [{ version: 1, date: '2026-10-16', items: [item({ fr: 'ligne\u0000' })] }] },
    // numéros strictement décroissants
    { entries: [{ version: 2, date: '2026-10-16', items: [item()] }, { version: 2, date: '2026-10-16', items: [item()] }] },
    { entries: [{ version: 2, date: '2026-10-16', items: [item()] }, { version: 3, date: '2026-10-16', items: [item()] }] },
  ];
  for (const value of bad) assert.equal(cleanChangelog(value), null, JSON.stringify(value));
});

test('règles : lignes « Admin » pour l\'Admin seulement ; version suivante ; textes par langue', () => {
  const entries = cleanChangelog(sample());
  // Un Utilisateur ne voit pas la mise à jour 12 (rien pour lui)
  assert.deepEqual(entriesFor(entries, false).map((entry) => entry.version), [11, 9]);
  assert.deepEqual(entriesFor(entries, true).map((entry) => entry.version), [12, 11, 9]);
  assert.equal(latestFor(entries, false), 11);
  assert.equal(latestFor(entries, true), 12);
  assert.equal(newestVersion(entries), 12);
  assert.equal(newestVersion([]), 0);
  assert.deepEqual(upcomingEntries(entries, 9).map((entry) => entry.version), [12, 11]);
  assert.deepEqual(upcomingEntries(entries, 12), []);
  assert.equal(itemText(entries[1].items[0], 'en'), 'A line');
  assert.equal(itemText(entries[1].items[0], 'fr'), 'Une ligne');
  assert.equal(itemText(entries[1].items[0], 'de'), 'Une ligne');
});

test('règles : bandeau et pastille ; numéros qui ne font que monter', () => {
  // Rien de nouveau, ou état absent : ni bandeau ni pastille
  assert.deepEqual(changelogNews({ latest: 12, seen: 12, dismissed: 12 }), { latest: 12, banner: false, chip: false });
  assert.deepEqual(changelogNews(null), { latest: 0, banner: false, chip: false });
  // Mise à jour pas encore vue : les deux
  assert.deepEqual(changelogNews({ latest: 12, seen: 11, dismissed: 11 }), { latest: 12, banner: true, chip: true });
  // Bandeau fermé : la pastille reste jusqu'à l'ouverture de la page
  assert.deepEqual(changelogNews({ latest: 12, seen: 11, dismissed: 12 }), { latest: 12, banner: false, chip: true });
  // Page ouverte : ni l'un ni l'autre
  assert.deepEqual(changelogNews({ latest: 12, seen: 12, dismissed: 11 }), { latest: 12, banner: false, chip: false });
  // Modifications
  assert.equal(changelogChangeProblem({}), 'ops.rienAModifier');
  for (const value of [-1, 1.5, '3', null]) assert.equal(changelogChangeProblem({ seen: value }), 'ops.quoiDeNeufInvalide');
  assert.equal(changelogChangeProblem({ dismissed: 4 }), null);
  const state = { latest: 12, seen: 5, dismissed: 5 };
  assert.deepEqual(applyChangelogChange(state, { seen: 3 }, 12), state);
  assert.deepEqual(applyChangelogChange(state, { seen: 99 }, 12), { latest: 12, seen: 12, dismissed: 5 });
  assert.deepEqual(applyChangelogChange(state, { dismissed: 12 }, 12), { latest: 12, seen: 5, dismissed: 12 });
});

// --- Le fichier livré ---
test('journal livré : valable, la plus récente mise à jour est celle du service worker, fr et en partout', () => {
  const entries = loadChangelog();
  const sw = read('public/sw.js').match(/const VERSION = `v(\d+)-/);
  assert.ok(sw, 'version du service worker');
  // Règle : une entrée par PR, numérotée comme la version du service worker
  assert.equal(newestVersion(entries), Number(sw[1]), 'la première entrée de public/changelog.json doit avoir le numéro de public/sw.js');
  for (const entry of entries) {
    for (const line of entry.items) {
      assert.ok(line.fr.trim() && line.en.trim(), `${entry.version}`);
      assert.doesNotMatch(line.fr, /\b(allumée?s?|éteinte?s?)\b/i, `${entry.version} : vocabulaire « activé / désactivé »`);
      assert.doesNotMatch(line.fr, /Mes listes/, `${entry.version} : « Listes », jamais « Mes listes »`);
    }
  }
  // Dates en ordre (jamais une mise à jour plus récente avant une plus ancienne)
  assert.ok(entries.every((entry, i) => i === 0 || entry.date <= entries[i - 1].date));
  // Le journal est servi avec l'application et gardé hors ligne
  const swCode = read('public/sw.js');
  for (const file of ['/changelog.json', '/js/changelog.js', '/js/screens/changelog.js']) assert.ok(swCode.includes(`'${file}'`), file);
});

// --- Serveur ---
async function household(t) {
  const app = await startTestApp(t);
  await setupAdmin(app);
  await addUser(app.db, { username: 'lea', password: 'MotDePasse-lea' });
  const admin = app.client();
  await login(admin, 'gabriel', 'MotDePasseAdmin!');
  const lea = app.client();
  await login(lea, 'lea', 'MotDePasse-lea');
  const run = async (client, op) => {
    const { id, ...result } = (await client.post('/api/ops', { ops: [{ id: crypto.randomUUID(), ...op }] })).body.results[0];
    return result;
  };
  const sync = async (client) => (await client.get('/api/sync')).body.changelog;
  return { app, admin, lea, run, sync };
}

test('serveur : un nouveau compte part de la dernière mise à jour (pas de bandeau)', async (t) => {
  const { app, lea, sync } = await household(t);
  const newest = newestVersion(loadChangelog());
  const state = await sync(lea);
  assert.deepEqual(Object.keys(state).sort(), ['date', 'dismissed', 'latest', 'seen']);
  assert.equal(state.seen, newest);
  assert.equal(state.dismissed, newest);
  assert.equal(changelogNews(state).banner, false);
  // Enregistré tout de suite
  const row = app.db.prepare("SELECT changelog_seen, changelog_dismissed FROM users WHERE username = 'lea'").get();
  assert.deepEqual({ ...row }, { changelog_seen: newest, changelog_dismissed: newest });
});

test('serveur : page ouverte et bandeau fermé, sur ce compte seulement ; numéros qui ne font que monter ; refus', async (t) => {
  const { app, admin, lea, run, sync } = await household(t);
  // Comptes d'avant la mise à jour (la migration 63 les met à 0)
  app.db.prepare('UPDATE users SET changelog_seen = 0, changelog_dismissed = 0').run();
  const before = await sync(lea);
  assert.deepEqual(changelogNews(before), { latest: before.latest, banner: true, chip: true });
  // Bandeau fermé par Léa : la pastille reste ; rien ne change pour l'Admin
  assert.deepEqual(await run(lea, { type: 'account.changelog', dismissed: before.latest }), { status: 200 });
  assert.deepEqual(changelogNews(await sync(lea)), { latest: before.latest, banner: false, chip: true });
  assert.equal(changelogNews(await sync(admin)).banner, true);
  // Page ouverte : plus rien
  assert.deepEqual(await run(lea, { type: 'account.changelog', seen: before.latest }), { status: 200 });
  assert.deepEqual(changelogNews(await sync(lea)), { latest: before.latest, banner: false, chip: false });
  // Jamais en arrière, jamais au-delà de la dernière mise à jour installée
  // (la plus récente de tout le journal : celle de Léa, ou une plus récente
  // qui ne concerne que l'Admin)
  const installed = newestVersion(loadChangelog());
  assert.deepEqual(await run(lea, { type: 'account.changelog', seen: 0 }), { status: 200 });
  assert.equal((await sync(lea)).seen, before.latest);
  assert.deepEqual(await run(lea, { type: 'account.changelog', seen: 1_000_000 }), { status: 200 });
  assert.equal((await sync(lea)).seen, installed);
  assert.ok(installed >= before.latest);
  // Formes refusées, rien d'écrit
  for (const op of [{}, { seen: -1 }, { dismissed: 'x' }, { seen: 2.5 }]) {
    const answer = await run(lea, { type: 'account.changelog', ...op });
    assert.equal(answer.status, 400, JSON.stringify(op));
  }
  assert.equal((await sync(admin)).seen, 0);
});

test('serveur : lignes « Admin » comptées pour l\'Admin seulement', async (t) => {
  const { app } = await household(t);
  const changelog = createChangelog(app.db, cleanChangelog(sample()));
  const users = app.db.prepare('SELECT * FROM users ORDER BY id').all();
  const [admin, lea] = users;
  assert.deepEqual(changelog.stateFor(admin), { latest: 12, date: '2026-12-10', seen: 12, dismissed: 12 });
  // (Léa existe déjà : ses numéros ont été posés par le journal livré ;
  // ici on regarde seulement « latest »)
  assert.equal(changelog.stateFor(lea).latest, 11);
  assert.equal(changelog.stateFor(lea).date, '2026-12-09');
  // Rien pour elle : 0 et null
  const none = createChangelog(openDatabase(':memory:'), cleanChangelog({ entries: [{ version: 3, date: '2026-12-10', items: [item({ admin: true })] }] }));
  assert.deepEqual({ latest: none.stateFor({ id: 99, role: 'user', guest: 0 }).latest, date: none.stateFor({ id: 99, role: 'user', guest: 0 }).date }, { latest: 0, date: null });
});

test('version suivante (Admin) : journal lu sur GitHub contrôlé, seulement les mises à jour plus récentes', () => {
  const encode = (value) => ({ type: 'file', encoding: 'base64', content: Buffer.from(JSON.stringify(value)).toString('base64') });
  assert.deepEqual(upcomingFrom(encode(sample()), 9).map((entry) => entry.version), [12, 11]);
  assert.deepEqual(upcomingFrom(encode(sample()), 12), []);
  // Abîmé, mal formé ou contenant du HTML : rien
  assert.equal(upcomingFrom(encode({ entries: [{ version: 13, date: '2026-12-11', items: [item({ fr: '<script>' })] }] }), 9), null);
  assert.equal(upcomingFrom({ type: 'file', encoding: 'base64', content: 'pas du json' }, 9), null);
  assert.equal(upcomingFrom({ type: 'dir' }, 9), null);
  assert.equal(upcomingFrom(null, 9), null);
  // Au plus UPCOMING_MAX mises à jour
  const many = { entries: Array.from({ length: UPCOMING_MAX + 5 }, (_, i) => ({ version: 100 - i, date: '2026-12-10', items: [item()] })) };
  assert.equal(upcomingFrom(encode(many), 0).length, UPCOMING_MAX);
});

// --- Copie locale ---
test('copie locale : page ouverte et bandeau fermé appliqués tout de suite, mêmes règles', () => {
  const state = emptyState();
  state.changelog = { latest: 12, date: '2026-12-10', seen: 5, dismissed: 5 };
  applyOp(state, { type: 'account.changelog', dismissed: 12 });
  assert.deepEqual(changelogNews(state.changelog), { latest: 12, banner: false, chip: true });
  applyOp(state, { type: 'account.changelog', seen: 'x' });
  assert.equal(state.changelog.seen, 5);
  applyOp(state, { type: 'account.changelog', seen: 50 });
  assert.equal(state.changelog.seen, 12);
});

// --- Écrans ---
test('écrans : bandeau de l\'Accueil, page, pastille ; textes sans HTML, fr et en', () => {
  const home = code('public/js/screens/home.js');
  assert.match(home, /if \(!changelogNews\(state\)\.banner\) return null;/);
  assert.match(home, /onClick: \(\) => navigate\('changelog'\)/);
  assert.match(home, /onClick: \(\) => actions\.setChangelog\(\{ dismissed: state\.latest \}\),/);
  assert.match(home, /replace\(tiles, updateBanner\(\),/);
  const page = code('public/js/screens/changelog.js');
  assert.match(page, /if \(state && state\.latest > state\.seen\) actions\.setChangelog\(\{ seen: state\.latest \}\);/);
  assert.match(page, /cleanChangelog\(await response\.json\(\)\)/);
  for (const file of ['public/js/screens/home.js', 'public/js/screens/changelog.js', 'public/js/changelog.js', 'server/changelog.js']) {
    assert.doesNotMatch(code(file), /innerHTML|insertAdjacentHTML|outerHTML/, file);
  }
  for (const key of ['accueil.miseAJour.titre', 'accueil.miseAJour.voir', 'accueil.miseAJour.fermer', 'reglages.quoiDeNeuf.titre', 'reglages.quoiDeNeuf.genre.new', 'reglages.quoiDeNeuf.genre.better', 'reglages.quoiDeNeuf.genre.fix', 'reglages.quoiDeNeuf.aInstaller', 'reglages.quoiDeNeuf.installees', 'reglages.quoiDeNeuf.pasInstallee']) {
    assert.ok(fr[key], `fr ${key}`);
    assert.ok(en[key], `en ${key}`);
  }
  // Version à venir (Admin) : comme les autres mises à jour, sous « À
  // installer », pastille « Pas encore installée », puis « Installées » ;
  // plus d'encadré d'alerte (décision du 16 décembre 2026)
  assert.match(page, /if \(admin && navigator\.onLine\) \{/);
  assert.match(page, /cleanChangelog\(\{ entries: answer\.upcoming \}\)/);
  assert.match(page, /entries\.map\(\(entry\) => updateSection\(entry, false, true\)\)/);
  assert.match(page, /h\('span', \{ class: 'chip chip--accent' \}, icon\('download', 'icon--xs'\), t\('reglages\.quoiDeNeuf\.pasInstallee'\)\)/);
  assert.doesNotMatch(page, /icon\('alert'\)|cl__next/);
  assert.equal(fr['reglages.quoiDeNeuf.aInstaller'], 'À installer');
  assert.equal(fr['reglages.quoiDeNeuf.pasInstallee'], 'Pas encore installée');
  assert.equal(en['reglages.quoiDeNeuf.installees'], 'Installed');
  assert.equal(fr['accueil.miseAJour.titre'], 'Listo a été mis à jour');
  assert.equal(en['accueil.miseAJour.voir'], 'See the changelog');
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = code(file);
    assert.match(css, /\.home-update \{ grid-column: 1 \/ -1;/, file);
    assert.match(css, /\.cl__kind \{/, file);
  }
});
