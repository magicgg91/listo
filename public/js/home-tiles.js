// Réglage « Accueil » de chaque compte (Réglages › Accueil, 23 novembre
// 2026) : règles partagées par le serveur (server/home.js, qui vérifie
// tout) et par les écrans (copie locale, file d'attente hors ligne).
// Aucun texte ici, aucune page touchée : des fonctions « pures », testées
// automatiquement (test/home-tiles.test.js).
//
// Le réglage : { enabled, start, order, hidden, projectsTile, tabbar }
// - enabled : l'Accueil est affiché (vrai au départ) ; coupé, Listo s'ouvre
//   sur l'écran « start » et le bouton Accueil disparaît de la barre de menu
//   (le « bandeau du bas » jusqu'au 3 décembre 2026) ;
// - start : le premier écran quand l'Accueil est coupé (« Listes » au départ) ;
// - order : l'ordre des tuiles (celui d'avant le réglage au départ) ;
// - hidden : les tuiles masquées (aucune au départ). « Compte » ne se masque
//   que quand la barre de menu est sur l'Accueil (tabbar) : sans elle, c'est
//   le seul chemin de l'Accueil vers les Réglages ;
// - tabbar : la barre de menu aussi sur l'Accueil (décision du propriétaire
//   du 3 décembre 2026, docs/cadrage-barre-retour.md ; faux au départ).
//   L'activer masque la tuile « Compte » d'office (la personne peut la
//   remettre) ; la désactiver la ramène, à sa place dans l'ordre (l'ordre
//   n'est jamais touché). Une seule règle : « Compte masquée » n'existe
//   qu'avec la barre (normalizeHome). Gardé dans users.home_options, sans
//   migration ; sans effet quand l'Accueil est désactivé (tabsOnHome) ;
// - projectsTile : ce que montre la tuile « Projets » (25 novembre 2026,
//   choix de chacun) : { mode: 'cards' } « Mes cartes » (au départ),
//   { mode: 'projects' } « Mes projets », ou { mode: 'project', projectId }
//   « Un projet ». Un projet que la personne ne voit plus (quitté,
//   supprimé, dans la corbeille, projets désactivés) : la tuile montre
//   « Mes cartes », sans rien dire (projects-tile.js, projectsTileShown).
// - projectsTiles : les tuiles « Projets » en plus (décision du propriétaire
//   du 10 décembre 2026) : { projects2: { mode, projectId }, … }, cinq au
//   plus (six tuiles Projets en tout, EXTRA_PROJECTS_TILES). Chacune a les
//   trois choix, mais « Mes cartes » et « Mes projets » une fois chacun au
//   plus, et un projet différent par tuile (projectsTilesDuplicate). Une
//   tuile en plus a sa place dans l'ordre, sa largeur, son interrupteur,
//   comme les autres ; elle s'ajoute et se retire dans Réglages › Accueil
//   (addProjectsTileChange, removeProjectsTileChange). Gardées dans
//   users.home_options, sans migration ; aucune : l'Accueil d'avant.
//
// - widths, agendaTile, listsTile, notesTile, giftsTile : « Accueil à la
//   carte » (décision du propriétaire du 1er décembre 2026,
//   docs/cadrage-accueil-perso.md) : la largeur de chaque tuile (« Moitié »
//   ou « Pleine largeur ») et ce que montrent les tuiles Agenda, Listes,
//   Notes et « À offrir ». Les valeurs de départ reproduisent l'Accueil
//   d'avant, exactement. Une valeur inconnue ou abîmée reprend sa valeur de
//   départ, sans rien dire. Gardés dans users.home_options (migration 56).
//
// Deux Accueils (décision du propriétaire du 10 décembre 2026, maquettes
// design/accueil-perso/appareils/) : le téléphone (deux colonnes) et
// l'ordinateur (trois colonnes) ont chacun leur disposition, rien en
// commun : tuiles affichées, ordre, largeurs, contenu de chaque tuile.
// Une disposition (LAYOUT_KEYS) : order, hidden, projectsTile,
// projectsTiles, widths, agendaTile, listsTile, notesTile, giftsTile,
// listTiles, noteTiles et, sur l'ordinateur seulement, gaps. Le réglage
// complet garde celle du téléphone à sa place d'avant (au premier niveau)
// et celle de l'ordinateur dans « pc » ; enabled, start et tabbar restent
// communs. Tant qu'elle n'a jamais été enregistrée, la disposition de
// l'ordinateur est la copie de celle du téléphone (pcFromPhone : « Moitié »
// = 1 colonne, « Pleine largeur » = 2) : l'Accueil de l'ordinateur ne
// change pas. Au premier changement, sur l'un ou l'autre, elle est gardée
// pour de bon (applyHomeChange), et les deux vivent leur vie.
// Une vue d'un appareil (deviceHome) a la même forme qu'un réglage, avec la
// disposition de cet appareil au premier niveau (et device: 'pc') : toutes
// les fonctions ci-dessous la lisent comme un réglage.
// - Ordinateur : largeur d'une tuile 1, 2 ou 3 colonnes (PC_WIDTHS) ;
//   emplacements vides (gaps : 'gap1'…, six au plus), déplacés comme une
//   tuile, jamais masqués.
// - Téléphone : « Moitié » ou « Pleine largeur » ; une tuile Projets en
//   « Un projet » prend toujours toute la largeur (cadenas, fullTiles).
// - Tuiles « Une liste » ('list1'…) et « Une note » ('note1'…), six au plus
//   de chaque sorte, par appareil : listTiles { list1: { listId, count } }
//   (count : 3, 5 ou 8 éléments à faire), noteTiles { note1: { noteId } }.
//   Une liste ou une note par tuile, jamais deux fois la même (refus
//   'ops.accueilTuileEnDouble'). Le serveur vérifie en plus chaque liste
//   (membre, listes utilisées, jamais une liste d'envies) et chaque note
//   (notes autorisées, droit de la voir) nouvellement choisie.
//
// Une fonction coupée par la personne (Réglages › Fonctions, features.js,
// 24 novembre 2026 ; les notes, par exemple) retire sa tuile, son bouton du
// bandeau et son premier écran : les fonctions ci-dessous prennent aussi
// ce réglage-là (features ; absent : tout est utilisé). Le réglage
// « Accueil » gardé ne change pas (la tuile garde sa place et son état).

import { screenAllowed } from './features.js';
import { projectRights } from './projects.js';

