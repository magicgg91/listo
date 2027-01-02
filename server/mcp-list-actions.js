// Outils MCP des actions sur les listes (choix du 2 janvier 2027 : un
// assistant IA fait tout ce que fait l'application, sauf partager, changer
// un droit, le type ou le bénéficiaire d'une liste d'envies, gérer le lien
// public et effacer pour de bon).
//
// Écriture (connexion « Lecture et écriture » seulement, portée lists:write) :
// - delete_items : supprime des éléments (comme « Supprimer ») ;
// - remove_checked : « Retirer du panier » / « Retirer les terminés » ;
// - uncheck_all : « Tout remettre à acheter » / « Tout rouvrir » ;
// - duplicate_list : « Dupliquer » (pas une liste d'envies) ;
// - archive_list : archiver ou désarchiver (propriétaire) ;
// - hide_frequent_item : retirer un article de « Souvent ajoutés » ;
// - set_aisle_numbers : numéros d'allée des rayons du magasin de la liste ;
// - check_price : « Vérifier » le prix d'un souhait suivi, tout de suite ;
// - answer_found_price : « Utiliser ce prix » / « Non merci » ;
// - reserve_item, cancel_reservation : réserver un souhait (ou participer
//   à une réservation ouverte) et retirer sa participation, sur la liste
//   d'envies d'un autre (jamais le bénéficiaire).
//
// Réservations (règle critique de server/reservations.js) : le service de
// l'application fait tout, et refuse le bénéficiaire AVANT de lire quoi que
// ce soit des réservations, toujours avec le même message : l'outil rend
// donc au bénéficiaire exactement la même réponse, qu'un souhait soit
// réservé ou non. Ici, rien n'est lu des réservations ; la réponse donne
// seulement le résultat de l'action du compte (pas les autres
// participants). Aucun journal de sécurité (lisible par l'Admin, qui peut
// être le bénéficiaire) : log vide.
//
// Règles :
// - contrôles dans cet ordre : listes utilisées par le compte (listsRefusal,
//   fait par server/mcp-tools.js) ; portée ; liste de la connexion dont le
//   compte est membre (sinon « Liste introuvable. ») ; liste archivée
//   (lecture seule, sauf pour la désarchiver ou la dupliquer) ; droit ;
// - écritures par le MÊME chemin que l'application (ctx.lists.applyOps,
//   source 'mcp', ou le service de la route) : mêmes droits, temps réel,
//   Nouveautés, journal ;
// - réponses construites champ par champ ; rien des réservations ;
// - jamais un nom d'élément ni de liste dans le journal (des nombres).

import crypto from 'node:crypto';
import { normalizeItemName } from '../public/js/history.js';
import { isShoppingList, isWishList } from '../public/js/list-types.js';
import { READ_ONLY, ARCHIVED, OpError } from './lists.js';
import { saveLanes } from './routes/lanes.js';
import { translate } from '../public/js/i18n.js';

const inFrench = (key, params) => translate('fr', key, params);
const HOUR = 60 * 60 * 1000;
const NOTHING_WRITTEN = 'Rien n\'a été écrit.';

export const DELETE_MAX = 20;            // éléments par delete_items
export const DELETES_PER_HOUR = 100;     // éléments supprimés, par heure et par connexion
export const NOT_IN_LIST = 'élément introuvable dans cette liste';
export const OWNER_ONLY = inFrench('ops.proprietaireSeulement');
export const SHOPPING_ONLY = `Seulement dans une liste de courses. ${NOTHING_WRITTEN}`;
export const ONE_STORE_ONLY = `Seulement dans une liste de courses à magasin simple (pas « multi », pas sans magasin). ${NOTHING_WRITTEN}`;
export const DUPLICATE_NEEDS_ALL_LISTS = `Une connexion « Certaines listes » ne crée pas de liste. ${NOTHING_WRITTEN}`;

const LIST_ID = { type: 'string', description: 'Identifiant de la liste (donné par list_lists).' };
const ITEM_ID = { type: 'string', description: 'Identifiant de l\'élément (donné par read_list).' };
const WRITE_NOTE = 'Exige une connexion « Lecture et écriture ».';

