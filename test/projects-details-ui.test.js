// Projets, étape 2 : détails de la carte, côté téléphone (docs/cadrage-projets.md,
// sections 3.3, 4.2 à 4.4, 5 et 11.3). Règles pures (cases de la
// description, échéance, « mes cartes », filtres par personne, repères de
// la face), copie locale (mêmes effets que le serveur pour chaque
// opération ajoutée, deux cases cochées en même temps, « À vérifier »
// gardé), et vérifications par lecture du code (jamais de HTML, liens
// rel="noopener noreferrer", accessibilité, curseur seulement après un
// geste fait pour écrire, fichiers gardés hors ligne).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { taskLines, taskCount, setTaskAt } from '../public/js/note-format.js';
import { cleanCardDue, cleanLinkUrl, cleanLinkTitle, cleanDescription, cardDone } from '../public/js/projects.js';
import {
  cardMatches, cleanFilter, cardShown, visibleCards, cardDueState, cardMarkers, myCards, myCardCounts, urgentCards, NO_ONE, labelCounts, filterCount,
} from '../public/js/project-view.js';
import { emptyState, loadSync, applyOp, toSnapshot, fromSnapshot } from '../public/js/store.js';
import { translate } from '../public/js/i18n.js';

const uuid = () => crypto.randomUUID();
const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const code = (file) => read(file).split('\n').map((line) => line.replace(/^\s*\/\/.*$/, '')).join('\n');
const NOW = '2026-11-23T09:30:00.000Z';
const TODAY = '2026-11-23';

// --- Une copie locale d'exemple : Gabriel (1) est « Peut modifier » ---
function sample(role = 'editor', { priority = false } = {}) {
  const state = emptyState();
  const card = (id, extra = {}) => ({
    id, projectId: 'p1', columnId: 'c1', position: 1024, title: id, labelIds: [], assigneeIds: [], createdByMe: false, createdByName: 'Léa',
    createdAt: NOW, updatedAt: NOW, updatedByName: null, deletedAt: null, deletedByName: null, deletedColumnName: null,
    description: '', descriptionVersion: 1, descriptionByMe: false, descriptionByName: null, descriptionAt: null,
    priority: 'normal', dueDate: null, dueTime: null, reminders: [], done: false, doneAt: null, links: [], ...extra,
  });
  loadSync(state, {
    serverTime: NOW, listIds: [], lists: [], items: [], stores: [], aisles: [], history: [], features: { notes: true, projects: true },
    projects: [{
      id: 'p1', name: 'Bricolab Articles', role, priorityEnabled: priority, createdAt: NOW, updatedAt: NOW, deletedAt: null,
      members: [{ id: 2, displayName: 'Léa', active: true, role: 'owner' }, { id: 1, displayName: 'Gabriel', active: true, role }, { id: 3, displayName: 'Hugo', active: true, role: 'contributor' }, { id: 4, displayName: 'Marc', active: true, role: 'reader' }],
      columns: [{ id: 'c1', name: 'Relecture', color: 'bleu', position: 1024 }],
      labels: [{ id: 'l1', name: 'Sécurité', color: 'gris' }],
      cardIds: ['a', 'b', 'c', 'd'],
    }],
    projectIds: ['p1'],
    cards: [
      card('a', { assigneeIds: [1], dueDate: '2026-11-20', description: 'Texte\n- [x] Un\n- [ ] Deux', links: [{ id: 'k1', title: 'Dépôt GitHub', url: 'https://github.com/Bubka/2FAuth' }] }),
      card('b', { assigneeIds: [1, 3], dueDate: '2026-11-28', dueTime: '18:00', position: 2048, labelIds: ['l1'] }),
      card('c', { assigneeIds: [1], dueDate: '2026-11-10', done: true, position: 3072 }),
      card('d', { position: 4096, updatedAt: '2026-11-23T10:00:00.000Z' }),
    ],
    projectMine: {},
  });
  return state;
}
const ME = { id: 1, displayName: 'Gabriel' };
const apply = (state, op, user = ME) => applyOp(state, { id: uuid(), ...op }, { user, now: NOW });

// --- Règles pures ---

test('cases de la description : liste, « x/y », cocher une seule case par son numéro et son texte (retrouvée si une ligne est ajoutée au-dessus)', () => {
  const text = 'Intro **gras**\n- [x] Refaire les **captures**\n- [ ] Vérifier\ntexte\n- [ ] Relire';
  assert.deepEqual(taskLines(text).map((t) => [t.index, t.text, t.checked]), [[0, 'Refaire les captures', true], [1, 'Vérifier', false], [2, 'Relire', false]]);
  assert.deepEqual(taskCount(text), { done: 1, total: 3 });
  assert.deepEqual(taskCount('rien'), { done: 0, total: 0 });
  const one = setTaskAt(text, 1, 'Vérifier', true);
  assert.equal(one, text.replace('- [ ] Vérifier', '- [x] Vérifier'));
  // Deux cases cochées l'une après l'autre sur le même texte de départ : les deux restent
  assert.deepEqual(taskCount(setTaskAt(one, 2, 'Relire', true)), { done: 3, total: 3 });
  assert.equal(setTaskAt(text, 0, 'Refaire les captures', true), text, 'déjà cochée : rien ne change');
  assert.equal(setTaskAt(`- [ ] Nouvelle\n${text}`, 1, 'Vérifier', true).includes('- [x] Vérifier'), true, 'retrouvée par son texte');
  assert.equal(setTaskAt(text, 5, 'Inconnue', true), null, 'disparue : rien n\'est écrasé');
  assert.equal(setTaskAt('- [ ] A\n- [ ] A', 3, 'A', true), null, 'deux cases du même texte : jamais au hasard');
});

