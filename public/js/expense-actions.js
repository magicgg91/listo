// Actions de l'utilisateur sur les groupes de dépenses : la couche de
// données que les écrans des dépenses utilisent.
//
// Comme pour les listes, les notes, les projets et l'Agenda : chaque action
// entre dans la file d'attente, s'applique aussitôt à la copie locale
// (expense-store.js, même effet que le serveur), puis part vers le serveur
// dès que possible. Les identifiants sont créés ici, sur le téléphone :
// tout marche hors ligne. Le serveur revérifie chaque opération.

import { uuid, post } from './api.js';
import { app, refreshData } from './app.js';
import { perform } from './actions.js';

// Nouveau groupe : nom et devise ; j'en suis la première personne. people :
// les prénoms des autres personnes, sans compte (« Personne 2 »… au départ ;
// carte « nombre de personnes », 2 janvier 2027), ajoutées dans l'ordre.
// Renvoie son identifiant.
export async function createExpenseGroup({ name, currency, people = [] }) {
  const groupId = uuid();
  await perform({ type: 'expenseGroup.create', groupId, personId: uuid(), name, ...(currency ? { currency } : {}) });
  for (const person of people) await perform({ type: 'expensePerson.add', groupId, personId: uuid(), name: person });
  return groupId;
}
// Nom, devise (propriétaire) : les champs changés seulement
export const updateExpenseGroup = (groupId, change) => perform({ type: 'expenseGroup.update', groupId, ...change });
// Mes réglages à moi : { mutedNews }, { mutedPush } (sourdines du groupe)
export const setExpenseGroupState = (groupId, change) => perform({ type: 'expenseGroup.state', groupId, ...change });
// Nouveautés : le groupe ouvert est vu (sur tous mes appareils)
export function markExpenseGroupSeen(groupId) {
  const group = app.data.expenseGroups?.get(groupId);
  if (!group || app.data.expenseMine?.[groupId]?.unread !== true) return null;
  return perform({ type: 'expenseGroup.state', groupId, seen: group.version ?? 1 });
}
// Corbeille (propriétaire)
export const deleteExpenseGroup = (groupId) => perform({ type: 'expenseGroup.delete', groupId });
export const restoreExpenseGroup = (groupId) => perform({ type: 'expenseGroup.restore', groupId });
export const purgeExpenseGroups = (groupIds) => perform({ type: 'expenseGroup.purge', groupIds });

// Personnes sans compte (propriétaire, « Peut modifier »)
export async function addExpensePerson(groupId, name) {
  const personId = uuid();
  await perform({ type: 'expensePerson.add', groupId, personId, name });
  return personId;
}
export const renameExpensePerson = (groupId, personId, name) => perform({ type: 'expensePerson.rename', groupId, personId, name });
export const removeExpensePerson = (groupId, personId) => perform({ type: 'expensePerson.remove', groupId, personId });
// « C'est… » : la personne sans compte devient ce compte du groupe
export const linkExpensePerson = (groupId, personId, userId) => perform({ type: 'expensePerson.link', groupId, personId, userId });

// Dépenses : fields { title, date, total, split, paid, shares } (voir
// expense-calc.js). Renvoie l'identifiant de la nouvelle dépense.
export async function createExpense(groupId, fields) {
  const expenseId = uuid();
  await perform({ type: 'expense.create', groupId, expenseId, fields });
  return expenseId;
}
export const updateExpense = (groupId, expenseId, fields) => perform({ type: 'expense.update', groupId, expenseId, fields });
export const deleteExpense = (groupId, expenseId) => perform({ type: 'expense.delete', groupId, expenseId });

// Remboursements (« Remboursé ») : fields { from, to, amount, date }
export async function createRepayment(groupId, fields) {
  const repaymentId = uuid();
  await perform({ type: 'repayment.create', groupId, repaymentId, fields });
  return repaymentId;
}
export const updateRepayment = (groupId, repaymentId, fields) => perform({ type: 'repayment.update', groupId, repaymentId, fields });
export const deleteRepayment = (groupId, repaymentId) => perform({ type: 'repayment.delete', groupId, repaymentId });

// Quitter un groupe qu'on m'a partagé (en ligne) : ce qui attend dans la
// file part d'abord ; le groupe disparaît ensuite de ce téléphone
export async function leaveExpenseGroup(groupId) {
  await refreshData({ quiet: true });
  await post(`/api/expense-groups/${encodeURIComponent(groupId)}/leave`);
  await refreshData({ quiet: true, full: true });
}
