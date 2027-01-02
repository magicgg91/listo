// Dépenses à partager : l'état du téléphone (groupes de dépenses), rempli
// par la synchronisation et changé sur-le-champ par les opérations en file
// d'attente (même effet que server/expenses.js : le serveur reste juge, la
// prochaine synchronisation remet tout d'aplomb).
//
// Un groupe est décrit comme le serveur l'envoie (describe) : nom, devise,
// personnes, comptes avec leur rôle, dépenses, remboursements.

import { expenseRights, cleanGroupName, cleanPersonName, isCurrency, nameTaken, PEOPLE_MAX, DEFAULT_CURRENCY, mayEditEntry } from './expenses.js';
import { readExpense, expenseProblem, readRepayment, repaymentProblem } from './expense-calc.js';

export function emptyExpenses() {
  return {
    expenseGroups: new Map(),     // id -> groupe (corbeille comprise : deletedAt, les miens seulement)
    expenseGroupIds: new Set(),   // ceux que je vois
    expenseMine: {},              // id -> { mutedNews, mutedPush, unread }
  };
}

// Pour la copie gardée hors ligne (IndexedDB)
export function expensesSnapshot(state) {
  return {
    expenseGroups: [...state.expenseGroups.values()],
    expenseGroupIds: [...state.expenseGroupIds],
    expenseMine: state.expenseMine,
  };
}
export function expensesFromSnapshot(state, snapshot) {
  state.expenseGroups = new Map((Array.isArray(snapshot.expenseGroups) ? snapshot.expenseGroups : []).map((g) => [g.id, g]));
  state.expenseGroupIds = new Set(Array.isArray(snapshot.expenseGroupIds) ? snapshot.expenseGroupIds : []);
  state.expenseMine = snapshot.expenseMine && typeof snapshot.expenseMine === 'object' ? snapshot.expenseMine : {};
}

// Réponse de /api/sync : full, tout est remplacé ; sinon les groupes
// changés. Un groupe absent d'expenseGroupIds n'est plus visible : oublié.
export function loadExpenses(state, data, { full }) {
  if (!Array.isArray(data.expenseGroupIds)) return;
  state.expenseGroupIds = new Set(data.expenseGroupIds);
  if (full) state.expenseGroups = new Map();
  for (const group of data.expenseGroups ?? []) if (state.expenseGroupIds.has(group.id)) state.expenseGroups.set(group.id, group);
  for (const id of [...state.expenseGroups.keys()]) if (!state.expenseGroupIds.has(id)) state.expenseGroups.delete(id);
  state.expenseMine = data.expenseMine && typeof data.expenseMine === 'object' ? data.expenseMine : {};
}

// --- Lectures ---

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
// Groupes visibles (hors corbeille), par nom
export const liveExpenseGroups = (state) => [...(state.expenseGroups?.values() ?? [])].filter((g) => !g.deletedAt).sort(byName);
// Ma corbeille des groupes
export const trashedExpenseGroups = (state) => [...(state.expenseGroups?.values() ?? [])].filter((g) => g.deletedAt && g.access === 'owner');
export const myExpenseRights = (group) => expenseRights(group?.access ?? null);
export const expenseGroupUnread = (state, id) => state.expenseMine?.[id]?.unread === true;

export const EXPENSE_OP_TYPES = [
  'expenseGroup.create', 'expenseGroup.update', 'expenseGroup.delete', 'expenseGroup.restore', 'expenseGroup.purge',
  'expensePerson.add', 'expensePerson.rename', 'expensePerson.remove', 'expensePerson.link',
  'expense.create', 'expense.update', 'expense.delete',
  'repayment.create', 'repayment.update', 'repayment.delete',
  'expenseGroup.state',
];

// --- Opérations (même effet que server/expenses.js) ---

// Une personne figure-t-elle dans une dépense ou un remboursement ?
function personUsed(group, personId) {
  return (group.expenses ?? []).some((e) => (e.paid ?? []).some((p) => p.personId === personId) || (e.shares ?? []).some((s) => s.personId === personId))
    || (group.repayments ?? []).some((r) => r.from === personId || r.to === personId);
}