// Les tuiles, dans leur ordre de départ. « Projets » (docs/cadrage-projets.md,
// 3.3) est ajoutée en dernier : l'ordre déjà choisi par chacun ne change
// pas (une tuile connue absente de l'ordre gardé va à la fin).
// 1er décembre 2026 (docs/cadrage-agenda.md, variante B) : la tuile
// « Agenda » prend toute la largeur, en tête ; « Listes » et « Notes » la
// suivent côte à côte, puis « À offrir » et « Compte ». Seul l'ordre de
// départ change : un ordre choisi par la personne est gardé tel quel ; un
// ordre gardé égal à l'ancien ordre de départ (la personne avait seulement
// masqué une tuile) prend le nouveau (migration 54, server/db.js,
// FORMER_HOME_ORDER).
// « Dépenses » (cadrage des dépenses à partager, 1er janvier 2027) : en
// dernier, pour la même raison ; montrée seulement quand les dépenses sont
// utilisées (screenAllowed).
export const HOME_TILES = ['deadlines', 'lists', 'notes', 'gifts', 'account', 'projects', 'expenses'];
// Les tuiles « Projets » en plus (10 décembre 2026) : leurs noms, dans
// l'ordre où elles sont prises ; six tuiles Projets au plus en tout
export const EXTRA_PROJECTS_TILES = ['projects2', 'projects3', 'projects4', 'projects5', 'projects6'];
export const PROJECTS_TILES_MAX = 1 + EXTRA_PROJECTS_TILES.length;
// Tuiles « Une liste », « Une note » et emplacements vides (10 décembre
// 2026) : six au plus de chaque sorte, par appareil
export const TILE_KIND_MAX = 6;
const numbered = (prefix) => Array.from({ length: TILE_KIND_MAX }, (_, i) => `${prefix}${i + 1}`);
export const LIST_TILES = numbered('list');
export const NOTE_TILES = numbered('note');
export const GAP_TILES = numbered('gap');
// Tous les noms de tuile possibles
export const ALL_TILES = [...HOME_TILES, ...EXTRA_PROJECTS_TILES, ...LIST_TILES, ...NOTE_TILES, ...GAP_TILES];
// La tuile « de base » d'une tuile : « projects » pour une tuile Projets en
// plus (même icône, même fonction, mêmes choix), « list », « note » ou
// « gap » pour une tuile « Une liste », « Une note » ou un emplacement
// vide, sinon elle-même
export const baseTile = (name) => {
  if (EXTRA_PROJECTS_TILES.includes(name)) return 'projects';
  if (LIST_TILES.includes(name)) return 'list';
  if (NOTE_TILES.includes(name)) return 'note';
  if (GAP_TILES.includes(name)) return 'gap';
  return name;
};
// Les deux appareils
export const DEVICES = ['phone', 'pc'];
// Largeurs d'une tuile sur l'ordinateur : 1, 2 ou 3 colonnes
export const PC_WIDTHS = [1, 2, 3];
// Tuile « Une liste » : combien d'éléments à faire (5 au départ)
export const LIST_TILE_COUNTS = [3, 5, 8];
export const DEFAULT_LIST_TILE_COUNT = 5;
// L'ordre de départ d'avant le 1er décembre 2026
export const FORMER_HOME_ORDER = ['deadlines', 'lists', 'gifts', 'notes', 'account', 'projects'];
// La tuile toujours affichée quand la barre de menu n'est pas sur
// l'Accueil (accountLocked)
export const ALWAYS_SHOWN = 'account';
// Tuiles en « Pleine largeur » au départ (« Agenda » : ses trois nombres
// côte à côte et les rendez-vous du jour ; « À offrir », « Projets » : leurs
// lignes ont deux étages). Depuis le 1er décembre 2026, chacun choisit la
// largeur de chaque tuile (widths) ; celles-ci sont les valeurs de départ.
export const WIDE_TILES = ['deadlines', 'gifts', 'projects', 'expenses'];
// Largeurs possibles d'une tuile : « Moitié », « Pleine largeur »
export const TILE_WIDTHS = ['half', 'full'];
// Écrans possibles quand l'Accueil est coupé (« Projets » seulement quand
// la fonction est allumée, startScreens)
export const START_SCREENS = ['deadlines', 'lists', 'notes', 'projects'];
export const DEFAULT_START = 'lists';
// Contenus possibles de la tuile « Projets » : « Mes cartes », « Mes
// projets », « Un projet »
export const PROJECTS_TILE_MODES = ['cards', 'projects', 'project'];
// Identifiant d'un projet (un UUID ; contrôle de forme seulement : le
// serveur vérifie en plus que la personne voit ce projet)
const PROJECT_ID = /^[0-9A-Za-z-]{1,64}$/;
// Identifiant d'une liste (un UUID ; même chose : le serveur vérifie en
// plus que la personne est membre de chaque liste choisie)
const LIST_ID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
// Identifiant d'une note (un UUID, de même)
const NOTE_ID = LIST_ID;

// Tuile « Agenda » (1er décembre 2026) : ce qu'elle montre
// - appointments, tasks : « Rendez-vous », « Tâches et cartes » (au moins
//   un des deux) ;
// - counts : « Les trois nombres » ;
// - below : « En dessous » : 'none' « Rien », 'today' « Les rendez-vous du
//   jour » (ou « Les tâches du jour » sans les rendez-vous), 'next' « Les
//   prochains », au nombre de next (2, 3 ou 5).
// Les trois nombres ou ce qui est dessous : jamais aucun des deux (avec
// « Rien », les trois nombres restent affichés).
export const AGENDA_BELOW = ['none', 'today', 'next'];
export const AGENDA_NEXT = [2, 3, 5];
// Tuile « Listes » : 'types' « Par type » (au départ) ou 'chosen' « Des
// listes choisies » (LISTS_TILE_MAX au plus)
export const LISTS_TILE_MODES = ['types', 'chosen'];
export const LISTS_TILE_MAX = 4;
// Tuiles « Notes » et « À offrir » : combien de lignes
export const TILE_COUNTS = [2, 3, 5];

// Contenus de départ (l'Accueil d'avant le 1er décembre 2026)
export const defaultProjectsTile = () => ({ mode: 'cards', projectId: null });
export const defaultWidths = () => Object.fromEntries(HOME_TILES.map((name) => [name, WIDE_TILES.includes(name) ? 'full' : 'half']));
// Largeur de départ d'une tuile (une tuile Projets en plus : comme
// « Projets », « Pleine largeur » ; « Une liste » : « Pleine largeur » sur
// le téléphone, ses éléments à cocher ont besoin de place ; « Une note » :
// « Moitié »). Ordinateur : 2 colonnes pour une tuile large de départ, 1
// pour les autres (« Une liste », « Une note », emplacement vide compris).
const defaultWidth = (name) => (WIDE_TILES.includes(baseTile(name)) || baseTile(name) === 'list' ? 'full' : 'half');
const defaultPcWidth = (name) => (WIDE_TILES.includes(baseTile(name)) ? 2 : 1);
export const defaultAgendaTile = () => ({ appointments: true, tasks: true, counts: true, below: 'today', next: 3 });
export const defaultListsTile = () => ({ mode: 'types', listIds: [] });
export const defaultNotesTile = () => ({ count: 3 });
export const defaultGiftsTile = () => ({ count: 3 });

// Réglage de départ (aucun choix fait) : la disposition du téléphone au
// premier niveau, celle de l'ordinateur dans « pc »
export function defaultHome() {
  return { enabled: true, start: DEFAULT_START, tabbar: false, bar: null, ...normalizeLayout(null, 'phone'), pc: normalizeLayout(null, 'pc') };
}

// Les parties « à la carte » du réglage (gardées ensemble dans
// users.home_options, server/home.js), et la barre de menu sur l'Accueil
// (tabbar, 3 décembre 2026 : gardée au même endroit, sans migration)
// (et les tuiles Projets en plus, projectsTiles, 10 décembre 2026 : au
// même endroit, sans migration)
// (et l'ordre des boutons de la barre de menu, bar, 2 janvier 2027 : dans
// users.home_layouts, sans migration)
export const HOME_OPTIONS = ['widths', 'agendaTile', 'listsTile', 'notesTile', 'giftsTile', 'tabbar', 'projectsTiles', 'bar'];
// Ce qui fait la disposition d'un appareil (10 décembre 2026 ; gaps :
// l'ordinateur seulement)
export const LAYOUT_KEYS = ['order', 'hidden', 'projectsTile', 'projectsTiles', 'widths', 'agendaTile', 'listsTile', 'notesTile', 'giftsTile', 'listTiles', 'noteTiles', 'gaps'];

const isTile = (name) => typeof name === 'string' && ALL_TILES.includes(name);
const unique = (names) => new Set(names).size === names.length;

// Contenu de la tuile « Projets » complet et valable, à partir de ce qui
// est gardé ou reçu : un choix inconnu ou abîmé donne « Mes cartes »
export function normalizeProjectsTile(value) {
  if (!value || typeof value !== 'object') return defaultProjectsTile();
  if (value.mode === 'projects') return { mode: 'projects', projectId: null };
  if (value.mode === 'project' && typeof value.projectId === 'string' && PROJECT_ID.test(value.projectId)) return { mode: 'project', projectId: value.projectId };
  return defaultProjectsTile();
}

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const sameKeys = (value, keys) => isObject(value) && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));

// Largeurs complètes et valables : celle de départ pour une tuile sans choix
// (ou un choix abîmé). names : les tuiles présentes (les six de base, plus
// les tuiles Projets en plus qui existent)
// device 'pc' : 1, 2 ou 3 colonnes (PC_WIDTHS)
export function normalizeWidths(value, names = HOME_TILES, device = 'phone') {
  const pc = device === 'pc';
  const widths = Object.fromEntries(names.map((name) => [name, pc ? defaultPcWidth(name) : defaultWidth(name)]));
  if (!isObject(value)) return widths;
  for (const name of names) if ((pc ? PC_WIDTHS : TILE_WIDTHS).includes(value[name])) widths[name] = value[name];
  return widths;
}

