// Réglage « Fonctions » d'un compte (Réglages › Fonctions, migration 41) :
// les fonctions de Listo qu'une personne peut couper pour elle seule (les
// notes ; les projets depuis le 25 novembre 2026, coupés au départ ;
// « Échéances » depuis le 26 novembre 2026, migration 52, activée au
// départ, sans case de l'Admin). Le
// même sur tous les appareils de la personne : envoyé avec /api/me et
// chaque synchronisation (/api/sync, « features »), modifié par l'opération « account.features » (/api/ops, file d'attente :
// hors ligne compris).
//
// Fonctions autorisées (docs/cadrage-comptes.md, étape 2, migration 48) :
// l'Admin coche, dans la page d'un compte, ce que la personne PEUT
// utiliser (notes_allowed, projects_allowed, projects_create, mcp_allowed ;
// un Admin a tout). Une fonction est UTILISÉE si elle est autorisée ET
// allumée : c'est ce que donne featuresFor, et ce que vérifie tout le
// serveur (synchronisation, opérations, routes, notifications, assistants
// IA). Une fonction non autorisée n'est pas proposée dans Réglages ›
// Fonctions, et la personne ne peut ni l'allumer ni l'éteindre (refus,
// 403) ; son interrupteur est gardé tel quel (recochée, elle la retrouve
// dans l'état où elle l'avait laissée). Les règles sont dans
// public/js/access.js (cases) et public/js/features.js (usedFeatures).
//
// Chacun ne lit et ne modifie que son propre réglage : le compte vient
// toujours de la session (jamais d'un identifiant envoyé par le téléphone).
// Les règles (fonctions connues, booléens seulement) sont celles de
// public/js/features.js, vérifiées ici avant toute écriture. Couper une
// fonction n'efface rien. Rien de tout cela n'est montré aux assistants IA
// ni sur le lien public.
//
// Les notifications des notes ne sont pas remises à une personne qui n'utilise pas
// les notes : server/notify.js relit ces colonnes à chaque
// envoi (allowedNote), pour la page Notifications comme pour le téléphone.
// Projets non utilisés : server/projects.js relit ces colonnes à chaque
// opération et à chaque synchronisation (rien d'envoyé, tout refusé).
//
// « Échéances » (migration 52, deadlines_enabled) : l'écran seulement,
// calculé sur le téléphone (aucune route de données ici) : le serveur garde
// et synchronise l'interrupteur. Les notifications des tâches et des
// cartes ne le lisent PAS (réponse A du propriétaire, 26 novembre 2026) :
// rappels et résumé du matin restent réglés dans Réglages ›
// Notifications. Depuis l'étape 2 de l'Agenda (« Agenda », 1er décembre
// 2026), il décide aussi des RENDEZ-VOUS (agendaRefusal, ci-dessous).
//
// « Dictée vocale » (migration 53, dictation_enabled ; 1er décembre 2026) :
// désactivée au départ, sans case de l'Admin, proposée avec les Listes ou
// les Notes (public/js/features.js, featureAllowed). Le serveur garde et
// synchronise l'interrupteur, rien d'autre : la voix ne lui arrive jamais
// (le navigateur l'envoie lui-même au service de reconnaissance d'Apple,
// de Google ou de Microsoft), seul le texte ajouté ou enregistré arrive,
// par les opérations habituelles (item.create, note.create).
//
// Rendez-vous de l'Agenda (docs/cadrage-agenda.md, étape 2, migration 55 :
// agenda_allowed, case de l'Admin pour un invité seulement) : utilisés si
// l'interrupteur « Agenda » (deadlines_enabled) est allumé ET, pour un
// invité, la case cochée (cochée = l'interrupteur s'allume aussitôt). UN
// seul contrôle, agendaRefusal (ci-dessous), repris partout
// (server/appointments.js : opérations, routes, synchronisation ;
// notifications, page Notifications, temps réel).
//
// Listes (docs/cadrage-comptes.md, étape 3, migration 49 : lists_allowed,
// lists_enabled) : toujours utilisées par un Admin et un Utilisateur ;
// pour un invité, autorisées ET allumées. Un invité sans Listes ne reçoit
// et ne change rien des listes : UN seul contrôle, listsRefusal (ci-
// dessous), repris partout (routes des listes posées une fois dans
// server/app.js, opérations et synchronisation dans server/lists.js,
// notifications, page Notifications, temps réel, assistants IA).

import { FEATURES, normalizeFeatures, featuresChangeProblem, applyFeaturesChange, usedFeatures } from '../public/js/features.js';
import { accountRole, normalizeAllowed, PERMISSIONS, SWITCHED_PERMISSIONS, allowedChangeProblem, applyAllowedChange, mayShareOwn, agendaUsed } from '../public/js/access.js';

