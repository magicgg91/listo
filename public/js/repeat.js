// Tâches qui se répètent (décisions du 11 novembre 2026 ; « Tous les X
// jours, semaines, mois ou ans », un seul réglage, décision du 3 décembre
// 2026). Module partagé par le téléphone et le serveur (server/lists.js) :
// la même règle, le même calcul de la date suivante, partout (liste,
// Agenda, hors ligne, assistant IA).
//
// Une répétition demande une échéance : elle s'enregistre avec la tâche
// (colonne items.repeat, 20 caractères au plus, sans migration) sous une
// forme courte, contrôlée par isRepeatRule. Un nombre devant l'unité dit
// « tous les N » (jamais « 1 », jamais de zéro devant : sans nombre, c'est
// « chaque ») :
//   'day', '3day'          chaque jour, tous les 3 jours (1 à 365)
//   'week:1,3'             chaque semaine, les jours donnés (1 = lundi …
//   '3week:1,4'            7 = dimanche) ; toutes les 3 semaines (1 à 52)
//   'month:5', '6month:5'  le 5 de chaque mois, tous les 6 mois (1 à 24) ;
//                          1 à 31 ; un jour qui n'existe pas dans le mois
//                          devient son dernier jour
//   'monthw:1:1'           le 1er lundi de chaque mois : rang (1 à 4, ou
//   '6monthw:1:1'          -1 : le dernier) puis jour de la semaine ;
//                          'monthw:-1:5' : le dernier vendredi (décision
//                          du 11 novembre 2026)
//   'year', '2year'        chaque année, tous les 2 ans (1 à 10), le même
//                          jour et le même mois que l'échéance (un 29
//                          février devient le 28 les autres années)
// '2week:1' (« toutes les 2 semaines », d'avant le 3 décembre 2026) est
// simplement la forme « tous les 2 » de 'week' : elle garde son sens.
// Les semaines, les mois et les années se comptent à partir de ceux de
// l'échéance (l'« ancre »).
//
// Quand on coche une tâche qui se répète, elle revient décochée, à la date
// suivante : la prochaine date prévue APRÈS aujourd'hui, ou après
// l'échéance si elle est plus tard (une tâche faite en retard ne revient
// jamais déjà en retard). « Passer cette fois » fait le même calcul.
//
// Les dates sont des « AAAA-MM-JJ », sans heure ni fuseau (comme les échéances).
//
// Textes : public/js/i18n/fr/repetition.js. Les tableaux ci-dessous donnent
// les noms des textes ; l'écran les affiche avec t().

import { t, translate, getLocale, formatList, formatDate } from './i18n.js';

// Unités de « Tous les N … », et N le plus grand de chacune
export const REPEAT_UNITS = ['day', 'week', 'month', 'year'];
export const REPEAT_KINDS = REPEAT_UNITS;
export const REPEAT_INTERVAL_MAX = { day: 365, week: 52, month: 24, year: 10 };

// Choix de l'unité dans la fiche (la valeur '' : Jamais) : [valeur, nom du
// texte] ; le nom de l'unité s'accorde avec N (« jour », « jours »)
export const REPEAT_UNIT_CHOICES = [
  ['', 'repetition.unite.jamais'],
  ['day', 'repetition.unite.jour'],
  ['week', 'repetition.unite.semaine'],
  ['month', 'repetition.unite.mois'],
  ['year', 'repetition.unite.annee'],
];
// Mot devant le nombre (« Tous les », « Toutes les ») et nom lu du nombre
// (« Nombre de semaines »), par unité
export const REPEAT_UNIT_LEADS = { day: 'repetition.reglage.avant.jour', week: 'repetition.reglage.avant.semaine', month: 'repetition.reglage.avant.mois', year: 'repetition.reglage.avant.annee' };
export const REPEAT_UNIT_NUMBERS = { day: 'repetition.reglage.nombre.jour', week: 'repetition.reglage.nombre.semaine', month: 'repetition.reglage.nombre.mois', year: 'repetition.reglage.nombre.annee' };

// N ramené entre 1 et le plus grand de l'unité (changer d'unité le ramène)
export function clampInterval(unit, n) {
  const max = REPEAT_INTERVAL_MAX[unit] ?? 1;
  const value = Math.trunc(Number(n));
  return Number.isFinite(value) ? Math.min(max, Math.max(1, value)) : 1;
}

