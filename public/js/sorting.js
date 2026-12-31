// Tri des articles d'une liste, partagé entre le serveur et le téléphone
// (le téléphone s'en sert aussi, et s'en servira hors ligne).
//
// Règles du cahier des charges :
// - liste de courses : articles groupés par rayon, rayons par ordre
//   alphabétique (de la langue de la personne), « Sans rayon » en dernier,
//   rayon vide non affiché ;
// - dans chaque rayon : ordre alphabétique, les articles cochés en bas ;
// - liste « multi » : même chose, groupée par magasin au lieu du rayon,
//   « Sans magasin » en dernier ;
// - tri par allée (option d'une liste de courses à magasin simple,
//   migration 79, maquette design/allees) : les rayons dans l'ordre de leur
//   numéro d'allée dans ce magasin, puis les rayons sans numéro par ordre
//   alphabétique, « Sans rayon » toujours en dernier ;
// - autre liste (tâches…) : un seul groupe, même ordre.
// Chaque téléphone peut aussi choisir un autre tri, liste par liste (voir
// ITEM_SORTS) : seul l'affichage change, jamais les articles.

import { isShoppingList } from './list-types.js';
import { laneOf } from './aisles.js';
import { compareDue } from './due-time.js';
import { translate, getLocale, compareText } from './i18n.js';

// Ordre alphabétique de la langue (« locale » ; sans elle, la langue des
// écrans) : en français, « Épicerie » se range avec les « E », et les
// majuscules ne comptent pas. Le serveur donne toujours la langue de la
// personne qui lira l'ordre (page du lien public : celle du visiteur).
export function compareNames(a, b, locale = getLocale()) {
  return compareText(a, b, { locale, sensitivity: 'base', numeric: true }) || compareText(a, b, { locale });
}

// Vrai si la liste est « multi » : liste de courses dont le magasin est de
// type « multi ». Ses articles sont alors groupés par magasin, sans rayon.
// list : liste telle que décrite par le serveur ({ type, store }).
export function isMultiList(list) {
  return Boolean(isShoppingList(list) && list?.store?.isMulti);
}

// Range des articles par groupe (rayon ou magasin), « sans » en dernier.
// refs : rayons ou magasins connus { id, name } (actifs ou non) ;
// keyOf(item) : identifiant du rayon ou du magasin de l'article.
// rankOf(ref) : numéro d'allée du rayon (tri par allée), ou null ; les
// groupes numérotés passent d'abord, dans l'ordre, et gardent leur numéro
// (lane). Deux rayons dans la même allée : par ordre alphabétique.
function groupBy(items, refs, keyOf, field, locale, rankOf = null) {
  const byItem = (a, b) => (a.checked === b.checked ? compareNames(a.name, b.name, locale) : a.checked ? 1 : -1);
  const refById = new Map(refs.map((ref) => [ref.id, ref]));
  const groups = new Map(); // id du rayon ou du magasin (ou null) -> articles
  for (const item of items) {
    const key = refById.has(keyOf(item)) ? keyOf(item) : null;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.entries()]
    .map(([id, list]) => {
      const lane = id === null || !rankOf ? null : rankOf(refById.get(id));
      return {
        [field]: id === null ? null : { id, name: refById.get(id).name, ...(lane !== null ? { lane } : {}) },
        items: list.sort(byItem),
      };
    })
    .sort((a, b) => {
      if (a[field] === null) return 1;  // « Sans rayon » / « Sans magasin » toujours en dernier
      if (b[field] === null) return -1;
      const ranks = (a[field].lane ?? Infinity) - (b[field].lane ?? Infinity);
      return (Number.isNaN(ranks) ? 0 : ranks) || compareNames(a[field].name, b[field].name, locale);
    });
}