// Tuiles « Une liste » complètes et valables : noms connus (LIST_TILES),
// identifiant bien formé (en minuscules), nombre connu (sinon 5) ; une
// liste déjà sur une tuile d'avant : écartée
export function normalizeListTiles(value) {
  if (!isObject(value)) return {};
  const seen = new Set();
  const tiles = {};
  for (const name of LIST_TILES) {
    const tile = value[name];
    if (!isObject(tile) || typeof tile.listId !== 'string' || !LIST_ID.test(tile.listId)) continue;
    const listId = tile.listId.toLowerCase();
    if (seen.has(listId)) continue;
    seen.add(listId);
    tiles[name] = { listId, count: LIST_TILE_COUNTS.includes(tile.count) ? tile.count : DEFAULT_LIST_TILE_COUNT };
  }
  return tiles;
}

// Tuiles « Une note » complètes et valables (de même)
export function normalizeNoteTiles(value) {
  if (!isObject(value)) return {};
  const seen = new Set();
  const tiles = {};
  for (const name of NOTE_TILES) {
    const tile = value[name];
    if (!isObject(tile) || typeof tile.noteId !== 'string' || !NOTE_ID.test(tile.noteId)) continue;
    const noteId = tile.noteId.toLowerCase();
    if (seen.has(noteId)) continue;
    seen.add(noteId);
    tiles[name] = { noteId };
  }
  return tiles;
}

// Emplacements vides de l'ordinateur : noms connus, sans doublon
export const normalizeGaps = (value) => (Array.isArray(value) ? GAP_TILES.filter((name) => value.includes(name)) : []);

// Tuiles Projets en plus, complètes et valables : seulement des noms connus
// (EXTRA_PROJECTS_TILES), chacune avec un choix connu (normalizeProjectsTile)
export function normalizeProjectsTiles(value) {
  if (!isObject(value)) return {};
  return Object.fromEntries(EXTRA_PROJECTS_TILES.filter((name) => isObject(value[name]))
    .map((name) => [name, normalizeProjectsTile(value[name])]));
}

// Tuiles présentes dans une disposition : les six de base, plus les tuiles
// Projets en plus, « Une liste », « Une note » et les emplacements vides
// qui existent
const presentTiles = (layout) => [
  ...HOME_TILES,
  ...EXTRA_PROJECTS_TILES.filter((name) => layout.projectsTiles[name]),
  ...LIST_TILES.filter((name) => layout.listTiles[name]),
  ...NOTE_TILES.filter((name) => layout.noteTiles[name]),
  ...layout.gaps,
];

// Choix de chaque tuile Projets présente : [[nom, { mode, projectId }], …]
// (« projects » d'abord, puis les tuiles en plus)
const projectsChoices = (home) => [['projects', home.projectsTile], ...Object.entries(home.projectsTiles ?? {})];

// Choix en double parmi les tuiles Projets (règle du 10 décembre 2026) :
// « Mes cartes » ou « Mes projets » sur deux tuiles, ou le même projet sur
// deux tuiles « Un projet ». Vrai s'il y en a un.
export function projectsTilesDuplicate(home) {
  const keys = projectsChoices(home).map(([, choice]) => (choice.mode === 'project' ? `project:${choice.projectId?.toLowerCase()}` : choice.mode));
  return new Set(keys).size !== keys.length;
}

// Tuile « Agenda » complète et valable : chaque champ abîmé reprend sa
// valeur de départ ; aucun des deux cochés : les deux ; ni les trois
// nombres ni rien dessous : les trois nombres
export function normalizeAgendaTile(value) {
  const tile = defaultAgendaTile();
  if (!isObject(value)) return tile;
  for (const key of ['appointments', 'tasks', 'counts']) if (typeof value[key] === 'boolean') tile[key] = value[key];
  if (AGENDA_BELOW.includes(value.below)) tile.below = value.below;
  if (AGENDA_NEXT.includes(value.next)) tile.next = value.next;
  if (!tile.appointments && !tile.tasks) Object.assign(tile, { appointments: true, tasks: true });
  if (!tile.counts && tile.below === 'none') tile.counts = true;
  return tile;
}

// Tuile « Listes » complète et valable : identifiants de liste bien formés,
// en minuscules, sans doublon, quatre au plus (la liste choisie que la
// personne ne voit plus est écartée à l'affichage, lists-tile.js)
export function normalizeListsTile(value) {
  if (!isObject(value)) return defaultListsTile();
  const ids = Array.isArray(value.listIds)
    ? value.listIds.filter((listId) => typeof listId === 'string' && LIST_ID.test(listId)).map((listId) => listId.toLowerCase())
    : [];
  return {
    mode: LISTS_TILE_MODES.includes(value.mode) ? value.mode : 'types',
    listIds: ids.filter((listId, i) => ids.indexOf(listId) === i).slice(0, LISTS_TILE_MAX),
  };
}

// Tuiles « Notes » et « À offrir » : un nombre de lignes connu, sinon celui
// de départ
const normalizeCount = (value, fallback) => ({ count: isObject(value) && TILE_COUNTS.includes(value.count) ? value.count : fallback().count });
export const normalizeNotesTile = (value) => normalizeCount(value, defaultNotesTile);
export const normalizeGiftsTile = (value) => normalizeCount(value, defaultGiftsTile);

// Problème d'une partie « à la carte » demandée (opération
// « account.home ») : vrai si elle n'est pas valable. Chaque tuile est
// envoyée entière (tous ses champs, rien d'autre) ; les largeurs, tuile
// par tuile (une au moins).
function optionInvalid(key, value, device = 'phone') {
  switch (key) {
    case 'widths': {
      if (!isObject(value)) return true;
      const names = Object.keys(value);
      return names.length === 0 || !names.every((name) => isTile(name) && (device === 'pc' ? PC_WIDTHS : TILE_WIDTHS).includes(value[name]));
    }
    // Tuiles « Une liste » / « Une note » : envoyées toutes ensemble
    // (celles qui restent), chacune entière
    case 'listTiles':
      return !isObject(value) || !Object.entries(value).every(([name, tile]) => LIST_TILES.includes(name)
        && sameKeys(tile, ['listId', 'count']) && typeof tile.listId === 'string' && LIST_ID.test(tile.listId) && LIST_TILE_COUNTS.includes(tile.count));
    case 'noteTiles':
      return !isObject(value) || !Object.entries(value).every(([name, tile]) => NOTE_TILES.includes(name)
        && sameKeys(tile, ['noteId']) && typeof tile.noteId === 'string' && NOTE_ID.test(tile.noteId));
    // Emplacements vides : l'ordinateur seulement
    case 'gaps':
      return device !== 'pc' || !Array.isArray(value) || !value.every((name) => GAP_TILES.includes(name)) || !unique(value);
    case 'agendaTile':
      return !sameKeys(value, ['appointments', 'tasks', 'counts', 'below', 'next'])
        || !['appointments', 'tasks', 'counts'].every((field) => typeof value[field] === 'boolean')
        || !AGENDA_BELOW.includes(value.below) || !AGENDA_NEXT.includes(value.next)
        || (!value.appointments && !value.tasks) || (!value.counts && value.below === 'none');
    case 'listsTile':
      return !sameKeys(value, ['mode', 'listIds']) || !LISTS_TILE_MODES.includes(value.mode)
        || !Array.isArray(value.listIds) || value.listIds.length > LISTS_TILE_MAX
        || !value.listIds.every((listId) => typeof listId === 'string' && LIST_ID.test(listId))
        || new Set(value.listIds.map((listId) => listId.toLowerCase())).size !== value.listIds.length;
    case 'notesTile':
    case 'giftsTile':
      return !sameKeys(value, ['count']) || !TILE_COUNTS.includes(value.count);
    case 'tabbar':
      return typeof value !== 'boolean';
    // Ordre des boutons de la barre de menu : null (l'ordre de départ) ou
    // tous les boutons voulus, chacun une fois, « Plus » compris
    case 'bar':
      return value !== null && (!Array.isArray(value) || value.length > BAR_ITEMS.length
        || !value.every((name) => BAR_ITEMS.includes(name)) || !unique(value) || !value.includes(MORE));
    // Tuiles Projets en plus : envoyées toutes ensemble (celles qui restent)
    case 'projectsTiles':
      return !isObject(value) || !Object.keys(value).every((name) => EXTRA_PROJECTS_TILES.includes(name) && !projectsTileInvalid(value[name]));
    default:
      return true;
  }
}