// Jours de la semaine (1 = lundi … 7 = dimanche) : noms des textes du nom
// court (« Lu »), du nom entier (« lundi ») et du nom avec son article
// (« le lundi » ; en anglais, sans article : « Monday »)
export const WEEKDAYS = [
  [1, 'repetition.jour.court.lundi', 'repetition.jour.lundi', 'repetition.jour.le.lundi'],
  [2, 'repetition.jour.court.mardi', 'repetition.jour.mardi', 'repetition.jour.le.mardi'],
  [3, 'repetition.jour.court.mercredi', 'repetition.jour.mercredi', 'repetition.jour.le.mercredi'],
  [4, 'repetition.jour.court.jeudi', 'repetition.jour.jeudi', 'repetition.jour.le.jeudi'],
  [5, 'repetition.jour.court.vendredi', 'repetition.jour.vendredi', 'repetition.jour.le.vendredi'],
  [6, 'repetition.jour.court.samedi', 'repetition.jour.samedi', 'repetition.jour.le.samedi'],
  [7, 'repetition.jour.court.dimanche', 'repetition.jour.dimanche', 'repetition.jour.le.dimanche'],
];

export const REPEAT_RULE_MAX = 20;

// --- Dates (AAAA-MM-JJ, calcul en temps universel : pas de fuseau) ---

