// Restes de l'ancienne configuration de l'Accueil (11 décembre 2026,
// signalé par le propriétaire avec des captures du téléphone : dans le
// choix du projet d'une tuile « Un projet », « Liens Tech » était grisé,
// « Déjà sur une autre tuile », alors qu'aucune tuile de l'aperçu ne le
// montrait). Avant l'aperçu, « Tuiles affichées » masquait aussi les tuiles
// en plus ; depuis le 10 décembre 2026, elles se retirent. Une tuile en
// plus masquée gardait sa liste, sa note ou son projet sans se voir.
// Demande : « complètement effacer les traces de l'ancienne
// configuration ». Règle : dropHiddenExtras (public/js/home-tiles.js),
// appliquée à chaque lecture du réglage (normalizeHome : serveur, copie
// locale, écrans), sur les deux Accueils.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startTestApp, setupAdmin } from './helpers.js';
import {
  defaultHome, normalizeHome, deviceHome, applyHomeChange, homeChangeProblem, projectsChoicesTaken, kindIdsTaken,
  addProjectsTileChange, projectsTileNames, homeToKeep,
} from '../public/js/home-tiles.js';

const uuid = () => crypto.randomUUID();
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const LISTO = id(1);
const POPOTE = id(2);
const LIENS = id(3);
const ORDER = ['lists', 'notes', 'deadlines', 'projects2', 'projects3', 'gifts', 'account', 'projects'];

// L'Accueil du propriétaire, tel qu'il pouvait être gardé : la tuile
// « Projets » de base (Liens Tech) masquée, deux tuiles en plus affichées
const residue = () => ({
  tabbar: true,
  order: ORDER,
  hidden: ['projects', 'gifts', 'account'],
  projectsTile: { mode: 'project', projectId: LIENS },
  projectsTiles: { projects2: { mode: 'project', projectId: LISTO }, projects3: { mode: 'project', projectId: POPOTE } },
  widths: { projects: 'half', projects2: 'full', projects3: 'full' },
});

test('tuile « Projets » de base masquée : la première tuile Projets affichée prend sa place, le projet masqué est libéré', () => {
  const home = normalizeHome(residue());
  // Dév Listo (projects2) devient la tuile de base, à sa place, avec sa largeur
  assert.deepEqual(home.projectsTile, { mode: 'project', projectId: LISTO });
  assert.deepEqual(home.projectsTiles, { projects3: { mode: 'project', projectId: POPOTE } });
  assert.deepEqual(home.order, ['lists', 'notes', 'deadlines', 'projects', 'projects3', 'gifts', 'account', 'expenses']);
  assert.deepEqual(home.hidden, ['gifts', 'account']);
  assert.equal(home.widths.projects, 'full');
  assert.equal(home.widths.projects2, undefined);
  assert.deepEqual(projectsTileNames(home), ['projects', 'projects3']);
  // Liens Tech n'est plus « Déjà sur une autre tuile »
  assert.ok(!projectsChoicesTaken(home, 'projects3').projectIds.includes(LIENS));
  assert.ok(projectsChoicesTaken(home, 'projects3').projectIds.includes(LISTO));
  // … et peut être choisi pour la tuile Dév Popote
  const change = { projectsTiles: { projects3: { mode: 'project', projectId: LIENS } } };
  assert.equal(homeChangeProblem(change, home), null);
  assert.deepEqual(applyHomeChange(home, change).projectsTiles.projects3, { mode: 'project', projectId: LIENS });
  // Plus aucune trace de Liens Tech dans ce qui est gardé
  assert.ok(!JSON.stringify(homeToKeep(home)).includes(LIENS));
});

test('tuile en plus masquée (Projets, Une liste, Une note) : effacée, sa liste, sa note ou son projet libérés', () => {
  const home = normalizeHome({
    order: ['projects', 'projects4', 'list1', 'list2', 'note1', 'deadlines'],
    hidden: ['projects4', 'list2', 'note1', 'deadlines'],
    projectsTile: { mode: 'cards' },
    projectsTiles: { projects4: { mode: 'project', projectId: LIENS } },
    listTiles: { list1: { listId: id(4), count: 5 }, list2: { listId: id(5), count: 8 } },
    noteTiles: { note1: { noteId: id(6) } },
    widths: { projects4: 'full', list2: 'full', note1: 'half' },
  });
  assert.deepEqual(home.projectsTiles, {});
  assert.deepEqual(Object.keys(home.listTiles), ['list1']);
  assert.deepEqual(home.noteTiles, {});
  for (const name of ['projects4', 'list2', 'note1']) {
    assert.ok(!home.order.includes(name) && !home.hidden.includes(name) && !(name in home.widths), name);
  }
  // Une tuile de base masquée (Agenda) reste masquée : elle revient par « Ajouter »
  assert.deepEqual(home.hidden, ['deadlines']);
  assert.ok(!projectsChoicesTaken(home, 'projects').projectIds.includes(LIENS));
  assert.deepEqual(kindIdsTaken(home, 'list'), [id(4)]);
  assert.deepEqual(kindIdsTaken(home, 'note'), []);
});