test('échéance, liens, description : règles partagées avec le serveur', () => {
  assert.deepEqual(cleanCardDue({ date: '2026-11-28' }), { date: '2026-11-28', time: null, reminders: [] });
  assert.equal(cleanCardDue(null), null);
  for (const bad of [{ date: '2026-13-01' }, { date: '2026-11-28', time: '7:45' }, 'x']) {
    assert.equal(cleanCardDue(bad), undefined, JSON.stringify(bad));
  }
  // Rappels (public/js/reminders.js) : deux au plus, « avant l'heure » seulement avec une heure
  assert.deepEqual(cleanCardDue({ date: '2026-11-28', time: '18:00', reminders: ['b15', 'd1@18:00'] }), { date: '2026-11-28', time: '18:00', reminders: ['d1@18:00', 'b15'] });
  assert.deepEqual(cleanCardDue({ date: '2026-11-28', reminders: ['d0@08:00'] }), { date: '2026-11-28', time: null, reminders: ['d0@08:00'] });
  assert.deepEqual(cleanCardDue({ date: '2026-11-28', time: '07:45', remindBefore: 60 }), { date: '2026-11-28', time: '07:45', reminders: ['b60'] }, 'ancien champ');
  assert.deepEqual(cleanCardDue({ date: '2026-11-28', remindBefore: 0 }), { error: 'ops.rappelSansHeure' });
  assert.deepEqual(cleanCardDue({ date: '2026-11-28', time: '07:45', reminders: ['b7'] }), { error: 'ops.rappelInvalide' });
  assert.deepEqual(cleanCardDue({ date: '2026-11-28', time: '07:45', reminders: ['b0', 'b15', 'b30'] }), { error: 'ops.rappelInvalide' });
  assert.equal(cleanLinkUrl(' https://docs.ntfy.sh '), 'https://docs.ntfy.sh/');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///x', '//x.example', 'https://x.example/a\u0000b', 'mailto:a@b.fr']) assert.equal(cleanLinkUrl(bad), null, bad);
  assert.equal(cleanLinkTitle(''), '');
  assert.equal(cleanLinkTitle('a'.repeat(101)), null);
  assert.equal(cleanDescription('x'.repeat(20001)), null);
  assert.equal(cardDone({ dueDate: null, done: true }), false, 'sans échéance, jamais faite');
  assert.equal(cardDone({ dueDate: '2026-11-10', done: true }), true);
});

test('repères de la face : échéance (faite, en retard, aujourd\'hui), « x/y », description, liens ; « Fait » seule marque de fait', () => {
  const state = sample();
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => state.cards.get(id));
  assert.equal(cardDueState(a, TODAY, '10:30'), 'late');
  assert.equal(cardDueState(b, TODAY, '10:30'), 'later');
  assert.equal(cardDueState({ ...b, dueDate: TODAY }, TODAY, '10:30'), 'today');
  assert.equal(cardDueState({ ...b, dueDate: TODAY, dueTime: '09:00' }, TODAY, '10:30'), 'late', 'heure passée : en retard');
  assert.equal(cardDueState(c, TODAY, '10:30'), 'done', 'faite : jamais en retard');
  assert.equal(cardDueState(d, TODAY, '10:30'), null);
  assert.deepEqual(cardMarkers(a), { described: false, tasks: { done: 1, total: 2 }, links: 1, photos: 0, files: 0 });
  assert.deepEqual(cardMarkers({ description: 'Texte seul', links: [] }), { described: true, tasks: null, links: 0, photos: 0, files: 0 });
  assert.equal(cardMarkers({ description: '', links: [], photos: [{ id: 'f1' }, { id: 'f2' }] }).photos, 2, 'photos comptées sur la face');
});

test('« mes cartes » : attribuées à moi, pas faites, projets visibles ; « pour vous » et « en retard » ; les plus urgentes d\'abord', () => {
  const state = sample();
  assert.deepEqual(myCards(state, 1).map((card) => card.id).sort(), ['a', 'b']);
  assert.deepEqual(myCardCounts(state, 1, 'p1', TODAY, '10:30'), { count: 2, late: 1 });
  assert.deepEqual(myCards(state, 3).map((card) => card.id), ['b']);
  assert.deepEqual(urgentCards(state, 1, TODAY, '10:30').map((card) => card.id), ['a', 'b']);
  // Une carte sans échéance après celles qui en ont une
  apply(state, { type: 'card.assign', cardId: 'd', userIds: [1] });
  assert.deepEqual(urgentCards(state, 1, TODAY, '10:30').map((card) => card.id), ['a', 'b', 'd']);
  assert.deepEqual(urgentCards(state, 1, TODAY, '10:30', 1).map((card) => card.id), ['a']);
  // Projet dans la corbeille : plus rien
  state.projects.set('p1', { ...state.projects.get('p1'), deletedAt: NOW });
  assert.deepEqual(myCards(state, 1), []);
});

test('filtres : personnes (moi, un membre, « Personne ») ET étiquettes ; personnes et étiquettes inconnues ignorées ; recherche dans la description et les titres des liens', () => {
  const state = sample();
  const project = state.projects.get('p1');
  const ids = (filter) => visibleCards(state, project, 'c1', { filter }).map((card) => card.id);
  assert.deepEqual(ids({ people: [], labels: [] }), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids({ people: [3], labels: [] }), ['b']);
  assert.deepEqual(ids({ people: [NO_ONE], labels: [] }), ['d']);
  assert.deepEqual(ids({ people: [3, NO_ONE], labels: [] }), ['b', 'd']);
  assert.deepEqual(ids({ people: [1], labels: ['l1'] }), ['b'], 'une des personnes ET une des étiquettes');
  assert.deepEqual(cleanFilter(project, { people: [1, 99, NO_ONE, 'x'], labels: ['l1', 'l9'] }), { people: [1, NO_ONE], priorities: [], labels: ['l1'] });
  assert.deepEqual(cleanFilter(project, ['l1']), { people: [], priorities: [], labels: ['l1'] }, 'filtre de l\'étape 1 relu');
  assert.equal(cardShown(state.cards.get('a'), ['l1']), false);
  assert.equal(cardMatches(state.cards.get('a'), project, 'deux'), true, 'texte d\'une case');
  assert.equal(cardMatches(state.cards.get('a'), project, 'github'), true, 'titre d\'un lien');
  assert.equal(cardMatches(state.cards.get('a'), project, '**'), false, 'jamais les marques');
});

