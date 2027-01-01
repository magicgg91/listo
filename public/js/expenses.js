// Dépenses à partager : règles communes au serveur (server/expenses.js) et
// au téléphone (expense-store.js, écrans). Cadrage des dépenses à
// partager, décisions du 1er janvier 2027.
//
// Un groupe de dépenses (« Week-end à Annecy ») a un nom, une devise (un
// code ISO 4217, l'euro au départ) et des personnes : des comptes de Listo
// avec qui il est partagé, ou de simples noms (« Paul », sans compte). Les
// montants sont des nombres entiers de la plus petite unité de la devise
// (les centimes pour l'euro) : aucun nombre à virgule n'est enregistré.
//
// Rôles, comme dans les projets (public/js/projects.js) : Propriétaire,
// Peut modifier, Contributeur, Lecture seule (expenseRights).
//
// Fonctions « pures » : ni écran, ni réseau, ni texte affiché.

import { cleanName } from './projects.js';

// --- Limites ---

export const GROUP_NAME_MAX = 60;       // nom d'un groupe (caractères)
export const PERSON_NAME_MAX = 40;      // nom d'une personne sans compte
export const GROUPS_MAX = 200;          // groupes dont un compte est propriétaire (corbeille comprise)
export const PEOPLE_MAX = 50;           // personnes d'un groupe (comptes et noms)
export const EXPENSE_TRASH_DAYS = 30;   // jours dans la corbeille avant l'effacement
// Écritures des dépenses par heure et par compte, au plus (plafond de débit
// de POST /api/ops : n'arrête qu'un abus)
export const EXPENSE_WRITES_PER_HOUR = 600;

// Devise de départ d'un nouveau groupe
export const DEFAULT_CURRENCY = 'EUR';
// Devises proposées en tête du choix (les autres suivent, dans l'ordre
// alphabétique de leur nom)
export const COMMON_CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'JPY'];

// --- Rôles ---

// Rôle d'un compte dans un groupe : 'owner', 'editor' (« Peut modifier »),
// 'contributor' (« Contributeur ») ou 'reader' (« Lecture seule »)
export const EXPENSE_ROLES = ['owner', 'editor', 'contributor', 'reader'];
// Droit gardé en base pour un membre (expense_group_members.access), comme
// pour les projets, et le rôle qui lui correspond
export const MEMBER_ACCESS = { modification: 'editor', contribution: 'contributor', lecture: 'reader' };
// Droits qu'on donne en partageant (expense_group_members.access)
export const EXPENSE_ACCESS = Object.keys(MEMBER_ACCESS);
export const ACCESS_OF_ROLE = { editor: 'modification', contributor: 'contribution', reader: 'lecture' };

// Ce qu'un rôle permet dans un groupe (cadrage, section 6). createdByMe :
// pour une dépense ou un remboursement, l'a-t-on créé soi-même ?
// (Contributeur : modifier et supprimer les siens seulement)
export function expenseRights(role) {
  const member = EXPENSE_ROLES.includes(role);
  const owner = role === 'owner';
  const manager = owner || role === 'editor';
  const writer = manager || role === 'contributor';
  return {
    view: member,            // voir le groupe, ses personnes, dépenses, soldes
    rename: owner,           // nom et devise du groupe
    share: owner,            // partager avec des comptes, rôles, lien public
    trash: owner,            // supprimer (corbeille), restaurer, supprimer définitivement
    leave: member && !owner, // quitter le groupe
    people: manager,         // personnes sans compte : ajouter, renommer, retirer
    addEntries: writer,      // ajouter une dépense ou un remboursement
    editAll: manager,        // modifier et supprimer toutes les dépenses et tous les remboursements
    ownState: member,        // réglages à soi (nouveautés, notifications)
  };
}
// Peut-on modifier ou supprimer CETTE dépense (ou ce remboursement) ?
export function mayEditEntry(role, createdBy, userId) {
  const rights = expenseRights(role);
  return rights.editAll || (rights.addEntries && createdBy !== null && createdBy === userId);
}

// --- Champs ---

// Nom d'un groupe, d'une personne : une seule ligne, sans caractère
// interdit ; null s'il n'est pas valable (règle des noms des projets)
export const cleanGroupName = (value) => cleanName(value, GROUP_NAME_MAX);
export const cleanPersonName = (value) => cleanName(value, PERSON_NAME_MAX);
// Titre d'une dépense (« Restaurant Le Chalet ») : de même, 100 caractères au plus
export const cleanExpenseTitle = (value) => cleanName(value, 100);

// Deux noms sont-ils « le même » dans un groupe ? (majuscules et accents
// ignorés : « Paul » et « paul » ne peuvent pas être deux personnes)
export const nameKey = (name) => String(name).normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().trim();

// Devises connues du moteur JavaScript (Intl), ou null s'il ne sait pas
// les donner
function knownCurrencies() {
  try {
    return typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('currency') : null;
  } catch {
    return null;
  }
}
// Code de devise valable : trois lettres majuscules, connu d'Intl quand il
// sait donner la liste (le serveur et le téléphone l'affichent ainsi)
export function isCurrency(code) {
  if (typeof code !== 'string' || !/^[A-Z]{3}$/.test(code)) return false;
  const known = knownCurrencies();
  return known ? known.includes(code) : true;
}
// Toutes les devises proposées : les courantes, puis les autres
export function currencyCodes() {
  const known = knownCurrencies() ?? COMMON_CURRENCIES;
  return [...COMMON_CURRENCIES, ...known.filter((code) => !COMMON_CURRENCIES.includes(code))];
}
// Nombre de décimales d'une devise (2 pour l'euro, 0 pour le yen) : la
// taille de sa plus petite unité
export function currencyDigits(code) {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}

// --- Lectures d'un groupe (tel que le décrit la synchronisation) ---

// Personnes d'un groupe, dans leur ordre (celui des arrondis)
export const peopleInOrder = (group) => [...(group?.people ?? [])].sort((a, b) => a.position - b.position || (a.id < b.id ? -1 : 1));
// La personne qui est ce compte dans le groupe (ou undefined)
export const personOfUser = (group, userId) => (group?.people ?? []).find((person) => person.userId === userId);
// Un nom est-il déjà pris dans le groupe ? (exceptId : la personne qu'on renomme)
export function nameTaken(group, name, exceptId = null) {
  const key = nameKey(name);
  return (group?.people ?? []).some((person) => person.id !== exceptId && nameKey(person.name) === key);
}
