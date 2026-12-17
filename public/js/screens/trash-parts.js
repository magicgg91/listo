// Morceaux communs aux deux onglets de la Corbeille des Réglages (une seule
// page depuis le 24 novembre 2026, trash-page.js) : « Listes » (trash.js)
// et « Notes » (note-trash.js). Les deux onglets sont faits pareil, en
// compact :
// - une phrase courte (.page-intro) ;
// - une ligne d'outils (.page-tools) : le nombre à gauche (« 4 listes »,
//   « 2 notes »), « Vider la corbeille » à droite ;
// - une carte .group de lignes .trash-row (titre et actions sur la même
//   ligne, puis les lignes d'information en petit gris).
// Sur ordinateur (décision du propriétaire du 6 décembre 2026, variante A
// « Tableau ») : la même carte devient un tableau, une ligne par élément,
// colonnes Nom, Détails, Suppression puis les boutons, avec une ligne de
// titres en tête (trashGroup) ; seul le CSS change (.app--pc .trash-row).
// La page (trash-page.js) pose au-dessus la barre du haut des Réglages et
// les onglets.
// Textes posés avec textContent (h()) ; aucun curseur mis tout seul.

import { h, icon } from '../dom.js';
import { t, formatDate } from '../i18n.js';
import { onPc } from '../ui.js';

// Contenu d'un onglet : renvoie ses morceaux pour que chaque corbeille les
// remplisse. panel : le bloc posé dans la page (caché quand l'onglet ne
// l'est pas). banner (facultatif) : bandeau sous la phrase (hors ligne,
// listes). onEmpty : « Vider la corbeille » (confirmation faite par
// l'appelant).
export function trashPanel({ intro, banner = null, onEmpty }) {
  const count = h('span', { class: 'page-tools__count' });
  const emptyButton = h('button', { class: 'cart__action cart__action--danger', type: 'button', 'data-trash-action': 'empty', onClick: onEmpty },
    icon('trash', 'icon--sm'), t('corbeille.vider'));
  const tools = h('div', { class: 'page-tools', hidden: true }, count, emptyButton);
  const content = h('div', {});
  const panel = h('div', {}, h('p', { class: 'page-intro' }, intro), banner, tools, content);
  return { panel, tools, count, content };
}

// Une ligne de la corbeille. Ligne 1 : le titre (gras, passe à la ligne)
// et, à droite, « Supprimer définitivement » (poubelle rouge, 44 px) puis
// « Restaurer » ; dessous, sur toute la largeur, les lignes d'information
// (meta : textes, les vides sont ignorés). Les deux boutons portent le nom
// dans leur nom lu (restoreLabel : « Restaurer la liste « Courses » »).
// La ligne « Supprimée le … » est passée par deletedLine() : sur ordinateur,
// elle va dans la colonne « Suppression », les autres dans « Détails ».
export function trashRow({ name, meta, restoreLabel, onPurge, onRestore }) {
  return h('div', { class: 'trash-row' },
    h('span', { class: 'trash-row__title' }, name),
    h('span', { class: 'trash-row__actions' },
      h('button', { class: 'icon-btn trash-row__purge', type: 'button', 'data-trash-action': 'purge', 'aria-label': t('corbeille.definitif.label', { name }), onClick: onPurge }, icon('trash')),
      h('button', { class: 'btn btn--sm btn--secondary', type: 'button', 'data-trash-action': 'restore', 'aria-label': restoreLabel, onClick: onRestore }, t('corbeille.restaurer'))),
    metaLines(meta));
}

// Lignes d'information d'une ligne : un texte, ou { text, deleted: true }
// pour la ligne de suppression. Les vides sont ignorés. Téléphone : une
// ligne chacune, dans l'ordre donné. Ordinateur : deux cases du tableau,
// « Détails » (les autres lignes, jointes par « · ») puis « Suppression »
// (classe trash-row__meta--deleted). L'écran est redessiné quand on passe
// de l'un à l'autre (app.js).
export function metaLines(meta) {
  const lines = meta.filter(Boolean);
  if (!onPc()) {
    return lines.map((line) => (typeof line === 'string'
      ? h('span', { class: 'trash-row__meta' }, line)
      : h('span', { class: 'trash-row__meta trash-row__meta--deleted' }, line.text)));
  }
  const details = lines.filter((line) => typeof line === 'string').join(' · ');
  const deleted = lines.find((line) => typeof line !== 'string');
  return [
    details ? h('span', { class: 'trash-row__meta' }, details) : null,
    deleted ? h('span', { class: 'trash-row__meta trash-row__meta--deleted' }, deleted.text) : null,
  ];
}

// Marque la ligne « Supprimée le … » d'une ligne
export const deletedLine = (text) => ({ text, deleted: true });

// La carte des lignes. Ordinateur : une ligne de titres en tête (Nom,
// Détails, Suppression), cachée aux lecteurs d'écran (chaque ligne dit
// déjà tout). Téléphone : la carte seule, comme avant. dateTitle : le titre
// de la troisième colonne (« Archivage » pour Réglages › Archives).
export function trashGroup(rows, dateTitle = t('corbeille.colonne.suppression')) {
  const head = onPc()
    ? h('div', { class: 'trash-row trash-row--head', 'aria-hidden': 'true' },
      h('span', { class: 'trash-row__title' }, t('corbeille.colonne.nom')),
      h('span', { class: 'trash-row__meta' }, t('corbeille.colonne.details')),
      h('span', { class: 'trash-row__meta trash-row__meta--deleted' }, dateTitle))
    : null;
  return h('div', { class: 'group' }, head, rows);
}

// « Supprimée le 21 nov. · encore 28 jours » (« Deleted Nov 21 · 28 days
// left ») : même date courte et même pluriel pour les listes et les notes
export const deletedText = (deletedAt, daysLeft) =>
  deletedLine(t('corbeille.ligne', { date: formatDate(new Date(deletedAt), { day: 'numeric', month: 'short' }), count: daysLeft }));

// Corbeille vide (ou indisponible) : le bloc .empty du kit
export function trashEmpty(iconName, title, text) {
  return h('div', { class: 'empty' },
    h('div', { class: 'empty__icon' }, icon(iconName, 'icon--lg')),
    h('h2', { class: 'empty__title' }, title),
    h('p', { class: 'empty__text' }, text));
}

// Demande de confirmation commune (« Supprimer définitivement « X » ? »,
// bouton rouge, focus de départ sur « Annuler »)
export const purgeQuestion = (name, text) => ({
  title: t('corbeille.definitif.question', { name }),
  text,
  confirmLabel: t('corbeille.definitif'),
  focusCancel: true,
});
export const emptyQuestion = (text) => ({
  title: t('corbeille.vider.question'),
  text,
  confirmLabel: t('corbeille.vider.confirmer'),
  focusCancel: true,
});
