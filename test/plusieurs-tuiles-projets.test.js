// Plusieurs tuiles « Projets » sur l'Accueil (décision du propriétaire du
// 10 décembre 2026) : jusqu'à six, ajoutées et retirées dans Réglages ›
// Accueil ; « Mes cartes » et « Mes projets » sur une tuile au plus, un
// projet différent par tuile « Un projet ». Gardées dans
// users.home_options (« projectsTiles », sans migration), lues et écrites
// par server/home.js seulement, opération « account.home ».
// Règles pures (public/js/home-tiles.js, projects-tile.js), serveur (forme,
// doublons, projet que la personne voit, jamais envoyé à quelqu'un
// d'autre), copie locale (hors ligne) et écrans (lecture du code). Le rendu
// réel (Accueil, feuille, ajout, retrait, focus) est vérifié dans Chromium.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import {
  defaultHome, normalizeHome, homeChangeProblem, applyHomeChange, homeToKeep, tilesFor, shownTiles,
  EXTRA_PROJECTS_TILES, PROJECTS_TILES_MAX, baseTile, projectsTileNames, projectsTileChoice, projectsChoicesTaken,
  addProjectsTileChange, removeProjectsTileChange, projectsTilesDuplicate, projectsTileRemovable,
} from '../public/js/home-tiles.js';
import { projectsTilesShown, projectsTileShown } from '../public/js/projects-tile.js';
import { emptyState, applyOp, toSnapshot, fromSnapshot } from '../public/js/store.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';
import { translate } from '../public/js/i18n.js';

const uuid = () => crypto.randomUUID();
const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const ALL = { lists: true, notes: true, projects: true, deadlines: true };

// --- Règles pures ---

test('règles : six tuiles Projets au plus, noms connus, la tuile de base toujours là', () => {
  assert.equal(PROJECTS_TILES_MAX, 6);
  assert.deepEqual(EXTRA_PROJECTS_TILES, ['projects2', 'projects3', 'projects4', 'projects5', 'projects6']);
  for (const name of EXTRA_PROJECTS_TILES) assert.equal(baseTile(name), 'projects');
  assert.equal(baseTile('notes'), 'notes');
  // Départ : une seule tuile Projets, rien en plus, rien de gardé
  assert.deepEqual(defaultHome().projectsTiles, {});
  assert.deepEqual(projectsTileNames(null), ['projects']);
  assert.equal(homeToKeep(defaultHome()), null);
  // Noms inconnus ou choix abîmés : écartés (pas de tuile fantôme dans
  // l'ordre, les masquées ni les largeurs)
  const home = normalizeHome({
    projectsTiles: { projects2: { mode: 'projects' }, projects9: { mode: 'cards' }, projects3: 'x', __proto__: null },
    order: ['projects3', 'projects2', 'projects9', 'notes'], hidden: ['projects3', 'projects2'], widths: { projects2: 'half', projects3: 'full' },
  });
  assert.deepEqual(Object.keys(home.projectsTiles), ['projects2']);
  assert.deepEqual(home.order.slice(0, 2), ['projects2', 'notes']);
  assert.ok(!home.order.includes('projects3') && !home.order.includes('projects9'));
  assert.deepEqual(home.hidden, ['projects2']);
  assert.equal(home.widths.projects2, 'half');
  assert.equal(home.widths.projects3, undefined);
  // Choix inconnu d'une tuile en plus : « Mes cartes » (comme la tuile de base)
  assert.deepEqual(normalizeHome({ projectsTiles: { projects2: { mode: 'meteo' } } }).projectsTiles.projects2, { mode: 'cards', projectId: null });
  // Largeur de départ : pleine largeur, comme la tuile de base
  assert.equal(normalizeHome({ projectsTiles: { projects2: { mode: 'projects' } } }).widths.projects2, 'full');
});