export const LIST_ACTION_TOOLS = [
  {
    name: 'delete_items',
    title: 'Supprimer des éléments',
    description: `Supprime 1 à ${DELETE_MAX} éléments d'une liste (identifiants donnés par read_list), pour toutes les personnes de la liste, comme « Supprimer » dans Listo. Une tâche principale part avec ses sous-tâches. Demandez toujours confirmation à la personne avant, en citant les éléments. Un identifiant inconnu ou d'une autre liste est ignoré (la réponse le dit). ${DELETES_PER_HOUR} éléments par heure au plus. ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: {
      type: 'object',
      properties: { list_id: LIST_ID, item_ids: { type: 'array', minItems: 1, maxItems: DELETE_MAX, items: { type: 'string' }, description: 'Identifiants des éléments.' } },
      required: ['list_id', 'item_ids'],
      additionalProperties: false,
    },
    annotations: { title: 'Supprimer des éléments', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'remove_checked',
    title: 'Retirer les éléments cochés',
    description: `Supprime tous les éléments cochés d'une liste, comme « Retirer du panier » (courses) ou « Retirer les terminés » (tâches) dans Listo. Demandez confirmation à la personne avant. La réponse donne le nombre d'éléments retirés. ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: { type: 'object', properties: { list_id: LIST_ID }, required: ['list_id'], additionalProperties: false },
    annotations: { title: 'Retirer les éléments cochés', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'uncheck_all',
    title: 'Tout décocher',
    description: `Décoche tous les éléments cochés d'une liste, comme « Tout remettre à acheter » ou « Tout rouvrir » dans Listo. La réponse donne le nombre d'éléments décochés. ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: { type: 'object', properties: { list_id: LIST_ID }, required: ['list_id'], additionalProperties: false },
    annotations: { title: 'Tout décocher', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'duplicate_list',
    title: 'Dupliquer une liste',
    description: `Crée une copie d'une liste de courses ou de tâches (jamais une liste d'envies), au nom du compte, qui en devient le propriétaire ; elle n'est partagée avec personne. name : le nom de la copie ; with_items (true par défaut) : copier aussi les éléments, tous à faire (sans photo, sans attribution). Une liste archivée peut être dupliquée. Une connexion « Certaines listes » ne duplique pas. La réponse donne list_id de la copie. ${WRITE_NOTE} Propriétaire ou « Peut modifier ».`,
    inputSchema: {
      type: 'object',
      properties: { list_id: LIST_ID, name: { type: 'string', description: 'Nom de la copie (1 à 100 caractères).' }, with_items: { type: 'boolean', description: 'Copier les éléments (true par défaut).' } },
      required: ['list_id', 'name'],
      additionalProperties: false,
    },
    annotations: { title: 'Dupliquer une liste', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'archive_list',
    title: 'Archiver ou désarchiver une liste',
    description: `Archive (archived: true) ou désarchive (archived: false) une liste (propriétaire seulement). Archivée, elle reste lisible mais en lecture seule pour tout le monde, ses rappels ne partent plus et son lien public est suspendu ; rien n'est effacé. list_lists la donne avec archived: true. Demandez confirmation avant d'archiver. ${WRITE_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: { list_id: LIST_ID, archived: { type: 'boolean', description: 'true : archiver ; false : désarchiver.' } },
      required: ['list_id', 'archived'],
      additionalProperties: false,
    },
    annotations: { title: 'Archiver ou désarchiver une liste', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'hide_frequent_item',
    title: 'Retirer un article de « Souvent ajoutés »',
    description: `Retire un article des suggestions « Souvent ajoutés » d'une liste de courses, pour toute la famille, dans le ou les magasins de cette liste ; il revient s'il est de nouveau ajouté. name : le nom de l'article. ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: { type: 'object', properties: { list_id: LIST_ID, name: { type: 'string', description: 'Nom de l\'article.' } }, required: ['list_id', 'name'], additionalProperties: false },
    annotations: { title: 'Retirer un article de « Souvent ajoutés »', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'set_aisle_numbers',
    title: 'Numéroter les allées',
    description: `Donne le numéro d'allée (1 à 999) des rayons du magasin d'une liste de courses à magasin simple, pour le « Tri par allée » : lanes, une liste de { aisle, lane } où aisle est le nom d'un rayon pris dans list.aisles de read_list (accents et majuscules ignorés ; jamais un rayon inventé) et lane le numéro, ou null pour l'effacer. Les numéros valent pour ce magasin dans toutes les listes de la famille. Un rayon inconnu refuse l'appel entier. La réponse donne les numéros du magasin (nom du rayon -> numéro). ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: {
      type: 'object',
      properties: {
        list_id: LIST_ID,
        lanes: {
          type: 'array', minItems: 1, maxItems: 100,
          items: { type: 'object', properties: { aisle: { type: 'string', description: 'Nom du rayon.' }, lane: { type: ['integer', 'null'], minimum: 1, maximum: 999, description: 'Numéro d\'allée (null : l\'effacer).' } }, required: ['aisle', 'lane'], additionalProperties: false },
          description: 'Rayons et numéros.',
        },
      },
      required: ['list_id', 'lanes'],
      additionalProperties: false,
    },
    annotations: { title: 'Numéroter les allées', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'check_price',
    title: 'Vérifier le prix d\'un souhait',
    description: `Relit tout de suite la page du lien d'un souhait dont la liste suit les prix (list.price_watch dans read_list), comme « Vérifier » dans Listo. La lecture continue en arrière-plan : relisez la liste avec read_list quelques secondes après ; price_tracking donne le résultat (found_price : un prix trouvé que la personne n'a pas encore accepté). Plafond du compte, commun avec l'application. ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: { type: 'object', properties: { list_id: LIST_ID, item_id: ITEM_ID }, required: ['list_id', 'item_id'], additionalProperties: false },
    annotations: { title: 'Vérifier le prix d\'un souhait', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'answer_found_price',
    title: 'Répondre au prix trouvé',
    description: `Répond au prix trouvé d'un souhait (price_tracking.found_price dans read_list) : accept: true, « Utiliser ce prix » (le prix indicatif prend le prix trouvé, pour tout le monde) ; accept: false, « Non merci » (le prix reste, et Listo continue de suivre). Demandez d'abord à la personne. ${WRITE_NOTE} Droit de modifier la liste.`,
    inputSchema: {
      type: 'object',
      properties: { list_id: LIST_ID, item_id: ITEM_ID, accept: { type: 'boolean', description: 'true : utiliser ce prix ; false : non merci.' } },
      required: ['list_id', 'item_id', 'accept'],
      additionalProperties: false,
    },
    annotations: { title: 'Répondre au prix trouvé', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'reserve_item',
    title: 'Réserver un souhait',
    description: `Réserve un souhait d'une liste d'envies pour le compte (identifiants donnés par list_lists et read_list), comme « Réserver » dans Listo : un souhait libre devient réservé par le compte (open: true l'ouvre à d'autres participants, « Ouvert à d'autres » ; fermé par défaut) ; un souhait déjà réservé et ouvert : le compte y participe. Le bénéficiaire de la liste ne le sait jamais. Le bénéficiaire lui-même ne réserve pas les souhaits de sa liste. Un souhait déjà reçu (coché) ou réservé et fermé : refusé. Demandez d'abord à la personne. ${WRITE_NOTE} Un membre en lecture seule de la liste peut réserver.`,
    inputSchema: {
      type: 'object',
      properties: { list_id: LIST_ID, item_id: ITEM_ID, open: { type: 'boolean', description: 'Souhait libre : true l\'ouvre à d\'autres participants (false par défaut).' } },
      required: ['list_id', 'item_id'],
      additionalProperties: false,
    },
    annotations: { title: 'Réserver un souhait', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'cancel_reservation',
    title: 'Retirer sa réservation',
    description: `Retire la participation du compte à la réservation d'un souhait, comme « Ne plus participer » dans Listo ; le dernier participant qui part rend le souhait libre. Seulement sa propre participation, jamais celle d'un autre. Demandez d'abord à la personne. ${WRITE_NOTE}`,
    inputSchema: { type: 'object', properties: { list_id: LIST_ID, item_id: ITEM_ID }, required: ['list_id', 'item_id'], additionalProperties: false },
    annotations: { title: 'Retirer sa réservation', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
];
export const LIST_ACTION_TOOL_NAMES = LIST_ACTION_TOOLS.map((tool) => tool.name);
// Outils jamais écrits dans le journal de sécurité (server/mcp.js,
// server/api-v1.js) : comme les réservations de l'application, rien ne
// doit y paraître (l'Admin, qui le lit, peut être le bénéficiaire)
export const UNLOGGED_TOOLS = new Set(['reserve_item', 'cancel_reservation']);

export function createMcpListActionTools(ctx, { ParamsError, clip, READ_ONLY_GRANT, LIST_NOT_FOUND }) {
  const inGrant = (grant, listId) => grant.allLists || grant.listIds.includes(listId);

  // Plafond des suppressions (en mémoire) : connexion -> heures
  const deletes = new Map();
  const recent = (grantId) => {
    const time = ctx.now();
    const kept = (deletes.get(grantId) ?? []).filter((at) => time - at < HOUR);
    if (kept.length) deletes.set(grantId, kept);
    else deletes.delete(grantId);
    return kept;
  };

  // --- Arguments (forme seulement ; sinon -32602) ---
  const idOf = (value, key) => {
    if (typeof value !== 'string' || !value || value.length > 100) throw new ParamsError(`${key} : texte attendu.`);
    return value.toLowerCase();
  };
  const textOf = (value, key) => {
    if (typeof value !== 'string') throw new ParamsError(`${key} : texte attendu.`);
    return value;
  };
  const boolOf = (value, key, { optional = false } = {}) => {
    if (optional && value === undefined) return undefined;
    if (typeof value !== 'boolean') throw new ParamsError(`${key} : vrai ou faux attendu.`);
    return value;
  };

  // La liste, dans l'ordre des contrôles : portée, liste de la connexion,
  // archivée (sauf archivedOk), droit (modifier, ou propriétaire)
  function target({ user, grant }, listId, { owner = false, archivedOk = false } = {}) {
    if (!grant.scope.includes('lists:write')) return { error: READ_ONLY_GRANT };
    const read = inGrant(grant, listId) ? ctx.lists.readList(user, listId) : null;
    if (!read) return { error: LIST_NOT_FOUND };
    if (owner) {
      if (!read.list.isOwner) return { error: `${OWNER_ONLY} ${NOTHING_WRITTEN}` };
    } else {
      if (read.list.archivedAt && !archivedOk) return { error: `${inFrench(ARCHIVED)} ${NOTHING_WRITTEN}` };
      if (!read.list.canEdit && !read.list.isOwner) return { error: `${inFrench(READ_ONLY)} ${NOTHING_WRITTEN}` };
    }
    return { read };
  }
  const itemsOf = (read) => read.groups.flatMap((group) => group.items);

  // Une opération de l'application, source 'mcp' ; { error } si refusée
  function apply(user, op) {
    const [outcome] = ctx.lists.applyOps(user, [{ id: crypto.randomUUID(), ...op }], { source: 'mcp' });
    return outcome.status === 200 ? outcome : { error: outcome.error };
  }
  const done = (outcome, data, log) => (outcome.error ? { error: `${outcome.error} ${NOTHING_WRITTEN}` } : { data, count: 1, log });

  function deleteItems(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const ids = args.item_ids;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > DELETE_MAX || !ids.every((id) => typeof id === 'string' && id && id.length <= 100)) {
      throw new ParamsError(`item_ids : 1 à ${DELETE_MAX} identifiants (texte) attendus.`);
    }
    const found = target(access, listId);
    if (found.error) return found;
    const { read } = found;
    const inList = new Map(itemsOf(read).map((item) => [item.id, item]));
    const wanted = [...new Set(ids.map((id) => id.toLowerCase()))];
    const toDelete = wanted.filter((id) => inList.has(id));
    const already = recent(access.grant.id);
    if (already.length + toDelete.length > DELETES_PER_HOUR) {
      return { error: `Plafond atteint : ${DELETES_PER_HOUR} éléments supprimés par heure et par connexion (encore ${Math.max(0, DELETES_PER_HOUR - already.length)} possibles). ${NOTHING_WRITTEN}` };
    }
    const results = [];
    const gone = new Set();
    for (const id of wanted) {
      if (!inList.has(id)) {
        results.push({ id: clip(id, 64), status: 'ignored', reason: NOT_IN_LIST });
        continue;
      }
      // Déjà partie avec sa principale (même appel)
      if (gone.has(id)) {
        results.push({ id, status: 'deleted' });
        continue;
      }
      const outcome = apply(access.user, { type: 'item.delete', itemId: id });
      if (outcome.error) results.push({ id, status: 'ignored', reason: outcome.error });
      else {
        results.push({ id, status: 'deleted' });
        already.push(ctx.now());
        for (const child of itemsOf(read)) if (child.parentId === id) gone.add(child.id);
      }
    }
    if (already.length) deletes.set(access.grant.id, already);
    const deleted = results.filter((r) => r.status === 'deleted').length;
    return { data: { list_id: read.list.id, results, deleted, ignored: results.length - deleted }, count: deleted, log: { deleted, ignored: results.length - deleted } };
  }

  function removeChecked(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const found = target(access, listId);
    if (found.error) return found;
    const outcome = apply(access.user, { type: 'list.removeChecked', listId });
    return done(outcome, { list_id: listId, removed: outcome.removed ?? 0 }, { removed: outcome.removed ?? 0 });
  }

  function uncheckAll(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const found = target(access, listId);
    if (found.error) return found;
    const outcome = apply(access.user, { type: 'list.uncheckAll', listId });
    return done(outcome, { list_id: listId, unchecked: outcome.reopened ?? 0 }, { unchecked: outcome.reopened ?? 0 });
  }

  function duplicateList(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const name = textOf(args.name, 'name');
    const withItems = boolOf(args.with_items, 'with_items', { optional: true }) ?? true;
    if (!access.grant.scope.includes('lists:write')) return { error: READ_ONLY_GRANT };
    if (!access.grant.allLists) return { error: DUPLICATE_NEEDS_ALL_LISTS };
    const found = target(access, listId, { archivedOk: true });
    if (found.error) return found;
    if (isWishList(found.read.list)) return { error: `${inFrench('ops.enviesNonDupliquees')} ${NOTHING_WRITTEN}` };
    // Même plafond que l'application (duplications par compte)
    if (!ctx.duplicates.take(access.user.id)) return { error: `${inFrench('ops.tropDeDuplications')} ${NOTHING_WRITTEN}` };
    let copy;
    try {
      copy = ctx.lists.duplicateList(access.user, listId, { name, withItems });
    } catch (err) {
      if (err instanceof OpError) return { error: `${inFrench(err.key, err.params)} ${NOTHING_WRITTEN}` };
      throw err;
    }
    const list = copy.list ?? copy;
    return { data: { list_id: list.id, status: 'created', name: clip(list.name, 100), item_count: itemsOf(ctx.lists.readList(access.user, list.id)).length }, count: 1, log: { created: 1 } };
  }

  function archiveList(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const archived = boolOf(args.archived, 'archived');
    const found = target(access, listId, { owner: true });
    if (found.error) return found;
    if (Boolean(found.read.list.archivedAt) === archived) return { data: { list_id: listId, status: 'unchanged', archived }, count: 0, log: { changed: 0 } };
    const outcome = apply(access.user, { type: 'list.archive', listId, archived });
    return done(outcome, { list_id: listId, status: archived ? 'archived' : 'unarchived', archived }, { changed: 1 });
  }

  function hideFrequent(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const name = textOf(args.name, 'name');
    const found = target(access, listId);
    if (found.error) return found;
    if (!isShoppingList(found.read.list)) return { error: SHOPPING_ONLY };
    const outcome = apply(access.user, { type: 'habitual.hide', listId, name });
    return done(outcome, { list_id: listId, status: 'hidden' }, { hidden: 1 });
  }

  function setAisleNumbers(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const lanes = args.lanes;
    if (!Array.isArray(lanes) || lanes.length < 1 || lanes.length > 100) throw new ParamsError('lanes : 1 à 100 { aisle, lane } attendus.');
    for (const entry of lanes) {
      if (!entry || typeof entry !== 'object' || typeof entry.aisle !== 'string') throw new ParamsError('lanes : { aisle (texte), lane } attendus.');
      if (entry.lane !== null && (!Number.isInteger(entry.lane) || entry.lane < 1 || entry.lane > 999)) throw new ParamsError('lanes : lane, nombre entier de 1 à 999, ou null.');
    }
    const found = target(access, listId);
    if (found.error) return found;
    const { list } = found.read;
    if (!isShoppingList(list) || !list.store || list.store.isMulti) return { error: ONE_STORE_ONLY };
    const choices = ctx.lists.activeAisles(list.store.id);
    const byName = new Map(choices.map((aisle) => [normalizeItemName(aisle.name), aisle]));
    const wanted = {};
    for (const entry of lanes) {
      const aisle = byName.get(normalizeItemName(entry.aisle));
      if (!aisle) return { error: `Rayon inconnu, désactivé ou que cette liste ne propose pas : « ${clip(entry.aisle.trim(), 50)} ». Rayons disponibles : ${choices.map((a) => a.name).join(', ') || 'aucun'}. ${NOTHING_WRITTEN}` };
      wanted[aisle.id] = entry.lane;
    }
    let saved;
    try {
      saved = saveLanes(ctx, list.store.id, { lanes: wanted }, { user: access.user.username, source: 'mcp' });
    } catch (err) {
      if (err instanceof OpError) return { error: `${inFrench(err.key, err.params)} ${NOTHING_WRITTEN}` };
      throw err;
    }
    const names = new Map(ctx.lists.allAisles().map((aisle) => [aisle.id, aisle.name]));
    const numbers = {};
    for (const [aisleId, lane] of Object.entries(saved.lanes)) if (names.has(Number(aisleId))) numbers[clip(names.get(Number(aisleId)), 100)] = lane;
    return { data: { list_id: listId, aisle_numbers: numbers }, count: 1, log: { aisles: lanes.length } };
  }

  // Souhait de la liste (liste d'envies)
  function wish(access, args) {
    const listId = idOf(args.list_id, 'list_id');
    const itemId = idOf(args.item_id, 'item_id');
    const found = target(access, listId);
    if (found.error) return found;
    if (!isWishList(found.read.list)) return { error: `Seulement dans une liste d'envies. ${NOTHING_WRITTEN}` };
    if (!itemsOf(found.read).some((item) => item.id === itemId)) return { error: `Élément introuvable dans cette liste. ${NOTHING_WRITTEN}` };
    return { listId, itemId };
  }

  function checkPrice(access, args) {
    const found = wish(access, args);
    if (found.error) return found;
    try {
      ctx.prices.startCheck(access.user, found.itemId);
    } catch (err) {
      if (err instanceof OpError) return { error: `${inFrench(err.key, err.params)} ${NOTHING_WRITTEN}` };
      throw err;
    }
    return { data: { list_id: found.listId, item_id: found.itemId, status: 'started' }, count: 1, log: { started: 1 } };
  }

  function answerPrice(access, args) {
    const accept = boolOf(args.accept, 'accept');
    const found = wish(access, args);
    if (found.error) return found;
    const outcome = apply(access.user, { type: 'price.follow', itemId: found.itemId, follow: accept });
    return done(outcome, { list_id: found.listId, item_id: found.itemId, status: accept ? 'accepted' : 'declined' }, { answered: 1 });
  }

  // Réservations : portée, liste de la connexion, souhait de CETTE liste
  // (sinon le refus « introuvable » du service, le même pour tous) ; puis le
  // service de l'application (membre, liste d'envies, bénéficiaire refusé
  // avant toute lecture des réservations)
  const itemListOf = ctx.db.prepare('SELECT list_id FROM items WHERE id = ? AND deleted_at IS NULL').pluck();
  function reservation(access, args, action) {
    const listId = idOf(args.list_id, 'list_id');
    const itemId = idOf(args.item_id, 'item_id');
    const open = boolOf(args.open, 'open', { optional: true });
    if (!access.grant.scope.includes('lists:write')) return { error: READ_ONLY_GRANT };
    if (!inGrant(access.grant, listId)) return { error: LIST_NOT_FOUND };
    const notFound = `${inFrench('liens.envies.introuvable')} ${NOTHING_WRITTEN}`;
    if (itemListOf.get(itemId) !== listId) return { error: notFound };
    let result;
    try {
      result = action(itemId, open);
    } catch (err) {
      if (err instanceof OpError) return { error: `${inFrench(err.key, err.params)} ${NOTHING_WRITTEN}` };
      throw err;
    }
    return { result, listId, itemId };
  }
  function reserveItem(access, args) {
    const done = reservation(access, args, (itemId, open) => ctx.reservations.reserve(access.user, itemId, open === undefined ? {} : { open }));
    if (done.error) return done;
    const state = done.result.reservation;
    const joined = (state?.participants.length ?? 0) > 1;
    return { data: { list_id: done.listId, item_id: done.itemId, status: joined ? 'joined' : 'reserved', open: state?.open === true }, count: 1, log: {} };
  }
  function cancelReservation(access, args) {
    const done = reservation(access, args, (itemId) => ctx.reservations.leave(access.user, itemId));
    if (done.error) return done;
    return { data: { list_id: done.listId, item_id: done.itemId, status: 'cancelled' }, count: 1, log: {} };
  }

  function prune() {
    for (const grantId of [...deletes.keys()]) recent(grantId);
  }

  return {
    handlers: {
      delete_items: deleteItems,
      remove_checked: removeChecked,
      uncheck_all: uncheckAll,
      duplicate_list: duplicateList,
      archive_list: archiveList,
      hide_frequent_item: hideFrequent,
      set_aisle_numbers: setAisleNumbers,
      check_price: checkPrice,
      answer_found_price: answerPrice,
      reserve_item: reserveItem,
      cancel_reservation: cancelReservation,
    },
    prune,
  };
}