// Vrai si le contenu demandé pour la tuile « Projets » n'est pas valable :
// rien d'autre que { mode } et, pour « Un projet » seulement, { projectId }
function projectsTileInvalid(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return true;
  if (!Object.keys(value).every((key) => key === 'mode' || key === 'projectId')) return true;
  if (!PROJECTS_TILE_MODES.includes(value.mode)) return true;
  if (value.mode === 'project') return typeof value.projectId !== 'string' || !PROJECT_ID.test(value.projectId);
  return value.projectId !== undefined && value.projectId !== null;
}

// Problème d'une modification { enabled?, start?, order?, hidden?,
// projectsTile? } (le contenu d'une opération « account.home ») : le nom
// du texte de refus, ou null si tout va bien. Refusés : tuile inconnue,
// tuile en double, « Compte » masqué sans la barre de menu sur l'Accueil
// (current : le réglage actuel, la règle se lit sur le résultat ; sans
// lui, sur la modification seule), écran de départ inconnu, contenu de
// la tuile « Projets » inconnu, rien à modifier. Une tuile connue absente
// de « order » est simplement remise à la fin (normalizeHome). (Le projet
// choisi pour « Un projet » est en plus vérifié par le serveur : un projet
// que la personne voit, sinon la réponse d'un projet inconnu.)
//
// « À la carte » (1er décembre 2026) : widths, agendaTile, listsTile,
// notesTile, giftsTile, chacune vérifiée par optionInvalid ; refusée :
// 'ops.accueilTuileInvalide'. (Les listes choisies sont en plus vérifiées
// par le serveur : des listes dont la personne est membre, sinon la
// réponse d'une liste inconnue.) Barre de menu sur l'Accueil (tabbar) : un
// booléen, sinon 'ops.accueilBarreInvalide'.
// Deux Accueils (10 décembre 2026) : device 'pc' (l'ordinateur) ou
// 'phone' (absent : le téléphone) dit quelle disposition change ; les
// largeurs et les emplacements vides suivent les règles de cet appareil ;
// listTiles, noteTiles : 'ops.accueilTuileInvalide', une même liste ou
// note sur deux tuiles : 'ops.accueilTuileEnDouble'.
export function homeChangeProblem(change, current = null) {
  const { enabled, start, order, hidden, projectsTile } = change ?? {};
  const options = [...HOME_OPTIONS, 'listTiles', 'noteTiles', 'gaps'].filter((key) => change?.[key] !== undefined);
  if (enabled === undefined && start === undefined && order === undefined && hidden === undefined && projectsTile === undefined && !options.length) return 'ops.rienAModifier';
  if (change.device !== undefined && !DEVICES.includes(change.device)) return 'ops.accueilReglageInvalide';
  const device = change.device ?? 'phone';
  if (enabled !== undefined && typeof enabled !== 'boolean') return 'ops.accueilReglageInvalide';
  if (start !== undefined && !START_SCREENS.includes(start)) return 'ops.accueilPremierEcranInvalide';
  for (const names of [order, hidden]) {
    if (names === undefined) continue;
    if (!Array.isArray(names) || names.length > ALL_TILES.length || !names.every(isTile) || !unique(names)) return 'ops.accueilTuilesInvalides';
  }
  if (projectsTile !== undefined && projectsTileInvalid(projectsTile)) return 'ops.accueilTuileProjetsInvalide';
  if (change.tabbar !== undefined && optionInvalid('tabbar', change.tabbar)) return 'ops.accueilBarreInvalide';
  if (change.bar !== undefined && optionInvalid('bar', change.bar)) return 'ops.accueilBarreInvalide';
  if (change.projectsTiles !== undefined && optionInvalid('projectsTiles', change.projectsTiles)) return 'ops.accueilTuileProjetsInvalide';
  if (options.some((key) => optionInvalid(key, change[key], device))) return 'ops.accueilTuileInvalide';
  // Une liste ou une note sur deux tuiles du même appareil (lu sur la
  // modification : elle envoie toutes les tuiles de cette sorte)
  for (const [key, field] of [['listTiles', 'listId'], ['noteTiles', 'noteId']]) {
    if (change[key] === undefined) continue;
    const ids = Object.values(change[key]).map((tile) => tile[field].toLowerCase());
    if (!unique(ids)) return 'ops.accueilTuileEnDouble';
  }
  const result = () => deviceHome(applyHomeChange(current, change), device);
  // Tuiles Projets : jamais deux fois le même choix (lu sur le résultat,
  // seulement quand l'une d'elles change)
  if ((projectsTile !== undefined || change.projectsTiles !== undefined) && projectsTilesDuplicate(result())) return 'ops.accueilTuileProjetsEnDouble';
  // « Compte » masquée : seulement avec la barre de menu sur l'Accueil
  // (celle du réglage obtenu)
  if (hidden?.includes(ALWAYS_SHOWN) && !result().tabbar) return 'ops.accueilCompteToujours';
  return null;
}

// Disposition complète et valable d'un appareil (device 'phone' ou 'pc'),
// à partir de ce qui est gardé ou reçu : valeurs de départ pour ce qui
// manque ; tuiles inconnues et doublons écartés ; tuiles connues absentes
// de l'ordre ajoutées à la fin, dans l'ordre de départ ; « Compte » jamais
// masqué sans la barre de menu sur l'Accueil (tabbar) ; un emplacement
// vide jamais masqué ; contenu de la tuile « Projets » inconnu : « Mes
// cartes ». Les restes de l'ancien réglage « Tuiles affichées » (retiré le
// 10 décembre 2026) sont effacés : voir dropHiddenExtras.
function normalizeLayout(raw, device, tabbar = false) {
  return dropHiddenExtras(readLayout(raw, device, tabbar));
}

// Restes de l'ancienne configuration de l'Accueil (11 décembre 2026,
// demande du propriétaire : « complètement effacer les traces de l'ancienne
// configuration ») : avant l'aperçu, « Tuiles affichées » masquait aussi les
// tuiles en plus ; depuis, elles se retirent (« Retirer »), et une tuile
// masquée gardait sa liste, sa note ou son projet « déjà sur une autre
// tuile » sans se voir dans l'aperçu.
// - Une tuile « Une liste » ou « Une note » masquée est effacée.
// - Une tuile Projets masquée est effacée dès qu'une autre tuile Projets
//   est affichée (une tuile « Projets » de base masquée : la première
//   tuile Projets affichée prend son nom « projects », avec son choix, sa
//   largeur et sa place, comme « Retirer », removeProjectsTileChange).
// - Toutes masquées : seule la tuile « Projets » de base reste, masquée
//   (elle revient par « Ajouter », comme avant).
function dropHiddenExtras(layout) {
  const hidden = new Set(layout.hidden);
  const listTiles = Object.fromEntries(Object.entries(layout.listTiles).filter(([name]) => !hidden.has(name)));
  const noteTiles = Object.fromEntries(Object.entries(layout.noteTiles).filter(([name]) => !hidden.has(name)));
  const projectsNames = layout.order.filter((name) => baseTile(name) === 'projects');
  const shownProjects = projectsNames.filter((name) => !hidden.has(name));
  // (une tuile en plus masquée : effacée ; la tuile de base masquée alors
  // qu'une autre est affichée : remplacée par la première affichée)
  const promoted = hidden.has('projects') && shownProjects.length ? shownProjects[0] : null;
  const projectsTiles = Object.fromEntries(Object.entries(layout.projectsTiles)
    .filter(([name]) => !hidden.has(name) && name !== promoted));
  const gone = (name) => (name in layout.listTiles && !(name in listTiles))
    || (name in layout.noteTiles && !(name in noteTiles))
    || (name in layout.projectsTiles && !(name in projectsTiles) && name !== promoted)
    || (name === 'projects' && promoted);
  if (![...Object.keys(layout.listTiles), ...Object.keys(layout.noteTiles), ...Object.keys(layout.projectsTiles), 'projects'].some(gone)) return layout;
  const rename = (name) => (name === promoted ? 'projects' : name);
  const widths = Object.fromEntries(Object.entries(layout.widths)
    .filter(([name]) => !gone(name)).map(([name, width]) => [rename(name), width]));
  return {
    ...layout,
    order: layout.order.filter((name) => !gone(name)).map(rename),
    hidden: layout.hidden.filter((name) => !gone(name)).map(rename),
    projectsTile: promoted ? layout.projectsTiles[promoted] : layout.projectsTile,
    projectsTiles,
    widths,
    listTiles,
    noteTiles,
  };
}