test('règles : ajouter prend le premier choix libre et se place après la dernière tuile Projets ; retirer', () => {
  let home = defaultHome();
  const projects = [id(1), id(2), id(3), id(4), id(5)];
  // Base = « Mes cartes » : la deuxième prend « Mes projets »
  let next = addProjectsTileChange(home, projects);
  assert.equal(next.name, 'projects2');
  assert.deepEqual(next.change.projectsTiles, { projects2: { mode: 'projects' } });
  home = applyHomeChange(home, next.change);
  assert.deepEqual(home.order.slice(-2), ['projects', 'projects2']);
  // Puis le premier projet pas encore sur une tuile
  next = addProjectsTileChange(home, projects);
  assert.deepEqual(next.change.projectsTiles.projects3, { mode: 'project', projectId: id(1) });
  home = applyHomeChange(home, next.change);
  // Placée juste après la dernière tuile Projets, même déplacée plus haut
  home = applyHomeChange(home, { order: ['projects3', 'deadlines', 'lists', 'notes', 'gifts', 'account', 'projects', 'projects2'] });
  next = addProjectsTileChange(home, projects);
  assert.deepEqual(applyHomeChange(home, next.change).order.slice(-2), ['projects2', 'projects4']);
  // Jusqu'à six ; ensuite, plus rien à ajouter
  for (let i = 0; i < 3; i += 1) home = applyHomeChange(home, addProjectsTileChange(home, projects).change);
  assert.equal(projectsTileNames(home).length, 6);
  assert.equal(addProjectsTileChange(home, projects), null);
  // Retirer : la tuile en plus disparaît (ordre, largeur, masquée)
  const removed = applyHomeChange(home, removeProjectsTileChange(home, 'projects4'));
  assert.ok(!removed.order.includes('projects4'));
  assert.equal(removed.widths.projects4, undefined);
  assert.equal(removeProjectsTileChange(removed, 'projects4'), null);
  // Une seule tuile Projets : elle ne se retire pas (elle se masque)
  assert.equal(removeProjectsTileChange(defaultHome(), 'projects'), null);
  assert.equal(projectsTileRemovable(defaultHome(), 'projects'), false);
  assert.equal(projectsTileRemovable(removed, 'projects'), true);
  assert.equal(projectsTileRemovable(removed, 'notes'), false);
  // Tous les choix pris (pas de projet libre) : rien à ajouter
  const few = applyHomeChange(defaultHome(), addProjectsTileChange(defaultHome(), []).change);
  assert.equal(addProjectsTileChange(few, []), null);
  assert.deepEqual(addProjectsTileChange(few, [id(1)]).change.projectsTiles.projects3, { mode: 'project', projectId: id(1) });
});

// Décision du 10 décembre 2026 : tant qu'il y a plus d'une tuile Projets,
// la première se retire aussi ; la suivante prend sa place et son nom
test('règles : retirer la première tuile Projets, la suivante prend sa place (choix, largeur, position, masquée)', () => {
  let home = applyHomeChange(defaultHome(), {
    projectsTile: { mode: 'cards' },
    projectsTiles: { projects2: { mode: 'project', projectId: id(1) }, projects3: { mode: 'projects' } },
    order: ['projects', 'deadlines', 'lists', 'projects3', 'notes', 'gifts', 'account', 'projects2'],
    hidden: ['projects3'],
    widths: { projects: 'full', projects3: 'half' },
  });
  // La suivante dans l'ordre (projects3, masquée, en moitié) prend la place
  const change = removeProjectsTileChange(home, 'projects');
  assert.equal(homeChangeProblem(change, home), null);
  home = applyHomeChange(home, change);
  assert.deepEqual(home.projectsTile, { mode: 'projects', projectId: null });
  assert.deepEqual(home.projectsTiles, { projects2: { mode: 'project', projectId: id(1) } });
  assert.deepEqual(home.order, ['deadlines', 'lists', 'projects', 'notes', 'gifts', 'account', 'projects2']);
  assert.deepEqual(home.hidden, ['projects']);
  assert.equal(home.widths.projects, 'half');
  assert.equal(home.widths.projects3, undefined);
  // La première est maintenant la dernière de l'ordre : celle d'avant la remplace
  home = applyHomeChange(home, { order: ['deadlines', 'lists', 'projects2', 'notes', 'gifts', 'account', 'projects'] });
  home = applyHomeChange(home, removeProjectsTileChange(home, 'projects'));
  assert.deepEqual(home.projectsTile, { mode: 'project', projectId: id(1) });
  assert.deepEqual(home.projectsTiles, {});
  assert.deepEqual(home.order, ['deadlines', 'lists', 'projects', 'notes', 'gifts', 'account']);
  // Il n'en reste qu'une : plus rien à retirer
  assert.equal(removeProjectsTileChange(home, 'projects'), null);
});