// Filtre « Priorité » (demande du propriétaire du 8 décembre 2026) : seulement
// quand l'option du projet est activée ; une des priorités choisies ET les
// autres filtres ; carte sans priorité enregistrée = « Normale »
test('filtre « Priorité » : option activée seulement ; une des priorités ET les autres filtres ; sans priorité = normale ; nombres des étiquettes', () => {
  const state = sample();
  const project = { ...state.projects.get('p1'), priorityEnabled: true };
  state.projects.set('p1', project);
  const set = (id, extra) => state.cards.set(id, { ...state.cards.get(id), ...extra });
  set('a', { priority: 'high' });
  set('b', { priority: 'low' });
  set('c', { priority: 'normal' });
  set('d', { priority: undefined });
  const ids = (filter) => visibleCards(state, project, 'c1', { filter: { people: [], labels: [], ...filter } }).map((card) => card.id);
  assert.deepEqual(ids({ priorities: ['high'] }), ['a']);
  assert.deepEqual(ids({ priorities: ['normal'] }), ['c', 'd'], 'sans priorité enregistrée : normale');
  assert.deepEqual(ids({ priorities: ['high', 'low'] }), ['a', 'b']);
  assert.deepEqual(ids({ priorities: ['low'], people: [3] }), ['b'], 'ET les personnes');
  assert.deepEqual(ids({ priorities: ['high'], people: [3] }), []);
  assert.equal(filterCount({ people: [1], priorities: ['high', 'low'], labels: ['l1'] }), 4);
  assert.deepEqual(cleanFilter(project, { priorities: ['low', 'x', 'high', 'high'] }).priorities, ['high', 'low'], 'ordre élevée, normale, basse ; inconnues ignorées');
  // Option désactivée : le choix est ignoré (rien n'est caché)
  const off = { ...project, priorityEnabled: false };
  assert.deepEqual(cleanFilter(off, { priorities: ['high'] }).priorities, []);
  // Nombres des étiquettes : avec le filtre « Priorité »
  const labelled = { ...project, labels: [{ id: 'l1', name: 'Sécurité', color: 'gris' }] };
  set('a', { labelIds: ['l1'] });
  set('b', { labelIds: ['l1'] });
  assert.equal(labelCounts(state, labelled, { priorities: ['high'] }).get('l1'), 1);
});