// Colonne de la table users de chaque fonction (liste fixe : jamais un nom
// venu d'une requête) : l'interrupteur de la personne…
const COLUMNS = { deadlines: 'deadlines_enabled', lists: 'lists_enabled', notes: 'notes_enabled', projects: 'projects_enabled', expenses: 'expenses_enabled', dictation: 'dictation_enabled' };
// … et la case de l'Admin (migrations 48 et 49 ; « Dépenses » : migration 80)
export const ALLOWED_COLUMNS = { lists: 'lists_allowed', notes: 'notes_allowed', projects: 'projects_allowed', projectsCreate: 'projects_create', expenses: 'expenses_allowed', mcp: 'mcp_allowed', agenda: 'agenda_allowed', api: 'api_allowed' };

// Refus des listes (noms des textes, public/js/i18n/fr/ops.js) : pas
// autorisées par l'Admin (il s'en charge), ou éteintes par la personne
// (Réglages › Fonctions)
export const LISTS_NOT_ALLOWED = 'ops.listesNonAutorisees';
export const LISTS_OFF = 'ops.listesCoupees';
// Refus des notes non autorisées par l'Admin (repris par server/notes.js)
export const NOTES_NOT_ALLOWED = 'ops.notesNonAutorisees';
// Refus des rendez-vous de l'Agenda (repris par server/appointments.js) :
// pas autorisés par l'Admin (un invité), ou Agenda désactivé par la
// personne (Réglages › Fonctions)
export const AGENDA_NOT_ALLOWED = 'ops.agendaNonAutorise';
export const AGENDA_OFF = 'ops.agendaCoupe';
// Refus des dépenses (repris par server/expenses.js) : pas autorisées par
// l'Admin, ou désactivées par la personne (Réglages › Fonctions)
export const EXPENSES_NOT_ALLOWED = 'ops.depensesNonAutorisees';
export const EXPENSES_OFF = 'ops.depensesCoupees';

// Adresses de l'API qui appartiennent aux listes (sous /api) : listes et
// leur partage, lien public, mode scan, articles, photos, réservations,
// suggestions, nouveaux magasins et rayons, sourdine des notifications
// d'une liste. Pas l'annuaire (GET /api/users), qui sert aussi aux notes
// et aux projets, ni /api/sync et /api/ops (contrôlés dans server/lists.js,
// opération par opération).
export const LIST_ROUTE_PATHS = ['/lists', '/items', '/suggestions', '/stores', '/aisles', '/push/mutes'];

// Contrôle des routes des listes, posé UNE fois devant elles (server/
// app.js, api.use(LIST_ROUTE_PATHS, …)) : un compte sans Listes reçoit
// 403 (« Les listes ne sont pas ouvertes… » ou « … coupées… ») avant
// tout traitement, quelle que soit la liste demandée.
export function requireLists(ctx) {
  return (req, res, next) => {
    const refusal = ctx.features.listsRefusal(req.user.id);
    if (refusal) return res.status(403).json({ error: req.t(refusal) });
    next();
  };
}

// Interrupteurs de la personne, lus dans une ligne de la table users
// (valeurs de départ si une colonne manque)
export function switchesFromRow(row) {
  const value = {};
  for (const name of FEATURES) {
    const cell = row?.[COLUMNS[name]];
    if (cell === 0 || cell === 1) value[name] = cell === 1;
  }
  return normalizeFeatures(value);
}

// Autorisations d'un compte, lues dans sa ligne de la table users (rôle
// compris : un Admin a tout ; accountRole, la seule lecture du rôle)
export function allowedFromRow(row) {
  const stored = {};
  for (const name of PERMISSIONS) {
    const cell = row?.[ALLOWED_COLUMNS[name]];
    if (cell === 0 || cell === 1) stored[name] = cell === 1;
  }
  return normalizeAllowed(stored, accountRole(row));
}

// Fonctions UTILISÉES, lues dans une ligne de la table users (autorisées
// et allumées). Sert aussi à /api/me (server/auth.js, publicUser) : à
// l'ouverture, le téléphone sait tout de suite quels boutons montrer.
export function featuresFromRow(row) {
  return usedFeatures(switchesFromRow(row), allowedFromRow(row), accountRole(row));
}