// items : articles non supprimés { name, checked, aisleId, storeId, … }
// aisles : rayons connus { id, name } (actifs ou non)
// isShopping : vrai pour une liste de courses
// options.stores : magasins connus, pour une liste « multi » (options.byStore)
// options.locale : langue de l'ordre alphabétique (sans elle : celle des écrans)
// options.laneStore : magasin simple de la liste quand le tri par allée est
// activé (voir laneStoreOf), sinon null : rayons par ordre alphabétique
// Renvoie [{ aisle: { id, name, lane? } ou null (« Sans rayon »), items: [...] }],
// ou, pour une liste « multi », [{ store: { id, name } ou null (« Sans
// magasin »), items: [...] }].
export function groupItems(items, aisles, isShopping, { byStore = false, stores = [], locale = getLocale(), laneStore = null } = {}) {
  if (!isShopping) {
    const byItem = (a, b) => (a.checked === b.checked ? compareNames(a.name, b.name, locale) : a.checked ? 1 : -1);
    return items.length ? [{ aisle: null, items: [...items].sort(byItem) }] : [];
  }
  if (byStore) return groupBy(items, stores, (item) => item.storeId, 'store', locale);
  const rankOf = laneStore === null ? null : (aisle) => laneOf(aisle, laneStore);
  return groupBy(items, aisles, (item) => item.aisleId, 'aisle', locale, rankOf);
}

// Magasin du tri par allée d'une liste décrite par le serveur ({ type,
// laneSort, store }) : son magasin simple quand l'option est activée, sinon
// null (option désactivée, liste sans magasin, liste « multi », autre type)
export function laneStoreOf(list) {
  if (!isShoppingList(list) || list?.laneSort !== true || !list.store || list.store.isMulti) return null;
  return list.store.id ?? null;
}

// Tri d'une liste (choix de chaque téléphone, par liste) : seulement les
// éléments NON cochés (les cochés restent dans leur zone, voir splitDone).
// Liste de courses : 'aisle' (par défaut : par rayon, ou par magasin dans
// une liste « multi ») ou 'alpha' (à plat, un seul groupe « À acheter »,
// voir sortShopping). Autre liste :
// - 'alpha' : ordre alphabétique, exactement l'ordre d'origine (groupItems) ;
// - 'priority' : trois groupes avec un en-tête, « Priorité élevée »,
//   « Priorité normale », « Priorité basse » (groupe vide : pas d'en-tête),
//   ordre alphabétique dans chaque groupe ;
// - 'due' : une seule liste, échéance la plus proche d'abord (les dates
//   passées en tête), sans échéance à la fin ; à date égale, priorité
//   élevée d'abord, puis ordre alphabétique ;
// - 'person' (attribution activée, décision du 11 novembre 2026) : un groupe
//   par personne avec un en-tête, « Moi » d'abord, puis les autres par ordre
//   alphabétique, puis « Personne » ; ordre alphabétique dans chaque groupe.
//   people : Map(identifiant -> prénom) des membres de la liste ; me : mon
//   identifiant. Une tâche attribuée à quelqu'un qui n'est plus membre va
//   dans « Personne » (le serveur l'y remet aussi).
// Renvoie des groupes comme groupItems : [{ aisle: null, items }] ou, par
// priorité, [{ aisle: null, priority, label, items }].
export const ITEM_SORTS = ['alpha', 'priority', 'due', 'person', 'aisle'];
// Groupes par priorité : [priorité, nom du texte de l'en-tête]
const PRIORITY_GROUPS = [['high', 'regles.tri.prioriteElevee'], ['normal', 'regles.tri.prioriteNormale'], ['low', 'regles.tri.prioriteBasse']];
const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };
const rankOf = (item) => PRIORITY_RANK[item.priority] ?? PRIORITY_RANK.normal;

