// Répétition demandée par un assistant IA (MCP) : la forme lisible
// { every, interval?, weekdays?, month_day?, month_week? }, traduite en
// règle de l'application (public/js/repeat.js). Partagée par les outils des
// listes (server/mcp-tools.js : add_items, update_items) et des projets
// (server/mcp-projects.js : l'échéance d'une carte, migration 75) ; à part
// pour que ces deux modules, qui s'importent l'un l'autre, la lisent sans
// boucle au chargement.

import { makeRepeat, isOccurrence, firstOccurrence, withoutInterval, weekdayOf, REPEAT_INTERVAL_MAX } from '../public/js/repeat.js';

// Argument invalide : erreur JSON-RPC -32602 (Invalid params)
export class ParamsError extends Error {}

// --- Répétition demandée par Claude (add_items, update_items) ---
// Forme lisible pour Claude : { every, interval?, weekdays?, month_day?,
// month_week? }, traduite en règle de l'application (public/js/repeat.js),
// avec les mêmes choix par défaut que la fiche : jours de la semaine ou
// jour du mois = ceux de l'échéance (sinon d'aujourd'hui) ; échéance posée
// si elle manque. every -> [unité, N de « tous les N »] ; 2weeks (d'avant
// le 3 décembre 2026) : des semaines, tous les 2.
const REPEAT_EVERY = { day: ['day', 1], week: ['week', 1], '2weeks': ['week', 2], month: ['month', 1], year: ['year', 1] };
const WEEKDAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
// « Le 1er lundi du mois » : rang dans le mois (dernier : -1)
const MONTH_WEEK_NAMES = { first: 1, second: 2, third: 3, fourth: 4, last: -1 };
export const REPEAT_SCHEMA = {
  type: 'object',
  description: `Répétition (listes de tâches dont l'échéance est activée). every : day (jours), week (semaines), month (mois) ou year (ans, même jour et même mois que l'échéance) ; 2weeks vaut week avec interval 2. interval (facultatif, 1 par défaut) : tous les N jours (1 à ${REPEAT_INTERVAL_MAX.day}), semaines (1 à ${REPEAT_INTERVAL_MAX.week}), mois (1 à ${REPEAT_INTERVAL_MAX.month}) ou ans (1 à ${REPEAT_INTERVAL_MAX.year}), comptés à partir de l'échéance : par exemple { every: "month", interval: 6, month_day: 15 } pour tous les 6 mois, le 15. weekdays (avec week ou 2weeks) : jours, en anglais ; sans lui, le jour de l'échéance. month_day (avec month) : 1 à 31 (un jour absent du mois devient son dernier jour) ; sans lui, le jour de l'échéance. Ou month_week (avec month) : first, second, third, fourth ou last, avec weekdays (un seul jour) : par exemple { every: "month", month_week: "first", weekdays: ["monday"] } pour le 1er lundi de chaque mois, { every: "month", month_week: "last", weekdays: ["friday"] } pour le dernier vendredi ; sans weekdays, le jour de la semaine de l'échéance. Sans due_date, l'échéance est posée sur la prochaine date de la règle (à partir d'aujourd'hui), ou gardée si elle tombe déjà sur la règle.`,
  properties: {
    every: { type: 'string', enum: Object.keys(REPEAT_EVERY) },
    interval: { type: 'integer', minimum: 1, maximum: REPEAT_INTERVAL_MAX.day },
    weekdays: { type: 'array', minItems: 1, maxItems: 7, items: { type: 'string', enum: WEEKDAY_NAMES } },
    month_day: { type: 'integer', minimum: 1, maximum: 31 },
    month_week: { type: 'string', enum: Object.keys(MONTH_WEEK_NAMES) },
  },
  required: ['every'],
  additionalProperties: false,
};