test('règles : jamais deux fois le même choix (majuscules comprises) ; choix pris par les autres tuiles', () => {
  const home = applyHomeChange(defaultHome(), { projectsTiles: { projects2: { mode: 'project', projectId: id(1) } } });
  assert.equal(projectsTilesDuplicate(home), false);
  assert.deepEqual(projectsChoicesTaken(home, 'projects'), { cards: false, projects: false, projectIds: [id(1)] });
  assert.deepEqual(projectsChoicesTaken(home, 'projects2'), { cards: true, projects: false, projectIds: [] });
  assert.deepEqual(projectsTileChoice(home, 'projects2'), { mode: 'project', projectId: id(1) });
  assert.equal(projectsTileChoice(home, 'projects5'), null);
  // Doublons refusés, lus sur le résultat
  assert.equal(homeChangeProblem({ projectsTiles: { projects2: { mode: 'cards' } } }, defaultHome()), 'ops.accueilTuileProjetsEnDouble');
  assert.equal(homeChangeProblem({ projectsTiles: { projects2: { mode: 'projects' }, projects3: { mode: 'projects' } } }, defaultHome()), 'ops.accueilTuileProjetsEnDouble');
  assert.equal(homeChangeProblem({ projectsTiles: { projects2: { mode: 'project', projectId: id(1) }, projects3: { mode: 'project', projectId: id(1).toUpperCase() } } }, defaultHome()), 'ops.accueilTuileProjetsEnDouble');
  assert.equal(homeChangeProblem({ projectsTile: { mode: 'project', projectId: id(1) } }, home), 'ops.accueilTuileProjetsEnDouble');
  // Échanger deux choix en une fois : accepté
  assert.equal(homeChangeProblem({ projectsTile: { mode: 'projects' }, projectsTiles: { projects2: { mode: 'cards' } } }, defaultHome()), null);
  // Formes abîmées : refusées
  for (const bad of ['x', [], { projects2: 'x' }, { projects2: { mode: 'meteo' } }, { projects2: { mode: 'project' } }, { projects7: { mode: 'cards' } }, { projects: { mode: 'projects' } }]) {
    assert.equal(homeChangeProblem({ projectsTiles: bad }, defaultHome()), 'ops.accueilTuileProjetsInvalide', JSON.stringify(bad));
  }
  // Ordre ou masquées : les noms des tuiles en plus sont connus
  assert.equal(homeChangeProblem({ hidden: ['projects2'] }, home), null);
  assert.equal(homeChangeProblem({ hidden: ['projects7'] }, home), 'ops.accueilTuilesInvalides');
});

test('règles : tuiles d\'une fonction coupée cachées ; projet plus visible = « Mes cartes » une fois, puis cachée', () => {
  const home = applyHomeChange(defaultHome(), { projectsTile: { mode: 'project', projectId: id(9) }, projectsTiles: { projects2: { mode: 'project', projectId: id(8) }, projects3: { mode: 'project', projectId: id(1) } } });
  assert.ok(tilesFor(home, ALL).includes('projects3'));
  assert.ok(!tilesFor(home, { ...ALL, projects: false }).some((name) => baseTile(name) === 'projects'));
  assert.ok(!shownTiles(applyHomeChange(home, { hidden: ['projects2'] }), ALL).includes('projects2'));
  const state = { projects: new Map([[id(1), { id: id(1), name: 'A', deletedAt: null, createdAt: '2026-12-01', columns: [] }]]), projectIds: new Set([id(1)]) };
  const shown = projectsTilesShown(home, state);
  // id(9) et id(8) ne sont plus visibles : la première devient « Mes cartes », la seconde est cachée
  assert.deepEqual(shown.get('projects'), { mode: 'cards', project: null });
  assert.equal(shown.get('projects2'), null);
  assert.equal(shown.get('projects3').project.id, id(1));
  assert.equal(projectsTileShown(home, state, 'projects2'), null);
  // Une tuile montre déjà « Mes cartes » : le projet disparu est caché
  const withCards = applyHomeChange(defaultHome(), { projectsTiles: { projects2: { mode: 'project', projectId: id(9) } } });
  assert.equal(projectsTilesShown(withCards, state).get('projects2'), null);
});

