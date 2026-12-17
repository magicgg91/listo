// Suivi des prix d'une liste d'envies (maquettes design/suivi-prix) :
// règles communes au téléphone et au serveur (server/price-watch.js), sans
// rien afficher. Les écrans sont dans screens/price-watch.js.
//
// - la liste d'envies suit les prix (option « Suivre les prix », du
//   propriétaire), vérifiés toutes les N heures (6 heures à 30 jours) ;
// - pour chaque souhait avec un lien, le serveur garde le dernier relevé
//   ({ status, host, method, checkedAt, foundCents, follow, history }) et
//   l'historique des seuls changements de prix ([centimes, date]…) ;
// - follow : null tant que personne n'a répondu à « Prix trouvé sur la
//   page » ; vrai (« Utiliser ce prix ») : le prix indicatif suit chaque
//   changement ; faux (« Non merci ») : le prix est suivi, sans toucher au
//   prix indicatif ;
// - « Me prévenir d'une baisse », pour soi seul : réglage de la liste (au
//   départ oui) et du souhait (« Comme la liste », « Oui », « Non »).

export const PRICE_EVERY_MIN = 6; // heures
export const PRICE_EVERY_MAX = 720; // 30 jours
export const PRICE_EVERY_DEFAULT = 12;
// Pastille de baisse dans la liste : pendant 7 jours
export const PRICE_DROP_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// Fréquence choisie dans « Vérifier le prix » : « Toutes les [N] [heures |
// jours] ». Bornes de N pour chaque unité (6 à 48 heures, 1 à 30 jours).
export const PRICE_EVERY_UNITS = {
  hours: { min: 6, max: 48 },
  days: { min: 1, max: 30 },
};

// Fréquence enregistrée (en heures) → { unit, count } pour l'écran : en
// jours quand elle tombe juste (24, 48, 72… heures), sinon en heures
export function everyParts(hours) {
  const value = Number.isInteger(hours) && hours >= PRICE_EVERY_MIN && hours <= PRICE_EVERY_MAX ? hours : PRICE_EVERY_DEFAULT;
  if (value % 24 === 0) return { unit: 'days', count: value / 24 };
  return { unit: 'hours', count: Math.min(value, PRICE_EVERY_UNITS.hours.max) };
}

// N ramené dans les bornes de son unité
export function clampEvery(unit, count) {
  const bounds = PRICE_EVERY_UNITS[unit] ?? PRICE_EVERY_UNITS.hours;
  const value = Number.isInteger(count) ? count : bounds.min;
  return Math.min(bounds.max, Math.max(bounds.min, value));
}

// { unit, count } → heures enregistrées
export function everyHours(unit, count) {
  const safeUnit = PRICE_EVERY_UNITS[unit] ? unit : 'hours';
  const value = clampEvery(safeUnit, count);
  return safeUnit === 'days' ? value * 24 : value;
}

// Le relevé d'un souhait (copie locale), ou null
export const priceOf = (data, itemId) => data?.prices?.items?.[itemId] ?? null;

// Le dernier changement : { cents, diff, at } (diff : écart avec le prix
// d'avant, en centimes ; null pour le premier relevé), ou null sans relevé
export function lastChange(price) {
  const history = price?.history ?? [];
  if (!history.length) return null;
  const [cents, at] = history.at(-1);
  const before = history.length > 1 ? history.at(-2)[0] : null;
  return { cents, at, diff: before === null ? null : cents - before };
}

// Tous les changements, du plus récent au plus ancien : [{ cents, at, diff }]
export function priceChanges(price) {
  const history = price?.history ?? [];
  return history.map(([cents, at], i) => ({ cents, at, diff: i ? cents - history[i - 1][0] : null })).reverse();
}

// Baisse à montrer dans la liste : l'écart (négatif, en centimes) si le
// dernier changement est une baisse de moins de 7 jours, sinon null (une
// hausse ne se montre que dans la fiche)
export function recentDrop(price, now = Date.now()) {
  const change = lastChange(price);
  if (!change || change.diff === null || change.diff >= 0) return null;
  const at = new Date(change.at).getTime();
  if (Number.isNaN(at) || now - at > PRICE_DROP_DAYS * DAY_MS) return null;
  return change.diff;
}

// Ce que la fiche montre pour un souhait dont la liste suit les prix :
// - 'waiting' : pas encore de relevé (lien tout neuf) ;
// - 'found' : un premier prix trouvé, personne n'a encore répondu ;
// - 'failed' : aucun prix trouvé jusqu'ici (site qui refuse, page sans prix) ;
// - 'watched' : prix suivi (avec son historique).
export function priceStage(price) {
  if (!price) return 'waiting';
  if (price.follow === null && !price.history?.length) return price.foundCents ? 'found' : 'failed';
  if (price.follow === null && price.foundCents && price.status === 'ok') return 'found';
  return price.history?.length ? 'watched' : 'failed';
}

// « Me prévenir d'une baisse », pour moi : own (réglage du souhait : vrai,
// faux, ou null « Comme la liste »), list (réglage de la liste, oui au
// départ) et wants (ce qui s'applique)
export function priceAlertFor(data, listId, itemId) {
  const alerts = data?.prices?.alerts ?? {};
  const list = alerts.lists?.[listId] !== false;
  const own = typeof alerts.items?.[itemId] === 'boolean' ? alerts.items[itemId] : null;
  return { own, list, wants: own ?? list };
}

// Prévenu des baisses de prix pour cette liste (menu ⋮) ?
export const listPriceAlert = (data, listId) => data?.prices?.alerts?.lists?.[listId] !== false;

// La liste suit-elle les prix ?
export const watchesPrices = (list) => Boolean(list && list.type === 'wishes' && list.priceWatch === true);