// options.locale : langue des en-têtes et de l'ordre alphabétique (sans
// elle : celle des écrans)
export function sortTasks(items, sort = 'alpha', { people = new Map(), me = null, locale = getLocale() } = {}) {
  const byName = (a, b) => compareNames(a.name, b.name, locale);
  if (sort === 'person') {
    // Plusieurs personnes : dans « Moi » si j'en fais partie, sinon dans « À
    // plusieurs » ; chacun son tour : la personne de cette fois
    const owner = (item) => {
      if (item.assignMode === 'all') return (item.assignPeople ?? []).includes(me) ? me : 'all';
      return item.assignedTo != null && people.has(item.assignedTo) ? item.assignedTo : null;
    };
    const ids = [...new Set(items.map(owner))];
    const rank = (id) => (id === me ? 0 : id === null ? 3 : id === 'all' ? 2 : 1);
    ids.sort((a, b) => rank(a) - rank(b) || compareNames(people.get(a) ?? '', people.get(b) ?? '', locale));
    return ids.map((id) => ({
      aisle: null,
      person: id,
      label: id === null ? translate(locale, 'regles.tri.personne') : id === me ? translate(locale, 'regles.tri.moi') : id === 'all' ? translate(locale, 'regles.tri.aPlusieurs') : people.get(id),
      items: items.filter((item) => owner(item) === id).sort(byName),
    }));
  }
  if (sort === 'priority') {
    return PRIORITY_GROUPS
      .map(([priority, label]) => ({
        aisle: null,
        priority,
        label: translate(locale, label),
        items: items.filter((item) => (PRIORITY_RANK[item.priority] === undefined ? 'normal' : item.priority) === priority)
          .sort(byName),
      }))
      .filter((group) => group.items.length);
  }
  if (sort === 'due') {
    const byDue = (a, b) => {
      if (Boolean(a.dueDate) !== Boolean(b.dueDate)) return a.dueDate ? -1 : 1; // sans échéance à la fin
      return compareDue(a.dueDate, a.dueTime, b.dueDate, b.dueTime) || rankOf(a) - rankOf(b) || byName(a, b);
    };
    return items.length ? [{ aisle: null, items: [...items].sort(byDue) }] : [];
  }
  return groupItems(items, [], false, { locale });
}

// Liste de courses en ordre alphabétique : tous les articles à plat, sans
// rayon ni magasin, dans un seul groupe repliable « À acheter » (all: true).
// Le rayon et le magasin de chaque article sont gardés : seul l'affichage
// change. Ordre alphabétique de la langue (en français : majuscules et
// accents ignorés).
export function sortShopping(items, { locale = getLocale() } = {}) {
  return items.length ? [{ aisle: null, all: true, label: translate(locale, 'regles.tri.aAcheter'), items: [...items].sort((a, b) => compareNames(a.name, b.name, locale)) }] : [];
}

// Zone des articles cochés (« Dans le panier » / « Terminés ») : les cochés
// quittent leur rayon (ou leur magasin) et vont dans une zone à part, du plus
// récemment coché au plus ancien (checkedAt, posé par le serveur ; à égalité,
// ordre alphabétique). Un rayon dont tous les articles sont cochés n'a plus
// rien à acheter : il disparaît de la partie « à acheter ».
// Renvoie { groups : rayons (ou magasins) des articles à acheter, comme
// groupItems, chacun avec son total (Y du compteur « X/Y » : ses articles à
// acheter ET ses articles cochés) ; done : articles cochés, dans l'ordre de
// la zone }.
// options.sort : tri choisi (sortTasks pour une liste autre que les courses ;
// 'alpha' pour une liste de courses : sortShopping ; sinon par rayon ou par
// magasin) ; options.locale : langue des en-têtes et de l'ordre
// alphabétique (sans elle : celle des écrans)
export function splitDone(items, aisles, isShopping, options = {}) {
  const locale = options.locale ?? getLocale();
  const done = items.filter((item) => item.checked)
    .sort((a, b) => String(b.checkedAt ?? '').localeCompare(String(a.checkedAt ?? '')) || compareNames(a.name, b.name, locale));
  const toDo = items.filter((item) => !item.checked);
  const arrange = (list) => {
    if (!isShopping && options.sort) return sortTasks(list, options.sort, { ...options, locale });
    if (isShopping && options.sort === 'alpha') return sortShopping(list, { locale });
    return groupItems(list, aisles, isShopping, { ...options, locale });
  };
  const groups = arrange(toDo);
  // Les mêmes groupes avec les cochés : un coché compte dans le groupe
  // (rayon, magasin ou priorité) qu'il avait avant d'être coché
  const totals = new Map(arrange(items).map((group) => [groupId(group), group.items.length]));
  for (const group of groups) group.total = totals.get(groupId(group)) ?? group.items.length;
  return { groups, done };
}

// Identifiant d'un groupe : « À acheter », priorité, magasin ou rayon (« » : sans)
function groupId(group) {
  if (group.all) return 'tous';
  if (group.priority) return `p:${group.priority}`;
  if ('person' in group) return `u:${group.person ?? ''}`;
  if ('store' in group) return `s:${group.store?.id ?? ''}`;
  return `a:${group.aisle?.id ?? ''}`;
}