// Disposition lue telle quelle (normalizeLayout, avant le nettoyage)
function readLayout(raw, device, tabbar) {
  const value = isObject(raw) ? raw : {};
  const layout = {
    projectsTiles: normalizeProjectsTiles(value.projectsTiles),
    listTiles: normalizeListTiles(value.listTiles),
    noteTiles: normalizeNoteTiles(value.noteTiles),
    gaps: device === 'pc' ? normalizeGaps(value.gaps) : [],
  };
  // (une tuile en plus qui n'existe plus : ni ordre, ni masquée, ni
  // largeur ; une tuile présente absente de l'ordre : à la fin)
  const present = presentTiles(layout);
  const order = Array.isArray(value.order) ? value.order.filter((name, i, all) => present.includes(name) && all.indexOf(name) === i) : [];
  const hidden = Array.isArray(value.hidden) ? value.hidden : [];
  return {
    order: [...order, ...present.filter((name) => !order.includes(name))],
    hidden: present.filter((name) => (name !== ALWAYS_SHOWN || tabbar) && baseTile(name) !== 'gap' && hidden.includes(name)),
    projectsTile: normalizeProjectsTile(value.projectsTile),
    projectsTiles: layout.projectsTiles,
    widths: normalizeWidths(value.widths, present, device),
    agendaTile: normalizeAgendaTile(value.agendaTile),
    listsTile: normalizeListsTile(value.listsTile),
    notesTile: normalizeNotesTile(value.notesTile),
    giftsTile: normalizeGiftsTile(value.giftsTile),
    listTiles: layout.listTiles,
    noteTiles: layout.noteTiles,
    gaps: layout.gaps,
  };
}

// Disposition d'un réglage (sans enabled, start, tabbar ni pc)
const layoutOf = (value) => Object.fromEntries(LAYOUT_KEYS.map((key) => [key, value?.[key]]));

// Disposition de l'ordinateur tirée de celle du téléphone (gardée ou
// reçue, même abîmée) tant qu'elle n'a jamais été enregistrée : la même,
// « Moitié » = 1 colonne, « Pleine largeur » = 2 (l'Accueil de
// l'ordinateur d'avant le 10 décembre 2026, exactement), sans emplacement
// vide
export function pcFromPhone(value) {
  const phone = layoutOf(value);
  const widths = isObject(phone.widths)
    ? Object.fromEntries(Object.entries(phone.widths).map(([name, width]) => [name, width === 'full' ? 2 : width === 'half' ? 1 : null]))
    : null;
  return { ...phone, widths, gaps: [] };
}

// Réglage complet et valable, à partir de ce qui est gardé (base, copie du
// téléphone) ou reçu, même incomplet ou ancien : la disposition du
// téléphone au premier niveau, celle de l'ordinateur dans « pc » (jamais
// enregistrée : pcFromPhone) ; barre abîmée : pas de barre. Une vue de
// l'ordinateur (device: 'pc', deviceHome) reste une vue de l'ordinateur.
export function normalizeHome(value) {
  const raw = isObject(value) ? value : {};
  const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : true;
  const start = START_SCREENS.includes(raw.start) ? raw.start : DEFAULT_START;
  const tabbar = raw.tabbar === true;
  const bar = normalizeBar(raw.bar);
  if (raw.device === 'pc') return { enabled, start, tabbar, bar, device: 'pc', ...normalizeLayout(raw, 'pc', tabbar) };
  return {
    enabled, start, tabbar, bar,
    ...normalizeLayout(raw, 'phone', tabbar),
    pc: normalizeLayout(isObject(raw.pc) ? raw.pc : pcFromPhone(raw), 'pc', tabbar),
  };
}

// Vue d'un appareil : le réglage, avec la disposition de cet appareil au
// premier niveau (l'ordinateur : device 'pc', sans « pc »). Toutes les
// fonctions de ce fichier la lisent comme un réglage.
export function deviceHome(home, device = 'phone') {
  const value = normalizeHome(home);
  if (device !== 'pc' || value.device === 'pc') return value;
  return { enabled: value.enabled, start: value.start, tabbar: value.tabbar, bar: value.bar, device: 'pc', ...value.pc };
}

// Applique une modification valable à un réglage (renvoie un nouveau
// réglage). Les largeurs s'ajoutent à celles déjà choisies (une tuile à la
// fois) ; une tuile « à la carte » est remplacée entière.
// Barre de menu sur l'Accueil (décision du 3 décembre 2026) : l'activer
// masque « Compte » d'office (sur les deux appareils) ; la désactiver la
// ramène (normalizeHome), à sa place. Les tuiles masquées demandées dans
// la même modification passent d'abord, puis l'effet de la barre. Le
// serveur et la copie locale appliquent cette même fonction : même
// résultat partout, hors ligne compris.
// Deux Accueils (10 décembre 2026) : seule la disposition de l'appareil
// demandé (change.device) change ; celle de l'ordinateur est toujours
// rendue complète (la copie de celle du téléphone avant le changement, si
// elle n'avait jamais été enregistrée : elle n'en dépend plus ensuite).
export function applyHomeChange(home, change) {
  const current = normalizeHome(home);
  const tabbar = change.tabbar ?? current.tabbar;
  const target = change.device === 'pc' ? 'pc' : 'phone';
  const merged = (layout, device) => {
    const asked = device === target ? change : {};
    const hidden = asked.hidden ?? layout.hidden;
    const next = Object.fromEntries(LAYOUT_KEYS.map((key) => [key, asked[key] ?? layout[key]]));
    next.hidden = tabbar && !current.tabbar && !hidden.includes(ALWAYS_SHOWN) ? [...hidden, ALWAYS_SHOWN] : hidden;
    next.widths = { ...layout.widths, ...(asked.widths ?? {}) };
    return next;
  };
  return normalizeHome({
    enabled: change.enabled ?? current.enabled,
    start: change.start ?? current.start,
    tabbar,
    bar: change.bar !== undefined ? change.bar : current.bar,
    ...merged(layoutOf(current), 'phone'),
    pc: merged(current.pc, 'pc'),
  });
}

// Ce que l'on garde d'un réglage (users.home_layouts, server/home.js ;
// 10 décembre 2026) : { tabbar?, phone?, pc? }, seulement ce qui diffère
// du départ ; la disposition de l'ordinateur seulement quand elle n'est
// plus la copie de celle du téléphone (pcFromPhone). Rien de choisi : null.
// (enabled et start ont leurs colonnes.)
export function homeToKeep(home) {
  const value = normalizeHome(home);
  const kept = {};
  if (value.tabbar) kept.tabbar = true;
  if (value.bar) kept.bar = value.bar;
  const phone = layoutToKeep(layoutOf(value), 'phone');
  if (phone) kept.phone = phone;
  const derived = normalizeLayout(pcFromPhone(value), 'pc', value.tabbar);
  if (JSON.stringify(derived) !== JSON.stringify(value.pc)) kept.pc = layoutToKeep(value.pc, 'pc') ?? {};
  return Object.keys(kept).length ? kept : null;
}

// Parties d'une disposition qui diffèrent de leur valeur de départ (null :
// aucune) ; les largeurs, comparées à celles de départ des mêmes tuiles
function layoutToKeep(layout, device) {
  const start = normalizeLayout({ projectsTiles: layout.projectsTiles, listTiles: layout.listTiles, noteTiles: layout.noteTiles, gaps: layout.gaps }, device);
  const kept = Object.fromEntries(LAYOUT_KEYS
    .filter((key) => JSON.stringify(layout[key]) !== JSON.stringify(start[key]) || ['projectsTiles', 'listTiles', 'noteTiles', 'gaps'].includes(key) && Object.keys(layout[key]).length)
    .map((key) => [key, layout[key]]));
  return Object.keys(kept).length ? kept : null;
}

