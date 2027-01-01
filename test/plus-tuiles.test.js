// « + » dans le titre des tuiles de l'Accueil (décision du propriétaire du
// 2 décembre 2026 ; maquettes design/accueil-perso/plus, kit 16.59) :
// Agenda « Nouveau rendez-vous », Listes « Nouvelle liste », Notes
// « Nouvelle note », Projets en « Un projet » « Nouvelle carte dans … ».
// Règle pure (home-tiles.js, tileQuickAdds : jamais un « + » qui mène à ce
// que la personne ne peut pas faire, invités compris), balisage (le « + »
// à côté du titre, jamais dedans), noms lus en français et en anglais,
// plus de ligne « Nouvelle note » ni « Dicter » dans la tuile Notes (trois
// notes au départ), passage de relais vers le champ d'ajout d'un projet.
// Le rendu réel (téléphone clair et sombre, ordinateur) est vérifié à part,
// dans Chromium ; la règle du curseur dans test/focus.test.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tileQuickAdds, notesShown, defaultHome, homeToKeep } from '../public/js/home-tiles.js';
import { screenFeatures, appointmentsOn } from '../public/js/features.js';
import { projectsTileShown } from '../public/js/projects-tile.js';
import { translate } from '../public/js/i18n.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
const NONE = { lists: false, notes: false, projects: false, projectsCreate: false, mcp: false, agenda: false };

// Ce que l'écran calcule (screens/home.js) : fonctions montrées, rendez-vous
// utilisés, projet de « Un projet »
const quickFor = (data, role, home = null) => tileQuickAdds({
  features: screenFeatures(data, role),
  appointments: appointmentsOn(data, role),
  project: projectsTileShown(home, data).project,
});
const project = (role, { columns = 3, deletedAt = null } = {}) => ({
  id: 'p1', name: 'Travaux maison', role, deletedAt,
  columns: Array.from({ length: columns }, (_, i) => ({ id: `c${i}`, name: `Col ${i}`, position: i, color: 'gris' })),
});
const withProject = (role, options) => ({ features: { notes: true, projects: true }, projects: new Map([['p1', project(role, options)]]), projectIds: new Set(['p1']) });
const ONE = { projectsTile: { mode: 'project', projectId: 'p1' } };

test('règle : un « + » seulement pour ce que la personne peut faire (fonctions, rendez-vous, « Un projet »)', () => {
  // Rien de montré : aucun « + »
  assert.deepEqual(tileQuickAdds(), { deadlines: false, lists: false, notes: false, projects: false, expenses: false });
  // Dépenses utilisées : « Nouvelle dépense »
  assert.equal(tileQuickAdds({ features: { expenses: true } }).expenses, true);
  // Un Utilisateur, réglages de départ : Agenda, Listes, Notes ; Projets
  // en « Mes cartes » : pas de « + »
  const family = { features: { notes: true, projects: true } };
  assert.deepEqual(quickFor(family, 'user'), { deadlines: true, lists: true, notes: true, projects: false, expenses: false });
  assert.deepEqual(quickFor(family, 'admin'), { deadlines: true, lists: true, notes: true, projects: false, expenses: false });
  // Notes désactivées : pas de « + » des notes ; Agenda désactivé : pas de « + » des rendez-vous
  assert.equal(quickFor({ features: { notes: false } }, 'user').notes, false);
  assert.equal(quickFor({ features: { deadlines: false } }, 'user').deadlines, false);
  // L'Agenda montré sans rendez-vous utilisés : pas de « + » (jamais une
  // feuille « Nouveau rendez-vous » refusée par le serveur)
  assert.equal(tileQuickAdds({ features: { deadlines: true }, appointments: false }).deadlines, false);
  assert.equal(tileQuickAdds({ features: { deadlines: false }, appointments: true }).deadlines, false);
});

