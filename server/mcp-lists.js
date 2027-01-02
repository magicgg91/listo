// Outils MCP de création et de réglage des listes (décision du propriétaire
// du 3 décembre 2026 : un assistant IA crée et gère des listes, comme il le
// fait déjà pour les notes et les projets).
//
// Écriture (connexion « Lecture et écriture » seulement, portée lists:write) :
// - create_list : nouvelle liste au nom du compte (il en est le
//   propriétaire ; elle n'est partagée avec personne, sauf le compte à qui
//   une liste d'envies est destinée, membre d'office comme dans
//   l'application) ; 20 par heure et par connexion ;
// - update_list : nom, icône, options (priorité, échéance, attribution,
//   sous-tâches), magasin d'une liste de courses (propriétaire seulement,
//   comme « Modifier la liste ») ; 100 par heure et par connexion ;
// - trash_list : la liste à la corbeille (propriétaire seulement ;
//   restaurable 30 jours dans Listo, jamais effacée pour de bon) ; 5 par
//   heure et par connexion.
// Jamais : changer le type, le bénéficiaire d'une liste d'envies, les
// personnes ou leurs droits, partager, gérer le lien public, restaurer,
// effacer pour de bon, vider la corbeille, toucher aux réservations ou à
// « Acheté ».
//
// Règles :
// - contrôles dans cet ordre, comme les notes et les projets : listes
//   utilisées par le compte (listsRefusal, fait par server/mcp-tools.js
//   avant tout outil des listes) ; connexion « Certaines listes » (create_list
//   refusé : la nouvelle liste ne ferait pas partie de ses listes ;
//   update_list et trash_list : seulement une liste de son choix) ; portée
//   (écriture) ; droit du compte (propriétaire), relu à chaque appel par
//   ctx.lists.readList. Liste inconnue, supprimée, hors de la connexion ou
//   dont le compte n'est pas membre (l'Admin compris) : « Liste introuvable. » ;
// - liste d'envies : le bénéficiaire est le compte lui-même (for_me), un
//   autre compte désigné par son prénom et cherché SEULEMENT dans l'annuaire
//   du compte (directoryFor, server/directory.js), jamais un invité, ou une
//   personne sans compte (for_name). Un compte que l'annuaire ne montre pas,
//   un invité, un prénom inconnu ou porté par plusieurs comptes reçoivent
//   exactement le même refus, octet pour octet : rien ne dit qu'un compte
//   caché existe. L'opération list.create revérifie (checkBeneficiary) ;
// - un appel est vérifié EN ENTIER avant d'écrire (type, options, magasin
//   par son nom, bénéficiaire) : un magasin inconnu refuse tout l'appel ;
// - écritures par le MÊME chemin que l'application (ctx.lists.applyOps,
//   source 'mcp' : list.create, list.update, list.delete ; droits, temps
//   réel, Nouveautés, notification « partage » au bénéficiaire, journal
//   list_created / list_deleted) ;
// - réponses construites champ par champ : jamais un numéro de compte, un
//   identifiant de connexion, ni rien des réservations ; le bénéficiaire
//   d'une liste d'envies par son prénom seulement ;
// - jamais un nom de liste ni un prénom dans le journal (seulement des
//   nombres, voir server/mcp.js).

import crypto from 'node:crypto';
import { normalizeItemName } from '../public/js/history.js';
import { LIST_ICONS } from '../public/js/list-icons.js';
import { CREATABLE_TYPES, typeOf, isShoppingList, isWishList, usesPriority, usesDue, usesAssign } from '../public/js/list-types.js';
import { usesSubtasks } from '../public/js/subtasks.js';
import { createDirectory } from './directory.js';
import { PURGE_AFTER_DAYS } from './lists.js';
import { translate } from '../public/js/i18n.js';

const inFrench = (key, params) => translate('fr', key, params);