export function applyExpenseOp(state, op, { user, now }) {
  const group = op.groupId ? state.expenseGroups.get(op.groupId) : null;
  const rights = myExpenseRights(group);
  const live = group && !group.deletedAt;
  const touched = (g, extra = {}) => ({ ...g, ...extra, version: (g.version ?? 1) + 1, updatedAt: now, updatedBy: user?.id ?? null, updatedByName: user?.displayName ?? null });
  switch (op.type) {
    case 'expenseGroup.create': {
      if (!op.groupId || state.expenseGroups.has(op.groupId) || !op.personId) return;
      const name = cleanGroupName(op.name);
      const currency = op.currency === undefined ? DEFAULT_CURRENCY : op.currency;
      if (!name || !isCurrency(currency)) return;
      state.expenseGroups.set(op.groupId, {
        id: op.groupId, name, currency, ownerId: user?.id ?? null, access: 'owner', version: 1,
        people: [{ id: op.personId, userId: user?.id ?? null, name: user?.displayName ?? '', position: 0 }],
        members: user ? [{ id: user.id, displayName: user.displayName, active: true, role: 'owner' }] : [],
        expenses: [], repayments: [],
        createdAt: now, updatedAt: now, updatedBy: user?.id ?? null, updatedByName: user?.displayName ?? null, deletedAt: null,
      });
      state.expenseGroupIds.add(op.groupId);
      state.expenseMine[op.groupId] = { mutedNews: false, mutedPush: false, unread: false };
      return;
    }
    case 'expenseGroup.update': {
      if (!live || !rights.rename) return;
      const name = op.name === undefined ? group.name : cleanGroupName(op.name);
      const currency = op.currency === undefined ? group.currency : op.currency;
      if (!name || !isCurrency(currency)) return;
      if (currency !== group.currency && ((group.expenses ?? []).length || (group.repayments ?? []).length)) return;
      if (name === group.name && currency === group.currency) return;
      state.expenseGroups.set(group.id, touched(group, { name, currency }));
      return;
    }
    case 'expenseGroup.delete':
      if (live && rights.trash) state.expenseGroups.set(group.id, touched(group, { deletedAt: now }));
      return;
    case 'expenseGroup.restore':
      if (group?.deletedAt && rights.trash) state.expenseGroups.set(group.id, { ...group, deletedAt: null });
      return;
    case 'expenseGroup.purge':
      for (const id of Array.isArray(op.groupIds) ? op.groupIds : []) {
        const target = state.expenseGroups.get(id);
        if (target?.deletedAt && target.access === 'owner') {
          state.expenseGroups.delete(id);
          state.expenseGroupIds.delete(id);
        }
      }
      return;
    case 'expensePerson.add': {
      if (!live || !rights.people || !op.personId) return;
      const name = cleanPersonName(op.name);
      if (!name || nameTaken(group, name) || group.people.length >= PEOPLE_MAX || group.people.some((p) => p.id === op.personId)) return;
      const position = group.people.reduce((max, p) => Math.max(max, p.position + 1), 0);
      state.expenseGroups.set(group.id, touched(group, { people: [...group.people, { id: op.personId, userId: null, name, position }] }));
      return;
    }
    case 'expensePerson.rename': {
      if (!live || !rights.people) return;
      const person = group.people.find((p) => p.id === op.personId);
      const name = cleanPersonName(op.name);
      if (!person || person.userId !== null || !name || name === person.name || nameTaken(group, name, person.id)) return;
      state.expenseGroups.set(group.id, touched(group, { people: group.people.map((p) => (p.id === person.id ? { ...p, name } : p)) }));
      return;
    }
    case 'expensePerson.remove': {
      if (!live || !rights.people) return;
      const person = group.people.find((p) => p.id === op.personId);
      if (!person || person.userId !== null || personUsed(group, person.id)) return;
      state.expenseGroups.set(group.id, touched(group, { people: group.people.filter((p) => p.id !== person.id) }));
      return;
    }
    // « C'est… » : la personne sans compte prend le compte (prénom compris),
    // la personne que le partage avait créée pour lui disparaît
    case 'expensePerson.link': {
      if (!live || !rights.people) return;
      const person = group.people.find((p) => p.id === op.personId);
      const member = (group.members ?? []).find((m) => m.id === op.userId && m.role !== 'owner');
      const target = member ? group.people.find((p) => p.userId === member.id) : null;
      if (!person || person.userId !== null || !target || personUsed(group, target.id)) return;
      const people = group.people.filter((p) => p.id !== target.id).map((p) => (p.id === person.id ? { ...p, userId: member.id, name: member.displayName } : p));
      state.expenseGroups.set(group.id, touched(group, { people }));
      return;
    }
    case 'expense.create': {
      if (!live || !rights.addEntries || !op.expenseId || (group.expenses ?? []).some((e) => e.id === op.expenseId)) return;
      const expense = validExpense(group, op.fields);
      if (!expense) return;
      const entry = {
        id: op.expenseId, ...expense,
        createdBy: user?.id ?? null, createdByName: user?.displayName ?? null, createdAt: now,
        updatedAt: now, updatedBy: user?.id ?? null, updatedByName: user?.displayName ?? null,
      };
      state.expenseGroups.set(group.id, touched(group, { expenses: sortExpenses([entry, ...(group.expenses ?? [])]) }));
      return;
    }
    case 'expense.update': {
      const current = live ? (group.expenses ?? []).find((e) => e.id === op.expenseId) : null;
      if (!current || !mayEditEntry(group.access, current.createdBy, user?.id)) return;
      const expense = validExpense(group, op.fields);
      if (!expense) return;
      const entry = { ...current, ...expense, updatedAt: now, updatedBy: user?.id ?? null, updatedByName: user?.displayName ?? null };
      state.expenseGroups.set(group.id, touched(group, { expenses: sortExpenses(group.expenses.map((e) => (e.id === current.id ? entry : e))) }));
      return;
    }
    case 'expense.delete': {
      const current = live ? (group.expenses ?? []).find((e) => e.id === op.expenseId) : null;
      if (!current || !mayEditEntry(group.access, current.createdBy, user?.id)) return;
      state.expenseGroups.set(group.id, touched(group, { expenses: group.expenses.filter((e) => e.id !== current.id) }));
      return;
    }
    case 'repayment.create': {
      if (!live || !rights.addEntries || !op.repaymentId || (group.repayments ?? []).some((r) => r.id === op.repaymentId)) return;
      const repayment = readRepayment(op.fields);
      if (repaymentProblem(repayment, group.people)) return;
      const entry = {
        id: op.repaymentId, ...repayment,
        createdBy: user?.id ?? null, createdByName: user?.displayName ?? null, createdAt: now,
        updatedAt: now, updatedBy: user?.id ?? null, updatedByName: user?.displayName ?? null,
      };
      state.expenseGroups.set(group.id, touched(group, { repayments: sortExpenses([entry, ...(group.repayments ?? [])]) }));
      return;
    }
    case 'repayment.update': {
      const current = live ? (group.repayments ?? []).find((r) => r.id === op.repaymentId) : null;
      if (!current || !mayEditEntry(group.access, current.createdBy, user?.id)) return;
      const repayment = readRepayment(op.fields);
      if (repaymentProblem(repayment, group.people)) return;
      const entry = { ...current, ...repayment, updatedAt: now, updatedBy: user?.id ?? null, updatedByName: user?.displayName ?? null };
      state.expenseGroups.set(group.id, touched(group, { repayments: sortExpenses(group.repayments.map((r) => (r.id === current.id ? entry : r))) }));
      return;
    }
    case 'repayment.delete': {
      const current = live ? (group.repayments ?? []).find((r) => r.id === op.repaymentId) : null;
      if (!current || !mayEditEntry(group.access, current.createdBy, user?.id)) return;
      state.expenseGroups.set(group.id, touched(group, { repayments: group.repayments.filter((r) => r.id !== current.id) }));
      return;
    }
    // Mes réglages à moi (sourdines) et la version vue (Nouveautés)
    case 'expenseGroup.state': {
      if (!live) return;
      const mine = { ...(state.expenseMine[group.id] ?? { mutedNews: false, mutedPush: false, unread: false }) };
      if (typeof op.mutedNews === 'boolean') {
        mine.mutedNews = op.mutedNews;
        if (op.mutedNews) mine.unread = false;
      }
      if (typeof op.mutedPush === 'boolean') mine.mutedPush = op.mutedPush;
      if (Number.isSafeInteger(op.seen) && op.seen >= (group.version ?? 1)) mine.unread = false;
      state.expenseMine = { ...state.expenseMine, [group.id]: mine };
      return;
    }
    default:
  }
}

// Dépense reçue, remise en forme et vérifiée comme sur le serveur ; sinon null
function validExpense(group, fields) {
  const expense = readExpense(fields);
  return expenseProblem(expense, group.people) ? null : expense;
}
// La plus récente d'abord (même ordre que le serveur ; dépenses et remboursements)
const sortExpenses = (list) => [...list].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)
  || (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0) || (a.id < b.id ? -1 : 1));
