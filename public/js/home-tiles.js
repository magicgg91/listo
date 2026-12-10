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
export const HOME_TILES = ['deadlines', 'lists', 'notes', 'gifts', 'account', 'projects'];
// Les tuiles « Projets » en plus (10 décembre 2026) : leurs noms, dans
// l'ordre où elles sont prises ; six tuiles Projets au plus en tout
export const EXTRA_PROJECTS_TILES = ['projects2', 'projects3', 'projects4', 'projects5', 'projects6'];
export const PROJECTS_TILES_MAX = 1 + EXTRA_PROJECTS_TILES.length;
// Tous les noms de tuile possibles
export const ALL_TILES = [...HOME_TILES, ...EXTRA_PROJECTS_TILES];
// La tuile « de base » d'une tuile : « projects » pour une tuile Projets en
// plus (même icône, même fonction, mêmes choix), sinon elle-même
export const baseTile = (name) => (EXTRA_PROJECTS_TILES.includes(name) ? 'projects' : name);
// L'ordre de départ d'avant le 1er décembre 2026
export const FORMER_HOME_ORDER = ['deadlines', 'lists', 'gifts', 'notes', 'account', 'projects'];
// La tuile toujours affichée quand la barre de menu n'est pas sur
// l'Accueil (accountLocked)
export const ALWAYS_SHOWN = 'account';
// Tuiles en « Pleine largeur » au départ (« Agenda » : ses trois nombres
// côte à côte et les rendez-vous du jour ; « À offrir », « Projets » : leurs
// lignes ont deux étages). Depuis le 1er décembre 2026, chacun choisit la
// largeur de chaque tuile (widths) ; celles-ci sont les valeurs de départ.
export const WIDE_TILES = ['deadlines', 'gifts', 'projects'];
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
// « Projets », « Pleine largeur »)
const defaultWidth = (name) => (WIDE_TILES.includes(baseTile(name)) ? 'full' : 'half');
export const defaultAgendaTile = () => ({ appointments: true, tasks: true, counts: true, below: 'today', next: 3 });
export const defaultListsTile = () => ({ mode: 'types', listIds: [] });
export const defaultNotesTile = () => ({ count: 3 });
export const defaultGiftsTile = () => ({ count: 3 });

// Réglage de départ (aucun choix fait)
export function defaultHome() {
  return {
    enabled: true, start: DEFAULT_START, order: [...HOME_TILES], hidden: [], projectsTile: defaultProjectsTile(), projectsTiles: {},
    widths: defaultWidths(), agendaTile: defaultAgendaTile(), listsTile: defaultListsTile(), notesTile: defaultNotesTile(), giftsTile: defaultGiftsTile(),
    tabbar: false,
  };
}

// Les parties « à la carte » du réglage (gardées ensemble dans
// users.home_options, server/home.js), et la barre de menu sur l'Accueil
// (tabbar, 3 décembre 2026 : gardée au même endroit, sans migration)
// (et les tuiles Projets en plus, projectsTiles, 10 décembre 2026 : au
// même endroit, sans migration)
export const HOME_OPTIONS = ['widths', 'agendaTile', 'listsTile', 'notesTile', 'giftsTile', 'tabbar', 'projectsTiles'];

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
export function normalizeWidths(value, names = HOME_TILES) {
  const widths = Object.fromEntries(names.map((name) => [name, defaultWidth(name)]));
  if (!isObject(value)) return widths;
  for (const name of names) if (TILE_WIDTHS.includes(value[name])) widths[name] = value[name];
  return widths;
}

// Tuiles Projets en plus, complètes et valables : seulement des noms connus
// (EXTRA_PROJECTS_TILES), chacune avec un choix connu (normalizeProjectsTile)
export function normalizeProjectsTiles(value) {
  if (!isObject(value)) return {};
  return Object.fromEntries(EXTRA_PROJECTS_TILES.filter((name) => isObject(value[name]))
    .map((name) => [name, normalizeProjectsTile(value[name])]));
}