// Vérifie la forme demandée : null (ne plus répéter), ou
// { kind, every, days, monthDay, nth } (every : N de « tous les N » ; days,
// monthDay et nth : null si non donnés ; nth : rang de « le 1er lundi »,
// avec un seul jour dans days).
// Une forme invalide lance une ParamsError (rien n'est écrit).
export function repeatSpec(value) {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ParamsError('repeat : objet { every, interval?, weekdays?, month_day?, month_week? } ou null attendu.');
  const extra = Object.keys(value).filter((key) => !['every', 'interval', 'weekdays', 'month_day', 'month_week'].includes(key));
  if (extra.length) throw new ParamsError(`repeat : champ inconnu ${extra[0].slice(0, 50)} (seuls every, interval, weekdays, month_day et month_week sont acceptés).`);
  const [kind, base] = typeof value.every === 'string' && Object.hasOwn(REPEAT_EVERY, value.every) ? REPEAT_EVERY[value.every] : [null, 1];
  if (!kind) throw new ParamsError('repeat.every : day, week, 2weeks, month ou year attendu. Pour « tous les N », every donne l\'unité et interval le nombre : par exemple { every: "month", interval: 6 } pour tous les 6 mois (jamais « 6months »).');
  let every = base;
  if (value.interval !== undefined) {
    if (value.every === '2weeks') throw new ParamsError('repeat.interval : pas avec 2weeks (utilisez every week et interval).');
    if (!Number.isInteger(value.interval) || value.interval < 1 || value.interval > REPEAT_INTERVAL_MAX[kind]) {
      throw new ParamsError(`repeat.interval : nombre entier de 1 à ${REPEAT_INTERVAL_MAX[kind]} pour every ${value.every}.`);
    }
    every = value.interval;
  }
  let nth = null;
  if (value.month_week !== undefined) {
    if (kind !== 'month') throw new ParamsError('repeat.month_week : seulement avec every month.');
    if (typeof value.month_week !== 'string' || !Object.hasOwn(MONTH_WEEK_NAMES, value.month_week)) throw new ParamsError('repeat.month_week : first, second, third, fourth ou last attendu.');
    if (value.month_day !== undefined) throw new ParamsError('repeat : month_day ou month_week, pas les deux.');
    nth = MONTH_WEEK_NAMES[value.month_week];
  }
  let days = null;
  if (value.weekdays !== undefined) {
    if (kind === 'month' && nth !== null) {
      if (!Array.isArray(value.weekdays) || value.weekdays.length !== 1 || !WEEKDAY_NAMES.includes(value.weekdays[0])) {
        throw new ParamsError('repeat.weekdays : avec month_week, un seul jour parmi monday, tuesday, wednesday, thursday, friday, saturday, sunday.');
      }
    } else if (kind !== 'week') throw new ParamsError('repeat.weekdays : seulement avec every week ou 2weeks (ou month avec month_week).');
    if (!Array.isArray(value.weekdays) || value.weekdays.length < 1 || value.weekdays.length > 7 || !value.weekdays.every((day) => WEEKDAY_NAMES.includes(day))) {
      throw new ParamsError('repeat.weekdays : 1 à 7 jours parmi monday, tuesday, wednesday, thursday, friday, saturday, sunday.');
    }
    days = value.weekdays.map((day) => WEEKDAY_NAMES.indexOf(day) + 1);
  }
  let monthDay = null;
  if (value.month_day !== undefined) {
    if (kind !== 'month') throw new ParamsError('repeat.month_day : seulement avec every month.');
    if (!Number.isInteger(value.month_day) || value.month_day < 1 || value.month_day > 31) throw new ParamsError('repeat.month_day : nombre entier de 1 à 31.');
    monthDay = value.month_day;
  }
  return { kind, every, days, monthDay, nth };
}

// Règle et échéance obtenues, comme dans la fiche : échéance donnée par
// Claude gardée ; sinon l'échéance actuelle si elle tombe sur la règle ;
// sinon la première date de la règle à partir d'aujourd'hui (tous les N :
// la prochaine date de la règle « chaque » ; les semaines, mois ou années
// se comptent ensuite à partir d'elle)
export function placeRepeat(spec, { givenDue, currentDue, today }) {
  const base = givenDue ?? currentDue ?? today;
  const byWeek = spec.kind === 'month' && spec.nth ? { nth: spec.nth, weekday: spec.days?.[0] ?? weekdayOf(base) } : {};
  const rule = makeRepeat(spec.kind, { every: spec.every, days: spec.days ?? [weekdayOf(base)], monthDay: spec.monthDay ?? Number(base.slice(8)), ...byWeek });
  if (givenDue) return { rule, dueDate: givenDue };
  if (currentDue && isOccurrence(rule, currentDue, currentDue)) return { rule, dueDate: currentDue };
  return { rule, dueDate: firstOccurrence(withoutInterval(rule), today) };
}