test('règles : le réglage le plus chargé tient dans users.home_layouts (16 000 caractères au plus, migration 64)', () => {
  // Six tuiles « Un projet », toutes les largeurs changées, quatre listes
  // choisies, toutes les autres options changées : identifiants de 36
  // caractères (le serveur n'accepte que des projets et des listes existants)
  const u = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
  let home = applyHomeChange(defaultHome(), {
    projectsTile: { mode: 'project', projectId: u(1) },
    projectsTiles: Object.fromEntries(EXTRA_PROJECTS_TILES.map((name, i) => [name, { mode: 'project', projectId: u(i + 2) }])),
  });
  const widths = Object.fromEntries(home.order.map((name) => [name, home.widths[name] === 'full' ? 'half' : 'full']));
  home = applyHomeChange(home, {
    widths, tabbar: true, listsTile: { mode: 'chosen', listIds: [u(11), u(12), u(13), u(14)] },
    agendaTile: { appointments: false, tasks: true, counts: false, below: 'next', next: 5 }, notesTile: { count: 5 }, giftsTile: { count: 5 },
  });
  const kept = homeToKeep(home);
  assert.deepEqual(Object.keys(kept.phone.projectsTiles).length, 5);
  assert.ok(JSON.stringify(kept).length <= 16000, String(JSON.stringify(kept).length));
});

// --- Serveur ---

async function household(t) {
  const app = await startTestApp(t);
  const gabriel = await setupAdmin(app);
  const people = { gabriel: { client: gabriel, id: 1 } };
  for (const key of ['lea', 'zoe']) {
    const userId = await addUser(app.db, { username: key, password: `MotDePasse-${key}` });
    const client = app.client();
    await login(client, key, `MotDePasse-${key}`);
    people[key] = { client, id: userId };
  }
  app.db.prepare("UPDATE users SET projects_enabled = 1 WHERE username IN ('gabriel', 'lea')").run();
  const run = async (who, op) => {
    const { id: opId, ...result } = (await people[who].client.post('/api/ops', { ops: [{ id: uuid(), ...op }] })).body.results[0];
    return result;
  };
  const project = async (who, name) => {
    const projectId = uuid();
    assert.equal((await run(who, { type: 'project.create', projectId, name })).status, 200);
    return projectId;
  };
  const sync = async (who) => (await people[who].client.get('/api/sync')).body;
  const kept = (who) => JSON.parse(app.db.prepare('SELECT home_layouts FROM users WHERE id = ?').get(people[who].id).home_layouts ?? 'null')?.phone?.projectsTiles;
  return { app, people, run, project, sync, kept };
}

test('serveur : tuiles en plus gardées, données par la synchronisation et /api/me ; doublon et forme abîmée refusés', async (t) => {
  const h = await household(t);
  const mine = await h.project('gabriel', 'Bricolab');
  assert.deepEqual((await h.sync('gabriel')).home.projectsTiles, {});
  const tiles = { projects2: { mode: 'projects' }, projects3: { mode: 'project', projectId: mine.toUpperCase() } };
  assert.deepEqual(await h.run('gabriel', { type: 'account.home', projectsTiles: tiles }), { status: 200 });
  // Identifiant enregistré en minuscules
  const expected = { projects2: { mode: 'projects', projectId: null }, projects3: { mode: 'project', projectId: mine } };
  assert.deepEqual(h.kept('gabriel'), expected);
  assert.deepEqual((await h.sync('gabriel')).home.projectsTiles, expected);
  assert.deepEqual((await h.people.gabriel.client.get('/api/me')).body.user.home.projectsTiles, expected);
  assert.ok((await h.sync('gabriel')).home.order.includes('projects3'));
  // Doublon : 400, rien n'est écrit
  const twice = await h.run('gabriel', { type: 'account.home', projectsTiles: { ...tiles, projects4: { mode: 'project', projectId: mine } } });
  assert.deepEqual([twice.status, twice.code], [400, 'ops.accueilTuileProjetsEnDouble']);
  assert.equal(twice.error, translate('fr', 'ops.accueilTuileProjetsEnDouble'));
  const base = await h.run('gabriel', { type: 'account.home', projectsTile: { mode: 'projects' } });
  assert.deepEqual([base.status, base.code], [400, 'ops.accueilTuileProjetsEnDouble']);
  for (const bad of [{ projects7: { mode: 'cards' } }, { projects2: { mode: 'project' } }, 'x']) {
    const result = await h.run('gabriel', { type: 'account.home', projectsTiles: bad });
    assert.deepEqual([result.status, result.code], [400, 'ops.accueilTuileProjetsInvalide'], JSON.stringify(bad));
  }
  assert.deepEqual(h.kept('gabriel'), expected);
  // Retirer toutes les tuiles en plus : plus rien de gardé pour elles
  assert.deepEqual(await h.run('gabriel', { type: 'account.home', projectsTiles: {} }), { status: 200 });
  assert.equal(h.kept('gabriel'), undefined);
  assert.ok(!(await h.sync('gabriel')).home.order.includes('projects3'));
});