export function createFeatures(db) {
  const columns = ['active', 'role', 'guest', ...FEATURES.map((name) => COLUMNS[name]), ...PERMISSIONS.map((name) => ALLOWED_COLUMNS[name])];
  const read = db.prepare(`SELECT ${columns.join(', ')} FROM users WHERE id = ?`);
  // Une requête préparée par fonction (colonne de la liste fixe ci-dessus)
  const writes = Object.fromEntries(FEATURES.map((name) => [name, db.prepare(`UPDATE users SET ${COLUMNS[name]} = ? WHERE id = ?`)]));
  const allowedWrites = Object.fromEntries(PERMISSIONS.map((name) => [name, db.prepare(`UPDATE users SET ${ALLOWED_COLUMNS[name]} = ? WHERE id = ?`)]));

  // Fonctions utilisées par une personne (autorisées et allumées)
  const featuresFor = (userId) => featuresFromRow(read.get(userId));
  // Ses autorisations (cases de l'Admin ; un Admin a tout)
  const allowedFor = (userId) => allowedFromRow(read.get(userId));
  // Ses interrupteurs (Réglages › Fonctions), tels qu'elle les a laissés
  const switchesFor = (userId) => switchesFromRow(read.get(userId));

  // LE contrôle des listes (étape 3 du cadrage) : null quand le compte
  // utilise les listes (toujours pour un Admin et un Utilisateur), sinon le
  // nom du texte de refus (LISTS_NOT_ALLOWED ou LISTS_OFF). Relu dans la
  // base à chaque demande : un changement de l'Admin compte tout de suite.
  // Un compte inconnu n'a pas de listes.
  function listsRefusal(userId) {
    return listsRefusalOf(read.get(userId));
  }
  // (la même règle, sur une ligne déjà lue)
  function listsRefusalOf(row) {
    if (!row) return LISTS_NOT_ALLOWED;
    if (!allowedFromRow(row).lists) return LISTS_NOT_ALLOWED;
    return featuresFromRow(row).lists ? null : LISTS_OFF;
  }
  const listsUsed = (userId) => listsRefusal(userId) === null;

  // LE contrôle des rendez-vous de l'Agenda (docs/cadrage-agenda.md, étape
  // 2) : null quand le compte les utilise (interrupteur « Agenda », et pour
  // un invité la case « Agenda » de l'Admin : access.js, agendaUsed), sinon
  // le nom du texte de refus (AGENDA_NOT_ALLOWED ou AGENDA_OFF). Relu dans
  // la base à chaque demande. Un compte inconnu ou désactivé n'en a pas.
  function agendaRefusal(userId) {
    const row = read.get(userId);
    if (!row || row.active !== 1) return AGENDA_NOT_ALLOWED;
    const role = accountRole(row);
    const allowed = allowedFromRow(row);
    if (role === 'guest' && !allowed.agenda) return AGENDA_NOT_ALLOWED;
    return agendaUsed(role, switchesFromRow(row).deadlines, allowed) ? null : AGENDA_OFF;
  }
  const agendaOn = (userId) => agendaRefusal(userId) === null;

  // LE contrôle des dépenses (cadrage des dépenses à partager, section 9) :
  // null quand le compte les utilise (case de l'Admin ET interrupteur de la
  // personne), sinon le nom du texte de refus (EXPENSES_NOT_ALLOWED ou
  // EXPENSES_OFF). Relu dans la base à chaque demande. Un compte inconnu
  // ou désactivé n'en a pas.
  function expensesRefusal(userId) {
    const row = read.get(userId);
    if (!row || row.active !== 1) return EXPENSES_NOT_ALLOWED;
    if (!allowedFromRow(row).expenses) return EXPENSES_NOT_ALLOWED;
    return switchesFromRow(row).expenses ? null : EXPENSES_OFF;
  }
  const expensesOn = (userId) => expensesRefusal(userId) === null;

  // Le propriétaire d'un lien public peut-il (encore) en avoir un ? kind :
  // 'lists' (lien d'une liste), 'notes' (lien d'une note) ou 'expenses' (lien d'un groupe de dépenses). Renvoie null
  // s'il le peut, sinon { status, key } : la réponse des contrôles
  // habituels (compte désactivé : celle d'une session fermée ; invité :
  // « ne partage jamais » ; listes non utilisées ; notes ou dépenses non autorisées).
  // Une seule lecture de sa ligne (par son numéro). Sert deux fois :
  // - à la création du lien, APRÈS le calcul du mot de passe (qui laisse
  //   la main) : l'Admin a pu faire de lui un invité, lui retirer Notes ou
  //   Listes, ou désactiver son compte entre-temps ;
  // - à chaque visite du lien (/p/<jeton>, photos, réservations) : un lien
  //   dont le propriétaire ne le peut plus ne mène à rien, avec la même
  //   réponse qu'un lien expiré ou inconnu (le visiteur n'apprend jamais
  //   pourquoi).
  function publicLinkRefusal(userId, kind) {
    const row = read.get(userId);
    if (!row || row.active !== 1) return { status: 401, key: 'comptes.connexionRequise' };
    if (!mayShareOwn(accountRole(row))) return { status: 403, key: 'ops.invitePartageInterdit' };
    if (kind === 'notes') return allowedFromRow(row).notes ? null : { status: 403, key: NOTES_NOT_ALLOWED };
    if (kind === 'expenses') return allowedFromRow(row).expenses ? null : { status: 403, key: EXPENSES_NOT_ALLOWED };
    const refusal = listsRefusalOf(row);
    return refusal ? { status: 403, key: refusal } : null;
  }

  // Modifie le réglage de la personne. change : { deadlines?, lists?,
  // notes?, projects?, dictation? }, rien d'autre (« Listes » : un invité seulement).
  // Renvoie { problem, status } (nom du texte de refus) si la modification
  // n'est pas valable (rien n'est écrit), sinon { changed }. Une fonction
  // que l'Admin n'a pas autorisée : refus 403 (elle n'est pas proposée).
  function setFeatures(userId, change) {
    const row = read.get(userId);
    const allowed = allowedFromRow(row);
    const problem = featuresChangeProblem(change, allowed, accountRole(row));
    if (problem) return { problem, status: problem === 'ops.fonctionNonAutorisee' ? 403 : 400 };
    const before = switchesFor(userId);
    const next = applyFeaturesChange(before, change);
    db.transaction(() => {
      for (const name of FEATURES) {
        if (next[name] !== before[name]) writes[name].run(next[name] ? 1 : 0, userId);
      }
    })();
    return { changed: FEATURES.some((name) => next[name] !== before[name]) };
  }

  // Modifie les cases d'un compte (Administration › Comptes, Admin
  // seulement : la route le vérifie). change : { lists? (invité seulement),
  // notes?, projects?, projectsCreate?, mcp? }. Pour un invité, une fonction cochée s'allume
  // aussitôt (access.js, applyAllowedChange) ; pour un Utilisateur, la case
  // autorise seulement. Rien n'est effacé. Renvoie { problem } ou
  // { before, after, turnedOn } (cases avant et après, fonctions allumées).
  function setAllowed(userId, change) {
    const row = read.get(userId);
    const role = accountRole(row);
    const problem = allowedChangeProblem(change, role);
    if (problem) return { problem };
    const before = allowedFromRow(row);
    const { allowed: after, turnOn } = applyAllowedChange(role, before, change);
    const switches = switchesFromRow(row);
    const turnedOn = turnOn.filter((name) => !switches[name]);
    db.transaction(() => {
      for (const name of PERMISSIONS) {
        if (typeof change[name] === 'boolean') allowedWrites[name].run(change[name] ? 1 : 0, userId);
      }
      for (const name of turnedOn) writes[name].run(1, userId);
    })();
    return { before, after, turnedOn };
  }

  // Cases de départ d'un compte qui vient d'être créé (access.js,
  // defaultAllowed, ou celles choisies dans « Nouveau compte ») ; pour un
  // invité, les fonctions cochées sont allumées, les autres éteintes (rien
  // n'est allumé tant que l'Admin n'a rien coché). « Échéances » et
  // « Dictée vocale », sans case, gardent leur valeur de départ (activée,
  // désactivée), pour un invité aussi.
  function initAllowed(userId, allowed, role) {
    const value = normalizeAllowed(allowed, role);
    db.transaction(() => {
      for (const name of PERMISSIONS) allowedWrites[name].run(value[name] ? 1 : 0, userId);
      if (role === 'guest') for (const name of SWITCHED_PERMISSIONS) writes[name].run(value[name] ? 1 : 0, userId);
    })();
    return value;
  }

  // Utilisateur devenu invité (Administration, changement de rôle) : il
  // garde ce qu'il avait (décision du 25 novembre 2026), donc les Listes,
  // qu'un Utilisateur a toujours : autorisées et allumées. L'Admin les
  // décoche ensuite s'il le veut.
  function keepListsForNewGuest(userId) {
    db.transaction(() => {
      allowedWrites.lists.run(1, userId);
      writes.lists.run(1, userId);
    })();
  }

  return { featuresFor, allowedFor, switchesFor, listsRefusal, listsUsed, agendaRefusal, agendaOn, expensesRefusal, expensesOn, publicLinkRefusal, setFeatures, setAllowed, initAllowed, keepListsForNewGuest };
}
