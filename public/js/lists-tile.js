// Tuile « Listes » de l'Accueil à la carte (décision du propriétaire du
// 1er décembre 2026, docs/cadrage-accueil-perso.md ; Réglages › Accueil,
// feuille « Tuile Listes ») :
// - « Par type » (au départ, la tuile d'avant) : une ligne par type
//   (Courses, Tâches, Envies) ;
// - « Des listes choisies » : quatre au plus, dans l'ordre de l'écran
//   Listes (le tri choisi sur l'appareil), chacune avec son icône et le
//   nombre de choses qui restent (le « X » du compteur « X/Y » de l'écran
//   Listes, store.js, listProgress).
// Une liste choisie que la personne ne voit plus (quittée, supprimée, dans
// la corbeille, listes non utilisées) disparaît de la tuile sans rien dire ;
// s'il n'en reste aucune, la tuile repasse à « Par type ». Le choix gardé ne
// change pas (une liste qui revient, restaurée par exemple, revient).
//
// Fonctions « pures » : ni écran, ni réseau, ni texte ; testées
// automatiquement (test/accueil-perso.test.js). Rien ici ne donne un droit :
// le serveur n'envoie que les listes dont la personne est membre, et
// vérifie chaque liste choisie (server/lists.js, « account.home »).

import { normalizeHome, LISTS_TILE_MAX } from './home-tiles.js';
import { computeSummaries, DEFAULT_LIST_SORT } from './store.js';

// Ce que montre vraiment la tuile : { mode: 'types', lists: [] } ou
// { mode: 'chosen', lists } (les listes choisies que je vois, avec
// remaining et total, dans l'ordre de l'écran Listes)
export function listsTileShown(home, state, { sort = DEFAULT_LIST_SORT } = {}) {
  const choice = normalizeHome(home).listsTile;
  if (choice.mode !== 'chosen') return { mode: 'types', lists: [] };
  const wanted = new Set(choice.listIds);
  const lists = computeSummaries(state, { sort }).filter((list) => wanted.has(list.id)).slice(0, LISTS_TILE_MAX);
  return lists.length ? { mode: 'chosen', lists } : { mode: 'types', lists: [] };
}

// Listes cochées dans la feuille « Tuile Listes » : celles du choix gardé
// que je vois encore (une liste disparue n'est jamais renvoyée au serveur,
// qui la refuserait)
export function chosenListIds(home, state) {
  return normalizeHome(home).listsTile.listIds.filter((listId) => state.lists.has(listId));
}

// Coche ou décoche une liste dans la feuille : la nouvelle liste des
// identifiants, dans l'ordre de l'écran Listes (ordered : tous mes
// identifiants dans cet ordre) ; jamais plus de LISTS_TILE_MAX (la
// cinquième n'est pas cochée : null)
export function toggleChosenList(chosen, listId, ordered) {
  const next = chosen.includes(listId) ? chosen.filter((other) => other !== listId) : [...chosen, listId];
  if (next.length > LISTS_TILE_MAX) return null;
  return ordered.filter((other) => next.includes(other));
}