export const LISTS_CREATED_PER_HOUR = 20;   // listes créées, par heure et par connexion
export const LIST_UPDATES_PER_HOUR = 100;   // listes modifiées, par heure et par connexion
export const LISTS_TRASHED_PER_HOUR = 5;    // listes mises à la corbeille, par heure et par connexion
export const CREATE_NEEDS_ALL_LISTS = 'Cette connexion est limitée à certaines listes : elle ne peut pas créer de liste (la nouvelle liste ne ferait pas partie de ses listes). La personne peut créer la liste elle-même dans Listo, ou reconnecter l\'assistant avec « Toutes mes listes, mes notes, mes projets et mon agenda ». Rien n\'a été créé.';
export const BENEFICIARY_ONLY_WISHES = 'for_me, for_account et for_name ne vont qu\'avec une liste d\'envies (type wishes). Rien n\'a été créé.';
export const BENEFICIARY_REQUIRED = 'Une liste d\'envies demande pour qui elle est : for_me (vous-même), for_account (le prénom d\'un compte de Listo) ou for_name (une personne sans compte), un seul des trois. Rien n\'a été créé.';
export const STORE_ONLY_SHOPPING = 'Le magasin (store) ne se choisit que pour une liste de courses.';
const HOUR = 60 * 60 * 1000;
const MAX = { name: 100, store: 100, person: 100 };
const ICON_IDS = LIST_ICONS.map((icon) => icon.id);
// Fin des refus : rien n'est écrit
const NOT_CREATED = 'Rien n\'a été créé.';
const NOT_UPDATED = 'Rien n\'a été modifié.';

// Options d'une liste : nom de l'outil -> champ de l'opération list.create /
// list.update, et types de liste qui s'en servent (public/js/list-types.js,
// public/js/subtasks.js : les règles de l'application)
const OPTIONS = {
  priority: { field: 'priorityEnabled', listField: 'priorityEnabled', fits: usesPriority, label: 'priority (listes de tâches et d\'envies)' },
  due: { field: 'dueEnabled', listField: 'dueEnabled', fits: usesDue, label: 'due (listes de tâches)' },
  assign: { field: 'assignEnabled', listField: 'assignEnabled', fits: usesAssign, label: 'assign (listes de tâches)' },
  subtasks: { field: 'subtasksEnabled', listField: 'subtasksEnabled', fits: usesSubtasks, label: 'subtasks (listes de tâches)' },
  aisle_sort: { field: 'laneSort', listField: 'laneSort', fits: isShoppingList, label: 'aisle_sort (listes de courses)' },
};
const OPTION_SCHEMAS = {
  priority: { type: 'boolean', description: 'Option « Priorité » (listes de tâches et d\'envies) : chaque élément a une priorité (low, normal, high).' },
  due: { type: 'boolean', description: 'Option « Échéance » (listes de tâches) : date, heure, rappel et répétition des tâches.' },
  assign: { type: 'boolean', description: 'Option « Attribution » (listes de tâches) : une tâche peut être donnée à une personne de la liste.' },
  subtasks: { type: 'boolean', description: 'Option « Sous-tâches » (listes de tâches) : une tâche peut avoir des étapes, sur un seul niveau.' },
  aisle_sort: { type: 'boolean', description: 'Option « Tri par allée » (listes de courses à magasin simple) : les rayons suivent les numéros d\'allée du magasin (saisis dans Listo), puis les rayons sans numéro par ordre alphabétique.' },
};
const LIST_ID = { type: 'string', description: 'Identifiant de la liste (donné par list_lists).' };
const ICON_SCHEMA = (create) => ({
  type: 'string', enum: create ? ICON_IDS : ['', ...ICON_IDS],
  description: `Icône de la liste, parmi : ${ICON_IDS.join(', ')}${create ? ' ; sans elle, l\'icône du type' : ' ; texte vide : l\'icône du type'}.`,
});
const WRITE_NOTE = 'Exige une connexion « Lecture et écriture ».';

