// Tuiles « Une liste » et « Une note » de l'Accueil (décision du
// propriétaire du 10 décembre 2026, maquettes design/accueil-perso/appareils/,
// réglages dans home-tiles.js : listTiles, noteTiles).
// - « Une liste » : le nom de la liste, ses premiers éléments à faire (3, 5
//   ou 8 ; 5 au départ), dans l'ordre de la liste (le tri choisi sur
//   l'appareil, rayons compris), à cocher depuis l'Accueil, puis « N
//   autres » qui ouvre la liste. Seulement une liste de courses ou de
//   tâches : jamais une liste d'envies (cocher n'y a pas le même sens).
// - « Une note » : son titre et le début de son texte (sans les marques de
//   mise en forme) ; toucher la tuile ouvre la note.
// Une liste ou une note que la personne ne voit plus (quittée, supprimée,
// dans la corbeille, fonction non utilisée) : la tuile disparaît sans rien
// dire ; le choix gardé ne change pas (il revient avec elle).
//
// Fonctions « pures » : ni écran, ni réseau, ni texte ; testées
// automatiquement (test/accueil-appareils.test.js). Rien ici ne donne un
// droit : le serveur n'envoie que les listes et les notes que la personne
// voit, et vérifie chaque liste et chaque note choisie (server/lists.js,
// « account.home »).

import { kindTileChoice } from './home-tiles.js';
import { computeSummaries, computeListView, DEFAULT_LIST_SORT } from './store.js';
import { typeOf } from './list-types.js';
import { liveNotes } from './notes.js';
import { countBeforeMore } from './tile-columns.js';

// Une liste peut-elle aller sur une tuile « Une liste » ? (courses, tâches)
export const listTileAllowed = (list) => Boolean(list) && typeOf(list) !== 'wishes';

// Listes proposées pour une tuile « Une liste » (feuille de la tuile,
// « Ajouter une tuile ») : mes listes de courses et de tâches, dans l'ordre
// de l'écran Listes
export function listTileChoices(state, { sort = DEFAULT_LIST_SORT } = {}) {
  return computeSummaries(state, { sort }).filter(listTileAllowed);
}

// Ce que montre une tuile « Une liste » : null (rien : la tuile disparaît),
// ou { list, items, more, count } : list, le résumé de la liste (nom,
// icône, remaining, total) ; items, ses premiers éléments à faire (count au
// plus ; les tâches principales, comme le compteur « X/Y ») ; more, combien
// d'autres restent à faire. sort : le tri de l'écran Listes ; itemSort(listId) :
// le tri choisi pour cette liste sur l'appareil (store.js, loadItemSort) ;
// columns : colonnes de contenu de la tuile (tile-columns.js).
export function listTileShown(home, state, name, { sort = DEFAULT_LIST_SORT, itemSort = () => null, me = null, columns = 1 } = {}) {
  const choice = kindTileChoice(home, name);
  if (!choice) return null;
  const list = computeSummaries(state, { sort }).find((summary) => summary.id === choice.listId);
  if (!listTileAllowed(list)) return null;
  const view = computeListView(state, list.id, { sort: itemSort(list.id), me });
  const toDo = (view?.groups ?? []).flatMap((group) => group.items).filter((item) => !item.checked);
  // Sur une tuile de 2 ou 3 colonnes de l'ordinateur : au moins le nombre
  // choisi, les cases remplies, « N autres » dans la dernière
  // (tile-columns.js, countBeforeMore ; 1 colonne : comme avant)
  const shown = countBeforeMore(choice.count, columns, toDo.length);
  return { list, items: toDo.slice(0, shown), more: toDo.length - shown, count: choice.count };
}

// Ce que montre une tuile « Une note » : la note (hors corbeille), ou null
export function noteTileShown(home, state, name) {
  const choice = kindTileChoice(home, name);
  if (!choice) return null;
  const note = state.notes?.get?.(choice.noteId);
  return note && liveNotes([note]).length ? note : null;
}

// Notes proposées pour une tuile « Une note » : mes notes hors corbeille,
// la plus récemment modifiée d'abord
export function noteTileChoices(state) {
  return liveNotes([...(state.notes?.values?.() ?? [])])
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