test('nombre de cartes par étiquette (kit 16.65) : cartes qu\'on verrait en la choisissant seule ; filtre « Personnes » et recherche compris, choix des étiquettes ignoré ; toutes les colonnes, jamais une carte supprimée ; nom du bouton', () => {
  const state = sample();
  const project = { ...state.projects.get('p1'), labels: [{ id: 'l1', name: 'Sécurité', color: 'gris' }, { id: 'l2', name: 'Bug', color: 'rouge' }, { id: 'l3', name: 'Vide', color: 'vert' }] };
  state.projects.set('p1', project);
  const set = (id, extra) => state.cards.set(id, { ...state.cards.get(id), ...extra });
  set('a', { labelIds: ['l1', 'l2'] });
  set('c', { labelIds: ['l2', 'l2'], columnId: 'c2' }); // autre colonne ; une étiquette en double compte une fois
  set('d', { labelIds: ['l1', 'l9'] }); // l9 : étiquette inconnue, ignorée
  const counts = (options) => Object.fromEntries(labelCounts(state, project, options));
  assert.deepEqual(counts(), { l1: 3, l2: 2, l3: 0 }, 'toutes les colonnes ; 0 pour une étiquette sans carte');
  assert.deepEqual(counts({ people: [3] }), { l1: 1, l2: 0, l3: 0 }, 'filtre « Personnes » : Hugo n\'a que b');
  assert.deepEqual(counts({ people: [NO_ONE] }), { l1: 1, l2: 0, l3: 0 }, '« Personne » : d');
  assert.deepEqual(counts({ query: 'github' }), { l1: 1, l2: 1, l3: 0 }, 'recherche : seulement a');
  // Égal à ce qu'on voit en choisissant l'étiquette seule (mêmes personnes)
  const shown = (labels, people = []) => ['c1', 'c2'].reduce((sum, c) => sum + visibleCards(state, project, c, { filter: { people, labels } }).length, 0);
  for (const people of [[], [1], [3], [NO_ONE]]) {
    for (const [id, n] of labelCounts(state, project, { people })) assert.equal(n, shown([id], people), `${id} avec ${people}`);
  }
  set('b', { deletedAt: NOW });
  assert.equal(labelCounts(state, project).get('l1'), 2, 'carte supprimée jamais comptée');
  assert.equal(labelCounts(state, null).size, 0);
  // Nom du bouton : le nombre est dit, la bulle est cachée aux lecteurs d'écran
  assert.equal(translate('fr', 'projets.filtre.etiquette', { name: 'Bug', count: 1 }), 'Bug, 1 carte');
  assert.equal(translate('fr', 'projets.filtre.etiquette', { name: 'Bug', count: 6 }), 'Bug, 6 cartes');
  assert.equal(translate('en', 'projets.filtre.etiquette', { name: 'Bug', count: 6 }), 'Bug, 6 cards');
  const screen = code('public/js/screens/project.js');
  assert.equal((screen.match(/labelCounts\(app\.data/g) ?? []).length, 2, 'barre de l\'ordinateur et feuille « Filtrer »');
  assert.equal((screen.match(/'projets\.filtre\.etiquette'/g) ?? []).length, 2);
  assert.match(code('public/js/screens/note-labels.js'), /class: 'label__count', 'aria-hidden': 'true' \}, String\(count\)/);
  for (const file of ['design/listo.css', 'public/css/listo.css']) assert.match(read(file), /\.label__count \{ display: inline-grid;/, file);
});

// --- Copie locale : mêmes effets que le serveur ---

test('copie locale : échéance, « Fait », priorité (option), liens, description (version), case, personnes ; rien de ce que mon rôle ne permet pas', () => {
  const state = sample();
  apply(state, { type: 'card.update', cardId: 'd', due: { date: '2026-11-30', time: '09:00', remindBefore: 15 } });
  assert.deepEqual(['dueDate', 'dueTime', 'reminders'].map((k) => state.cards.get('d')[k]), ['2026-11-30', '09:00', ['b15']], 'ancien champ (file d\'attente)');
  apply(state, { type: 'card.update', cardId: 'd', due: { date: '2026-11-30', time: '09:00', reminders: ['b15', 'b1440'] } });
  assert.deepEqual(state.cards.get('d').reminders, ['b1440', 'b15']);
  apply(state, { type: 'card.done', cardId: 'd', done: true });
  assert.equal(state.cards.get('d').done, true);
  apply(state, { type: 'card.update', cardId: 'd', due: null });
  assert.deepEqual([state.cards.get('d').dueDate, state.cards.get('d').done], [null, false], 'sans échéance, plus de « Fait »');
  apply(state, { type: 'card.done', cardId: 'd', done: true });
  assert.equal(state.cards.get('d').done, false, '« Fait » demande une échéance');
  apply(state, { type: 'card.update', cardId: 'd', priority: 'high' });
  assert.equal(state.cards.get('d').priority, 'normal', 'option « Priorité » coupée');
  apply(state, { type: 'link.create', cardId: 'd', linkId: 'k9', url: 'javascript:alert(1)' });
  assert.deepEqual(state.cards.get('d').links, []);
  apply(state, { type: 'link.create', cardId: 'd', linkId: 'k9', title: 'Doc', url: 'https://docs.ntfy.sh' });
  apply(state, { type: 'link.update', cardId: 'd', linkId: 'k9', title: 'Documentation' });
  assert.deepEqual(state.cards.get('d').links, [{ id: 'k9', title: 'Documentation', url: 'https://docs.ntfy.sh/' }]);
  apply(state, { type: 'link.delete', cardId: 'd', linkId: 'k9' });
  assert.deepEqual(state.cards.get('d').links, []);
  apply(state, { type: 'card.describe', cardId: 'd', description: 'Nouveau', baseVersion: 1 });
  assert.deepEqual([state.cards.get('d').description, state.cards.get('d').descriptionVersion], ['Nouveau', 2]);
  apply(state, { type: 'card.describe', cardId: 'd', description: 'Écrasé ?', baseVersion: 1 });
  assert.equal(state.cards.get('d').description, 'Nouveau', 'version dépassée : rien n\'est écrasé');
  // Deux cases cochées en même temps (opérations en file) : les deux restent
  apply(state, { type: 'card.task', cardId: 'a', index: 1, text: 'Deux', checked: true });
  apply(state, { type: 'card.task', cardId: 'a', index: 0, text: 'Un', checked: false });
  assert.equal(state.cards.get('a').description, 'Texte\n- [ ] Un\n- [x] Deux');
  // Lecture seule : rien ne change
  const reader = sample('reader');
  for (const op of [
    { type: 'card.update', cardId: 'b', due: null }, { type: 'card.done', cardId: 'b', done: true }, { type: 'card.task', cardId: 'a', index: 1, text: 'Deux', checked: true },
    { type: 'link.delete', cardId: 'a', linkId: 'k1' }, { type: 'card.describe', cardId: 'a', description: 'x', baseVersion: 1 },
  ]) apply(reader, op);
  assert.deepEqual(reader.cards.get('a'), sample('reader').cards.get('a'));
  assert.equal(reader.cards.get('b').dueDate, '2026-11-28');
});

test('copie locale : Contributeur sur la carte d\'un autre attribuée à lui (modifier, se retirer) ou non (rien) ; priorité avec l\'option allumée ; copie d\'une carte', () => {
  const state = sample('contributor', { priority: true });
  apply(state, { type: 'card.update', cardId: 'b', priority: 'high' });
  assert.equal(state.cards.get('b').priority, 'high');
  apply(state, { type: 'card.update', cardId: 'd', due: { date: '2026-12-01' } });
  assert.equal(state.cards.get('d').dueDate, null, 'pas attribuée à lui, pas créée par lui');
  apply(state, { type: 'card.assign', cardId: 'b', userIds: [1, 3, 2] });
  assert.deepEqual(state.cards.get('b').assigneeIds, [1, 3], 'jamais attribuer quelqu\'un');
  apply(state, { type: 'card.assign', cardId: 'b', userIds: [3] });
  assert.deepEqual(state.cards.get('b').assigneeIds, [3], 'se retirer');
  apply(state, { type: 'card.done', cardId: 'b', done: true });
  assert.equal(state.cards.get('b').done, false, 'retiré : plus le droit de modifier');
  apply(state, { type: 'card.duplicate', cardId: 'a', newCardId: 'a2', title: 'a (copie)', linkIds: { k1: 'k2' } });
  const copy = state.cards.get('a2');
  assert.deepEqual([copy.createdByMe, copy.done, copy.descriptionVersion, copy.links.map((l) => l.id)], [true, false, 1, ['k2']]);
});

test('description « À vérifier » : gardée sur le téléphone, jamais effacée par une synchronisation complète', () => {
  const state = sample();
  state.cardConflicts.set('a', { description: 'mon texte', at: NOW });
  const again = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(state))));
  assert.equal(again.cardConflicts.get('a').description, 'mon texte');
  loadSync(again, { serverTime: NOW, listIds: [], lists: [], items: [], stores: [], aisles: [], history: [], features: { notes: true, projects: true }, projects: [], projectIds: [], cards: [], projectMine: {} });
  assert.equal(again.cardConflicts.get('a').description, 'mon texte');
});

// --- Vérifications par lecture du code ---