test('invités : sans Listes, sans la case « Agenda », sans Notes : aucun « + » de ces tuiles', () => {
  // Invité « projets seulement » (étape 3 des comptes) : ni Listes, ni Notes,
  // ni rendez-vous (case « Agenda » de l'Admin décochée)
  const guest = { features: { lists: false, notes: false, projects: true }, allowed: { ...NONE, projects: true } };
  assert.deepEqual(quickFor(guest, 'guest'), { deadlines: false, lists: false, notes: false, projects: false, expenses: false });
  // Case « Agenda » cochée par l'Admin : le « + » des rendez-vous
  const agenda = { ...guest, allowed: { ...NONE, projects: true, agenda: true } };
  assert.equal(quickFor(agenda, 'guest').deadlines, true);
  // Agenda désactivé par l'invité : plus de « + », même avec la case
  assert.equal(quickFor({ ...agenda, features: { ...agenda.features, deadlines: false } }, 'guest').deadlines, false);
  // Listes ouvertes à l'invité : le « + » des listes ; Notes autorisées et activées : celui des notes
  assert.equal(quickFor({ ...guest, features: { lists: true, notes: true, projects: true }, allowed: { ...NONE, lists: true, notes: true } }, 'guest').lists, true);
  assert.equal(quickFor({ ...guest, features: { lists: true, notes: true, projects: true }, allowed: { ...NONE, lists: true, notes: true } }, 'guest').notes, true);
});

test('Projets : « + » seulement en « Un projet », pour qui peut y créer des cartes, jamais « Lecture seule »', () => {
  for (const role of ['owner', 'editor', 'contributor']) assert.equal(quickFor(withProject(role), 'user', ONE).projects, true, role);
  assert.equal(quickFor(withProject('reader'), 'user', ONE).projects, false, 'Lecture seule');
  // Invité contributeur : il peut créer des cartes dans ce projet
  assert.equal(quickFor({ ...withProject('contributor'), allowed: { ...NONE, projects: true } }, 'guest', ONE).projects, true);
  // « Mes cartes » (au départ) et « Mes projets » : jamais de « + »
  assert.equal(quickFor(withProject('owner'), 'user').projects, false);
  assert.equal(quickFor(withProject('owner'), 'user', { projectsTile: { mode: 'projects' } }).projects, false);
  // Projet plus visible (corbeille) : la tuile repasse en « Mes cartes », sans « + »
  assert.equal(quickFor(withProject('owner', { deletedAt: '2026-12-01T10:00:00Z' }), 'user', ONE).projects, false);
  // Projets désactivés : aucun « + »
  assert.equal(quickFor({ ...withProject('owner'), features: { notes: true, projects: false } }, 'user', ONE).projects, false);
  // Sans colonne : rien où ajouter une carte
  assert.equal(quickFor(withProject('owner', { columns: 0 }), 'user', ONE).projects, false);
});