test('serveur : « Un projet » seulement pour un projet que la personne voit ; un projet devenu invisible ne bloque pas les autres tuiles', async (t) => {
  const h = await household(t);
  const mine = await h.project('gabriel', 'Bricolab');
  const hers = await h.project('lea', 'Travaux');
  // Projet de Léa, que Gabriel (Admin) ne voit pas : la réponse d'un projet inconnu
  const unknown = await h.run('gabriel', { type: 'account.home', projectsTiles: { projects2: { mode: 'project', projectId: uuid() } } });
  const other = await h.run('gabriel', { type: 'account.home', projectsTiles: { projects2: { mode: 'project', projectId: hers } } });
  assert.deepEqual(other, unknown);
  assert.deepEqual([other.status, other.code], [404, 'ops.projetIntrouvable']);
  assert.equal(h.kept('gabriel'), undefined);
  // Partagé avec lui, puis retiré : la tuile reste (cachée ou « Mes cartes »
  // à l'écran), et il peut toujours ajouter une autre tuile
  assert.equal((await h.people.lea.client.request('PUT', `/api/projects/${hers}/members`, { userIds: [1], access: { 1: 'lecture' } })).status, 200);
  assert.deepEqual(await h.run('gabriel', { type: 'account.home', projectsTiles: { projects2: { mode: 'project', projectId: hers } } }), { status: 200 });
  assert.equal((await h.people.lea.client.request('PUT', `/api/projects/${hers}/members`, { userIds: [], access: {} })).status, 200);
  const more = { projects2: { mode: 'project', projectId: hers }, projects3: { mode: 'project', projectId: mine } };
  assert.deepEqual(await h.run('gabriel', { type: 'account.home', projectsTiles: more }), { status: 200 });
  // … mais pas déplacer ce projet sur une autre tuile
  const moved = await h.run('gabriel', { type: 'account.home', projectsTiles: { projects4: { mode: 'project', projectId: hers } } });
  assert.deepEqual([moved.status, moved.code], [404, 'ops.projetIntrouvable']);
  // Retirer la première tuile : la suivante (sur ce projet devenu invisible)
  // prend sa place, sans refus ; la même modification avec un projet jamais
  // choisi est revérifiée
  const before = await h.run('gabriel', { type: 'account.home', projectsTile: { mode: 'project', projectId: hers }, projectsTiles: { projects3: { mode: 'project', projectId: mine } }, order: ['projects', 'deadlines', 'lists', 'notes', 'gifts', 'account', 'projects3'] });
  assert.deepEqual(before, { status: 200 });
  const fresh = await h.run('gabriel', { type: 'account.home', projectsTile: { mode: 'project', projectId: uuid() } });
  assert.deepEqual([fresh.status, fresh.code], [404, 'ops.projetIntrouvable']);
  // Projets désactivés : « Un projet » refusé, « Mes projets » accepté
  const off = await h.run('zoe', { type: 'account.home', projectsTiles: { projects2: { mode: 'project', projectId: mine } } });
  assert.deepEqual([off.status, off.code], [403, 'ops.projetsCoupes']);
  assert.deepEqual(await h.run('zoe', { type: 'account.home', projectsTiles: { projects2: { mode: 'projects' } } }), { status: 200 });
});