// Tuiles présentes dans un réglage : les six de base, plus les tuiles
// Projets en plus qui existent (projectsTiles)
const presentTiles = (projectsTiles) => [...HOME_TILES, ...EXTRA_PROJECTS_TILES.filter((name) => projectsTiles[name])];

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
function optionInvalid(key, value) {
  switch (key) {
    case 'widths': {
      if (!isObject(value)) return true;
      const names = Object.keys(value);
      return names.length === 0 || !names.every((name) => isTile(name) && TILE_WIDTHS.includes(value[name]));
    }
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
export function homeChangeProblem(change, current = null) {
  const { enabled, start, order, hidden, projectsTile } = change ?? {};
  const options = HOME_OPTIONS.filter((key) => change?.[key] !== undefined);
  if (enabled === undefined && start === undefined && order === undefined && hidden === undefined && projectsTile === undefined && !options.length) return 'ops.rienAModifier';
  if (enabled !== undefined && typeof enabled !== 'boolean') return 'ops.accueilReglageInvalide';
  if (start !== undefined && !START_SCREENS.includes(start)) return 'ops.accueilPremierEcranInvalide';
  for (const names of [order, hidden]) {
    if (names === undefined) continue;
    if (!Array.isArray(names) || names.length > ALL_TILES.length || !names.every(isTile) || !unique(names)) return 'ops.accueilTuilesInvalides';
  }
  if (projectsTile !== undefined && projectsTileInvalid(projectsTile)) return 'ops.accueilTuileProjetsInvalide';
  if (change.tabbar !== undefined && optionInvalid('tabbar', change.tabbar)) return 'ops.accueilBarreInvalide';
  if (change.projectsTiles !== undefined && optionInvalid('projectsTiles', change.projectsTiles)) return 'ops.accueilTuileProjetsInvalide';
  if (options.some((key) => optionInvalid(key, change[key]))) return 'ops.accueilTuileInvalide';
  // Tuiles Projets : jamais deux fois le même choix (lu sur le résultat,
  // seulement quand l'une d'elles change)
  if ((projectsTile !== undefined || change.projectsTiles !== undefined) && projectsTilesDuplicate(applyHomeChange(current, change))) return 'ops.accueilTuileProjetsEnDouble';
  // « Compte » masquée : seulement avec la barre de menu sur l'Accueil
  // (celle du réglage obtenu)
  if (hidden?.includes(ALWAYS_SHOWN) && !applyHomeChange(current, change).tabbar) return 'ops.accueilCompteToujours';
  return null;
}

// Réglage complet et valable, à partir de ce qui est gardé (base, copie du
// téléphone) ou reçu, même incomplet ou ancien : valeurs de départ pour ce
// qui manque ; tuiles inconnues et doublons écartés ; tuiles connues
// absentes de l'ordre ajoutées à la fin, dans l'ordre de départ ; « Compte »
// jamais masqué sans la barre de menu sur l'Accueil ; contenu de la tuile
// « Projets » inconnu : « Mes cartes » ; barre abîmée : pas de barre.
export function normalizeHome(value) {
  const home = defaultHome();
  if (!value || typeof value !== 'object') return home;
  if (typeof value.enabled === 'boolean') home.enabled = value.enabled;
  if (START_SCREENS.includes(value.start)) home.start = value.start;
  home.projectsTiles = normalizeProjectsTiles(value.projectsTiles);
  // (une tuile Projets en plus qui n'existe plus : ni ordre, ni masquée, ni
  // largeur ; une tuile présente absente de l'ordre : à la fin)
  const present = presentTiles(home.projectsTiles);
  const order = Array.isArray(value.order) ? value.order.filter((name, i, all) => present.includes(name) && all.indexOf(name) === i) : [];
  home.order = [...order, ...present.filter((name) => !order.includes(name))];
  home.tabbar = value.tabbar === true;
  const hidden = Array.isArray(value.hidden) ? value.hidden : [];
  home.hidden = present.filter((name) => (name !== ALWAYS_SHOWN || home.tabbar) && hidden.includes(name));
  home.projectsTile = normalizeProjectsTile(value.projectsTile);
  home.widths = normalizeWidths(value.widths, present);
  home.agendaTile = normalizeAgendaTile(value.agendaTile);
  home.listsTile = normalizeListsTile(value.listsTile);
  home.notesTile = normalizeNotesTile(value.notesTile);
  home.giftsTile = normalizeGiftsTile(value.giftsTile);
  return home;
}

// Applique une modification valable à un réglage (renvoie un nouveau
// réglage). Les largeurs s'ajoutent à celles déjà choisies (une tuile à la
// fois) ; une tuile « à la carte » est remplacée entière.
// Barre de menu sur l'Accueil (décision du 3 décembre 2026) : l'activer
// masque « Compte » d'office ; la désactiver la ramène (normalizeHome), à
// sa place. Les tuiles masquées demandées dans la même modification
// passent d'abord, puis l'effet de la barre. Le serveur et la copie locale
// appliquent cette même fonction : même résultat partout, hors ligne compris.
export function applyHomeChange(home, change) {
  const current = normalizeHome(home);
  const tabbar = change.tabbar ?? current.tabbar;
  const hidden = change.hidden ?? current.hidden;
  return normalizeHome({
    enabled: change.enabled ?? current.enabled,
    start: change.start ?? current.start,
    order: change.order ?? current.order,
    hidden: tabbar && !current.tabbar && !hidden.includes(ALWAYS_SHOWN) ? [...hidden, ALWAYS_SHOWN] : hidden,
    tabbar,
    projectsTile: change.projectsTile ?? current.projectsTile,
    projectsTiles: change.projectsTiles ?? current.projectsTiles,
    widths: { ...current.widths, ...(change.widths ?? {}) },
    agendaTile: change.agendaTile ?? current.agendaTile,
    listsTile: change.listsTile ?? current.listsTile,
    notesTile: change.notesTile ?? current.notesTile,
    giftsTile: change.giftsTile ?? current.giftsTile,
  });
}

// Parties « à la carte » qui diffèrent de leur valeur de départ (ce que
// garde users.home_options ; rien de choisi : null)
export function homeOptionsToKeep(home) {
  const value = normalizeHome(home);
  const start = { ...defaultHome(), widths: normalizeWidths(null, Object.keys(value.widths)) };
  const kept = Object.fromEntries(HOME_OPTIONS
    .filter((key) => JSON.stringify(value[key]) !== JSON.stringify(start[key]))
    .map((key) => [key, value[key]]));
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

// Largeur d'une tuile : 'half' (« Moitié ») ou 'full' (« Pleine largeur »)
export const tileWidth = (home, name) => normalizeHome(home).widths[name] ?? 'half';

// Tuiles en « Pleine largeur » (pour tileLayout)
export const fullTiles = (home) => {
  const value = normalizeHome(home);
  return value.order.filter((name) => value.widths[name] === 'full');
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
// features : les fonctions montrées (features.js, screenFeatures).
export function tileQuickAdds({ features = {}, appointments = false, project = null } = {}) {
  return {
    deadlines: Boolean(features.deadlines && appointments),
    lists: Boolean(features.lists),
    notes: Boolean(features.notes),
    projects: Boolean(features.projects && project && !project.deletedAt
      && projectRights(project.role).createCards && (project.columns ?? []).length > 0),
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
export const TAB_SCREENS = ['home', 'deadlines', 'lists', 'notes', 'projects', 'settings'];
export function tabScreens(home, features) {
  const shown = firstScreen(home, features) === 'home';
  return TAB_SCREENS.filter((name) => (shown || name !== 'home') && screenAllowed(name, features));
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
// l'ordre choisi), { name, span, stretched }, span étant le nombre de
// colonnes qu'elle prend.
// - « Moitié » = une colonne, « Pleine largeur » (wideTiles, fullTiles(home))
//   = deux colonnes ;
// - jamais de trou : quand la tuile suivante ne tient pas au bout de la
//   ligne (une tuile de deux colonnes, une seule colonne libre), la tuile
//   d'avant, sur cette ligne, s'étire jusqu'au bout, et la suivante commence
//   la ligne d'après (stretched : vrai pour la tuile étirée) ;
// - la dernière ligne aussi : sa dernière tuile s'étire jusqu'au bout, même
//   une « Moitié » seule (décision du propriétaire du 1er décembre 2026 :
//   « jamais de trou ») ; la règle du téléphone (une « Moitié » suivie d'une
//   tuile large prend toute la ligne) ne vaut pas pour les lignes du milieu.
// columns : PC_COLUMNS (3) au départ ; toute autre valeur entière d'au
// moins 1 marche aussi.
export function pcTileSpans(names, wideTiles = WIDE_TILES, columns = PC_COLUMNS) {
  const count = Number.isInteger(columns) && columns > 0 ? columns : PC_COLUMNS;
  const placed = names.map((name) => ({ name, span: Math.min(wideTiles.includes(name) ? 2 : 1, count), stretched: false }));
  const stretch = (tile, extra) => {
    if (extra > 0) Object.assign(tile, { span: tile.span + extra, stretched: true });
  };
  let used = 0; // colonnes déjà prises sur cette ligne
  placed.forEach((tile, i) => {
    // Ne tient pas au bout de la ligne : la tuile d'avant s'étire
    if (used + tile.span > count) {
      stretch(placed[i - 1], count - used);
      used = 0;
    }
    used += tile.span;
    if (used === count) used = 0;
  });
  // Dernière ligne pas remplie : sa dernière tuile s'étire jusqu'au bout
  if (used > 0) stretch(placed.at(-1), count - used);
  return placed;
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
// projectIds } (pour griser ces choix dans la feuille de la tuile)
export function projectsChoicesTaken(home, name) {
  const value = normalizeHome(home);
  const others = projectsChoices(value).filter(([other]) => other !== name).map(([, choice]) => choice);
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
