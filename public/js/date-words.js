// Dates comprises dans le texte (22 décembre 2026) : « Dentiste jeudi 15h »,
// « Appeler le plombier demain 18h », « Devis cuisine vendredi ». Lu sur le
// téléphone seulement (hors ligne compris), sans dépendance.
//
// readDateWords(texte, { locale, today }) lit la date (et l'heure) écrites
// À LA FIN du texte et rend { name, words, date, time } :
// - name : le texte sans ces mots (jamais vide : sinon rien n'est lu) ;
// - words : les mots lus, tels qu'écrits (pour « garder le texte tel quel ») ;
// - date : « AAAA-MM-JJ », ou null pour une heure seule (« à 15h ») ;
// - time : « HH:MM », ou null.
// Rien de lu : null. Dans le doute, rien n'est lu : une heure seule doit être
// précédée de « à » (« at ») ; « le 24 » demande le « le » ; une date passée
// (« 24/12 » en janvier) va à l'année suivante ; une date impossible
// (« 31/02 ») n'est pas lue.
//
// Formes comprises (la langue est celle des écrans, ou celle donnée) :
// - français : aujourd'hui, demain, après-demain ; lundi… dimanche (le
//   prochain, aujourd'hui compris), « lundi prochain » (après aujourd'hui) ;
//   dans 3 jours, dans 2 semaines ; le 24 ; 24/12, 24/12/2027 ; 24 décembre,
//   24 déc., 1er janvier ; puis l'heure : 18h, 18h30, 18:30, à 9h, midi ;
// - anglais : today, tomorrow ; monday… sunday, mon… sun, next monday, on
//   monday ; in 3 days, in 2 weeks, in a week ; dec 24, december 24th,
//   12/24, 12/24/2027 ; puis l'heure : 6pm, 6 pm, 6:30pm, 18:30, at 9am,
//   noon.
//
// Aucune syntaxe d'expression régulière récente (anciens iPhone).

import { getLocale } from './i18n.js';
import { todayKey, addDays } from './format.js';

const MAX_WORDS = 6; // mots lus au plus, à la fin du texte

// Mots reconnus, par langue (comparés en minuscules et sans accents)
const WORDS = {
  fr: {
    relative: { "aujourd'hui": 0, aujourdhui: 0, demain: 1, 'apres-demain': 2, 'apres demain': 2 },
    weekdays: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
    months: ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'],
    shortMonths: ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'],
    next: { after: 'prochain' },
    within: 'dans', days: ['jour', 'jours'], weeks: ['semaine', 'semaines'], one: ['un', 'une'],
    the: 'le', at: 'a', noon: 'midi',
    dayFirst: true,
  },
  en: {
    relative: { today: 0, tomorrow: 1 },
    weekdays: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    shortWeekdays: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    months: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
    shortMonths: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
    next: { before: 'next' }, on: 'on',
    within: 'in', days: ['day', 'days'], weeks: ['week', 'weeks'], one: ['a', 'one'],
    the: 'the', at: 'at', noon: 'noon',
    dayFirst: false,
  },
};

// Minuscules, sans accents, apostrophe droite, sans point final (« déc. »)
function plain(word) {
  return word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u2019/g, "'").replace(/[.,]+$/, '');
}

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
function validDay(y, m, d) {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}
const weekdayOf = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

// Jour et mois sans année : cette année, ou la suivante s'il est passé
function dayMonth(d, m, today) {
  const year = Number(today.slice(0, 4));
  if (!validDay(year, m, d) && !validDay(year + 1, m, d)) return null;
  const now = validDay(year, m, d) ? keyOf(year, m, d) : null;
  return now && now >= today ? now : (validDay(year + 1, m, d) ? keyOf(year + 1, m, d) : null);
}