test('serveur : les tuiles d\'une personne ne sont jamais envoyées à une autre', async (t) => {
  const h = await household(t);
  const shared = await h.project('lea', 'Travaux');
  assert.equal((await h.people.lea.client.request('PUT', `/api/projects/${shared}/members`, { userIds: [1], access: { 1: 'modification' } })).status, 200);
  const before = { sync: await h.sync('lea'), me: (await h.people.lea.client.get('/api/me')).body };
  assert.deepEqual(await h.run('gabriel', { type: 'account.home', projectsTiles: { projects2: { mode: 'project', projectId: shared }, projects3: { mode: 'projects' } } }), { status: 200 });
  const after = { sync: await h.sync('lea'), me: (await h.people.lea.client.get('/api/me')).body };
  const strip = ({ serverTime, ...rest }) => rest;
  assert.deepEqual(strip(after.sync), strip(before.sync));
  assert.deepEqual(after.me, before.me);
  // Un champ « userId » dans l'opération ne change rien
  assert.deepEqual(await h.run('lea', { type: 'account.home', projectsTiles: { projects2: { mode: 'projects' } }, userId: 1 }), { status: 200 });
  assert.deepEqual(Object.keys(h.kept('gabriel')), ['projects2', 'projects3']);
  assert.deepEqual(h.kept('lea'), { projects2: { mode: 'projects', projectId: null } });
});

// --- Copie locale du téléphone ---

test('copie locale : ajout et retrait appliqués tout de suite (hors ligne compris), mêmes refus, gardés sur le téléphone', () => {
  const state = emptyState();
  const me = { user: { id: 1 } };
  applyOp(state, { type: 'account.home', projectsTiles: { projects2: { mode: 'projects' } } }, me);
  assert.deepEqual(projectsTileNames(state.home), ['projects', 'projects2']);
  // Doublon : rien ne change
  applyOp(state, { type: 'account.home', projectsTiles: { projects2: { mode: 'projects' }, projects3: { mode: 'projects' } } }, me);
  assert.deepEqual(projectsTileNames(state.home), ['projects', 'projects2']);
  const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(state, '2026-12-10T10:00:00.000Z'))));
  assert.deepEqual(back.home.projectsTiles, { projects2: { mode: 'projects', projectId: null } });
  applyOp(state, { type: 'account.home', projectsTiles: {} }, me);
  assert.deepEqual(projectsTileNames(state.home), ['projects']);
});

// --- Écrans et textes ---