// La tuile « Compte » est-elle verrouillée (toujours affichée) ? Oui sans
// la barre de menu sur l'Accueil : c'est alors le seul chemin vers les
// Réglages (interrupteur allumé et grisé dans Réglages › Accueil)
export const accountLocked = (home) => !normalizeHome(home).tabbar;

// La barre de menu est-elle sur l'Accueil ? Seulement quand l'Accueil est
// le premier écran (affiché) ET que la personne l'a choisi ; Accueil
// désactivé : jamais (le choix gardé est sans effet). features : les
// fonctions montrées (features.js, screenFeatures).
export const tabsOnHome = (home, features) => firstScreen(home, features) === 'home' && normalizeHome(home).tabbar;

// Téléphone : une tuile Projets en « Un projet » prend toujours toute la
// largeur (décision du propriétaire du 10 décembre 2026 : ses colonnes et
// ses cartes ont besoin de place ; cadenas dans Réglages › Accueil, pas de
// choix « Moitié »). Le choix gardé compte (un projet plus visible : la
// tuile garde sa largeur). L'ordinateur n'a pas cette règle.
export function widthLocked(home, name) {
  const value = normalizeHome(home);
  return value.device !== 'pc' && baseTile(name) === 'projects' && projectsTileChoice(value, name)?.mode === 'project';
}

// Largeur d'une tuile : 'half' (« Moitié ») ou 'full' (« Pleine largeur ») ;
// sur une vue de l'ordinateur, 1, 2 ou 3 colonnes
export const tileWidth = (home, name) => {
  const value = normalizeHome(home);
  if (widthLocked(value, name)) return 'full';
  return value.widths[name] ?? (value.device === 'pc' ? 1 : 'half');
};

// Tuiles en « Pleine largeur » du téléphone (pour tileLayout)
export const fullTiles = (home) => {
  const value = normalizeHome(home);
  return value.order.filter((name) => tileWidth(value, name) === 'full');
};

// Nombre de notes de la tuile « Notes » : le choix (3 au départ depuis le
// 2 décembre 2026 : le « + » du titre a remplacé la ligne « Nouvelle
// note », la place libérée montre une note de plus ; 2 avant) ; sur
// ordinateur, deux de plus (la tuile y est plus haute : cinq au départ).
// Un choix 2, 3 ou 5 garde son sens : le nombre de notes montrées (un
// choix égal au départ n'est jamais gardé, homeOptionsToKeep : qui n'avait
// rien choisi, ou avait choisi 2, passe à 3)
export const NOTES_PC_EXTRA = 2;
export const notesShown = (home, pc = false) => normalizeHome(home).notesTile.count + (pc ? NOTES_PC_EXTRA : 0);

// « + » dans le titre des tuiles (décision du propriétaire du 2 décembre
// 2026) : quelles tuiles en ont un. Jamais un « + » qui mène à ce que la
// personne ne peut pas faire (le serveur revérifie tout, ses règles ne
// changent pas) :
// - deadlines « Nouveau rendez-vous » : l'Agenda montré ET les rendez-vous
//   utilisés (appointments : features.js, appointmentsOn ; pour un invité,
//   la case « Agenda » de l'Admin) ;
// - lists « Nouvelle liste » : Listes utilisées (un invité sans Listes n'a
//   ni tuile ni « + ») ;
// - notes « Nouvelle note » : Notes utilisées ;
// - projects « Nouvelle carte dans … » : seulement en « Un projet »
//   (project : le projet montré par la tuile, projects-tile.js,
//   projectsTileShown ; null en « Mes cartes » et « Mes projets »), pour
//   qui peut y créer des cartes (projectRights : propriétaire, « Peut
//   modifier », Contributeur ; jamais « Lecture seule »), et s'il a une
//   colonne au moins.
// - expenses « Nouvelle dépense » : Dépenses utilisées (le groupe se choisit
//   quand il y en a plusieurs ; aucun groupe : « Nouveau groupe »).
// features : les fonctions montrées (features.js, screenFeatures).
export function tileQuickAdds({ features = {}, appointments = false, project = null } = {}) {
  return {
    deadlines: Boolean(features.deadlines && appointments),
    lists: Boolean(features.lists),
    notes: Boolean(features.notes),
    projects: Boolean(features.projects && project && !project.deletedAt
      && projectRights(project.role).createCards && (project.columns ?? []).length > 0),
    expenses: Boolean(features.expenses),
  };
}

// Nombre de cadeaux de la tuile « À offrir » (3 au départ, comme avant)
export const giftsShown = (home) => normalizeHome(home).giftsTile.count;

// Premiers écrans possibles pour cette personne (sans ceux d'une fonction
// coupée : « Premier écran » de Réglages › Accueil)
export function startScreens(features) {
  return START_SCREENS.filter((name) => screenAllowed(name, features));
}

// Premier écran de Listo : l'Accueil (« home »), ou l'écran choisi quand
// l'Accueil est coupé (aussi pour #/accueil et une adresse inconnue). Écran
// choisi d'une fonction coupée (« Notes », notes coupées) : « Listes » ; le
// choix gardé ne change pas (il revient quand la fonction est rallumée).
// Un invité sans « Listes » (docs/cadrage-comptes.md, étape 3) : le
// premier écran possible (« Projets »…), sinon l'Accueil (rien n'est
// utilisé : l'invitation y est).
export function firstScreen(home, features) {
  const value = normalizeHome(home);
  if (value.enabled) return 'home';
  if (screenAllowed(value.start, features)) return value.start;
  if (screenAllowed(DEFAULT_START, features)) return DEFAULT_START;
  return startScreens(features)[0] ?? 'home';
}

// Boutons de la barre de menu du téléphone (tabbar.js, même ordre que ses
// TABS) : un par écran allumé, toujours dans cet ordre ; tout allumé, six
// (« Projets » est coupé au départ : cinq) ; sans « Accueil » quand il est
// coupé, sans « Notes » ni « Projets » quand la fonction est coupée (cinq,
// quatre ou trois)
// Depuis le 2 janvier 2027, « Dépenses » aussi (avant « Réglages ») ;
// l'ordre et la place de chacun (barre ou « Plus ») : barLayout.
export const TAB_SCREENS = ['home', 'deadlines', 'lists', 'notes', 'projects', 'expenses', 'settings'];
export function tabScreens(home, features) {
  const shown = firstScreen(home, features) === 'home';
  return TAB_SCREENS.filter((name) => (shown || name !== 'home') && screenAllowed(name, features));
}

// Barre de menu choisie (décisions du propriétaire du 2 janvier 2027,
// maquette design/barre-plus/) : six boutons au plus, « Plus » compris.
// Les écrans qui n'y tiennent pas, ou que la personne y a mis, s'ouvrent
// dans le panneau de « Plus ». Réglage (Réglages › Accueil, section
// « Barre de menu ») : bar, l'ordre de tous les boutons, « Plus » (MORE)
// compris : au-dessus de « Plus », la barre ; dessous, le panneau. null :
// l'ordre de départ (TAB_SCREENS ; les derniers écrans qui ne tiennent pas
// passent dans « Plus »). Le même sur tous les appareils ; l'ordinateur
// n'a pas de barre (menu de gauche).
export const MORE = 'more';
export const BAR_ITEMS = [...TAB_SCREENS, MORE];
export const BAR_MAX = 6;

// Ordre gardé complet et valable, ou null (ordre de départ) : boutons
// inconnus et doublons écartés ; sans « Plus » : l'ordre de départ ; un
// écran absent (une fonction arrivée depuis) va à la fin, dans « Plus »
export function normalizeBar(value) {
  if (!Array.isArray(value)) return null;
  const known = BAR_ITEMS.filter((name) => value.includes(name)).sort((a, b) => value.indexOf(a) - value.indexOf(b));
  if (!known.includes(MORE)) return null;
  return [...known, ...TAB_SCREENS.filter((name) => !known.includes(name))];
}

