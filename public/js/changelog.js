// Journal « Quoi de neuf » (décisions du propriétaire du 10 décembre 2026,
// carte « Journal des versions « Quoi de neuf » à chaque mise à jour »).
//
// Les entrées sont écrites à chaque PR dans public/changelog.json, en
// français et en anglais, en phrases simples, et livrées avec l'image :
//   { "entries": [ { "version": 248, "date": "2026-12-10", "items": [
//       { "kind": "new", "admin": true, "fr": "…", "en": "…" } ] } ] }
// - version : le numéro de la version du service worker (public/sw.js,
//   « v248 ») qui a apporté ces changements ; la plus récente d'abord, et la
//   première est toujours celle de public/sw.js (garde-fou :
//   test/quoi-de-neuf.test.js) ;
// - kind : « new » (Nouveau), « better » (Amélioré), « fix » (Corrigé) ;
// - admin : vrai pour une ligne montrée à l'Admin seulement.
//
// Règles pures, communes au téléphone et au serveur. Le même contrôle
// (cleanChangelog) vaut pour le fichier installé et pour celui de la
// version suivante, lu sur GitHub par le serveur pour l'Admin : rien
// d'autre que ces champs, du texte simple (jamais de HTML), des longueurs
// bornées.

export const CHANGE_KINDS = ['new', 'better', 'fix'];
export const TEXT_MAX = 300;      // caractères d'une ligne, par langue
export const ITEMS_MAX = 20;      // lignes d'une mise à jour
export const ENTRIES_MAX = 500;   // mises à jour gardées dans le fichier
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
// Texte simple : non vide, pas trop long, sans « < » ni caractère de contrôle
// (affiché avec textContent de toute façon)
// eslint-disable-next-line no-control-regex
const goodText = (value) => typeof value === 'string' && value.trim() !== '' && value.length <= TEXT_MAX && !/[<\u0000-\u001f]/.test(value);

// Une ligne valable, recopiée champ par champ, ou null
function cleanItem(item) {
  if (!isObject(item) || !CHANGE_KINDS.includes(item.kind) || !goodText(item.fr) || !goodText(item.en)) return null;
  if (item.admin !== undefined && typeof item.admin !== 'boolean') return null;
  return { kind: item.kind, admin: item.admin === true, fr: item.fr, en: item.en };
}

// Une mise à jour valable, recopiée champ par champ, ou null
function cleanEntry(entry) {
  if (!isObject(entry) || !Number.isInteger(entry.version) || entry.version < 1) return null;
  if (typeof entry.date !== 'string' || !DATE.test(entry.date) || Number.isNaN(Date.parse(`${entry.date}T00:00:00Z`))) return null;
  if (!Array.isArray(entry.items) || entry.items.length < 1 || entry.items.length > ITEMS_MAX) return null;
  const items = entry.items.map(cleanItem);
  if (items.includes(null)) return null;
  return { version: entry.version, date: entry.date, items };
}

// Journal entier valable (les mises à jour, la plus récente d'abord, aux
// numéros strictement décroissants), ou null s'il y a la moindre erreur
export function cleanChangelog(data) {
  if (!isObject(data) || !Array.isArray(data.entries) || data.entries.length > ENTRIES_MAX) return null;
  const entries = data.entries.map(cleanEntry);
  if (entries.includes(null)) return null;
  if (entries.some((entry, i) => i > 0 && entry.version >= entries[i - 1].version)) return null;
  return entries;
}

// Ce que voit un compte : les lignes « Admin » pour l'Admin seulement ; une
// mise à jour sans ligne pour lui disparaît
export function entriesFor(entries, admin) {
  return entries
    .map((entry) => ({ ...entry, items: entry.items.filter((item) => admin || !item.admin) }))
    .filter((entry) => entry.items.length);
}

// Numéro de la plus récente mise à jour qui a quelque chose pour ce compte
// (0 : aucune)
export const latestFor = (entries, admin) => entriesFor(entries, admin)[0]?.version ?? 0;

// Numéro de la plus récente mise à jour, pour tout le monde (0 : aucune)
export const newestVersion = (entries) => entries[0]?.version ?? 0;

// Mises à jour plus récentes que la version installée (« installed », le
// numéro de la plus récente du fichier installé) : ce qu'apporte la version
// suivante, pour l'Admin
export const upcomingEntries = (entries, installed) => entries.filter((entry) => entry.version > installed);

// Texte d'une ligne dans la langue de l'écran (le français sinon)
export const itemText = (item, locale) => (locale === 'en' ? item.en : item.fr);

// État « Quoi de neuf » d'un compte, tel que le donne la synchronisation :
// { latest, date, seen, dismissed } (numéros, et date de « latest »). seen : « Quoi de neuf » ouvert
// jusqu'à cette mise à jour ; dismissed : bandeau de l'Accueil fermé jusque-là.
// Bandeau : une mise à jour plus récente que les deux ; pastille (À propos,
// Réglages) : plus récente que la page ouverte. Rien de nouveau pour ce
// compte : ni l'un ni l'autre.
export function changelogNews(value) {
  const latest = Number.isInteger(value?.latest) ? value.latest : 0;
  const seen = Number.isInteger(value?.seen) ? value.seen : latest;
  const dismissed = Number.isInteger(value?.dismissed) ? value.dismissed : latest;
  return { latest, banner: latest > Math.max(seen, dismissed), chip: latest > seen };
}

// Modification « account.changelog » valable ? { seen?, dismissed? } : des
// entiers positifs ou nuls, au moins un des deux. Renvoie le nom du texte
// de refus, ou null.
export function changelogChangeProblem(change) {
  const { seen, dismissed } = change ?? {};
  if (seen === undefined && dismissed === undefined) return 'ops.rienAModifier';
  for (const value of [seen, dismissed]) {
    if (value !== undefined && (!Number.isInteger(value) || value < 0)) return 'ops.quoiDeNeufInvalide';
  }
  return null;
}

// Applique une modification valable : les numéros ne font que monter
// (jamais au-delà de « newest », la plus récente du fichier installé)
export function applyChangelogChange(state, change, newest) {
  const up = (current, value) => (value === undefined ? current : Math.max(current, Math.min(value, newest)));
  return { ...state, seen: up(state.seen, change.seen), dismissed: up(state.dismissed, change.dismissed) };
}
