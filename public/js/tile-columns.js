// Contenu des tuiles larges de l'Accueil de l'ordinateur sur 2 ou 3
// colonnes (décisions du propriétaire du 11 décembre 2026, maquettes
// design/accueil-perso/colonnes/). Règles pures, sans écran : home.js les
// lit pour chaque tuile, agenda-tile.js et kind-tiles.js pour le nombre de
// lignes.
//
// - Une tuile de 2 colonnes range ses lignes sur 2 colonnes, une tuile de
//   3 colonnes sur 3 (contentColumns) ; le téléphone et les tuiles d'une
//   colonne ne changent pas (1 : l'une sous l'autre, comme avant).
// - Ordre de lecture colonne par colonne : la première colonne de haut en
//   bas, puis la suivante (columnsLayout, posé en CSS par
//   .tile__rows--cols, kit 16.79).
// - On remplit : le nombre choisi est arrondi pour finir la dernière
//   rangée (filledCount : 5 en 2 colonnes = 6).
// - « N autres » (Une liste) et « Tous les projets » (Mes projets)
//   prennent la dernière case, jamais une grande ligne sur toute la
//   largeur (countBeforeMore, linesWithMore).
// - Jamais de colonne vide : avec peu de lignes, les colonnes remplies se
//   partagent la largeur (4 lignes en 3 colonnes = 2 colonnes de 2).
// - « Une note » ne change pas.

// Nombre de colonnes de contenu d'une tuile : sa largeur sur l'ordinateur
// (1, 2 ou 3), toujours 1 sur le téléphone
export function contentColumns(span, desktop) {
  if (!desktop) return 1;
  return Number.isInteger(span) && span >= 2 ? Math.min(span, 3) : 1;
}

// Le nombre choisi arrondi pour finir la dernière rangée (sur 1 colonne :
// le nombre choisi, comme avant)
export function filledCount(count, columns = 1) {
  if (!(columns >= 2) || !(count > 0)) return count;
  return Math.ceil(count / columns) * columns;
}

// Une liste avec « N autres » : combien d'éléments montrer avant « N
// autres ». Sur 1 colonne, comme avant : le nombre choisi (et « N autres »
// en dessous s'il en reste). Sur 2 ou 3 colonnes : au moins le nombre
// choisi, puis « N autres » dans la dernière case, les cases remplies
// (3 en 2 colonnes : 3 et « N autres » ; 5 en 3 colonnes : 5 et « N
// autres » ; 8 en 2 colonnes : 9 et « N autres ») ; tout ce qui reste
// tient dans les cases : tout est montré, sans « N autres ».
export function countBeforeMore(count, columns, available) {
  if (!(columns >= 2)) return Math.min(count, available);
  const cells = filledCount(count + 1, columns);
  return available <= cells ? available : cells - 1;
}

// « Mes projets » : le nombre de lignes, « Tous les projets » compris
// (trois au départ : trois projets, ou deux et « Tous les projets ») ;
// sur 2 ou 3 colonnes, arrondi pour finir la dernière rangée (4 en 2
// colonnes, 3 en 3)
export function linesWithMore(lines, columns) {
  return filledCount(lines, columns);
}

// Lignes par colonne prévues par le kit (.tile__rows--r1 à --r8, 16.79) ;
// au-delà (jamais avec les réglages d'aujourd'hui : 5 au plus), l'une sous
// l'autre comme avant
export const MAX_COLUMN_ROWS = 8;

// Disposition de n lignes sur une tuile de C colonnes : { rows, cols },
// les lignes de chaque colonne et les colonnes remplies (jamais une
// colonne vide) ; null : l'une sous l'autre (1 colonne, rien à ranger, ou
// plus de MAX_COLUMN_ROWS lignes par colonne)
export function columnsLayout(n, columns) {
  if (!(columns >= 2) || !(n >= 2)) return null;
  const rows = Math.ceil(n / columns);
  if (rows > MAX_COLUMN_ROWS) return null;
  return { rows, cols: Math.ceil(n / rows) };
}
