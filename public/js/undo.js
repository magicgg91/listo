// Annulation (Ctrl+Z, ordinateur) : les dernières actions faites sur cet
// appareil, liste par liste (20 au plus par liste), oubliées au
// rechargement de la page. Décision du 10 novembre 2026 :
// - ANNULABLE : supprimer un article ; le cocher ou le décocher ; le
//   modifier (nom, quantité, note, rayon, magasin, priorité, échéance, prix,
//   lien, code-barres) ;
// - NON ANNULABLE : un ajout, une photo (envoyée en ligne seulement), une
//   réservation ou une participation (en ligne, elles ont « Quitter »), les
//   actions sur toute la liste (« Tout remettre à acheter », « Retirer du
//   panier », supprimer la liste : déjà confirmées ; la corbeille garde la
//   liste), les réglages de la liste et le partage.
// L'action inverse passe par les mêmes opérations que l'action d'origine
// (copie locale tout de suite, puis file d'attente : marche hors ligne, sans
// rien changer au serveur, qui revérifie les droits). Si quelqu'un a changé
// l'article entre-temps (temps réel), rien n'est écrasé : « Modifié
// entre-temps : rien n'est annulé ».

import { t } from './i18n.js';

export const UNDO_MAX = 20;
// Messages lus au moment de l'annonce (dans la langue choisie)
export const changedMeanwhile = () => t('annulation.modifieEntreTemps');
export const nothingToUndo = () => t('annulation.rien');

const stacks = new Map(); // id de la liste -> actions, de la plus ancienne à la plus récente

// Note une action ; entry : { kind: 'delete' | 'check' | 'update', itemId, name, … }
// Sous-tâches (décisions du 7 décembre 2026) : check.children, les
// sous-tâches cochées avec leur principale ; update.recheck, les sous-tâches
// à recocher quand la principale qui se répète reprend sa date (sa dernière
// sous-tâche cochée l'avait fait passer à la fois suivante) ; delete.settled,
// la même chose quand c'est la suppression de la dernière sous-tâche à faire
// ({ itemId, before, after, recheck }).
export function recordUndo(listId, entry) {
  const stack = stacks.get(listId) ?? [];
  stack.push(entry);
  while (stack.length > UNDO_MAX) stack.shift();
  stacks.set(listId, stack);
}

// Oublie une action (déjà annulée par le bouton « Annuler » du message)
export function forgetUndo(listId, predicate) {
  const stack = stacks.get(listId);
  if (!stack) return;
  const index = stack.findLastIndex(predicate);
  if (index >= 0) stack.splice(index, 1);
}

export const undoCount = (listId) => stacks.get(listId)?.length ?? 0;
export function clearUndo() {
  stacks.clear();
}

// Annule la dernière action de la liste. items : Map des articles de la
// copie locale ; act : { restore(itemId), check(item, checked), update(item,
// changes) } (les mêmes fonctions que les actions d'origine).
// Renvoie le message à annoncer.
export async function undoLast(listId, items, act) {
  const stack = stacks.get(listId);
  const entry = stack?.pop();
  if (!entry) return nothingToUndo();
  const current = items.get(entry.itemId);
  if (entry.kind === 'delete') {
    // Revenu entre-temps (« Annuler » ailleurs, autre appareil) : rien à faire
    if (current) return changedMeanwhile();
    await act.restore(entry.itemId);
    if (entry.settled) await undoRepeatSettle(entry.settled, items, act);
    return t('annulation.supprime', { name: entry.name });
  }
  if (!current) return changedMeanwhile(); // supprimé entre-temps
  if (entry.kind === 'check') {
    if (Boolean(current.checked) !== entry.checked) return changedMeanwhile();
    // Principale cochée à la main : seules les sous-tâches cochées avec elle
    // sont décochées (la principale se décoche avec la première, subtasks.js) ;
    // sinon le geste inverse. Une sous-tâche décochée qui est recochée
    // recoche sa principale toute seule si c'était la dernière.
    const children = entry.checked ? (entry.children ?? []).map((id) => items.get(id)).filter((child) => child?.checked) : [];
    for (const child of children) await act.check(child, false);
    if (!children.length) await act.check(current, !entry.checked);
    return entry.checked ? t('annulation.decoche', { name: current.name }) : t('annulation.coche', { name: current.name });
  }
  if (entry.kind === 'update') {
    if (!(await undoRepeatSettle(entry, items, act))) return changedMeanwhile();
    return t('annulation.modification', { name: entry.before.name ?? current.name });
  }
  return nothingToUndo();
}

// Remet les valeurs d'avant (before) d'un article si chaque champ modifié a
// encore la valeur que j'ai mise (after), puis recoche les sous-tâches
// recheck (encore décochées). Renvoie faux si l'article a changé entre-temps.
// act : comme pour undoLast. Sert aussi au bouton « Annuler » des messages.
export async function undoRepeatSettle({ itemId, before, after, recheck = [] }, items, act) {
  const current = items.get(itemId);
  if (!current || !Object.entries(after).every(([key, value]) => sameValue(current[key], value))) return false;
  await act.update(current, before);
  for (const id of recheck) {
    const child = items.get(id);
    if (child && !child.checked) await act.check(child, true);
  }
  return true;
}

// Valeurs « vides » équivalentes (champ effacé : null, '' ou absent)
const sameValue = (a, b) => (a ?? null) === (b ?? null) || ((a ?? '') === '' && (b ?? '') === '');

// Valeurs d'avant une modification, pour les seuls champs changés
export function beforeOf(item, changes) {
  const before = {};
  for (const key of Object.keys(changes)) before[key] = item[key] ?? (key === 'priority' ? 'normal' : null);
  return before;
}