test('écrans : une ligne par tuile Projets, « Ajouter une tuile » (Projets parmi les choix), « Retirer cette tuile », textes sans HTML', () => {
  const settings = code('public/js/screens/home-settings.js');
  assert.doesNotMatch(settings, /innerHTML|insertAdjacentHTML|outerHTML|\bput\(|\bpost\(|fetch\(/);
  // Ajout (« Ajouter une tuile », 10 décembre 2026 : Une liste, Une note,
  // Projets) : par la file d'attente, puis la feuille de la nouvelle tuile
  // (son réglage calculé tout de suite, la file étant asynchrone)
  assert.match(settings, /const next = addProjectsTileChange\(home, projectsInOrder\(\)\.map\(\(project\) => project\.id\)\);/);
  assert.match(settings, /added = \{ name: choice\.next\.name, home: viewAfter\(choice\.next\.change\) \};\s*await send\(choice\.next\.change\);/);
  assert.match(settings, /openTileSheet\(added\.name, target, added\.home\);/);
  // Retrait : seulement les tuiles en plus (une seule règle, home-tiles.js)
  assert.match(settings, /const change = removeTileChange\(view\(\), name\);/);
  // Choix pris par une autre tuile : grisés
  assert.match(settings, /const taken = projectsChoicesTaken\(home, name\);/);
  const home = code('public/js/screens/home.js');
  assert.match(home, /const projectsNow = Object\.fromEntries\(projectsTilesShown\(home, app\.data\)\);/);
  assert.match(home, /const buildOf = \(name\) => kinds\[baseTile\(name\)\]\?\.\(name\) \?\? build\[name\];/);
  for (const key of ['ajouter.tousPris', 'retirer', 'dejaPris', 'nomTuile', 'introuvable']) {
    const full = `reglages.accueil.projets.${key}`;
    assert.ok(fr[full] && en[full], full);
  }
  assert.ok(fr['ops.accueilTuileProjetsEnDouble'] && en['ops.accueilTuileProjetsEnDouble']);
  assert.equal(translate('fr', 'reglages.accueil.ajouter.jusqua', { count: 6 }), 'Jusqu\'à 6 tuiles de chaque sorte.');
});

// Demande du propriétaire du 10 décembre 2026 : « OK » en bas de chaque
// feuille « Tuile … », sur la même ligne que « Retirer » (texte court)
test('écrans : feuille « Tuile … » avec « OK » qui ferme, sur la même ligne que « Retirer »', () => {
  const settings = code('public/js/screens/home-settings.js');
  assert.match(settings, /const buttons = h\('div', \{ class: 'home-sheet__sec home-sheet__actions' \}, remove, done\);/);
  assert.match(settings, /'data-key': 'ok',\n\s+onClick: \(\) => sheet\?\.close\(\),/);
  assert.match(settings, /content: \[width\.el, content, buttons\],/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    assert.match(code(file), /\.home-sheet__actions \{ display: flex; gap: 10px; \}/, file);
  }
  assert.equal(fr['reglages.accueil.tuile.ok'], 'OK');
  assert.equal(en['reglages.accueil.tuile.ok'], 'OK');
  // « Retirer » en texte court, le nom entier pour le lecteur d'écran
  assert.equal(fr['reglages.accueil.projets.retirer.court'], 'Retirer');
  assert.equal(en['reglages.accueil.projets.retirer.court'], 'Remove');
  assert.match(settings, /'data-key': 'retirer', 'aria-label': t\('reglages\.accueil\.projets\.retirer'\),/);
  assert.match(settings, /icon\('trash', 'icon--sm'\), t\('reglages\.accueil\.projets\.retirer\.court'\)\) : null;/);
});

// Demande du propriétaire du 10 décembre 2026 : toute la tuile de l'Accueil
// est cliquable (comme les cartes des écrans Listes et Projets), sans fond
// gris au survol ni à l'appui ; les boutons de la tuile passent au-dessus
test('Accueil : toute la tuile ouvre son écran, sans fond gris, ses boutons gardent leur action', () => {
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = code(file);
    assert.match(css, /\.tile \{ position: relative; display: flex;/, file);
    assert.match(css, /\.tile__head \{ display: flex;/, file);
    assert.match(css, /\.tile__head::after \{ content: ""; position: absolute; inset: 0; border-radius: var\(--radius-md\); \}/, file);
    assert.match(css, /\.tile:has\(\.tile__head:focus-visible\) \{ outline: 2px solid var\(--color-accent\); outline-offset: 2px; \}/, file);
    assert.match(css, /\.tile :is\(button, a\):not\(\.tile__head\) \{ position: relative; z-index: 1; \}/, file);
    assert.doesNotMatch(css, /\.tile__head:(active|hover) \{ background/, file);
  }
});

// Demande du propriétaire du 10 décembre 2026 : une corbeille sur la ligne
// d'une tuile Projets ajoutée, dans Réglages › Accueil (aussi « Retirer »
// dans sa feuille) ; une seule fonction de retrait pour les deux
test('Réglages › Accueil : corbeille sur la ligne de chaque tuile Projets tant qu\'il y en a plus d\'une, même retrait que la feuille', () => {
  const settings = code('public/js/screens/home-settings.js');
  // (aussi « Une liste » et « Une note », 10 décembre 2026 : tileRemovable)
  assert.match(settings, /tileRemovable\(home, name\) \? h\('button', \{\n\s+class: 'icon-btn home-row__remove', type: 'button', 'data-key': `retirer-\$\{name\}`,/);
  assert.match(settings, /'aria-label': t\('reglages\.accueil\.projets\.retirerNom', \{ name: tileName\(home, name\) \}\),/);
  assert.match(settings, /onClick: \(\) => removeTile\(name\),/);
  assert.match(settings, /if \(await removeTile\(name, \{ fromSheet: true \}\)\) sheet\?\.close\(\);/);
  // Une seule écriture du retrait : la règle partagée, par la file d'attente
  assert.equal(settings.match(/removeTileChange\(view\(\), name\)/g).length, 1);
  assert.doesNotMatch(settings, /removeProjectsTileChange/);
  assert.equal(translate('fr', 'reglages.accueil.projets.retirerNom', { name: 'Maison' }), 'Retirer la tuile Maison');
  assert.equal(translate('en', 'reglages.accueil.projets.retirerNom', { name: 'Home' }), 'Remove the Home tile');
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    assert.match(code(file), /\.row--split > \.home-row__remove \{ flex: none; color: var\(--color-text-2\); \}/, file);
  }
});