test('toutes les tuiles Projets masquées : seule la tuile de base reste, masquée ; « Ajouter › Projets » la remplace', () => {
  let home = normalizeHome({
    order: ['projects', 'projects2', 'notes'], hidden: ['projects', 'projects2'],
    projectsTile: { mode: 'project', projectId: LIENS }, projectsTiles: { projects2: { mode: 'projects' } },
  });
  assert.deepEqual(projectsTileNames(home), ['projects']);
  assert.deepEqual(home.hidden, ['projects']);
  assert.deepEqual(home.projectsTiles, {});
  // La tuile masquée ne prend aucun choix : la nouvelle tuile prend « Mes cartes »
  const added = addProjectsTileChange(home, [LISTO]);
  assert.deepEqual(added.change.projectsTiles.projects2, { mode: 'cards' });
  home = applyHomeChange(home, added.change);
  // … puis la remplace (la tuile masquée est effacée)
  assert.deepEqual(projectsTileNames(home), ['projects']);
  assert.deepEqual(home.hidden, []);
  assert.deepEqual(home.projectsTile, { mode: 'cards', projectId: null });
  assert.deepEqual(home.projectsTiles, {});
});

test('les deux Accueils sont nettoyés ; un réglage propre ne change pas', () => {
  const home = normalizeHome({ ...residue(), pc: { ...residue(), widths: { projects2: 3, projects3: 2 } } });
  const pc = deviceHome(home, 'pc');
  assert.deepEqual(pc.projectsTile, { mode: 'project', projectId: LISTO });
  assert.deepEqual(Object.keys(pc.projectsTiles), ['projects3']);
  assert.equal(pc.widths.projects, 3);
  assert.ok(!pc.hidden.includes('projects'));
  // Une fois nettoyé, plus rien ne change ; le départ reste le départ
  assert.deepEqual(normalizeHome(home), home);
  assert.deepEqual(normalizeHome(defaultHome()), defaultHome());
  assert.equal(homeToKeep(normalizeHome(null)), null);
});

test('serveur : un réglage gardé avec ces restes est lu nettoyé, le projet se choisit, et le nouveau réglage gardé est propre', async (t) => {
  const app = await startTestApp(t);
  const client = await setupAdmin(app);
  app.db.prepare('UPDATE users SET projects_enabled = 1 WHERE id = 1').run();
  const run = async (op) => {
    const { id: opId, ...result } = (await client.post('/api/ops', { ops: [{ id: uuid(), ...op }] })).body.results[0];
    return result;
  };
  const ids = {};
  for (const name of ['Dév Listo', 'Dév Popote', 'Liens Tech']) {
    ids[name] = uuid();
    assert.equal((await run({ type: 'project.create', projectId: ids[name], name })).status, 200);
  }
  const kept = {
    tabbar: true,
    phone: {
      order: ORDER, hidden: ['projects', 'gifts', 'account'],
      projectsTile: { mode: 'project', projectId: ids['Liens Tech'] },
      projectsTiles: { projects2: { mode: 'project', projectId: ids['Dév Listo'] }, projects3: { mode: 'project', projectId: ids['Dév Popote'] } },
    },
  };
  app.db.prepare('UPDATE users SET home_layouts = ? WHERE id = 1').run(JSON.stringify(kept));
  // Lu nettoyé (synchronisation et /api/me)
  for (const home of [(await client.get('/api/sync')).body.home, (await client.get('/api/me')).body.user.home]) {
    assert.deepEqual(home.projectsTile, { mode: 'project', projectId: ids['Dév Listo'] });
    assert.deepEqual(home.projectsTiles, { projects3: { mode: 'project', projectId: ids['Dév Popote'] } });
    assert.ok(!home.hidden.includes('projects'));
  }
  // Liens Tech se choisit pour la tuile Dév Popote (avant : refusé, « en double »)
  const change = await run({ type: 'account.home', projectsTiles: { projects3: { mode: 'project', projectId: ids['Liens Tech'] } } });
  assert.deepEqual(change, { status: 200 });
  const saved = JSON.parse(app.db.prepare('SELECT home_layouts FROM users WHERE id = 1').get().home_layouts);
  assert.deepEqual(saved.phone.projectsTile, { mode: 'project', projectId: ids['Dév Listo'] });
  assert.deepEqual(saved.phone.projectsTiles, { projects3: { mode: 'project', projectId: ids['Liens Tech'] } });
  assert.ok(!saved.phone.hidden.includes('projects'));
  assert.ok(!saved.phone.order.includes('projects2'));
});