// Boutons de la barre et écrans du panneau « Plus » : { bar, more } (more
// vide : pas de bouton « Plus »). Seulement les écrans ouverts à la
// personne (tabScreens). Tout tient (six au plus) et rien n'est mis dans
// « Plus » : pas de « Plus ». Sinon cinq écrans au plus dans la barre (le
// sixième bouton est « Plus ») : ceux en trop passent en tête du panneau ;
// jamais une barre vide (le premier écran du panneau y remonte).
export function barLayout(home, features) {
  const allowed = tabScreens(home, features);
  const chosen = normalizeHome(home).bar;
  if (!chosen) {
    if (allowed.length <= BAR_MAX) return { bar: allowed, more: [] };
    return { bar: allowed.slice(0, BAR_MAX - 1), more: allowed.slice(BAR_MAX - 1) };
  }
  const cut = chosen.indexOf(MORE);
  let bar = chosen.slice(0, cut).filter((name) => allowed.includes(name));
  let more = chosen.slice(cut + 1).filter((name) => allowed.includes(name));
  if (!bar.length && more.length) [bar, more] = [[more[0]], more.slice(1)];
  if (!more.length && bar.length <= BAR_MAX) return { bar, more };
  if (bar.length > BAR_MAX - 1) [bar, more] = [bar.slice(0, BAR_MAX - 1), [...bar.slice(BAR_MAX - 1), ...more]];
  return { bar, more };
}

// Lignes de la section « Barre de menu » (Réglages › Accueil) : les
// boutons dans l'ordre affiché, « Plus » compris (toujours là : on le
// déplace comme les autres)
export function barRows(home, features) {
  const { bar, more } = barLayout(home, features);
  return [...bar, MORE, ...more];
}

// Ordre complet à enregistrer quand la personne change l'ordre des lignes
// (rows : les lignes dans leur nouvel ordre) : les écrans qui ne sont pas
// montrés (fonction désactivée, Accueil désactivé) gardent leur place
export function barOrderChange(home, rows) {
  const current = normalizeHome(home).bar ?? BAR_ITEMS;
  return mergeTileOrder(current, rows);
}

// Tuiles d'une fonction utilisée, dans l'ordre choisi, masquées comprises
// (lignes de Réglages › Accueil)
export function tilesFor(home, features) {
  return normalizeHome(home).order.filter((name) => screenAllowed(baseTile(name), features));
}

// Tuiles affichées, dans l'ordre choisi (les tuiles masquées et celles
// d'une fonction coupée en moins)
export function shownTiles(home, features) {
  const value = normalizeHome(home);
  return tilesFor(value, features).filter((name) => !value.hidden.includes(name));
}

// Ordre complet à enregistrer après « Réordonner » quand une partie des
// tuiles n'est pas montrée (fonction coupée) : les tuiles déplacées dans
// leur nouvel ordre, les autres remises à la place qu'elles avaient (rien
// de perdu quand la fonction revient)
export function mergeTileOrder(order, visible) {
  const result = [...visible];
  order.forEach((name, index) => {
    if (!visible.includes(name)) result.splice(Math.min(index, result.length), 0, name);
  });
  return result;
}

// Disposition sur les deux colonnes du téléphone : pour chaque tuile
// présente (dans l'ordre), { name, wide, alone }. Une tuile de wideTiles
// (« Pleine largeur » ; fullTiles(home)) prend toute la largeur ; une tuile
// « Moitié » restée seule sur sa ligne (suivie d'une tuile large, ou de
// rien) la prend aussi : jamais de trou (alone : vrai pour elle, le
// pointillé de l'« Aperçu »). Sous 340 px (une colonne), rien ne change ;
// l'ordinateur a sa propre règle (pcTileSpans, plus bas).
export function tileLayout(names, wideTiles = WIDE_TILES) {
  const layout = names.map((name) => ({ name, wide: wideTiles.includes(name) }));
  let alone = null; // tuile d'une demi-largeur en attente d'une voisine
  const stretch = (tile) => Object.assign(tile, { wide: true, alone: true });
  for (const tile of layout) {
    if (tile.wide) {
      if (alone) stretch(alone);
      alone = null;
    } else if (alone) alone = null;
    else alone = tile;
  }
  if (alone) stretch(alone);
  return layout;
}

// Lignes de l'Accueil (« Aperçu » de Réglages › Accueil) : des tuiles
// groupées par ligne, [[{ name, wide, alone? }], [{…}, {…}], …] : une
// tuile large seule, ou deux « Moitié » côte à côte
export function layoutRows(layout) {
  const rows = [];
  for (const tile of layout) {
    const last = rows.at(-1);
    if (!tile.wide && last && last.length === 1 && !last[0].wide) last.push(tile);
    else rows.push([tile]);
  }
  return rows;
}

// --- Accueil de l'ordinateur (décision du propriétaire du 1er décembre
// 2026, option « A », docs/cadrage-accueil-perso.md) ---
// La grille de l'ordinateur a trois colonnes, quelle que soit la largeur de
// la fenêtre (décision du propriétaire du 1er décembre 2026 : plus de
// quatrième colonne à partir de 1 441 px ; la même règle que .app--pc
// .tiles dans listo.css). Le téléphone ne lit rien d'ici : il garde
// tileLayout.
export const PC_COLUMNS = 3;

// Place de chaque tuile sur l'ordinateur : pour chaque tuile présente (dans
// l'ordre choisi), { name, span }, span étant le nombre de colonnes
// qu'elle prend : exactement la largeur choisie (1, 2 ou 3 colonnes ; une
// liste de noms : ces tuiles sur deux colonnes, les autres sur une).
// Largeur exacte partout (décision du propriétaire du 10 décembre 2026,
// qui remplace « jamais de trou » du 1er décembre) : plus aucune tuile ne
// s'étire ; quand la tuile suivante ne tient pas au bout de la ligne, la
// place reste vide et elle commence la ligne d'après (la grille fait de
// même, sans « dense »). La dernière ligne aussi peut finir par une case
// vide. Ce que montre l'aperçu de Réglages › Accueil est ce qui est réglé.
// columns : PC_COLUMNS (3) au départ ; toute autre valeur entière d'au
// moins 1 marche aussi.
export function pcTileSpans(names, widths = WIDE_TILES, columns = PC_COLUMNS) {
  const count = Number.isInteger(columns) && columns > 0 ? columns : PC_COLUMNS;
  const spanOf = Array.isArray(widths) ? (name) => (widths.includes(name) ? 2 : 1) : (name) => (PC_WIDTHS.includes(widths?.[name]) ? widths[name] : 1);
  return names.map((name) => ({ name, span: Math.min(spanOf(name), count) }));
}

// Lignes de la grille de l'ordinateur (« Aperçu » de Réglages › Accueil sur
// ordinateur) : les tuiles de pcTileSpans groupées par ligne
export function pcRows(placed, columns = PC_COLUMNS) {
  const rows = [];
  let used = columns;
  for (const tile of placed) {
    if (used + tile.span > columns) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1).push(tile);
    used += tile.span;
  }
  return rows;
}

// --- Tuiles « Projets » en plus (décision du propriétaire du 10 décembre
// 2026) ---

// Tuiles Projets présentes, dans l'ordre de l'Accueil (masquées comprises)
export function projectsTileNames(home) {
  return normalizeHome(home).order.filter((name) => baseTile(name) === 'projects');
}

// Choix gardé d'une tuile Projets ({ mode, projectId }), ou null
export function projectsTileChoice(home, name) {
  const value = normalizeHome(home);
  return name === 'projects' ? value.projectsTile : value.projectsTiles[name] ?? null;
}

// Choix pris par les AUTRES tuiles Projets que « name » : { cards, projects,
// projectIds } (pour griser ces choix dans la feuille de la tuile). Une
// tuile masquée ne prend rien (11 décembre 2026 : elle ne se voit pas dans
// l'aperçu ; dès qu'une autre tuile Projets est affichée, elle est effacée,
// dropHiddenExtras).
export function projectsChoicesTaken(home, name) {
  const value = normalizeHome(home);
  const others = projectsChoices(value).filter(([other]) => other !== name && !value.hidden.includes(other)).map(([, choice]) => choice);
  return {
    cards: others.some((choice) => choice.mode === 'cards'),
    projects: others.some((choice) => choice.mode === 'projects'),
    projectIds: others.filter((choice) => choice.mode === 'project').map((choice) => choice.projectId.toLowerCase()),
  };
}