test('balisage : le « + » est un bouton à côté du titre (.tile__top), jamais dans le bouton du titre ; nom lu et info-bulle', () => {
  const home = code('public/js/screens/home.js');
  // Le titre est construit sans le « + » ; la rangée les pose côte à côte
  const head = home.match(/const head = h\('button', \{ class: 'tile__head'[\s\S]*?\);\n/)[0];
  assert.doesNotMatch(head, /quick/);
  assert.match(home, /quick \? h\('div', \{ class: 'tile__top' \}, head, quick\) : head,/);
  // Le « + » : un bouton, son nom lu (aria-label) repris par l'info-bulle de
  // l'ordinateur, un disque et l'icône « + » (jamais la couleur seule)
  assert.match(home, /class: 'tile__quick', type: 'button', 'aria-label': label, 'data-pc-tip': label, 'data-quick': key,/);
  assert.match(home, /h\('span', \{ class: 'tile__disc' \}, icon\('plus'\)\)/);
  // Chaque tuile reçoit son « + » de la règle, et seulement d'elle
  // (une règle par tuile Projets, 10 décembre 2026 : celle de son projet)
  assert.match(home, /const quickFor = \(project = null\) => tileQuickAdds\(\{\s*features: shownFeatures\(\),\s*appointments: appointmentsOn\(app\.data, app\.user\?\.role\),\s*project,\s*\}\);/);
  assert.match(home, /return projectsTile\(wide, shown, quickFor\(shown\?\.project\)\.projects, name === firstProjects, columns\);/);
  assert.equal((home.match(/withQuick \? quickButton\(/g) ?? []).length, 5);
  // Agenda : la feuille « Nouveau rendez-vous » du jour, sur l'Accueil (aucun curseur)
  assert.match(home, /quickButton\('agenda', t\('accueil\.plus\.agenda'\), \(event\) => openAppointmentForm\(\{ date: todayKey\(\), returnTo: event\.currentTarget \}\), \{ dialog: true \}\)/);
  // Listes : le formulaire « Nouvelle liste », comme le « + » de l'écran Listes
  assert.match(home, /quickButton\('lists', t\('accueil\.plus\.listes'\), \(\) => navigate\('newList'\)\)/);
  assert.match(code('public/js/screens/lists.js'), /iconButton\('plus', t\('listes\.nouvelle'\), \(\) => navigate\('newList'\), 'icon-btn--accent'\)/);
  // Notes : exactement l'ancienne ligne « Nouvelle note » (la note s'ouvre)
  assert.match(home, /quickButton\('notes', t\('accueil\.plus\.notes'\), \(\) => openQuickNote\(\)\)/);
  // Projets : le passage de relais, puis le projet
  assert.match(home, /quickButton\('card', t\('accueil\.plus\.carte', \{ name: project\.name \}\), \(\) => \{\s*app\.openProjectAdd = project\.id;\s*navigate\('project', \{ id: project\.id \}\);\s*\}\)/);
  // Rien de tout cela ne met le curseur sur l'Accueil
  assert.doesNotMatch(home, /\.focus\(/);
});

test('tuiles Listes et Notes : plus de ligne « Nouvelle liste », « Nouvelle note » ni « Dicter » ; pas de dictée sur l\'Accueil', () => {
  const home = code('public/js/screens/home.js');
  assert.doesNotMatch(home, /accueil\.listes\.nouvelle|accueil\.notes\.nouvelle|dictee|dictation|dictateRow|openDictatedNote/);
  // Une seule ligne d'ajout reste : « Nouveau projet » (aucun projet)
  assert.deepEqual(home.match(/addRow\(t\('[^']+'\)/g), ["addRow(t('accueil.projets.nouveau')"]);
  // « Aucune liste » et « Aucune note » restent
  assert.match(home, /\? emptyText\(t\('accueil\.listes\.aucune'\)\)/);
  assert.match(home, /if \(!notes\.length\) return tile\(t\('accueil\.notes'\), 'note', open, emptyText\(t\('accueil\.notes\.aucune'\)\), \{ quick \}\);/);
  // Textes retirés des deux langues
  for (const key of ['accueil.listes.nouvelle', 'accueil.notes.nouvelle', 'dictee.note.tuile']) {
    assert.equal(fr[key], undefined, key);
    assert.equal(en[key], undefined, key);
  }
  // La dictée reste dans Notes et dans les listes (et le menu de gauche des notes)
  assert.match(code('public/js/screens/notes.js'), /quickMic/);
  assert.match(code('public/js/screens/pc-side.js'), /noteDictationButton\(/);
});

test('noms lus des « + », en français et en anglais', () => {
  assert.equal(fr['accueil.plus.agenda'], 'Nouveau rendez-vous');
  assert.equal(fr['accueil.plus.listes'], 'Nouvelle liste');
  assert.equal(fr['accueil.plus.notes'], 'Nouvelle note');
  assert.equal(translate('fr', 'accueil.plus.carte', { name: 'Travaux maison' }), 'Nouvelle carte dans Travaux maison');
  assert.equal(en['accueil.plus.agenda'], 'New appointment');
  assert.equal(en['accueil.plus.listes'], 'New list');
  assert.equal(en['accueil.plus.notes'], 'New note');
  assert.equal(translate('en', 'accueil.plus.carte', { name: 'House projects' }), 'New card in House projects');
  // La phrase d'aide de la feuille « Tuile Notes » suit
  assert.doesNotMatch(fr['reglages.accueil.notes.detail'], /puis « Nouvelle note »/);
  assert.match(fr['reglages.accueil.notes.detail'], /« \+ »/);
  assert.match(en['reglages.accueil.notes.detail'], /“\+”/);
});

test('tuile Notes : trois notes au départ (cinq sur ordinateur) ; un choix 2, 3 ou 5 garde son sens', () => {
  assert.deepEqual(defaultHome().notesTile, { count: 3 });
  assert.equal(notesShown(null), 3);
  assert.equal(notesShown(null, true), 5);
  for (const count of [2, 3, 5]) {
    assert.equal(notesShown({ notesTile: { count } }), count);
    assert.equal(notesShown({ notesTile: { count } }, true), count + 2);
  }
  // Ce qui est gardé en base : seulement ce qui diffère du départ (2 et 5)
  assert.equal(homeToKeep({ notesTile: { count: 3 } }), null);
  assert.deepEqual(homeToKeep({ notesTile: { count: 2 } }), { phone: { notesTile: { count: 2 } } });
  assert.deepEqual(homeToKeep({ notesTile: { count: 5 } }), { phone: { notesTile: { count: 5 } } });
});

test('« + » de « Un projet » : le projet s\'ouvre sur sa première colonne, champ d\'ajout prêt, une seule fois', () => {
  const screen = code('public/js/screens/project.js');
  // Passage de relais à usage unique, lu à l'arrivée dans CE projet seulement
  assert.match(screen, /function takeAddHandOff\(projectId\) \{\s*const asked = app\.openProjectAdd === projectId;\s*app\.openProjectAdd = null;\s*return asked;\s*\}/);
  assert.match(screen, /export const firstColumnId = \(project\) => byPosition\(project\?\.columns \?\? \[\]\)\[0\]\?\.id \?\? null;/);
  assert.equal((screen.match(/let addAsked = takeAddHandOff\(projectId\);/g) ?? []).length, 2, 'téléphone et ordinateur');
  // Téléphone : la première colonne, puis le curseur dans la barre d'ajout
  // (seulement si elle est montrée : droit de créer des cartes)
  assert.match(screen, /if \(addAsked\) \{\s*const first = firstColumnId\(p\);\s*if \(first\) \{\s*columnId = first;\s*saveProjectColumn\(projectId, first\);\s*\}\s*\}/);
  assert.match(screen, /if \(addAsked\) \{\s*addAsked = false;\s*if \(!addbar\.hidden\) queueMicrotask\(\(\) => input\.focus\(\)\);\s*\}/);
  assert.match(screen, /addbar\.hidden = !rights\.createCards \|\| !column \|\| search\.open;/);
  // Ordinateur : le champ de la première colonne, comme « + Ajouter une
  // carte » (qui met le curseur dedans) et la touche N
  assert.match(screen, /if \(addAsked\) \{\s*addAsked = false;\s*if \(rights\.createCards\) adding = firstColumnId\(p\);\s*\}/);
  assert.match(screen, /if \(adding === column\.id\) \{/);
  // Le relais est déclaré avec les autres, et posé seulement par la tuile
  assert.match(code('public/js/app.js'), /openProjectAdd: null,/);
  const writers = ['public/js/screens/home.js', 'public/js/screens/project.js'].filter((file) => /app\.openProjectAdd = /.test(code(file)));
  assert.deepEqual(writers, ['public/js/screens/home.js', 'public/js/screens/project.js']);
  assert.match(code('public/js/screens/project.js'), /app\.openProjectAdd = null;/);
});

test('kit 16.59 : mêmes règles dans les deux feuilles de style ; zone touchée de 44 px, titre de 38 px (30 px sur ordinateur)', () => {
  const app = read('public/css/listo.css');
  const kit = read('design/listo.css');
  const section = (css) => css.slice(css.indexOf('/* 16.59'), css.indexOf('}\n', css.indexOf('@media (hover: hover) and (pointer: fine) {\n  .app--pc .tile__quick')) + 2);
  assert.ok(app.includes('/* 16.59'));
  assert.equal(section(app), section(kit));
  const css = section(app);
  // Hauteur de la ligne du titre gardée : comme .tile__head (tap-min - 6 px)
  assert.match(css, /\.tile__quick \{ position: relative; display: flex; align-items: center; justify-content: center; flex: none; width: var\(--tap-min\); height: calc\(var\(--tap-min\) - 6px\);/);
  assert.match(app, /\.tile__head \{ display: flex; align-items: center; gap: var\(--space-1\); width: 100%; min-height: calc\(var\(--tap-min\) - 6px\);/);
  // Zone touchée : 4 px au-dessus, 2 px dessous (44 px)
  assert.match(css, /\.tile__quick::after \{ content: ""; position: absolute; inset: -4px 0 -2px; \}/);
  // Disque de 32 px (28 px sur ordinateur), fond bleu clair du kit
  assert.match(css, /\.tile__disc \{ display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var\(--color-accent-soft\); color: var\(--color-accent-ink\); \}/);
  assert.match(css, /\.app--pc \.tile__disc \{ width: 28px; height: 28px; \}/);
  // En « Moitié », le nom est coupé (« … ») avant que le « + » ne soit serré
  assert.match(css, /\.tile__top > \.tile__head \{ flex: 1; min-width: 0; padding-right: 0; \}/);
  assert.match(app, /\.tile__name \{ flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; \}/);
  // Variables du kit seulement (aucune couleur en dur)
  assert.doesNotMatch(css, /#[0-9a-f]{3,6}\b|rgb\(/i);
});
