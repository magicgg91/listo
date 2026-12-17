// Rappels propres à chacun (14 décembre 2026, design/rappels-perso) :
// règles et textes communs aux écrans (fiche d'un rendez-vous, fiche d'une
// tâche, carte d'un projet, feuille « Mes rappels »).
//
// Les rappels de la tâche, de la carte ou du rendez-vous sont les rappels
// COMMUNS. Chaque personne qui les reçoit peut les remplacer pour elle
// seule : « Comme tout le monde » (mon choix : null), « Mes propres
// rappels » (une ou deux règles), « Aucun rappel pour moi » ([]). Mon choix
// vient de la copie locale (store.js, ownRemindersOf) ; personne d'autre ne
// le voit. Qui peut faire un choix est revérifié par le serveur
// (server/lists.js, server/projects.js, server/appointments.js).

import { t, formatList, formatDate, formatTime, getLocale, intlTag } from './i18n.js';
import { assigneesOf } from './assign.js';
import { usesDue } from './list-types.js';
import { reminderLabel, remindersSummary, isReminderRule, ownMode } from './reminders.js';

export { ownMode };

const upperFirst = (text) => (text ? text.charAt(0).toLocaleUpperCase(intlTag(getLocale())) + text.slice(1) : text);
const valid = (rules) => (rules ?? []).filter(isReminderRule);

// --- Qui reçoit les rappels (et peut donc les remplacer pour soi) ---

// Tâche : une liste de tâches à l'échéance activée, une tâche datée ;
// attribuée (option « Pour » activée) : seulement les personnes choisies,
// sinon tous les membres. Même règle que le serveur (itemReminderPeople).
export function itemRemindersForMe(item, list, me) {
  if (!item || !list || !usesDue(list) || !list.dueEnabled || !item.dueDate) return false;
  if (list.archivedAt) return false;
  const people = list.assignEnabled ? assigneesOf(item) : [];
  return !people.length || people.includes(me);
}

// Carte : une carte datée d'un projet à l'option « Échéances » activée ;
// attribuée : seulement les personnes attribuées, sinon tous les membres
export function cardRemindersForMe(card, { deadlines = true, me } = {}) {
  if (!card || !deadlines || !card.dueDate) return false;
  const people = card.assigneeIds ?? [];
  return !people.length || people.includes(me);
}

// --- Textes ---

// Mes règles, en une phrase qui commence par une majuscule : « La veille
// à 18:00 et à l'heure » (dayOnly : rendez-vous « Toute la journée »)
export function ownRulesText(rules, { dayOnly = false } = {}) {
  const labels = valid(rules).map((rule) => reminderLabel(rule, { short: true, dayOnly }));
  return upperFirst(formatList(labels));
}

// Valeur de la ligne « Mes rappels » (tâche, carte) : « Comme tout le
// monde », « Aucun rappel pour vous », ou mes règles ; withFor : « …, pour
// vous » (sous-titre d'une ligne de la fiche d'une tâche)
export function ownValueText(own, { dayOnly = false, withFor = false } = {}) {
  const mode = ownMode(own);
  if (mode === 'same') return t('rappels.miens.commeTous');
  if (mode === 'none' || !valid(own).length) return t('rappels.miens.fiche.aucun');
  const text = ownRulesText(own, { dayOnly });
  return withFor ? t('rappels.miens.valeur.pourVous', { labels: text }) : text;
}

// Résumé court des rappels communs : « 1 h avant et à l'heure », '' sans rappel
export function sharedShort(shared, { dayOnly = false } = {}) {
  return formatList(valid(shared).map((rule) => reminderLabel(rule, { short: true, dayOnly })));
}

// Ligne cloche de la fiche d'un rendez-vous, quand j'ai fait un choix ou
// qu'il n'y a pas de rappel commun : { title, sub } ; null : la ligne
// d'avant (rappels communs, moments de cette fois), dessinée par la fiche
export function ownAppointmentRow(shared, own, { dayOnly = false } = {}) {
  const mode = ownMode(own);
  const others = sharedShort(shared, { dayOnly });
  if (mode === 'same') {
    if (others) return null;
    return { title: t('rappels.miens.fiche.vide'), sub: t('rappels.miens.fiche.ajouter') };
  }
  if (mode === 'none' || !valid(own).length) {
    return { title: t('rappels.miens.fiche.aucun'), sub: others ? t('rappels.miens.fiche.aucun.sous', { labels: others }) : t('rappels.miens.fiche.seul') };
  }
  const labels = valid(own).map((rule) => reminderLabel(rule, { short: true, dayOnly }));
  const title = labels.length > 1
    ? t('rappels.miens.fiche.plusieurs', { labels: formatList(labels) })
    : t('rappels.miens.fiche.un', { label: labels[0] });
  return { title, sub: others ? t('rappels.miens.fiche.sous', { labels: others }) : t('rappels.miens.fiche.seul') };
}

// Sous-titre du choix « Comme tout le monde » de la feuille : « Rappels 1 h
// avant et à l'heure », ou « Aucun rappel pour l'instant »
export function sameChoiceSub(shared, { dayOnly = false } = {}) {
  return remindersSummary(valid(shared), { capital: true, dayOnly }) || t('rappels.miens.commeTous.aucun');
}

// Règles proposées en passant à « Mes propres rappels » : mon choix, sinon
// les rappels communs, sinon le premier choix habituel (la veille)
export function startRules(shared, own, { hasTime }) {
  if (Array.isArray(own) && valid(own).length) return [...own];
  if (valid(shared).length) return [...valid(shared)];
  return [hasTime ? 'b1440' : 'd1@18:00'];
}

// Le choix à envoyer : mode 'same' -> null ; 'none' -> [] ; 'mine' -> mes
// règles (aucune règle : « Aucun rappel pour moi »)
export function ownChoice(mode, rules) {
  if (mode === 'same') return null;
  if (mode === 'none') return [];
  return valid(rules);
}

// Sous le titre de la feuille : « Dentiste · lundi 23 novembre, 9:15 »
// (sans heure : « Dentiste · lundi 23 novembre »)
export function ownSheetSub(title, date, time = null) {
  const [y, m, d] = String(date).split('-').map(Number);
  const day = formatDate(new Date(Date.UTC(y, m - 1, d)), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const when = time ? t('rappels.miens.quand', { day, time: formatTime(time) }) : day;
  return t('rappels.miens.sous', { title, when });
}
