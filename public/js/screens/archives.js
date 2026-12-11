// Page « Archives » (Réglages › Archives, #/reglages/archives ; décisions du
// propriétaire du 11 décembre 2026, maquettes design/archives/ E et J).
//
// Les listes archivées par leur propriétaire, celles dont je suis membre :
// elles ne sont plus dans Listes, ni dans l'Agenda, les tuiles de l'Accueil,
// les nouveautés, les notifications ou les rappels ; on les retrouve ici,
// en lecture seule. Calculée sur cet appareil (computeArchived, store.js),
// à partir de la copie locale : la page marche hors ligne et suit le temps
// réel.
//
// Même présentation que la Corbeille (trash-parts.js) : une phrase, le
// nombre, puis une carte de lignes .trash-row. Chaque ligne : l'icône et le
// nom de la liste (toute la ligne ouvre la liste, kit 16.80), puis
// « Tâches · 2 éléments » (et le nom du propriétaire si ce n'est pas moi)
// et « Archivée le 23 nov. par vous ». À droite, « Désarchiver » pour le
// propriétaire (sans confirmation : rien n'est perdu), un chevron pour les
// autres.
//
// Textes posés avec textContent (h()) ; aucun curseur mis tout seul.

import { h, icon, replace } from '../dom.js';
import { app, onDataChange } from '../app.js';
import { navigate, goParent } from '../router.js';
import { computeArchived } from '../store.js';
import { TYPE_LABELS } from '../list-types.js';
import { listIcon } from '../list-icons.js';
import { countItems } from '../words.js';
import { t, formatDate } from '../i18n.js';
import { topbar } from './settings.js';
import { trashGroup, trashEmpty, metaLines, deletedLine } from './trash-parts.js';
import { unarchiveList } from './list-actions.js';

// Propriétaire d'une liste (son prénom), tiré de ses membres
const ownerName = (list) => list.members?.find((m) => m.isOwner)?.displayName ?? null;

// « Archivée le 23 nov. par vous » / « … par Léa » / « Archivée le 23 nov. »
function archivedText(list) {
  const date = formatDate(new Date(list.archivedAt), { day: 'numeric', month: 'short' });
  if (list.archivedByMe) return t('archives.ligne.moi', { date });
  return list.archivedBy ? t('archives.ligne.par', { date, name: list.archivedBy }) : t('archives.ligne', { date });
}

function row(list) {
  const details = t('corbeille.liste', { type: TYPE_LABELS[list.type] ?? '', items: countItems(list.itemCount, { type: list.type }) });
  return h('div', { class: 'trash-row archive-row' },
    h('span', { class: 'trash-row__title' },
      h('button', { class: 'archive-row__open', type: 'button', onClick: () => navigate('list', { id: list.id }) },
        icon(listIcon(list), 'icon--sm'), list.name)),
    h('span', { class: 'trash-row__actions' },
      list.isOwner
        ? h('button', { class: 'btn btn--sm btn--secondary', type: 'button', 'aria-label': t('archives.desarchiver.label', { name: list.name }), onClick: () => unarchiveList(list) }, t('menu.desarchiver'))
        : icon('chev-r')),
    metaLines([list.isOwner ? details : `${details} · ${ownerName(list) ?? ''}`.replace(/ · $/, ''), deletedLine(archivedText(list))]));
}

export function renderArchives(onLeave) {
  const count = h('span', { class: 'page-tools__count' });
  const tools = h('div', { class: 'page-tools', hidden: true }, count);
  const content = h('div', {});
  const paint = () => {
    const lists = computeArchived(app.data);
    tools.hidden = lists.length === 0;
    count.textContent = t('corbeille.nombre', { count: lists.length });
    replace(content, lists.length
      ? trashGroup(lists.map(row), t('archives.colonne'))
      : trashEmpty('archive', t('archives.vide.titre'), t('archives.vide.texte')));
  };
  onLeave(onDataChange(paint));
  paint();
  const body = h('div', { class: 'body body--flush' }, h('p', { class: 'page-intro' }, t('archives.intro')), tools, content);
  return h('div', { class: 'screen' }, topbar(t('archives.titre'), goParent), body);
}