const pad = (n) => String(n).padStart(2, '0');
const toDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const toKey = (date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const plusDays = (key, n) => {
  const date = toDate(key);
  date.setUTCDate(date.getUTCDate() + n);
  return toKey(date);
};
const DAY_MS = 86400000;
const dayIndex = (key) => Math.round(toDate(key) / DAY_MS);
// Jour de la semaine, 1 = lundi … 7 = dimanche
export const weekdayOf = (key) => ((toDate(key).getUTCDay() + 6) % 7) + 1;
// Numéro de semaine depuis une date de référence (un lundi) : sert à
// « toutes les N semaines »
const weekIndex = (key) => Math.floor((toDate(key) - Date.UTC(2000, 0, 3)) / (7 * DAY_MS));
// Numéro du mois (année * 12 + mois - 1) : sert à « tous les N mois »
const monthIndex = (key) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m : 1 à 12
// Reste toujours positif (un écart peut être négatif)
const mod = (a, n) => ((a % n) + n) % n;

// --- La règle ---

const RULE_RE = /^([1-9]\d{0,2})?(day|week|monthw|month|year)(?::(.+))?$/;

// Analyse une règle : { kind, every, days?, monthDay?, nth?, weekday? }, ou
// null si elle est invalide. kind : 'day', 'week', 'month' ou 'year' ;
// every : N de « tous les N » (1 : chaque)
export function parseRepeat(rule) {
  if (typeof rule !== 'string' || rule.length > REPEAT_RULE_MAX) return null;
  const match = RULE_RE.exec(rule);
  if (!match) return null;
  const [, prefix, word, rest] = match;
  const kind = word === 'monthw' ? 'month' : word;
  // Pas de « 1 » écrit : la forme sans nombre est la seule
  const every = prefix === undefined ? 1 : Number(prefix);
  if (prefix === '1' || every > REPEAT_INTERVAL_MAX[kind]) return null;
  if (kind === 'day' || kind === 'year') return rest === undefined ? { kind, every } : null;
  if (kind === 'week') {
    if (!/^[1-7](?:,[1-7]){0,6}$/.test(rest ?? '')) return null;
    const days = rest.split(',').map(Number);
    // Jours dans l'ordre, sans doublon
    if (days.some((d, i) => i > 0 && d <= days[i - 1])) return null;
    return { kind, every, days };
  }
  if (word === 'month') {
    if (!/^([1-9]|[12]\d|3[01])$/.test(rest ?? '')) return null;
    return { kind, every, monthDay: Number(rest) };
  }
  const monthWeek = /^([1-4]|-1):([1-7])$/.exec(rest ?? '');
  if (!monthWeek) return null;
  return { kind, every, nth: Number(monthWeek[1]), weekday: Number(monthWeek[2]) };
}

// Rangs proposés pour « le … lundi du mois » : [rang, nom du texte du libellé]
export const MONTH_WEEKS = [[1, 'repetition.rang.premier'], [2, 'repetition.rang.deuxieme'], [3, 'repetition.rang.troisieme'], [4, 'repetition.rang.quatrieme'], [-1, 'repetition.rang.dernier']];

// Rang d'une date dans son mois, pour proposer « le même » par défaut :
// 1 à 4, ou -1 (le dernier) pour un 5e jour de la semaine du mois
export function monthWeekOf(key) {
  const d = Number(key.slice(8));
  const rank = Math.ceil(d / 7);
  return rank > 4 ? -1 : rank;
}

export const isRepeatRule = (rule) => parseRepeat(rule) !== null;

// N de la règle (1 : chaque ; 0 : pas une règle)
export const repeatEvery = (rule) => parseRepeat(rule)?.every ?? 0;

// Fabrique une règle à partir du choix de l'écran. kind : 'day', 'week',
// 'month' ou 'year' ; every : N de « tous les N » (1 par défaut ; hors des
// bornes de l'unité : pas de règle). Chaque mois : le jour donné
// (monthDay), ou, avec nth et weekday, « le 1er lundi », « le dernier
// vendredi »…
export function makeRepeat(kind, { every = 1, days = [], monthDay = 1, nth = null, weekday = null } = {}) {
  if (!REPEAT_UNITS.includes(kind)) return null;
  if (!Number.isInteger(every) || every < 1 || every > REPEAT_INTERVAL_MAX[kind]) return null;
  const prefix = every === 1 ? '' : String(every);
  if (kind === 'day' || kind === 'year') return `${prefix}${kind}`;
  if (kind === 'week') {
    const list = [...new Set(days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
    return list.length ? `${prefix}week:${list.join(',')}` : null;
  }
  if ((nth >= 1 && nth <= 4) || nth === -1) return weekday >= 1 && weekday <= 7 ? `${prefix}monthw:${nth}:${weekday}` : null;
  return `${prefix}month:${Math.min(31, Math.max(1, Math.trunc(monthDay)))}`;
}

// La même règle, « chaque » au lieu de « tous les N » : sa première date à
// partir d'aujourd'hui est celle d'une nouvelle répétition (les semaines,
// mois ou années se comptent ensuite à partir d'elle)
export function withoutInterval(rule) {
  const r = parseRepeat(rule);
  if (!r) return null;
  return makeRepeat(r.kind, { days: r.days, monthDay: r.monthDay ?? 1, nth: r.nth ?? null, weekday: r.weekday ?? null });
}

// La date tombe-t-elle dans un mois de la règle (sans tenir compte de N) ?
function monthMatch(r, y, m, d, key) {
  if (r.nth) {
    // Le n-ième (ou le dernier) jour de la semaine voulu du mois
    if (weekdayOf(key) !== r.weekday) return false;
    return r.nth === -1 ? d + 7 > daysInMonth(y, m) : Math.ceil(d / 7) === r.nth;
  }
  return d === Math.min(r.monthDay, daysInMonth(y, m));
}

function occursOn(r, key, anchor) {
  const [y, m, d] = key.split('-').map(Number);
  if (r.kind === 'day') return mod(dayIndex(key) - dayIndex(anchor), r.every) === 0;
  if (r.kind === 'week') return r.days.includes(weekdayOf(key)) && mod(weekIndex(key) - weekIndex(anchor), r.every) === 0;
  if (r.kind === 'month') return mod(monthIndex(key) - monthIndex(anchor), r.every) === 0 && monthMatch(r, y, m, d, key);
  // Chaque année : même jour et même mois que l'ancre (29 février → 28)
  const [ay, am, ad] = anchor.split('-').map(Number);
  return mod(y - ay, r.every) === 0 && m === am && d === Math.min(ad, daysInMonth(y, m));
}

// La date « tombe » sur la règle ? anchor : l'échéance de départ (les
// semaines, mois et années de « tous les N » se comptent à partir d'elle ;
// « chaque année » : son jour et son mois)
export function isOccurrence(rule, key, anchor = key) {
  const r = parseRepeat(rule);
  return r ? occursOn(r, key, anchor) : false;
}

// Date du mois (année y, mois m de 1 à 12) qui tombe sur la règle
function dateInMonth(r, y, m) {
  const last = daysInMonth(y, m);
  if (!r.nth) return `${y}-${pad(m)}-${pad(Math.min(r.monthDay, last))}`;
  // Premier jour voulu du mois, puis le n-ième (ou le dernier)
  const firstWeekday = weekdayOf(`${y}-${pad(m)}-01`);
  const first = 1 + mod(r.weekday - firstWeekday, 7);
  const d = r.nth === -1 ? first + 7 * Math.floor((last - first) / 7) : first + 7 * (r.nth - 1);
  return `${y}-${pad(m)}-${pad(d)}`;
}

// Première date de la règle STRICTEMENT après « after » (anchor : l'échéance
// de départ). Calculée directement, période par période (au plus quelques
// tours, même pour « tous les 10 ans » d'un 29 février) : jamais de
// recherche jour par jour sur des années.
export function occurrenceAfter(rule, after, anchor = after) {
  const r = parseRepeat(rule);
  if (!r) return null;
  if (r.kind === 'day') {
    // Le prochain multiple de N jours depuis l'ancre
    const gap = dayIndex(after) - dayIndex(anchor);
    return plusDays(anchor, (Math.floor(gap / r.every) + 1) * r.every);
  }
  if (r.kind === 'week') {
    // Au plus N + 1 semaines plus loin : on regarde chaque jour jusque-là
    // (52 semaines au plus : un an)
    for (let i = 1, key = plusDays(after, 1); i <= 7 * (r.every + 1); i++, key = plusDays(key, 1)) {
      if (occursOn(r, key, anchor)) return key;
    }
    return null;
  }
  if (r.kind === 'month') {
    // Le mois de « after » s'il est un mois de la règle, sinon le suivant
    // de la règle ; un mois dont la date est déjà passée : le suivant
    let index = monthIndex(after);
    index += mod(monthIndex(anchor) - index, r.every);
    for (let turn = 0; turn < 3; turn++, index += r.every) {
      const key = dateInMonth(r, Math.floor(index / 12), (index % 12) + 1);
      if (key > after) return key;
    }
    return null;
  }
  // Chaque année (ou tous les N ans) : le jour et le mois de l'ancre
  const [ay, am, ad] = anchor.split('-').map(Number);
  let year = Number(after.slice(0, 4));
  year += mod(ay - year, r.every);
  for (let turn = 0; turn < 3; turn++, year += r.every) {
    const key = `${year}-${pad(am)}-${pad(Math.min(ad, daysInMonth(year, am)))}`;
    if (key > after) return key;
  }
  return null;
}

// Première date de la règle à partir de « from » (compris) : la date posée
// quand on choisit une répétition
export function firstOccurrence(rule, from, anchor = from) {
  return isOccurrence(rule, from, anchor) ? from : occurrenceAfter(rule, from, anchor);
}

// Date suivante d'une tâche cochée ou « passée » : après aujourd'hui, ou
// après l'échéance si elle est plus tard
export function nextDue(rule, dueDate, today) {
  const after = dueDate && dueDate > today ? dueDate : today;
  return occurrenceAfter(rule, after, dueDate || today);
}

// --- Textes ---

// locale : langue du texte (sans elle : celle des écrans)
const dayName = (d, locale = getLocale()) => translate(locale, WEEKDAYS.find(([n]) => n === d)[2]);
// Jour avec son article, pour « Toutes les 3 semaines, le lundi et le
// jeudi » (en anglais : « on Monday and Thursday », sans article)
const dayWithArticle = (d, locale = getLocale()) => translate(locale, WEEKDAYS.find(([n]) => n === d)[3]);
const shortDay = (d) => t(WEEKDAYS.find(([n]) => n === d)[1]);
const monthWeekLabel = (nth, locale = getLocale()) => translate(locale, MONTH_WEEKS.find(([n]) => n === nth)[1]);
// « lundi », « lundi et mardi », « lundi, mardi et mercredi » (en anglais :
// « Monday, Tuesday, and Wednesday »), dans la grammaire de la langue
const andList = (words, locale = getLocale()) => formatList(words, { locale });

// Phrase sous le choix (fiche) : « Chaque lundi et mercredi », « Toutes
// les 3 semaines, le lundi et le jeudi », « Le 5 de chaque mois », « Tous
// les 6 mois, le 15 », « Tous les 2 ans »… N = 1 se lit « Chaque … ».
// locale : langue de la phrase (sans elle : celle des écrans ; l'assistant
// IA, sur le serveur : le français)
export function repeatSentence(rule, { locale = getLocale() } = {}) {
  const r = parseRepeat(rule);
  if (!r) return '';
  const say = (key, params) => translate(locale, key, params);
  const n = r.every;
  if (r.kind === 'day') return say('repetition.phrase.jour', { count: n });
  if (r.kind === 'year') return say('repetition.phrase.annee', { count: n });
  if (r.kind === 'month' && r.nth) {
    const params = { rang: monthWeekLabel(r.nth, locale), jour: dayName(r.weekday, locale) };
    return n === 1 ? say('repetition.phrase.moisSemaine', params) : say('repetition.phrase.moisNSemaine', { count: n, ...params });
  }
  if (r.kind === 'month') {
    if (n === 1) return r.monthDay > 28 ? say('repetition.phrase.moisFin', { count: r.monthDay }) : say('repetition.phrase.mois', { count: r.monthDay });
    // Deux nombres : le jour du mois choisit la forme (« le 1er »), N est dit tel quel
    return r.monthDay > 28 ? say('repetition.phrase.moisNFin', { count: r.monthDay, n }) : say('repetition.phrase.moisN', { count: r.monthDay, n });
  }
  if (r.days.length === 7) return n === 1 ? say('repetition.phrase.jour', { count: 1 }) : say('repetition.phrase.semainesTousJours', { count: n });
  if (n === 1) return say('repetition.phrase.semaine', { jours: andList(r.days.map((d) => dayName(d, locale)), locale) });
  return say('repetition.phrase.semaines', { count: n, jours: andList(r.days.map((d) => dayWithArticle(d, locale)), locale) });
}

// Pastille de la ligne : « Lu, Me », « Chaque jour », « 2 sem. · Lu »,
// « Le 5 », « 6 mois · Le 15 », « Tous les 3 jours », « Chaque année »
export function repeatChip(rule) {
  const r = parseRepeat(rule);
  if (!r) return '';
  const n = r.every;
  if (r.kind === 'day') return t('repetition.pastille.jour', { count: n });
  if (r.kind === 'year') return t('repetition.pastille.annee', { count: n });
  if (r.kind === 'month') {
    const day = r.nth
      ? t('repetition.pastille.moisSemaine', { rang: r.nth === -1 ? t('repetition.pastille.dernier') : monthWeekLabel(r.nth), jour: shortDay(r.weekday) })
      : t('repetition.pastille.mois', { count: r.monthDay });
    return n === 1 ? day : t('repetition.pastille.moisN', { count: n, jour: day });
  }
  if (n === 1 && r.days.length === 7) return t('repetition.pastille.jour', { count: 1 });
  // Toutes les N semaines, chaque jour : « 2 sem. · Tous les jours »
  const days = r.days.length === 7 ? t('repetition.pastille.tousJours') : r.days.map(shortDay).join(', ');
  return n === 1 ? days : t('repetition.pastille.semaines', { count: n, jours: days });
}

// --- Rendez-vous de l'Agenda (public/js/appointments.js) ---

// Phrase de la répétition d'un rendez-vous, avec le jour de sa première
// fois : « Chaque semaine (le jeudi) », « Toutes les 3 semaines (le
// jeudi) », « Tous les 6 mois (le 15) », « Tous les 2 ans (le 4 mars) »,
// « Ne se répète pas ». La même dans la feuille, la fiche, la ligne et
// pour l'assistant IA (locale : 'fr' sur le serveur).
// '2week' (d'avant la migration 57) : des semaines, tous les 2.
export function appointmentRepeatText({ date, repeat, repeatInterval }, { locale = getLocale() } = {}) {
  const say = (key, params) => translate(locale, key, params);
  if (!repeat || typeof date !== 'string') return say('agenda.rdv.repetition.aucune');
  const n = (Number.isInteger(repeatInterval) && repeatInterval >= 1 ? repeatInterval : 1) * (repeat === '2week' ? 2 : 1);
  const unit = repeat === '2week' ? 'week' : repeat;
  const [y, m, d] = date.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  switch (unit) {
    case 'day': return say('agenda.rdv.repetition.jour', { count: n });
    case 'week': return say('agenda.rdv.repetition.semaine', { count: n, day: formatDate(utc, { weekday: 'long', timeZone: 'UTC' }, { locale }) });
    // Le jour du mois choisit la forme (« le 1er ») ; N est dit tel quel
    case 'month': return n === 1 ? say('agenda.rdv.repetition.mois', { count: d }) : say('agenda.rdv.repetition.moisN', { count: d, n });
    case 'year': return say('agenda.rdv.repetition.annee', { count: n, date: formatDate(utc, { day: 'numeric', month: 'long', timeZone: 'UTC' }, { locale }) });
    default: return '';
  }
}
