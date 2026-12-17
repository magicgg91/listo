// Tuile « Projets » de l'Accueil, au choix de chacun (décision du
// propriétaire du 25 novembre 2026 ; Réglages › Accueil, ligne « Projets ») :
// - « Mes cartes » (au départ) : mes cartes les plus urgentes, tous projets
//   confondus (trois) ;
// - « Mes projets » : une ligne par projet, la plus récente activité
//   d'abord ; trois lignes au plus (trois projets, ou deux et « Tous les
//   projets » quand il y en a plus de trois) ;
// - « Un projet » : les colonnes d'un projet choisi (pastilles, deux lignes
//   au plus) et mes deux cartes les plus urgentes de ce projet.
// Les trois gardent à peu près la même hauteur.
//
// Fonctions « pures » : ni écran, ni réseau, ni texte (seulement des
// nombres et des listes) ; calculées depuis la copie locale (hors ligne
// compris) ; testées automatiquement (test/projects-tile.test.js). Le choix
// gardé est dans le réglage « Accueil » (home-tiles.js, projectsTile).
// Rien ici ne donne un droit : le serveur ne m'envoie que les projets que
// je vois.

import { projectsTileNames, projectsTileChoice } from './home-tiles.js';
import { liveProjects, sortedProjects, cardCount, myCards, myCardCounts, urgentCards, projectUnread } from './project-view.js';

// Lignes au plus dans les tuiles « Mes cartes » et « Mes projets »
export const TILE_ROWS = 3;
// En « Moitié » (Accueil à la carte, 1er décembre 2026) : deux lignes
// courtes (« Mes cartes » : le titre et l'échéance ; « Mes projets » : le
// nom et le nombre de cartes ; « Un projet » : deux cartes, comme avant)
export const HALF_TILE_ROWS = 2;
// Cartes de la tuile « Un projet » (sous ses colonnes)
export const PROJECT_TILE_CARDS = 2;
// Lignes de pastilles des colonnes, au plus, dans la tuile « Un projet »
export const CHIP_LINES = 2;

// Ce que montrent vraiment les tuiles Projets (une ou plusieurs, décision
// du propriétaire du 10 décembre 2026) : Map nom → { mode, project } ou
// null (tuile pas montrée). « Un projet » dont le projet n'est plus parmi
// ceux que je vois (quitté, supprimé, dans la corbeille) : « Mes cartes »,
// sans rien dire, si aucune autre tuile ne montre déjà « Mes cartes » ;
// sinon la tuile n'est pas montrée (jamais deux fois la même chose). Le
// choix gardé ne change pas (il revient si le projet revient, restauré par
// exemple).
export function projectsTilesShown(home, state) {
  const names = projectsTileNames(home);
  const choices = names.map((name) => [name, projectsTileChoice(home, name)]);
  let cardsShown = choices.some(([, choice]) => choice.mode === 'cards');
  let live = null; // (lus seulement pour une tuile « Un projet »)
  const shown = new Map();
  for (const [name, choice] of choices) {
    if (choice.mode !== 'project') {
      shown.set(name, { mode: choice.mode, project: null });
      continue;
    }
    live ??= liveProjects(state);
    const project = live.find((candidate) => candidate.id === choice.projectId);
    if (project) shown.set(name, { mode: 'project', project });
    else if (!cardsShown) {
      cardsShown = true;
      shown.set(name, { mode: 'cards', project: null });
    } else shown.set(name, null);
  }
  return shown;
}

// Ce que montre une tuile Projets (« projects » au départ) : { mode,
// project }, ou null quand elle n'est pas montrée (projectsTilesShown)
export function projectsTileShown(home, state, name = 'projects') {
  return projectsTilesShown(home, state).get(name) ?? null;
}

// « Mes projets » : { rows, more }. rows : un objet par projet montré
// { project, cards (cartes présentes), mine (pour moi), late (les miennes
// en retard, seulement avec l'option « Échéances » du projet), readOnly
// (« Lecture seule »), unread (point des nouveautés) } ; more : il y a plus
// de trois projets (la troisième ligne est alors « Tous les projets »).
// max : lignes au plus (TILE_ROWS ; HALF_TILE_ROWS en « Moitié »).
export function projectRows(state, meId, today, now, compare, max = TILE_ROWS) {
  const projects = sortedProjects(state, compare);
  const more = projects.length > max;
  const rows = projects.slice(0, more ? max - 1 : max).map((project) => {
    const mine = myCardCounts(state, meId, project.id, today, now);
    return {
      project,
      cards: cardCount(state, project.id),
      mine: mine.count,
      late: mine.late,
      readOnly: project.role === 'reader',
      unread: projectUnread(state, project.id),
    };
  });
  return { rows, more };
}

// « Un projet » : mes cartes de ce projet (le nombre de la pastille du
// titre) et les deux plus urgentes (même ordre que « Mes cartes ») ; max :
// plus de deux sur une tuile de 2 ou 3 colonnes de l'ordinateur
// (tile-columns.js, filledCount)
export function projectTileCards(state, meId, projectId, today, now, max = PROJECT_TILE_CARDS) {
  return {
    count: myCards(state, meId, projectId).length,
    urgent: urgentCards(state, meId, today, now, max, projectId),
  };
}

// Pastilles des colonnes sur deux lignes au plus : combien en montrer.
// total : nombre de colonnes ; linesFor(shown, more) : nombre de lignes
// occupées quand les « shown » premières pastilles sont montrées, suivies
// (more) de la pastille « +N » des autres (mesuré à l'écran). Tout tient :
// toutes ; sinon, le plus possible avec « +N » à la fin (une au moins).
export function chipsShown(total, linesFor, maxLines = CHIP_LINES) {
  if (total <= 0 || linesFor(total, false) <= maxLines) return Math.max(total, 0);
  let shown = total - 1;
  while (shown > 1 && linesFor(shown, true) > maxLines) shown -= 1;
  return shown;
}