// Le jour d'un mois (« le 24 ») : ce mois-ci, ou le suivant s'il est passé
function dayOnly(d, today) {
  let [y, m] = today.split('-').map(Number);
  for (let i = 0; i < 12; i += 1) {
    if (validDay(y, m, d) && keyOf(y, m, d) >= today) return keyOf(y, m, d);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return null;
}

// Le prochain jour de la semaine (aujourd'hui compris, sauf strict)
function nextWeekday(day, today, strict) {
  let gap = (day - weekdayOf(today) + 7) % 7;
  if (strict && gap === 0) gap = 7;
  return addDays(today, gap);
}

function monthIndex(word, w) {
  const i = w.months.indexOf(word);
  if (i >= 0) return i + 1;
  const j = w.shortMonths.indexOf(word);
  return j >= 0 ? j + 1 : 0;
}

// La date seule (mots déjà en minuscules sans accents) : « AAAA-MM-JJ » ou null
function readDay(words, w, today) {
  const text = words.join(' ');
  if (Object.prototype.hasOwnProperty.call(w.relative, text)) return addDays(today, w.relative[text]);
  // Jour de la semaine, avec « prochain » / « next » / « on »
  let rest = words;
  let strict = false;
  if (w.next.before && rest[0] === w.next.before) { strict = true; rest = rest.slice(1); }
  if (w.on && rest[0] === w.on) rest = rest.slice(1);
  if (w.next.after && rest.length === 2 && rest[1] === w.next.after) { strict = true; rest = rest.slice(0, 1); }
  if (rest.length === 1) {
    let day = w.weekdays.indexOf(rest[0]);
    if (day < 0 && w.shortWeekdays) day = w.shortWeekdays.indexOf(rest[0]);
    if (day >= 0) return nextWeekday(day, today, strict);
  }
  // « dans 3 jours », « in 2 weeks », « in a week »
  if (words.length === 3 && words[0] === w.within) {
    const count = w.one.includes(words[1]) ? 1 : (/^\d{1,3}$/.test(words[1]) ? Number(words[1]) : 0);
    if (count > 0 && count <= 365) {
      if (w.days.includes(words[2])) return addDays(today, count);
      if (w.weeks.includes(words[2])) return addDays(today, count * 7);
    }
  }
  // « 24/12 », « 24/12/2027 » (« 12/24 » en anglais)
  if (words.length === 1 || (words.length === 2 && words[0] === w.on)) {
    const parts = words[words.length - 1].split('/');
    if ((parts.length === 2 || parts.length === 3) && parts.every((p) => /^\d+$/.test(p))) {
      const [a, b, c] = parts.map(Number);
      const [d, m] = w.dayFirst ? [a, b] : [b, a];
      if (parts.length === 3) return parts[2].length === 4 && validDay(c, m, d) ? keyOf(c, m, d) : null;
      return dayMonth(d, m, today);
    }
  }
  // « le 24 », « the 24th », « on the 24th »
  let tail = words;
  if (w.on && tail[0] === w.on) tail = tail.slice(1);
  if (tail.length === 2 && tail[0] === w.the) {
    const d = Number(tail[1].replace(/(er|st|nd|rd|th)$/, ''));
    if (/^\d{1,2}(er|st|nd|rd|th)?$/.test(tail[1])) return dayOnly(d, today);
  }
  // « 24 décembre », « le 1er janvier », « dec 24 », « december 24th »
  if (w.the === 'le' && tail[0] === 'le') tail = tail.slice(1);
  if (tail.length === 2 || tail.length === 3) {
    const year = tail.length === 3 && /^\d{4}$/.test(tail[2]) ? Number(tail[2]) : null;
    if (tail.length === 3 && year === null) return null;
    const [first, second] = tail;
    const [dayWord, monthWord] = w.dayFirst ? [first, second] : [second, first];
    const m = monthIndex(monthWord, w);
    if (m && /^\d{1,2}(er|st|nd|rd|th)?$/.test(dayWord)) {
      const d = Number(dayWord.replace(/(er|st|nd|rd|th)$/, ''));
      if (year !== null) return validDay(year, m, d) ? keyOf(year, m, d) : null;
      return dayMonth(d, m, today);
    }
  }
  return null;
}

// L'heure seule : « HH:MM » ou null (« 18h », « 18h30 », « 18:30 », « 6pm »,
// « 6 pm », « 6:30pm », « midi », « noon »)
function readTime(words, w) {
  const text = words.join(' ');
  if (text === w.noon) return '12:00';
  let match = /^(\d{1,2})h(\d{2})?$/.exec(text);
  if (match && w.dayFirst) return hm(Number(match[1]), Number(match[2] ?? 0));
  match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (match) return hm(Number(match[1]), Number(match[2]));
  match = /^(\d{1,2})(?::(\d{2}))? ?(am|pm)$/.exec(text);
  if (match && !w.dayFirst) {
    const h = Number(match[1]);
    if (h < 1 || h > 12) return null;
    return hm((h % 12) + (match[3] === 'pm' ? 12 : 0), Number(match[2] ?? 0));
  }
  return null;
}
function hm(h, m) {
  return h <= 23 && m <= 59 ? `${pad(h)}:${pad(m)}` : null;
}

// Les derniers mots : date, puis heure facultative (« à » / « at » permis
// devant) ; ou heure seule précédée de « à » / « at »
function readPhrase(words, w, today) {
  for (let cut = words.length; cut >= 1; cut -= 1) {
    const date = readDay(words.slice(0, cut), w, today);
    if (!date) continue;
    let timeWords = words.slice(cut);
    if (!timeWords.length) return { date, time: null };
    if (timeWords[0] === w.at) timeWords = timeWords.slice(1);
    const time = timeWords.length ? readTime(timeWords, w) : null;
    if (time) return { date, time };
  }
  if (words[0] === w.at && words.length > 1) {
    const time = readTime(words.slice(1), w);
    if (time) return { date: null, time };
  }
  return null;
}

export function readDateWords(text, { locale = getLocale(), today = todayKey() } = {}) {
  const w = WORDS[locale] ?? WORDS.fr;
  const raw = String(text ?? '').split(/\s+/).filter(Boolean);
  const words = raw.map(plain);
  const most = Math.min(MAX_WORDS, raw.length - 1); // il reste toujours un nom
  for (let count = most; count >= 1; count -= 1) {
    const read = readPhrase(words.slice(raw.length - count), w, today);
    if (!read) continue;
    const name = raw.slice(0, raw.length - count).join(' ').replace(/[\s,;:–-]+$/, '');
    if (!name) return null;
    return { name, words: raw.slice(raw.length - count).join(' '), ...read };
  }
  return null;
}