test('écrans de la carte : jamais de HTML ; liens ouverts dans un nouvel onglet avec rel="noopener noreferrer", adresse revérifiée ; nombres et repères lus', () => {
  for (const file of ['public/js/screens/project-card.js', 'public/js/screens/card-description.js', 'public/js/screens/card-photos.js', 'public/js/screens/project.js', 'public/js/screens/home.js']) {
    const source = code(file);
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(source), file);
  }
  // Liens : pastilles de « Pièces jointes » (card-photos.js, maquette B du 9 décembre 2026)
  const attach = code('public/js/screens/card-photos.js');
  assert.match(attach, /const url = cleanLinkUrl\(link\.url\);/);
  assert.match(attach, /\? h\('a', \{ class: 'kchip__link', href: url, target: '_blank', rel: 'noopener noreferrer', title: shortUrl\(link\.url\) \}, icon\('link'\), text\)/);
  const card = code('public/js/screens/project-card.js');
  // « Fait » : une case (role="checkbox", aria-checked) ; sans droit, désactivée et annoncée
  assert.match(card, /h\('button', \{ class: 'kdone', type: 'button', role: 'checkbox', 'aria-checked': String\(done\)/);
  assert.match(card, /h\('span', \{ class: 'kdone', role: 'checkbox', 'aria-checked': String\(done\), 'aria-disabled': 'true' \}/);
  // Priorité : un choix en relief (radiogroup)
  assert.match(card, /class: 'segmented kprio', role: 'radiogroup'/);
  // Contributeur sur la carte d'un autre : seulement « Me retirer », avec confirmation
  assert.match(card, /!can\.assign && can\.unassignSelf && mine \? h\('button', \{ class: 'kadd', type: 'button', onClick: \(\) => unassignMe\(card\) \}/);
  // Description : une case se coche par card.task (son numéro et son texte), sans passer en saisie
  const desc = code('public/js/screens/card-description.js');
  assert.match(desc, /projectActions\.tickCardTask\(cardId, \{ index: task\.index, text: task\.text, checked: !task\.checked \}\);/);
  assert.match(desc, /renderNoteText\(text, \{ h, icon, editable: can && !kept\(\), copy: codeCopy\(\) \}\)/);
  assert.match(desc, /count\.setAttribute\('aria-label', t\('projets\.cases\.lu'/);
  assert.equal(translate('fr', 'projets.cases.lu', { done: 2, count: 3 }), '2 cases cochées sur 3');
  assert.equal(translate('en', 'projets.cases.lu', { done: 1, count: 1 }), '1 of 1 box checked');
  // Curseur : seulement après un appui sur le texte ou « + Ajouter une description », jamais à l'ouverture
  assert.ok(!/queueMicrotask\(\(\) => edit/.test(desc));
  assert.match(desc, /const add = h\('button', \{ class: 'klink klink--add', type: 'button', onClick: \(\) => edit\(0\) \}/);
});

test('fichiers gardés hors ligne, kit identique dans les deux feuilles de style, textes en français et en anglais', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /'\/js\/screens\/card-description\.js',/);
  const kit = (file) => read(file).split('/* 16.46')[1]?.split('/* ----------')[0];
  assert.ok(kit('design/listo.css'));
  assert.equal(kit('design/listo.css').trim(), kit('public/css/listo.css').trim());
  for (const key of ['projets.echeance.faitLe', 'projets.pourVous', 'projets.filtre.personne', 'projets.conflit.deux.texte', 'accueil.projets.aucuneCarte']) {
    assert.notEqual(translate('fr', key, { count: 2, when: 'x' }), key, key);
    assert.notEqual(translate('en', key, { count: 2, when: 'x' }), translate('fr', key, { count: 2, when: 'x' }), key);
  }
  assert.equal(translate('fr', 'projets.pourVous', { count: 1 }), '1 carte pour vous');
  assert.equal(translate('en', 'projets.pourVous', { count: 2 }), '2 cards for you');
});

test('carte ouverte sur ordinateur (.kdialog) : la ligne de la grille est bornée à la fenêtre, une longue description défile jusqu\'à la fin (bug du 4 décembre 2026)', () => {
  // Sans grid-template-rows: minmax(0, 1fr), la ligne prend la hauteur du
  // contenu : .kdialog__main ne défile pas et le bas du texte est coupé.
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /\.kdialog \{[^}]*grid-template-rows: minmax\(0, 1fr\);[^}]*max-height: [^}]*overflow: hidden;/, file);
    assert.match(css, /\.kdialog__main \{[^}]*min-height: 0; overflow-y: auto;/, file);
    assert.match(css, /\.kdialog__side \{[^}]*min-height: 0; overflow-y: auto;/, file);
  }
});

test('« Déplacer vers… » du téléphone comme le menu de l\'ordinateur (5 décembre 2026) : toucher une colonne déplace et ferme, sans « Déplacer »', () => {
  const code = read('public/js/screens/project.js');
  const sheet = code.slice(code.indexOf('export function openMoveSheet'), code.indexOf('function openColumnMenu'));
  // Toucher une case : la feuille se ferme ; une autre colonne reçoit la
  // carte à la place choisie, la colonne actuelle ne change rien
  assert.match(sheet, /onClick: \(\) => \{\s*sheet\.close\(\);\s*if \(!current\) projectActions\.moveCard\(card\.id, \{ columnId: column\.id, \.\.\.\(top \? \{ afterId: null \} : \{\}\) \}\);\s*\}/);
  // « Placer » change le choix sans fermer
  assert.match(sheet, /onClick: \(\) => \{\s*top = value;\s*paint\(\);\s*\}/);
  // Plus de boutons « Annuler » et « Déplacer » : la croix ferme
  assert.doesNotMatch(sheet, /dialog__actions/);
  assert.doesNotMatch(sheet, /projets\.deplacer\.bouton/);
  // La case marquée est toujours la colonne actuelle
  assert.match(sheet, /const on = row\.dataset\.column === card\.columnId;/);
  assert.equal(translate('fr', 'projets.deplacer.bouton'), 'projets.deplacer.bouton');
});

test('« Déplacer vers… » (kit 16.66, choix B du 5 décembre 2026, téléphone et ordinateur) : grille de deux cases, « actuelle » sous le nom, « Placer » sur une ligne', () => {
  const code = read('public/js/screens/project.js');
  assert.match(code, /h\('div', \{ class: 'move__grid', role: 'radiogroup', 'aria-label': t\('projets\.colonnes'\) \}, rows\)/);
  assert.match(code, /h\('div', \{ class: 'move__where move__where--line' \}/);
  assert.match(code, /t\('projets\.deplacer\.placer'\)/);
  assert.doesNotMatch(code, /const grid = !onPc\(\)/);
  // Le choix « En haut | En bas » garde son nom complet pour les lecteurs d'écran
  assert.match(code, /role: 'radiogroup', 'aria-label': t\('projets\.deplacer\.place'\)/);
  assert.equal(translate('fr', 'projets.deplacer.placer'), 'Placer');
  assert.equal(translate('en', 'projets.deplacer.placer'), 'Position');
  assert.equal(translate('fr', 'projets.deplacer.actuelle'), 'actuelle');
  assert.equal(translate('en', 'projets.deplacer.actuelle'), 'current');
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /\.move__grid \{ display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/, file);
    // Zone touchée d'au moins 44 px ; choix jamais par la couleur seule
    assert.match(css, /\.move__grid \.radio-row \{ min-height: 52px;/, file);
    assert.match(css, /\.move__grid \.radio-row\.is-on \{ border-color: var\(--color-accent\); box-shadow: inset 0 0 0 1px var\(--color-accent\);/, file);
    assert.match(css, /\.radio-row\.is-on \{[^}]*font-weight: 700;/, file);
    assert.match(css, /\.move__where--line \{ flex-direction: row;/, file);
  }
});

test('écran « Projets » (kit 16.67, 5 décembre 2026) : chaque pastille de colonne est un bouton qui ouvre le projet sur cette colonne, comme la tuile « Un projet »', () => {
  const code = read('public/js/screens/projects.js');
  assert.match(code, /h\('div', \{ class: 'proj-card__cols', role: 'group', 'aria-label': t\('projets\.carte\.colonnes'\) \}/);
  assert.match(code, /'aria-label': t\('accueil\.projets\.colonne\.ouvrir', \{ column: column\.name, name: project\.name, count \}\)/);
  // Même relais à usage unique que la tuile de l'Accueil, lu par screens/project.js
  assert.match(code, /app\.openProjectColumn = \{ projectId: project\.id, columnId: column\.id \};\s*navigate\('project', \{ id: project\.id \}\);/);
  assert.match(read('public/js/screens/project.js'), /function takeColumnHandOff\(projectId\)/);
  assert.equal(translate('fr', 'accueil.projets.colonne.ouvrir', { column: 'À faire', name: 'Travaux maison', count: 2 }), 'Ouvrir la colonne À faire de Travaux maison (2 cartes)');
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    // Au-dessus du lien qui couvre la carte ; le menu ⋮ au-dessus des pastilles
    assert.match(css, /\.proj-card__cols > \.colchip \{ position: relative; z-index: 1; margin: 0; border: 0; \}/, file);
    assert.match(css, /\.proj-card__head \.icon-btn \{ z-index: 2; \}/, file);
    // Zone touchée de 44 px sur le téléphone (26 + 9 + 9)
    assert.match(css, /\.proj-card__cols > \.colchip::after \{ content: ""; position: absolute; inset: -9px -3px; \}/, file);
  }
});

test('ordinateur (kit 16.68, 5 décembre 2026) : changer une carte de colonne par un menu déroulant ; « Déplacer vers… » sans rappel du titre de la carte', () => {
  const code = read('public/js/screens/project.js');
  // Une seule entrée : « Déplacer vers… », touche M, clic droit et bouton de la colonne passent par openMoveSheet
  assert.match(code, /if \(onPc\(\)\) return openColumnMenu\(card, project\);/);
  const menu = code.slice(code.indexOf('function openColumnMenu('), code.indexOf('// --- « Filtrer les cartes »'));
  assert.match(menu, /checked: current,/);
  assert.match(menu, /ariaLabel: t\('projets\.deplacer\.option', \{ name: column\.name, count \}\)/);
  // Une autre colonne : la carte y va, en haut ou en bas selon « Placer » ; la colonne actuelle : rien
  assert.match(menu, /let top = true;/);
  assert.match(menu, /if \(!current\) projectActions\.moveCard\(card\.id, \{ columnId: column\.id, \.\.\.\(top \? \{ afterId: null \} : \{\}\) \}\);/);
  // « Placer : En haut | En bas » en fin de liste, qui change le choix sans fermer le menu
  assert.match(menu, /segment: \{\s*label: t\('projets\.deplacer\.placer'\)/);
  assert.match(menu, /onSelect: \(\) => \{ top = value; \}/);
  assert.match(menu, /openMenu\(items, \{ label: t\('projets\.deplacer\.titre'\), anchor: open \?\? face \?\? null, pc: true \}\)/);
  // Le rappel du titre de la carte n'est plus dans la feuille
  assert.doesNotMatch(code, /projets\.deplacer\.carte/);
  assert.equal(translate('fr', 'projets.deplacer.option', { name: 'Terminé', count: 44 }), 'Terminé, 44 cartes');
  assert.equal(translate('en', 'projets.deplacer.option', { name: 'Done', count: 1 }), 'Done, 1 card');
  // Le bouton de la colonne annonce un menu sur l'ordinateur
  assert.match(read('public/js/screens/project-card.js'), /'aria-haspopup': onPc\(\) \? 'menu' : 'dialog'/);
  // openMenu : couche des fenêtres, aligné sous le bouton, fond non assombri
  const ui = read('public/js/ui.js');
  assert.match(ui, /export function openMenu\(items, \{ label = t\('fenetres\.menu'\), onClose, anchor = null, at = null, pc = false \} = \{\}\)/);
  assert.match(ui, /panel\.classList\.add\('menu--pc', 'menu--drop'\);/);
  assert.match(ui, /panel\.style\.minWidth = `\$\{Math\.max\(300, Math\.round\(spot\.width\)\)\}px`;/);
  // Choix à segments : boutons « menu__keep » qui ne ferment pas le menu, joignables aux flèches
  const segment = ui.slice(ui.indexOf('function menuSegment('), ui.indexOf('function menuSegment(') + 900);
  assert.match(segment, /class: 'segmented__opt menu__keep'/);
  assert.doesNotMatch(segment, /close\(/);
  assert.match(ui, /'\.menu__item:not\(:disabled\), \.menu__keep'/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    assert.match(read(file), /\.scrim--clear \{ background: transparent; \}/, file);
    assert.match(read(file), /\.menu__place \{ display: flex;/, file);
    // « En haut | En bas » toujours sur une seule ligne (5 décembre 2026, après l'essai)
    assert.match(read(file), /\.menu__place \.segmented__opt \{[^}]*white-space: nowrap;/, file);
  }
});

test('Ordinateur, filtres d\'un projet (5 décembre 2026) : toutes les étiquettes affichées, « Étiquettes » reste sur la ligne de « Personnes » et les étiquettes continuent dessous', () => {
  const code = read('public/js/screens/project.js');
  // Le groupe garde son nom pour les lecteurs d'écran
  assert.match(code, /h\('div', \{ class: 'kfilters__group kfilters__group--labels', role: 'group', 'aria-label': t\('projets\.etiquettes'\) \}/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    // Les étiquettes se rangent dans la ligne des filtres elle-même
    assert.match(css, /\.kfilters__group--labels \{ display: contents; \}/, file);
    // 4 px entre les étiquettes, 18 px avant « Étiquettes » (4 + 14), comme avant
    assert.match(css, /\.kfilters \{ column-gap: 4px; \}/, file);
    assert.match(css, /\.kfilters__group \{ display: flex; flex-wrap: wrap; align-items: center; gap: 4px; \}/, file);
  }
});

// Retour du propriétaire du 9 décembre 2026 : jamais « une ligne et demie ».
// Une seule ligne, « + N » montre les autres étiquettes ; barre compacte
// (maquette A : icônes à la place des mots, filtres plus petits)
test('ordinateur, filtres d\'un projet (9 décembre 2026) : une seule ligne, « + N » pour les autres étiquettes, barre compacte', () => {
  const code = read('public/js/screens/project.js');
  // Plus de nombre fixe d'étiquettes : la largeur décide
  assert.doesNotMatch(code, /labels\.slice\(0, 6\)/);
  const fit = code.slice(code.indexOf('function fitFirstLine('), code.indexOf('function renderBoard('));
  // Toutes affichées d'abord ; « + N » seulement si la fin ne tient pas sur la première ligne
  assert.match(fit, /for \(const option of options\) option\.hidden = false;/);
  assert.match(fit, /if \(!last \|\| onFirstLine\(last\)\) return;/);
  assert.match(fit, /more\.textContent = t\('projets\.filtre\.plus', \{ count: options\.length - visible \}\);/);
  assert.match(fit, /while \(visible > 0 && !onFirstLine\(tail\)\);/);
  // Recompté quand la fenêtre change de largeur, arrêté en quittant l'écran
  assert.match(code, /new ResizeObserver\(/);
  assert.match(code, /onLeave\(\(\) => resizeWatch\?\.disconnect\(\)\)/);
  // Icônes à la place des mots, nom gardé pour les lecteurs d'écran (groupe et boutons)
  assert.match(code, /h\('span', \{ class: 'kfilters__icon', title: label, 'aria-hidden': 'true' \}, icon\(name\)\)/);
  assert.doesNotMatch(code, /kfilters__name/);
  assert.match(code, /class: `pfilter \$\{person\.initial \? 'pfilter--avatar' : 'pfilter--icon'\}`/);
  assert.match(code, /'aria-label': choice\.name, title: choice\.name/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.doesNotMatch(css, /kfilters__name/, file);
    assert.match(css, /\.kfilters \[hidden\] \{ display: none; \}/, file);
    assert.match(css, /\.kfilters \.pfilter \{ height: 26px; font-size: 13px; \}/, file);
  }
  // Les noms courts « Moi » / « Personne » ne servent plus
  const fr = read('public/js/i18n/fr/projets.js');
  assert.doesNotMatch(fr, /projets\.filtre\.(moiCourt|personneCourt)/);
});

// Retour du propriétaire du 8 décembre 2026 (ordinateur)
test('ordinateur : un menu ⋮ ouvert dans une fenêtre (lien d\'une carte, fiche d\'un rendez-vous) s\'ouvre sous son bouton, par-dessus la fenêtre', () => {
  const ui = read('public/js/ui.js');
  const menu = ui.slice(ui.indexOf('export function openMenu('), ui.indexOf('// Message temporaire en bas de l'));
  assert.match(menu, /const inWindow = !pc && Boolean\(anchor\) && onPc\(\) && Boolean\(anchor\.closest\?\.\('\[aria-modal="true"\]'\)\);/);
  assert.match(menu, /pc: pc \|\| inWindow,/);
  assert.match(menu, /const layer = \(pc \|\| inWindow\) && onPc\(\) \? pcLayer : host;/);
  assert.match(menu, /\} else if \(inWindow\) \{[\s\S]*?spot\.right - box\.left - panel\.offsetWidth/);
});

// Tournée des fenêtres et des menus (8 décembre 2026) : les menus ⋮ de
// l'écran (carte d'une liste, d'un projet, colonne d'un projet) s'ouvraient
// collés au bord droit sur ordinateur, loin de leur bouton
test('ordinateur : un menu ⋮ de l\'écran s\'ouvre sous son bouton ; téléphone inchangé', () => {
  const ui = read('public/js/ui.js');
  const menu = ui.slice(ui.indexOf('export function openMenu('), ui.indexOf('// Message temporaire en bas de l'));
  assert.match(menu, /\} else if \(onPc\(\)\) \{[\s\S]*?panel\.style\.right = 'auto';[\s\S]*?spot\.right - box\.left - panel\.offsetWidth/);
  // Le téléphone garde la place du kit (CSS « right ») : seule la hauteur est calculée
  const branches = menu.slice(menu.indexOf('} else if (anchor) {'), menu.indexOf('const below = spot.bottom'));
  assert.equal((branches.match(/panel\.style\.right = 'auto'/g) ?? []).length, 3, 'trois cas ordinateur, aucun pour le téléphone');
});

// Filtre « Priorité » dans les écrans : barre de l'ordinateur et feuille
// « Filtrer les cartes » du téléphone, seulement quand l'option est activée
test('écrans : filtre « Priorité » dans la barre de l\'ordinateur et la feuille du téléphone, option activée seulement', () => {
  const screen = read('public/js/screens/project.js');
  const sheet = screen.slice(screen.indexOf('function openFilterSheet('), screen.indexOf('// --- Échéance d\'une carte'));
  assert.match(sheet, /const priorityRows = project\.priorityEnabled \?/);
  assert.match(sheet, /onApply\(\{ people: \[\.\.\.chosen\.people\], priorities: \[\.\.\.chosen\.priorities\], labels: \[\.\.\.chosen\.labels\] \}\)/);
  assert.match(sheet, /chosen\.priorities\.clear\(\);/);
  const bar = screen.slice(screen.indexOf('function drawFilters('), screen.indexOf('function columnEl('));
  assert.match(bar, /p\.priorityEnabled \? h\('div', \{ class: 'kfilters__group', role: 'group', 'aria-label': t\('projets\.priorite'\) \}/);
  assert.match(bar, /const on = priorities\.includes\(choice\.value\);/);
  assert.match(bar, /'aria-pressed': String\(on\)/);
  // Couleurs de la priorité, et coche quand elle est choisie (jamais la couleur seule)
  assert.match(bar, /pfilter--prio\$\{choice\.value === 'high' \? ' pfilter--high' : ''\}/);
  // Choisie : sa flèche reste, un liseré de sa couleur la marque (plus de coche,
  // qui cachait laquelle était choisie ; retour du propriétaire du 10 décembre 2026)
  assert.match(bar, /\}, choice\.icon \? icon\(choice\.icon\) : h\('span', \{ 'aria-hidden': 'true' \}, '='\)\);/);
  const prio = bar.slice(bar.indexOf('priorityChoices().map('), bar.indexOf("labels.length ? h('div'"));
  assert.doesNotMatch(prio, /icon\('check'/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /\.pfilter--high, \.pfilter--high\[aria-pressed="true"\] \{ background: var\(--color-danger-soft\); color: var\(--color-danger-ink\); \}/, file);
    assert.match(css, /\.pfilter--high\[aria-pressed="true"\] \{ border-color: var\(--color-danger-ink\); \}/, file);
  }
});

// Tournée du 8 décembre 2026 : une feuille qui défile ne rétrécit plus ses
// blocs (groupe « Personnes » coupé dans « Filtrer les cartes »)
test('feuille qui défile : ses blocs gardent leur hauteur (kit et application)', () => {
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    assert.match(read(file), /\.sheet--scroll > \* \{ flex-shrink: 0; \}/, file);
  }
});

// Tournée du 8 décembre 2026 : sur ordinateur, « Partager » d'un projet
// (.share, overflow: hidden) rétrécissait dans sa fenêtre au lieu de la
// faire défiler ; il garde sa hauteur comme les groupes
test('fenêtre de l\'ordinateur : les personnes de « Partager » gardent leur hauteur', () => {
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    assert.match(read(file), /\.pc-panel__body > \.group, \.pc-panel__body > \.share \{ flex: none; \}/, file);
  }
});

// Écran « Projets » (8 décembre 2026, maquette validée) : initiales seules
// en bas → au bout de la dernière ligne des colonnes, place gardée par
// .proj-card__cols::after ; pas quand le bas a aussi du texte
test('écran Projets : les initiales seules remontent au bout des colonnes', () => {
  const code = read('public/js/screens/projects.js');
  assert.match(code, /const avatarsUp = shared && cols\.length && !roleChip && !mine\.count;/);
  assert.match(code, /proj-card--up proj-card--up\$\{Math\.min\(people\.length, 4\)\}/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /\.proj-card--up \.proj-card__cols::after \{ content: ""; flex: none; width: calc\(20px \* var\(--n, 2\) \+ 8px\); height: 26px; \}/, file);
    assert.match(css, /\.proj-card--up \{ display: grid; grid-template-areas: "head" "cols"; align-content: start; \}/, file);
    assert.match(css, /\.proj-card--up \.proj-card__foot \{ grid-area: cols; align-self: end; justify-self: end; min-height: 0; margin: 0 8px -1px 0; padding: 0; pointer-events: none; \}/, file);
  }
});

// Écran « Projets » (8 décembre 2026, maquette A choisie par le
// propriétaire) : sous le nom de chaque projet, le nombre total de cartes
// du tableau et la date de la dernière activité (« 107 cartes · 16 oct. »),
// le même total que le menu de gauche de l'ordinateur (cardCount)
test('écran Projets : nombre total de cartes sous le nom', () => {
  const code = read('public/js/screens/projects.js');
  assert.match(code, /h\('div', \{ class: 'proj-card__title' \},/);
  assert.match(code, /h\('span', \{ class: 'proj-card__sub' \},\s*`\$\{t\('projets\.nombreCartes', \{ count: cardCount\(app\.data, project\.id\) \}\)\} · \$\{relativeTime\(lastActivity\(app\.data, project\)\)\}`\)/);
  assert.doesNotMatch(code, /proj-card__time/);
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /\.proj-card__title \{ flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; \}/, file);
    assert.match(css, /\.proj-card__sub \{ overflow: hidden; font-size: var\(--text-sm\); color: var\(--color-text-2\);/, file);
    assert.doesNotMatch(css, /\.proj-card__time/, file);
  }
});