// Modification qui ajoute une tuile Projets (« + Ajouter une tuile
// Projets ») : { change, name }, ou null quand il y en a déjà six ou que
// tous les choix sont pris. Son choix : le premier libre parmi « Mes
// cartes », « Mes projets », puis le premier de mes projets (projectIds,
// dans l'ordre de l'écran Projets) pas encore sur une tuile ; elle se place
// juste après la dernière tuile Projets.
export function addProjectsTileChange(home, projectIds = []) {
  const value = normalizeHome(home);
  const name = EXTRA_PROJECTS_TILES.find((candidate) => !value.projectsTiles[candidate]);
  if (!name) return null;
  const taken = projectsChoicesTaken(value, name);
  const freeProject = projectIds.find((projectId) => !taken.projectIds.includes(String(projectId).toLowerCase()));
  const choice = !taken.cards ? { mode: 'cards' } : !taken.projects ? { mode: 'projects' } : freeProject ? { mode: 'project', projectId: freeProject } : null;
  if (!choice) return null;
  const last = value.order.findLastIndex((other) => baseTile(other) === 'projects');
  const order = [...value.order];
  order.splice(last + 1, 0, name);
  return { name, change: { projectsTiles: { ...value.projectsTiles, [name]: choice }, order } };
}

// Modification qui retire une tuile Projets (« Retirer », ou la corbeille de
// sa ligne dans Réglages › Accueil). Décision du 10 décembre 2026 : tant
// qu'il y a plus d'une tuile Projets, chacune peut être retirée, la
// première comprise ; la dernière qui reste ne se retire jamais (elle se
// masque). Retirer la tuile « Projets » de base : la tuile Projets qui la
// suit dans l'ordre (sinon celle d'avant) prend sa place et son nom
// « projects », avec son choix, sa largeur, sa position et son état masqué.
// Renvoie null quand rien n'est à retirer.
export function removeProjectsTileChange(home, name) {
  const value = normalizeHome(home);
  const names = projectsTileNames(value);
  if (names.length < 2 || !names.includes(name)) return null;
  if (name !== 'projects') {
    const { [name]: removed, ...rest } = value.projectsTiles;
    return { projectsTiles: rest };
  }
  const at = names.indexOf('projects');
  const next = names[at + 1] ?? names[at - 1];
  const { [next]: promoted, ...rest } = value.projectsTiles;
  const rename = (list) => list.filter((other) => other !== 'projects').map((other) => (other === next ? 'projects' : other));
  return {
    projectsTile: promoted,
    projectsTiles: rest,
    order: rename(value.order),
    hidden: rename(value.hidden),
    widths: { projects: value.widths[next] },
  };
}

// Une tuile Projets peut-elle être retirée ? (plus d'une tuile Projets)
export function projectsTileRemovable(home, name) {
  return baseTile(name) === 'projects' && projectsTileNames(home).length > 1;
}

// La tuile « Projets » de base reprend-elle, par cette modification, le
// choix d'une tuile en plus qui disparaît ? (retirer la première tuile :
// le serveur ne revérifie pas un projet qui reste sur sa tuile)
export function projectsTileTakesOver(home, change) {
  const value = normalizeHome(home);
  const choice = change?.projectsTile;
  if (!choice || !change.projectsTiles) return false;
  return Object.entries(value.projectsTiles).some(([name, old]) => !(name in change.projectsTiles)
    && old.mode === choice.mode && String(old.projectId).toLowerCase() === String(choice.projectId).toLowerCase());
}

// --- Tuiles « Une liste », « Une note » et emplacements vides (décision du
// propriétaire du 10 décembre 2026, maquettes design/accueil-perso/appareils/) ---

const KIND_TILES = { list: LIST_TILES, note: NOTE_TILES, gap: GAP_TILES };
const KIND_KEY = { list: 'listTiles', note: 'noteTiles' };
const KIND_ID = { list: 'listId', note: 'noteId' };

// Tuiles d'une sorte ('list', 'note', 'gap'), dans l'ordre de l'Accueil
// (masquées comprises)
export function tilesOfKind(home, kind) {
  return normalizeHome(home).order.filter((name) => baseTile(name) === kind);
}

// Contenu gardé d'une tuile « Une liste » ({ listId, count }) ou « Une
// note » ({ noteId }), ou null
export function kindTileChoice(home, name) {
  const kind = baseTile(name);
  return KIND_KEY[kind] ? normalizeHome(home)[KIND_KEY[kind]][name] ?? null : null;
}

// Listes (ou notes) déjà sur une AUTRE tuile de la même sorte que « name »
// (en minuscules ; pour les griser dans la feuille de la tuile)
export function kindIdsTaken(home, kind, name = null) {
  const value = normalizeHome(home);
  return Object.entries(value[KIND_KEY[kind]] ?? {}).filter(([other]) => other !== name).map(([, tile]) => tile[KIND_ID[kind]]);
}

// Modification qui ajoute une tuile (« Ajouter une tuile » : « Une liste »,
// « Une note » ; « + Emplacement vide » de l'ordinateur) : { name, change },
// ou null quand il y en a déjà six de cette sorte, ou qu'aucune liste (ou
// note) de ids n'est libre. Son contenu : la première de ids (dans l'ordre
// de l'écran Listes, ou Notes) pas encore sur une tuile, 5 éléments pour
// une liste. Elle se place juste après la dernière tuile de sa sorte, sinon
// à la fin. (Le serveur revérifie la liste ou la note.)
export function addKindTileChange(home, kind, ids = []) {
  const value = normalizeHome(home);
  const present = tilesOfKind(value, kind);
  const name = KIND_TILES[kind]?.find((candidate) => !present.includes(candidate));
  if (!name) return null;
  const last = value.order.findLastIndex((other) => baseTile(other) === kind);
  const order = [...value.order];
  order.splice(last === -1 ? order.length : last + 1, 0, name);
  if (kind === 'gap') return { name, change: { gaps: [...value.gaps, name], order } };
  const taken = kindIdsTaken(value, kind);
  const free = ids.map((id) => String(id).toLowerCase()).find((id) => !taken.includes(id));
  if (!free) return null;
  const tile = kind === 'list' ? { listId: free, count: DEFAULT_LIST_TILE_COUNT } : { noteId: free };
  return { name, change: { [KIND_KEY[kind]]: { ...value[KIND_KEY[kind]], [name]: tile }, order } };
}

// Modification qui change le contenu d'une tuile « Une liste » ou « Une
// note » (toutes les tuiles de cette sorte sont envoyées ensemble)
export function kindTileContentChange(home, name, tile) {
  const key = KIND_KEY[baseTile(name)];
  return key ? { [key]: { ...normalizeHome(home)[key], [name]: tile } } : null;
}

// Modification qui retire une tuile « Une liste », « Une note », un
// emplacement vide (ou une tuile Projets : removeProjectsTileChange) ;
// null quand rien n'est à retirer. Les tuiles de base ne se retirent
// jamais (elles se masquent).
export function removeTileChange(home, name) {
  const value = normalizeHome(home);
  const kind = baseTile(name);
  if (kind === 'projects') return removeProjectsTileChange(value, name);
  if (!value.order.includes(name)) return null;
  if (kind === 'gap') return { gaps: value.gaps.filter((other) => other !== name) };
  if (!KIND_KEY[kind]) return null;
  const { [name]: removed, ...rest } = value[KIND_KEY[kind]];
  return { [KIND_KEY[kind]]: rest };
}

// Une tuile peut-elle être retirée ? (« Une liste », « Une note », un
// emplacement vide : toujours ; une tuile Projets : projectsTileRemovable)
export function tileRemovable(home, name) {
  const kind = baseTile(name);
  if (kind === 'projects') return projectsTileRemovable(home, name);
  return ['list', 'note', 'gap'].includes(kind) && normalizeHome(home).order.includes(name);
}