// Description des outils : aucune donnée d'un compte, toujours la même
// liste, dans le même ordre
export const LIST_ADMIN_TOOLS = [
  {
    name: 'create_list',
    title: 'Créer une liste',
    description: `Crée une liste Listo au nom du compte qui a autorisé la connexion : il en est le propriétaire, et elle n'est partagée avec personne (la personne partage elle-même dans Listo). name (1 à 100 caractères), type : shopping (liste de courses), tasks (liste de tâches) ou wishes (liste d'envies, des idées cadeaux) ; le type ne change plus ensuite par un assistant. Facultatifs : icon ; pour une liste de courses, store (le nom d'un magasin de Listo, majuscules et accents ignorés ; sans lui, aucun magasin) et l'option aisle_sort ; pour une liste de tâches, les options priority, due, assign et subtasks (désactivées sans demande) ; pour une liste d'envies, l'option priority. Une liste d'envies demande pour qui elle est, un seul des trois : for_me (true : la personne elle-même), for_account (le prénom d'un compte de Listo que la personne peut choisir dans l'application ; ce compte devient membre de la liste, « Peut modifier », et en est prévenu, comme dans l'application ; on ne le change plus ensuite) ou for_name (le prénom d'une personne sans compte). Un magasin, une option ou un compte qui ne conviennent pas refusent l'appel entier, et rien n'est créé ; le message donne les noms valables. La réponse donne l'identifiant de la liste (list_id) et ses réglages. Exige une connexion « Toutes mes listes, mes notes, mes projets et mon agenda » (une connexion « Certaines listes » ne crée pas de liste). ${LISTS_CREATED_PER_HOUR} listes par heure au plus. Demandez confirmation avant de créer plus d'une liste à la fois. ${WRITE_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Nom de la liste (1 à 100 caractères).' },
        type: { type: 'string', enum: CREATABLE_TYPES, description: 'shopping, tasks ou wishes.' },
        icon: ICON_SCHEMA(true),
        store: { type: 'string', description: 'Liste de courses : nom d\'un magasin de Listo (un nom inconnu refuse l\'appel et le message donne les magasins).' },
        ...OPTION_SCHEMAS,
        for_me: { type: 'boolean', description: 'Liste d\'envies : true, la liste est pour la personne elle-même.' },
        for_account: { type: 'string', description: 'Liste d\'envies : prénom d\'un compte de Listo (majuscules et accents ignorés). Un prénom inconnu ou porté par plusieurs comptes refuse l\'appel.' },
        for_name: { type: 'string', description: 'Liste d\'envies : prénom d\'une personne sans compte (80 caractères au plus).' },
      },
      required: ['name', 'type'],
      additionalProperties: false,
    },
    annotations: { title: 'Créer une liste', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'update_list',
    title: 'Modifier une liste',
    description: `Modifie les réglages d'une liste Listo (propriétaire de la liste seulement, comme « Modifier la liste » dans l'application) : name, icon (texte vide : l'icône du type), store pour une liste de courses (nom d'un magasin de Listo ; texte vide : aucun magasin), options priority (listes de tâches et d'envies), due, assign et subtasks (listes de tâches), aisle_sort (listes de courses à magasin simple ; les numéros d'allée se saisissent dans Listo). Au moins un de ces champs. Désactiver une option n'efface rien. Jamais le type, les personnes ou leurs droits, ni pour qui est une liste d'envies. Une valeur qui ne convient pas (magasin inconnu, option d'un autre type) refuse l'appel entier, et rien n'est modifié. La réponse donne les réglages obtenus. ${LIST_UPDATES_PER_HOUR} modifications par heure au plus. ${WRITE_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: {
        list_id: LIST_ID,
        name: { type: 'string', description: 'Nouveau nom (1 à 100 caractères).' },
        icon: ICON_SCHEMA(false),
        store: { type: 'string', description: 'Liste de courses : nom d\'un magasin de Listo ; texte vide : aucun magasin.' },
        ...OPTION_SCHEMAS,
      },
      required: ['list_id'],
      additionalProperties: false,
    },
    annotations: { title: 'Modifier une liste', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'trash_list',
    title: 'Mettre une liste à la corbeille',
    description: `Met une liste Listo à la corbeille (propriétaire de la liste seulement) : elle disparaît pour toutes ses personnes et son lien public s'arrête ; son propriétaire peut la restaurer dans Listo pendant ${PURGE_AFTER_DAYS} jours (Réglages › Corbeille, onglet « Listes »), avec ses éléments, ou restore_from_trash. Jamais d'effacement définitif ni de corbeille vidée par un assistant. La réponse donne le nombre d'éléments et de personnes concernés. Demandez toujours confirmation à la personne avant. ${LISTS_TRASHED_PER_HOUR} par heure au plus. ${WRITE_NOTE}`,
    inputSchema: {
      type: 'object',
      properties: { list_id: LIST_ID },
      required: ['list_id'],
      additionalProperties: false,
    },
    annotations: { title: 'Mettre une liste à la corbeille', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
];
export const LIST_ADMIN_TOOL_NAMES = LIST_ADMIN_TOOLS.map((tool) => tool.name);

// ctx : db, lists… ; tools : { ParamsError, clip, READ_ONLY_GRANT, LIST_NOT_FOUND }
export function createMcpListTools(ctx, { ParamsError, clip, READ_ONLY_GRANT, LIST_NOT_FOUND }) {
  const directory = () => ctx.directory ?? (ctx.directory = createDirectory(ctx.db));
  const inGrant = (grant, listId) => grant.allLists || grant.listIds.includes(listId);
  const OWNER_ONLY = inFrench('ops.proprietaireSeulement');

  // Plafonds par connexion (en mémoire, remis à zéro au redémarrage) :
  // connexion -> heures des écritures de l'heure écoulée
  const created = new Map();
  const updated = new Map();
  const trashed = new Map();
  const recent = (map, grantId) => {
    const time = ctx.now();
    const kept = (map.get(grantId) ?? []).filter((at) => time - at < HOUR);
    if (kept.length) map.set(grantId, kept);
    else map.delete(grantId);
    return kept;
  };
  const full = (map, grantId, max) => recent(map, grantId).length >= max;
  const take = (map, grantId) => map.set(grantId, [...recent(map, grantId), ctx.now()]);

  // Une opération de l'application, au nom du compte, source 'mcp'.
  // Renvoie le résultat, ou { error } (texte en français).
  function apply(user, op) {
    const [outcome] = ctx.lists.applyOps(user, [{ id: crypto.randomUUID(), ...op }], { source: 'mcp' });
    return outcome.status === 200 ? outcome : { error: outcome.error };
  }

  // --- Lecture des arguments (forme seulement ; sinon -32602) ---

  const text = (value, key) => {
    if (value !== undefined && typeof value !== 'string') throw new ParamsError(`${key} : texte attendu.`);
    return value;
  };
  const bool = (value, key) => {
    if (value !== undefined && typeof value !== 'boolean') throw new ParamsError(`${key} : vrai ou faux attendu.`);
    return value;
  };
  function listIdOf(value) {
    if (typeof value !== 'string' || !value) throw new ParamsError('list_id : texte attendu.');
    return value.toLowerCase();
  }
  function iconOf(value, { create }) {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !(ICON_IDS.includes(value) || (!create && value === ''))) {
      throw new ParamsError(`icon : une de ${ICON_IDS.join(', ')}${create ? '' : ', ou texte vide'} attendue.`);
    }
    return value;
  }
  function optionsOf(args) {
    const asked = {};
    for (const key of Object.keys(OPTIONS)) {
      if (bool(args[key], key) !== undefined) asked[key] = args[key];
    }
    return asked;
  }

  // Options demandées qui ne vont pas avec ce type : premier refus, ou null
  // (nothing : la fin du refus, « Rien n'a été créé. » ou « … modifié. »)
  function optionsError(type, asked, nothing) {
    const wrong = Object.keys(asked).find((key) => !OPTIONS[key].fits(type));
    if (!wrong) return null;
    const fitting = Object.keys(OPTIONS).filter((key) => OPTIONS[key].fits(type));
    return `L'option ${OPTIONS[wrong].label} ne va pas avec ce type de liste (${type})${fitting.length ? ` : options possibles, ${fitting.join(', ')}` : ' : aucune option pour ce type'}. ${nothing}`;
  }

  // Magasin demandé par son nom, parmi les magasins actifs (comme la
  // feuille « Nouvelle liste ») ; texte vide : aucun. keep : le magasin
  // actuel de la liste (gardé tel quel s'il est redonné, même désactivé,
  // comme dans l'application). Renvoie { id } (null : aucun) ou { error }.
  function storeFor(asked, keep, nothing) {
    const key = normalizeItemName(asked);
    if (!key) return { id: null };
    if (keep && normalizeItemName(keep.name) === key) return { id: keep.id };
    const stores = ctx.lists.activeStores();
    const found = stores.filter((store) => normalizeItemName(store.name) === key);
    if (found.length === 1) return { id: found[0].id };
    const names = stores.length ? stores.map((store) => clip(store.name, MAX.store)).join(', ') : 'aucun';
    return { error: `Magasin inconnu ou désactivé : « ${clip(asked.trim(), 50)} ». Magasins disponibles : ${names}. ${nothing}` };
  }

  // Bénéficiaire d'une liste d'envies désigné par son prénom : un compte de
  // l'annuaire de user (directoryFor : ce que l'application lui propose dans
  // « Pour qui ? »), jamais un invité (même pour l'Admin, qui les voit dans
  // son annuaire). Le refus est LE MÊME pour un compte caché, un invité, un
  // prénom inconnu ou porté par plusieurs comptes : il ne cite pas le
  // prénom demandé, et donne les prénoms qu'on peut choisir (ceux de
  // l'annuaire, chacun porté par un seul compte), identiques quel que soit
  // le prénom demandé. Renvoie { id } (null : user lui-même) ou { error }.
  function beneficiaryFor(user, asked) {
    const people = directory().directoryFor(user).filter((person) => directory().roleOf(person.id) !== 'guest');
    const byKey = new Map();
    for (const person of people) {
      const key = normalizeItemName(person.displayName);
      byKey.set(key, [...(byKey.get(key) ?? []), person]);
    }
    const found = byKey.get(normalizeItemName(asked)) ?? [];
    if (normalizeItemName(asked) && found.length === 1) return { id: found[0].id === user.id ? null : found[0].id };
    const choosable = [...byKey.values()].filter((same) => same.length === 1 && same[0].id !== user.id).map((same) => clip(same[0].displayName, MAX.person));
    return { error: `Aucun compte de Listo que vous pouvez choisir ne porte ce prénom. Comptes possibles : ${choosable.length ? choosable.join(', ') : 'aucun'}. Pour une personne sans compte, utilisez for_name ; pour vous-même, for_me. Rien n'a été créé.` };
  }

  // Ce que l'assistant lit d'une liste, champ par champ (list : la liste
  // décrite par l'application, describeList) : jamais un numéro de compte,
  // jamais rien des réservations
  function listOut(list) {
    const type = typeOf(list);
    const out = { id: list.id, name: clip(list.name, MAX.name), type, icon: list.icon || null };
    if (isShoppingList(type)) out.store = list.store ? clip(list.store.name, MAX.store) : null;
    const options = {};
    for (const [key, option] of Object.entries(OPTIONS)) if (option.fits(type)) options[key] = list[option.listField] === true;
    if (Object.keys(options).length) out.options = options;
    if (isWishList(type)) {
      // Pour qui : la personne elle-même, un compte (son prénom) ou une
      // personne sans compte (son prénom)
      if (list.forUserId) out.for = { account: clip(list.forDisplayName ?? '', MAX.person) };
      else if (list.forName) out.for = { person: clip(list.forName, MAX.person) };
      else out.for = { me: true };
    }
    out.access = list.isOwner ? 'owner' : list.canEdit ? 'editor' : 'reader';
    return out;
  }

  // --- create_list ---

  function createList(access, args) {
    const name = text(args.name, 'name');
    if (name === undefined) throw new ParamsError('name : texte attendu.');
    if (!CREATABLE_TYPES.includes(args.type)) throw new ParamsError(`type : ${CREATABLE_TYPES.join(', ')} attendu.`);
    const type = args.type;
    const icon = iconOf(args.icon, { create: true });
    text(args.store, 'store');
    text(args.for_account, 'for_account');
    text(args.for_name, 'for_name');
    if (args.for_me !== undefined && args.for_me !== true) throw new ParamsError('for_me : true attendu (sinon, ne pas le donner).');
    const asked = optionsOf(args);
    const { user, grant } = access;
    // 2. « Certaines listes » ; 3. portée
    if (!grant.allLists) return { error: CREATE_NEEDS_ALL_LISTS };
    if (!grant.scope.includes('lists:write')) return { error: READ_ONLY_GRANT };
    // Tout est vérifié avant d'écrire : options, magasin, bénéficiaire
    const optionError = optionsError(type, asked, NOT_CREATED);
    if (optionError) return { error: optionError };
    let storeId = null;
    if (args.store !== undefined) {
      if (!isShoppingList(type)) return { error: `${STORE_ONLY_SHOPPING} ${NOT_CREATED}` };
      const store = storeFor(args.store, null, NOT_CREATED);
      if (store.error) return { error: store.error };
      storeId = store.id;
    }
    const givenFor = ['for_me', 'for_account', 'for_name'].filter((key) => args[key] !== undefined);
    let forUserId = null;
    let forName = null;
    if (isWishList(type)) {
      if (givenFor.length !== 1) return { error: BENEFICIARY_REQUIRED };
      if (args.for_account !== undefined) {
        const found = beneficiaryFor(user, args.for_account);
        if (found.error) return { error: found.error };
        forUserId = found.id;
      }
      if (args.for_name !== undefined) forName = args.for_name;
    } else if (givenFor.length) return { error: BENEFICIARY_ONLY_WISHES };
    if (full(created, grant.id, LISTS_CREATED_PER_HOUR)) {
      return { error: `Trop de listes créées par cette connexion : ${LISTS_CREATED_PER_HOUR} par heure au plus. Rien n'a été créé ; réessayez plus tard.` };
    }
    const listId = crypto.randomUUID();
    const op = {
      type: 'list.create', listId, name, listType: type,
      ...(icon !== undefined ? { icon } : {}),
      ...(storeId !== null ? { storeId } : {}),
      ...Object.fromEntries(Object.entries(asked).map(([key, value]) => [OPTIONS[key].field, value])),
      ...(forUserId ? { forUserId } : {}),
      ...(forName !== null ? { forName } : {}),
    };
    const done = apply(user, op);
    if (done.error) return { error: `${done.error} ${NOT_CREATED}` };
    take(created, grant.id);
    const read = ctx.lists.readList(user, listId);
    return { data: { list_id: listId, list: listOut(read.list) }, count: 1, log: { created: 1 } };
  }

  // Liste de la connexion, dont le compte est propriétaire, dans l'ordre
  // des contrôles : « Certaines listes » (une liste hors de son choix :
  // introuvable), portée, puis droit. Renvoie { read } ou { error }.
  function ownedList({ user, grant }, listId) {
    if (!inGrant(grant, listId)) return { error: LIST_NOT_FOUND };
    if (!grant.scope.includes('lists:write')) return { error: READ_ONLY_GRANT };
    const read = ctx.lists.readList(user, listId);
    if (!read) return { error: LIST_NOT_FOUND };
    if (!read.list.isOwner) return { error: OWNER_ONLY };
    return { read };
  }

  // --- update_list ---

  function updateList(access, args) {
    const listId = listIdOf(args.list_id);
    const name = text(args.name, 'name');
    const icon = iconOf(args.icon, { create: false });
    text(args.store, 'store');
    const asked = optionsOf(args);
    if (name === undefined && icon === undefined && args.store === undefined && !Object.keys(asked).length) {
      throw new ParamsError('Au moins un champ à modifier : name, icon, store, priority, due, assign, subtasks ou aisle_sort.');
    }
    const target = ownedList(access, listId);
    if (target.error) return { error: target.error };
    const { list } = target.read;
    const type = typeOf(list);
    const optionError = optionsError(type, asked, NOT_UPDATED);
    if (optionError) return { error: optionError };
    const change = {};
    if (name !== undefined && name !== list.name) change.name = name;
    if (icon !== undefined && icon !== (list.icon ?? '')) change.icon = icon;
    if (args.store !== undefined) {
      if (!isShoppingList(type)) return { error: `${STORE_ONLY_SHOPPING} ${NOT_UPDATED}` };
      const store = storeFor(args.store, list.store, NOT_UPDATED);
      if (store.error) return { error: store.error };
      if (store.id !== (list.store?.id ?? null)) change.storeId = store.id;
    }
    for (const [key, value] of Object.entries(asked)) {
      if (value !== (list[OPTIONS[key].listField] === true)) change[OPTIONS[key].field] = value;
    }
    if (!Object.keys(change).length) {
      return { data: { list_id: list.id, status: 'unchanged', list: listOut(list) }, count: 0, log: { updated: 0 } };
    }
    const { user, grant } = access;
    if (full(updated, grant.id, LIST_UPDATES_PER_HOUR)) {
      return { error: `Trop de listes modifiées par cette connexion : ${LIST_UPDATES_PER_HOUR} par heure au plus. Rien n'a été modifié ; réessayez plus tard.` };
    }
    const done = apply(user, { type: 'list.update', listId: list.id, ...change });
    if (done.error) return { error: `${done.error} ${NOT_UPDATED}` };
    take(updated, grant.id);
    return { data: { list_id: list.id, status: 'updated', list: listOut(ctx.lists.readList(user, list.id).list) }, count: 1, log: { updated: 1 } };
  }

  // --- trash_list ---

  function trashList(access, args) {
    const listId = listIdOf(args.list_id);
    const target = ownedList(access, listId);
    if (target.error) return { error: target.error };
    const { user, grant } = access;
    if (full(trashed, grant.id, LISTS_TRASHED_PER_HOUR)) {
      return { error: `Trop de listes mises à la corbeille par cette connexion : ${LISTS_TRASHED_PER_HOUR} par heure au plus. Rien n'a été écrit ; réessayez plus tard.` };
    }
    const { list, groups } = target.read;
    const itemCount = groups.reduce((sum, group) => sum + group.items.length, 0);
    const memberCount = Math.max(0, list.members.length - 1);
    // list.delete, source 'mcp' : la corbeille de l'application (restaurable
    // 30 jours par le propriétaire), son lien public s'arrête
    const done = apply(user, { type: 'list.delete', listId: list.id });
    if (done.error) return { error: `${done.error} Rien n'a été écrit.` };
    take(trashed, grant.id);
    return {
      data: { list_id: list.id, trashed: true, restorable_days: PURGE_AFTER_DAYS, item_count: itemCount, member_count: memberCount },
      count: 1,
      log: { trashed: 1, items: itemCount },
    };
  }

  // Ménage des plafonds horaires
  function prune() {
    for (const map of [created, updated, trashed]) for (const grantId of [...map.keys()]) recent(map, grantId);
  }

  return { handlers: { create_list: createList, update_list: updateList, trash_list: trashList }, prune };
}
