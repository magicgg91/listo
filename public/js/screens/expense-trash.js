// Onglet « Dépenses » de la Corbeille (Réglages › Corbeille,
// #/reglages/corbeille/depenses ; la page et ses onglets : trash-page.js).
//
// Mes groupes de dépenses supprimés depuis moins de 30 jours (le serveur
// n'envoie que les miens : jamais ceux des autres, pas même à l'Admin), le
// plus récent en haut. Même contenu que les autres onglets (morceaux
// communs : trash-parts.js) : nombre et « Vider la corbeille » en haut
// (confirmation avec le nombre) ; chaque ligne : nom, « Supprimer
// définitivement » (confirmation) et « Restaurer », puis « 4 personnes ·
// 3 dépenses » et « Supprimé le 21 nov. · encore 28 jours ». Tout passe par
// la copie locale et la file d'attente : hors ligne compris.

import { replace } from '../dom.js';
import { app, onDataChange } from '../app.js';
import { toast, confirmDialog, drawWhenIdle } from '../ui.js';
import { trashDaysLeft } from '../notes.js';
import { trashedExpenseGroups } from '../expense-store.js';
import * as expenseActions from '../expense-actions.js';
import { t } from '../i18n.js';
import { trashPanel, trashRow, trashGroup, deletedText, trashEmpty, purgeQuestion, emptyQuestion } from './trash-parts.js';
import { groupCounts } from './expense-parts.js';

// Mes groupes de la corbeille, le plus récemment supprimé d'abord
const trashed = () => trashedExpenseGroups(app.data).sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt)));

// Contenu de l'onglet : renvoie { panel, count } (comme note-trash.js)
export function expenseTrash(onLeave, onCount = () => {}) {
  async function emptyTrash() {
    const ids = trashed().map((g) => g.id);
    if (!ids.length) return;
    if (await confirmDialog(emptyQuestion(t('depenses.corbeille.vider.texte', { count: ids.length })))) expenseActions.purgeExpenseGroups(ids);
  }
  async function purgeOne(group) {
    if (await confirmDialog(purgeQuestion(group.name, t('depenses.corbeille.definitif.texte')))) expenseActions.purgeExpenseGroups([group.id]);
  }
  async function restore(group) {
    await expenseActions.restoreExpenseGroup(group.id);
    toast(t('depenses.corbeille.restaure', { name: group.name }));
  }

  const row = (group) => trashRow({
    name: group.name,
    meta: [groupCounts(group), deletedText(group.deletedAt, trashDaysLeft(group.deletedAt))],
    restoreLabel: t('depenses.corbeille.restaurer.label', { name: group.name }),
    onPurge: () => purgeOne(group),
    onRestore: () => restore(group),
  });

  const view = trashPanel({ intro: t('depenses.corbeille.intro'), onEmpty: () => emptyTrash() });
  const draw = () => {
    const list = app.data.loaded ? trashed() : [];
    view.tools.hidden = list.length === 0;
    view.count.textContent = t('depenses.corbeille.nombre', { count: list.length });
    if (!list.length) replace(view.content, trashEmpty('trash', t('depenses.corbeille.vide.titre'), t('depenses.corbeille.vide.texte')));
    else replace(view.content, trashGroup(list.map(row)));
    onCount();
  };
  const idle = drawWhenIdle(view.panel, draw);
  onLeave(onDataChange(idle.request));
  onLeave(idle.stop);
  draw();
  return { panel: view.panel, count: () => (app.data.loaded ? trashed().length : null) };
}
