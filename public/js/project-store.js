// Projets dans la copie locale du téléphone (store.js) : ce que reçoit la
// synchronisation, et l'effet de chaque opération des projets, le MÊME que
// celui du serveur (server/projects.js), hors ligne compris.
//
// Les règles (rôles, droits sur une carte, noms, ordre) viennent de
// projects.js, partagé avec le serveur. Le téléphone n'applique que ce que
// le rôle permet ; une opération qu'il croit permise et que le serveur
// refuse (rôle changé pendant une coupure) est signalée, puis la copie
// locale reprend l'état du serveur (app.js, refreshData).
//
// Fonctions « pures » : ni écran, ni réseau, ni texte affiché (testées
// automatiquement, test/projects-store.test.js).

import {
  projectRights, cardRights, assignChangeAllowed, assignableRole, placeFor, byPosition, nameTaken,
  cleanProjectName, cleanColumnName, cleanCardTitle, cleanProjectLabelName, cleanCardLabelIds, cleanAssigneeIds,
  isColumnColor, DEFAULT_COLUMN_COLOR, COLUMNS_MAX, PROJECT_LABELS_MAX,
  cleanCardDue, isCardDate, isCardPriority, cleanDescription, cleanLinkUrl, cleanLinkTitle, LINKS_PER_CARD_MAX, PHOTOS_PER_CARD_MAX,
  cleanComment, commentRights, followsCard, COMMENTS_PER_CARD_MAX, deadlinesOn,
  isRelationType, relationRow, relationSeenFrom, relationProblem,
} from './projects.js';
import { DEFAULT_LABEL_COLOR } from './labels.js';
import { setTaskAt, uncheckAllTasks } from './note-format.js';

// Projets dans l'état vide de la copie locale (store.js, emptyState)
export function emptyProjects() {
  return {
    projects: new Map(),     // id -> projet (structure décrite par le serveur ; corbeille : résumé)
    projectIds: new Set(),   // projets que je vois (les miens dans la corbeille compris)
    cards: new Map(),        // id -> carte (supprimées comprises : deletedAt)
    // MES réglages et mes nouveautés, par projet ({ mutedNews, mutedPush,
    // inDeadlines, lastEvent, unread }), remplacés en entier à chaque
    // synchronisation
    projectMine: {},
    // Vrai quand les projets viennent d'être rallumés (ou les notes
    // autorisées de nouveau par l'Admin, store.js) : la prochaine
    // synchronisation doit tout recharger (le serveur n'envoyait rien tant
    // qu'ils étaient coupés)
    projectsReload: false,
    // Descriptions « À vérifier » (enregistrement refusé : la description a
    // changé entre-temps) : carte -> { description, at, byName } ; mon texte
    // reste sur ce téléphone jusqu'à mon choix, jamais effacé par une
    // synchronisation (comme les notes)
    cardConflicts: new Map(),
    // Commentaires des cartes (étape 3) : id -> commentaire (supprimés
    // compris : deletedAt, texte vide)
    cardComments: new Map(),
    // MES choix « Suivre » (true) / « Ne plus suivre » (false), par carte ;
    // remplacés en entier à chaque synchronisation (jamais ceux des autres)
    cardFollows: new Map(),
  };
}

// Forme enregistrable (tableaux simples)
export function projectsSnapshot(state) {
  return {
    projects: [...state.projects.values()],
    projectIds: [...state.projectIds],
    cards: [...state.cards.values()],
    projectMine: state.projectMine,
    projectsReload: state.projectsReload,
    cardConflicts: [...state.cardConflicts],
    cardComments: [...state.cardComments.values()],
    cardFollows: [...state.cardFollows],
  };
}

// Copie relue sur le téléphone (une copie d'avant les projets : vide)
export function projectsFromSnapshot(state, snapshot) {
  state.projects = new Map((snapshot.projects ?? []).map((project) => [project.id, project]));
  state.projectIds = new Set(snapshot.projectIds ?? []);
  state.cards = new Map((snapshot.cards ?? []).map((card) => [card.id, card]));
  state.projectMine = snapshot.projectMine && typeof snapshot.projectMine === 'object' ? snapshot.projectMine : {};
  state.projectsReload = snapshot.projectsReload === true;
  state.cardConflicts = new Map(Array.isArray(snapshot.cardConflicts) ? snapshot.cardConflicts : []);
  state.cardComments = new Map((Array.isArray(snapshot.cardComments) ? snapshot.cardComments : []).map((comment) => [comment.id, comment]));
  state.cardFollows = new Map(Array.isArray(snapshot.cardFollows) ? snapshot.cardFollows : []);
}

// Ce que la synchronisation apporte (full : synchronisation complète ;
// sinon, seulement ce qui a changé depuis). Un projet absent de projectIds
// n'est plus visible : il disparaît, avec ses cartes. Un projet dont la
// structure arrive : ses cartes absentes de cardIds ont été effacées pour de
// bon ; les étiquettes qu'il n'a plus sont retirées de ses cartes. Un projet
// dans la corbeille ne garde aucune carte sur le téléphone.
export function loadProjects(state, data, { full }) {
  if (!Array.isArray(data.projectIds)) return;
  state.projectIds = new Set(data.projectIds);
  if (full) {
    state.projects = new Map();
    state.cards = new Map();
    state.cardComments = new Map();
    state.projectsReload = false;
  }
  for (const project of data.projects ?? []) if (state.projectIds.has(project.id)) state.projects.set(project.id, project);
  for (const id of [...state.projects.keys()]) if (!state.projectIds.has(id)) state.projects.delete(id);
  for (const card of data.cards ?? []) {
    const project = state.projects.get(card.projectId);
    if (project && !project.deletedAt) state.cards.set(card.id, card);
  }
  const structures = new Map((data.projects ?? []).map((project) => [project.id, project]));
  for (const [id, card] of [...state.cards]) {
    const project = state.projects.get(card.projectId);
    if (!project || project.deletedAt) {
      state.cards.delete(id);
      continue;
    }
    const structure = structures.get(card.projectId);
    if (!structure) continue;
    if (Array.isArray(structure.cardIds) && !structure.cardIds.includes(id)) {
      state.cards.delete(id);
      continue;
    }
    const known = new Set((structure.labels ?? []).map((label) => label.id));
    if ((card.labelIds ?? []).some((labelId) => !known.has(labelId))) {
      state.cards.set(id, { ...card, labelIds: card.labelIds.filter((labelId) => known.has(labelId)) });
    }
  }
  // Commentaires : ceux qui arrivent, puis ceux d'une carte que le
  // téléphone n'a plus (effacée, projet quitté) partent avec elle
  for (const comment of data.comments ?? []) {
    if (state.cards.has(comment.cardId)) state.cardComments.set(comment.id, comment);
  }
  for (const [id, comment] of [...state.cardComments]) if (!state.cards.has(comment.cardId)) state.cardComments.delete(id);
  if (Array.isArray(data.cardFollows)) state.cardFollows = new Map(data.cardFollows.filter((row) => Array.isArray(row) && typeof row[1] === 'boolean'));
  state.projectMine = data.projectMine && typeof data.projectMine === 'object' ? data.projectMine : {};
}

// --- Petites lectures (écrans et règles locales) ---

// Cartes présentes d'une colonne, dans l'ordre
export const columnCards = (state, columnId) => byPosition([...state.cards.values()].filter((card) => card.columnId === columnId && !card.deletedAt));
// Cartes d'un projet (présentes ; deleted : celles des cartes supprimées)
export const projectCards = (state, projectId, { deleted = false } = {}) => [...state.cards.values()]
  .filter((card) => card.projectId === projectId && Boolean(card.deletedAt) === deleted);
// Colonnes d'un projet, dans l'ordre
export const projectColumns = (project) => byPosition(project?.columns ?? []);
// Projet ouvert (pas dans la corbeille)
const liveProject = (state, id) => {
  const project = state.projects.get(id);
  return project && !project.deletedAt ? project : null;
};
// Ce que je peux faire sur une carte (règle partagée avec le serveur)
export function myCardRights(state, card, user) {
  const project = card ? liveProject(state, card.projectId) : null;
  return cardRights(card, user?.id ?? null, project?.role ?? null);
}
export const myProjectRights = (project) => projectRights(project?.role ?? null);

// Les positions d'une colonne changées par une renumérotation
function applyRenumber(state, renumber, now) {
  for (const row of renumber ?? []) {
    const card = state.cards.get(row.id);
    if (card) state.cards.set(row.id, { ...card, position: row.position, updatedAt: now });
  }
}
function applyColumnRenumber(project, renumber) {
  if (!renumber?.length) return project.columns;
  const positions = new Map(renumber.map((row) => [row.id, row.position]));
  return project.columns.map((column) => (positions.has(column.id) ? { ...column, position: positions.get(column.id) } : column));
}

// Colonne visée par une carte (créer, déplacer) : celle du projet, sinon
// (supprimée entre-temps) la première, comme le serveur
const targetColumn = (project, columnId) => project.columns.find((column) => column.id === columnId) ?? projectColumns(project)[0] ?? null;

// Voisine « après » valable dans une colonne (null : en haut ; absente ou
// d'une autre colonne : en bas)
const afterIn = (rows, afterId) => (afterId === null ? null : rows.some((row) => row.id === afterId) ? afterId : undefined);

// Place une carte dans une colonne (renumérote si besoin) ; renvoie la
// carte mise à jour, ou null si elle y était déjà
function placed(state, card, column, afterId, now) {
  const rows = columnCards(state, column.id);
  const place = placeFor(rows, card.id, afterIn(rows.filter((row) => row.id !== card.id), afterId));
  if (place.unchanged && card.columnId === column.id) return null;
  applyRenumber(state, place.renumber, now);
  return { ...card, columnId: column.id, position: place.position, updatedAt: now };
}

// --- Les opérations, même effet que le serveur ---

export const PROJECT_OP_TYPES = [
  'project.create', 'project.update', 'project.duplicate', 'project.delete', 'project.restore', 'project.state', 'project.seen',
  'column.create', 'column.update', 'column.move', 'column.delete',
  'label.create', 'label.update', 'label.delete',
  'card.create', 'card.update', 'card.move', 'card.delete', 'card.restore', 'card.duplicate', 'card.labels', 'card.assign',
  'card.done', 'card.describe', 'card.task', 'link.create', 'link.update', 'link.delete', 'photo.delete', 'file.delete',
  'comment.create', 'comment.update', 'comment.delete', 'card.follow',
  'relation.create', 'relation.update', 'relation.delete',
];

// --- Photos d'une carte (migration 60) ---
// Une photo prise (même hors ligne) attend dans la file d'attente (élément
// « cardPhoto ») ; en attendant, la copie locale la montre avec le numéro
// de son élément (localSeq : adresse /photo-locale/…, servie par le service
// worker). Même règle que le serveur : 10 au plus, droit de modifier la
// carte. entry : { cardId, photoId, seq, at } ; user : le compte connecté.
export function addLocalCardPhoto(state, entry, user) {
  const card = state.cards?.get(entry.cardId);
  if (!card || card.deletedAt) return false;
  const photos = card.photos ?? [];
  if (photos.some((photo) => photo.id === entry.photoId)) return false;
  if (photos.length >= PHOTOS_PER_CARD_MAX) return false;
  if (!myCardRights(state, card, user).edit) return false;
  state.cards.set(card.id, {
    ...card,
    photos: [...photos, { id: entry.photoId, localSeq: entry.seq, byMe: true, byName: user?.displayName ?? null, at: entry.at ?? null }],
  });
  return true;
}

// Fichier joint envoyé (migration 78) : noté tout de suite sur la carte,
// sans attendre la synchronisation ; file : la réponse du serveur
export function addLocalCardFile(state, cardId, file) {
  const card = state.cards?.get(cardId);
  if (!card || !file?.id) return false;
  const files = card.files ?? [];
  if (files.some((f) => f.id === file.id)) return false;
  state.cards.set(card.id, { ...card, files: [...files, file] });
  return true;
}

// --- Commentaires et cartes suivies (étape 3) ---

// Commentaires d'une carte (supprimés exclus), du plus ancien au plus récent
export const cardCommentsOf = (state, cardId) => [...(state.cardComments?.values() ?? [])]
  .filter((comment) => comment.cardId === cardId && !comment.deletedAt)
  .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
// Je suis cette carte ? (règle partagée avec le serveur, followsCard)
export function followingCard(state, card, me) {
  if (!card) return false;
  const choice = state.cardFollows?.has(card.id) ? state.cardFollows.get(card.id) : null;
  return followsCard({
    choice,
    created: card.createdByMe === true,
    assigned: (card.assigneeIds ?? []).includes(me),
    // (un commentaire supprimé compte aussi, comme sur le serveur)
    commented: [...(state.cardComments?.values() ?? [])].some((comment) => comment.cardId === card.id && comment.byMe),
  });
}

// Applique une opération des projets à la copie locale. Ce que mon rôle ne
// permet pas, ou une opération mal formée, ne change rien (le serveur la
// refusera). context : { user, now }.
export function applyProjectOp(state, op, { user, now }) {
  const me = user?.id ?? null;
  const project = op.projectId ? liveProject(state, op.projectId) : null;
  const rights = myProjectRights(project);
  const setProject = (next) => state.projects.set(next.id, next);
  switch (op.type) {
    case 'project.create': {
      const name = cleanProjectName(op.name);
      if (!name || state.projects.has(op.projectId) || !Array.isArray(op.columns)) return;
      const columns = op.columns.map((column, index) => ({
        id: column.columnId, name: cleanColumnName(column.name) ?? '', color: isColumnColor(column.color) ? column.color : DEFAULT_COLUMN_COLOR, position: 1024 * (index + 1),
      }));
      setProject({
        id: op.projectId, name, role: 'owner', priorityEnabled: false, deadlinesEnabled: true, createdAt: now, updatedAt: now, deletedAt: null,
        members: user ? [{ id: user.id, displayName: user.displayName, active: true, role: 'owner' }] : [],
        columns, labels: [], cardIds: [],
      });
      state.projectIds.add(op.projectId);
      return;
    }
    // Nom et option « Priorité » : propriétaire ; option « Échéances » :
    // propriétaire et « Peut modifier » (comme le serveur : tout ou rien)
    case 'project.update': {
      if (!project) return;
      if (op.name !== undefined && !rights.rename) return;
      if (op.priorityEnabled !== undefined && (!rights.priority || typeof op.priorityEnabled !== 'boolean')) return;
      if (op.deadlinesEnabled !== undefined && (!rights.deadlines || typeof op.deadlinesEnabled !== 'boolean')) return;
      const name = op.name === undefined ? project.name : cleanProjectName(op.name);
      if (!name) return;
      setProject({
        ...project, name,
        ...(op.priorityEnabled !== undefined ? { priorityEnabled: op.priorityEnabled } : {}),
        ...(op.deadlinesEnabled !== undefined ? { deadlinesEnabled: op.deadlinesEnabled } : {}),
        updatedAt: now,
      });
      return;
    }
    // Copie à moi : mêmes colonnes et étiquettes (identifiants choisis ici,
    // dans op.columnIds et op.labelIds), aucune carte, partagée avec personne
    case 'project.duplicate': {
      const name = cleanProjectName(op.name);
      if (!project || !rights.duplicate || !name || state.projects.has(op.newProjectId)) return;
      setProject({
        id: op.newProjectId, name, role: 'owner', priorityEnabled: project.priorityEnabled, deadlinesEnabled: deadlinesOn(project), createdAt: now, updatedAt: now, deletedAt: null,
        members: user ? [{ id: user.id, displayName: user.displayName, active: true, role: 'owner' }] : [],
        columns: (project.columns ?? []).map((column) => ({ ...column, id: op.columnIds?.[column.id] ?? column.id })),
        labels: (project.labels ?? []).map((label) => ({ ...label, id: op.labelIds?.[label.id] ?? label.id })),
        cardIds: [],
      });
      state.projectIds.add(op.newProjectId);
      return;
    }
    // Corbeille (propriétaire) : le projet devient un résumé, ses cartes
    // quittent le téléphone (elles reviennent avec la restauration)
    case 'project.delete': {
      if (!project || project.role !== 'owner') return;
      const cards = projectCards(state, project.id);
      setProject({ id: project.id, name: project.name, role: 'owner', priorityEnabled: project.priorityEnabled, deadlinesEnabled: deadlinesOn(project), createdAt: project.createdAt, updatedAt: project.updatedAt, deletedAt: now, cardCount: cards.length, memberCount: Math.max(0, (project.members?.length ?? 1) - 1) });
      for (const card of [...state.cards.values()]) if (card.projectId === project.id) state.cards.delete(card.id);
      return;
    }
    // Restaurer : le serveur renverra la structure et les cartes
    case 'project.restore': {
      const trashed = state.projects.get(op.projectId);
      if (trashed?.deletedAt && trashed.role === 'owner') setProject({ ...trashed, deletedAt: null, columns: [], labels: [], members: [], cardIds: [] });
      return;
    }
    case 'project.state': {
      if (!project) return;
      const mine = { ...(state.projectMine[project.id] ?? {}) };
      for (const key of ['mutedNews', 'mutedPush', 'inDeadlines']) if (typeof op[key] === 'boolean') mine[key] = op[key];
      if (mine.mutedNews) mine.unread = false;
      state.projectMine = { ...state.projectMine, [project.id]: mine };
      return;
    }
    case 'project.seen': {
      const mine = project ? state.projectMine[project.id] : null;
      if (mine && Number.isSafeInteger(op.upTo) && op.upTo >= (mine.lastEvent ?? 0)) state.projectMine = { ...state.projectMine, [project.id]: { ...mine, unread: false, newCards: [] } };
      return;
    }

    // --- Colonnes ---
    case 'column.create': {
      const name = cleanColumnName(op.name);
      if (!project || !rights.columns || !name || project.columns.length >= COLUMNS_MAX || nameTaken(project.columns, name)) return;
      if (project.columns.some((column) => column.id === op.columnId)) return;
      const place = placeFor(project.columns, op.columnId, afterIn(project.columns, op.afterId));
      const columns = applyColumnRenumber(project, place.renumber);
      setProject({ ...project, columns: [...columns, { id: op.columnId, name, color: isColumnColor(op.color) ? op.color : DEFAULT_COLUMN_COLOR, position: place.position }] });
      return;
    }
    case 'column.update': {
      const column = project?.columns.find((c) => c.id === op.columnId);
      if (!column || !rights.columns) return;
      const name = op.name === undefined ? column.name : cleanColumnName(op.name);
      if (!name || nameTaken(project.columns, name, column.id) || (op.color !== undefined && !isColumnColor(op.color))) return;
      setProject({ ...project, columns: project.columns.map((c) => (c.id === column.id ? { ...c, name, color: op.color ?? c.color } : c)) });
      return;
    }
    case 'column.move': {
      const column = project?.columns.find((c) => c.id === op.columnId);
      if (!column || !rights.columns || op.afterId === undefined || op.afterId === column.id) return;
      const place = placeFor(project.columns, column.id, afterIn(project.columns, op.afterId));
      if (place.unchanged) return;
      const columns = applyColumnRenumber(project, place.renumber).map((c) => (c.id === column.id ? { ...c, position: place.position } : c));
      setProject({ ...project, columns });
      return;
    }
    // Supprimer une colonne : ses cartes vont en bas d'une autre (moveTo) ou
    // dans les cartes supprimées (deleteCards) ; sans l'un ni l'autre, rien
    // (le serveur refuse une colonne qui a des cartes)
    case 'column.delete': {
      const column = project?.columns.find((c) => c.id === op.columnId);
      if (!column || !rights.columns || project.columns.length <= 1) return;
      const cards = columnCards(state, column.id);
      const target = op.moveTo ? project.columns.find((c) => c.id === op.moveTo && c.id !== column.id) : null;
      if (cards.length && !target && op.deleteCards !== true) return;
      for (const card of cards) {
        if (target) {
          const next = placed(state, card, target, undefined, now);
          if (next) state.cards.set(card.id, next);
        } else {
          state.cards.set(card.id, { ...card, columnId: null, deletedAt: now, deletedByName: user?.displayName ?? null, deletedColumnName: column.name, updatedAt: now });
        }
      }
      setProject({ ...project, columns: project.columns.filter((c) => c.id !== column.id) });
      return;
    }

    // --- Étiquettes du projet ---
    case 'label.create': {
      const name = cleanProjectLabelName(op.name);
      if (!project || !rights.labels || !name || nameTaken(project.labels, name) || project.labels.length >= PROJECT_LABELS_MAX) return;
      if (project.labels.some((label) => label.id === op.labelId)) return;
      setProject({ ...project, labels: [...project.labels, { id: op.labelId, name, color: isColumnColor(op.color) ? op.color : DEFAULT_LABEL_COLOR }] });
      return;
    }
    case 'label.update': {
      const label = project?.labels.find((l) => l.id === op.labelId);
      if (!label || !rights.labels) return;
      const name = op.name === undefined ? label.name : cleanProjectLabelName(op.name);
      if (!name || nameTaken(project.labels, name, label.id) || (op.color !== undefined && !isColumnColor(op.color))) return;
      setProject({ ...project, labels: project.labels.map((l) => (l.id === label.id ? { ...l, name, color: op.color ?? l.color } : l)) });
      return;
    }
    case 'label.delete': {
      if (!project || !rights.labels) return;
      setProject({ ...project, labels: project.labels.filter((label) => label.id !== op.labelId) });
      for (const card of projectCards(state, project.id)) {
        if (card.labelIds?.includes(op.labelId)) state.cards.set(card.id, { ...card, labelIds: card.labelIds.filter((id) => id !== op.labelId), updatedAt: now });
      }
      return;
    }

    // --- Cartes ---
    case 'card.create': {
      const title = cleanCardTitle(op.title);
      const column = project ? targetColumn(project, op.columnId) : null;
      const labels = op.labelIds === undefined ? [] : cleanCardLabelIds(op.labelIds);
      if (!project || !rights.createCards || !title || !column || !labels || state.cards.has(op.cardId)) return;
      if (!labels.every((id) => project.labels.some((label) => label.id === id))) return;
      const rows = columnCards(state, column.id);
      const place = placeFor(rows, op.cardId, afterIn(rows, op.afterId));
      applyRenumber(state, place.renumber, now);
      state.cards.set(op.cardId, {
        id: op.cardId, projectId: project.id, columnId: column.id, position: place.position, title, labelIds: labels, assigneeIds: [],
        createdByMe: true, createdByName: user?.displayName ?? null, createdAt: now, updatedAt: now, updatedByName: user?.displayName ?? null,
        deletedAt: null, deletedByName: null, deletedColumnName: null,
        ...EMPTY_DETAILS,
      });
      setProject({ ...project, cardIds: [...(project.cardIds ?? []), op.cardId] });
      return;
    }
    default:
      applyCardOp(state, op, { user, me, now });
  }
}

// Détails d'une carte neuve (étape 2)
const EMPTY_DETAILS = {
  description: '', descriptionVersion: 1, descriptionByMe: false, descriptionByName: null, descriptionAt: null,
  priority: 'normal', dueDate: null, dueTime: null, reminders: [], done: false, doneAt: null, links: [], relations: [],
};

// Opérations sur une carte existante
function applyCardOp(state, op, { user, me, now }) {
  const card = state.cards.get(op.cardId);
  const project = card ? liveProject(state, card.projectId) : null;
  if (!card || !project) return;
  const can = cardRights(card, me, project.role);
  const set = (next) => state.cards.set(card.id, { ...card, ...next, updatedAt: now, updatedByName: user?.displayName ?? null });
  switch (op.type) {
    // Seulement les champs donnés : titre, échéance (null : retirée, avec
    // « Fait » ; option « Échéances » du projet allumée), priorité (option
    // « Priorité » allumée)
    case 'card.update': {
      if (card.deletedAt || !can.edit) return;
      const next = {};
      if (op.title !== undefined) {
        const title = cleanCardTitle(op.title);
        if (!title) return;
        next.title = title;
      }
      if (op.due !== undefined) {
        const due = cleanCardDue(op.due);
        if (due === undefined || due?.error || !deadlinesOn(project)) return;
        Object.assign(next, { dueDate: due?.date ?? null, dueTime: due?.time ?? null, reminders: due?.reminders ?? [] });
        // Sans échéance, pas de répétition ; repeat absent : inchangée
        if (due === null) Object.assign(next, { done: false, doneAt: null, repeat: null });
        else if (due.repeat !== undefined) next.repeat = due.repeat;
      }
      if (op.priority !== undefined) {
        if (!isCardPriority(op.priority) || !project.priorityEnabled) return;
        next.priority = op.priority;
      }
      if (Object.keys(next).length) set(next);
      return;
    }
    case 'card.done': {
      if (card.deletedAt || !can.edit || typeof op.done !== 'boolean' || !card.dueDate || !deadlinesOn(project)) return;
      if (Boolean(card.done) === op.done) return;
      // Carte qui se répète, faite : elle revient à la date suivante
      // (nextDue, calculée par project-actions.js), pas faite, les cases de
      // sa description décochées (comme le serveur, server/projects.js)
      if (op.done && card.repeat && isCardDate(op.nextDue)) {
        const unchecked = uncheckAllTasks(card.description ?? '');
        set({ dueDate: op.nextDue, done: false, doneAt: null,
          ...(unchecked !== (card.description ?? '') ? { description: unchecked, descriptionVersion: card.descriptionVersion + 1, descriptionByMe: true, descriptionByName: user?.displayName ?? null, descriptionAt: now } : {}) });
        return;
      }
      set({ done: op.done, doneAt: op.done ? now : null });
      return;
    }
    // Description : la version monte (le serveur en fait autant) ; une
    // version de départ dépassée ne change rien ici (le serveur refusera,
    // la carte passera « À vérifier »)
    case 'card.describe': {
      const text = cleanDescription(op.description);
      if (card.deletedAt || !can.edit || text === null || op.baseVersion !== card.descriptionVersion) return;
      if (text !== card.description) {
        set({ description: text, descriptionVersion: card.descriptionVersion + 1, descriptionByMe: true, descriptionByName: user?.displayName ?? null, descriptionAt: now });
      }
      return;
    }
    // Une case cochée : seulement elle, sur le texte actuel
    case 'card.task': {
      if (card.deletedAt || !can.edit || typeof op.checked !== 'boolean') return;
      const next = setTaskAt(card.description, op.index, op.text, op.checked);
      if (next !== null && next !== card.description) set({ description: next, descriptionVersion: card.descriptionVersion + 1, descriptionByMe: true, descriptionByName: user?.displayName ?? null, descriptionAt: now });
      return;
    }
    case 'link.create': {
      const url = cleanLinkUrl(op.url);
      const title = cleanLinkTitle(op.title);
      const links = card.links ?? [];
      if (card.deletedAt || !can.edit || !url || title === null || links.length >= LINKS_PER_CARD_MAX || links.some((link) => link.id === op.linkId)) return;
      set({ links: [...links, { id: op.linkId, title, url }] });
      return;
    }
    case 'link.update': {
      const link = (card.links ?? []).find((l) => l.id === op.linkId);
      if (card.deletedAt || !can.edit || !link) return;
      const title = op.title === undefined ? link.title : cleanLinkTitle(op.title);
      const url = op.url === undefined ? link.url : cleanLinkUrl(op.url);
      if (title === null || !url) return;
      set({ links: card.links.map((l) => (l.id === link.id ? { ...l, title, url } : l)) });
      return;
    }
    case 'link.delete': {
      if (card.deletedAt || !can.edit || !(card.links ?? []).some((l) => l.id === op.linkId)) return;
      set({ links: card.links.filter((l) => l.id !== op.linkId) });
      return;
    }
    // Retirer une photo (envoyée ou encore dans la file d'attente)
    case 'photo.delete': {
      if (card.deletedAt || !can.edit || !(card.photos ?? []).some((p) => p.id === op.photoId)) return;
      set({ photos: card.photos.filter((p) => p.id !== op.photoId) });
      return;
    }
    // Retirer un fichier joint (migration 78)
    case 'file.delete': {
      if (card.deletedAt || !can.edit || !(card.files ?? []).some((f) => f.id === op.fileId)) return;
      set({ files: card.files.filter((f) => f.id !== op.fileId) });
      return;
    }
    case 'card.move': {
      if (card.deletedAt || !can.move || op.afterId === card.id) return;
      const column = op.columnId === undefined ? targetColumn(project, card.columnId) : targetColumn(project, op.columnId);
      if (!column) return;
      const lost = op.columnId !== undefined && column.id !== op.columnId;
      const next = placed(state, card, column, lost ? undefined : op.afterId, now);
      if (next) state.cards.set(card.id, { ...next, updatedByName: user?.displayName ?? null });
      return;
    }
    case 'card.delete': {
      if (card.deletedAt || !can.remove) return;
      const column = project.columns.find((c) => c.id === card.columnId);
      set({ deletedAt: now, deletedByName: user?.displayName ?? null, deletedColumnName: column?.name ?? null });
      return;
    }
    // En bas de sa colonne, ou de la première si la sienne n'existe plus
    case 'card.restore': {
      if (!card.deletedAt || !can.restore) return;
      const column = targetColumn(project, card.columnId);
      if (!column) return;
      const rows = columnCards(state, column.id);
      const place = placeFor(rows, card.id, undefined);
      applyRenumber(state, place.renumber, now);
      set({ deletedAt: null, deletedByName: null, deletedColumnName: null, columnId: column.id, position: place.position });
      return;
    }
    // Copie à moi, juste dessous
    case 'card.duplicate': {
      const title = cleanCardTitle(op.title);
      if (card.deletedAt || !can.duplicate || !title || state.cards.has(op.newCardId)) return;
      const rows = columnCards(state, card.columnId);
      const place = placeFor(rows, op.newCardId, card.id);
      applyRenumber(state, place.renumber, now);
      state.cards.set(op.newCardId, {
        ...card, id: op.newCardId, title, position: place.position, createdByMe: true, createdByName: user?.displayName ?? null,
        createdAt: now, updatedAt: now, updatedByName: user?.displayName ?? null,
        // Détails copiés, « Fait » décoché ; liens avec leurs nouveaux identifiants
        descriptionVersion: 1, descriptionByMe: Boolean(card.description), descriptionByName: card.description ? user?.displayName ?? null : null,
        descriptionAt: card.description ? now : null, done: false, doneAt: null,
        links: (card.links ?? []).map((link) => ({ ...link, id: op.linkIds?.[link.id] ?? link.id })),
        photos: [], // les photos ne sont pas copiées (comme le serveur)
        files: [], // ni les fichiers joints
        relations: [], // ni les relations
      });
      state.projects.set(project.id, { ...project, cardIds: [...(project.cardIds ?? []), op.newCardId] });
      return;
    }
    case 'card.labels': {
      const ids = cleanCardLabelIds(op.labelIds);
      if (card.deletedAt || !can.edit || !ids || !ids.every((id) => project.labels.some((label) => label.id === id))) return;
      set({ labelIds: ids });
      return;
    }
    // Personnes : membres qui ne sont pas en lecture seule ; un Contributeur
    // sur une carte qu'il n'a pas créée peut seulement se retirer
    // Commentaires : tous les rôles sauf Lecture seule, sur toutes les cartes
    case 'comment.create': {
      const text = cleanComment(op.text);
      if (card.deletedAt || !can.comment || !text || state.cardComments.has(op.commentId)) return;
      if (cardCommentsOf(state, card.id).length >= COMMENTS_PER_CARD_MAX) return;
      state.cardComments.set(op.commentId, {
        id: op.commentId, cardId: card.id, projectId: card.projectId, byMe: true, authorName: user?.displayName ?? null, text,
        importedAuthor: null, importedAt: null, importedByName: null, createdAt: now, updatedAt: now, edited: false, deletedAt: null,
      });
      return;
    }
    case 'comment.update': {
      const comment = state.cardComments.get(op.commentId);
      const text = cleanComment(op.text);
      if (!comment || comment.cardId !== card.id || comment.deletedAt || !text || !commentRights(comment, me, project.role).edit) return;
      if (text !== comment.text) state.cardComments.set(comment.id, { ...comment, text, edited: true, updatedAt: now });
      return;
    }
    case 'comment.delete': {
      const comment = state.cardComments.get(op.commentId);
      if (!comment || comment.cardId !== card.id || comment.deletedAt || !commentRights(comment, me, project.role).remove) return;
      state.cardComments.set(comment.id, { ...comment, text: '', deletedAt: now, updatedAt: now });
      return;
    }
    // Relations (migration 74) : sur les deux cartes, mêmes règles que le
    // serveur (relationProblem)
    case 'relation.create': {
      const other = state.cards.get(op.otherCardId);
      if (card.deletedAt || !can.edit || !isRelationType(op.relation) || !other || other.deletedAt || other.projectId !== card.projectId) return;
      const next = { id: op.relationId, ...relationRow(op.relation, card.id, other.id) };
      if (relationProblem(projectRelationRows(state, project.id), next, { isLive: liveIn(state) })) return;
      writeRelation(state, next, { user, now });
      return;
    }
    case 'relation.update': {
      const found = (card.relations ?? []).find((relation) => relation.id === op.relationId);
      const other = found ? state.cards.get(found.cardId) : null;
      if (card.deletedAt || !can.edit || !found || !isRelationType(op.relation) || !other || other.deletedAt || found.type === op.relation) return;
      const next = { id: found.id, ...relationRow(op.relation, card.id, other.id) };
      if (relationProblem(projectRelationRows(state, project.id), next, { exceptId: found.id, isLive: liveIn(state) })) return;
      dropRelation(state, found.id, card.id, found.cardId, { user, now });
      writeRelation(state, next, { user, now });
      return;
    }
    case 'relation.delete': {
      const found = (card.relations ?? []).find((relation) => relation.id === op.relationId);
      if (card.deletedAt || !can.edit || !found) return;
      dropRelation(state, found.id, card.id, found.cardId, { user, now });
      return;
    }
    // « Suivre » / « Ne plus suivre » : mon choix, tous les rôles
    case 'card.follow': {
      if (typeof op.following === 'boolean') state.cardFollows.set(card.id, op.following);
      return;
    }
    case 'card.assign': {
      const ids = cleanAssigneeIds(op.userIds);
      if (card.deletedAt || !ids || !assignChangeAllowed(can, card.assigneeIds ?? [], ids, me)) return;
      const roles = new Map((project.members ?? []).map((member) => [member.id, member.role]));
      if (!ids.every((id) => (card.assigneeIds ?? []).includes(id) || assignableRole(roles.get(id)))) return;
      set({ assigneeIds: ids });
      return;
    }
    default:
  }
}

// --- Relations entre cartes (migration 74) ---

// Relations d'un projet, une fois chacune, dans la forme des règles
// partagées ({ id, from, to, kind }), relues sur ses cartes
export function projectRelationRows(state, projectId) {
  const rows = new Map();
  for (const card of state.cards.values()) {
    if (card.projectId !== projectId) continue;
    for (const relation of card.relations ?? []) {
      if (!rows.has(relation.id)) rows.set(relation.id, { id: relation.id, ...relationRow(relation.type, card.id, relation.cardId) });
    }
  }
  return [...rows.values()];
}
const liveIn = (state) => (id) => {
  const card = state.cards.get(id);
  return Boolean(card) && !card.deletedAt;
};

// La relation row écrite sur ses deux cartes (chacune la voit depuis elle)
function writeRelation(state, row, { user, now }) {
  for (const cardId of [row.from, row.to]) {
    const card = state.cards.get(cardId);
    if (!card) continue;
    const seen = relationSeenFrom(row, cardId);
    const relations = (card.relations ?? []).filter((relation) => relation.id !== row.id);
    state.cards.set(cardId, { ...card, relations: [...relations, { id: row.id, type: seen.type, cardId: seen.otherId }], updatedAt: now, updatedByName: user?.displayName ?? null });
  }
}
function dropRelation(state, id, cardId, otherId, { user, now }) {
  for (const which of [cardId, otherId]) {
    const card = state.cards.get(which);
    if (!card) continue;
    state.cards.set(which, { ...card, relations: (card.relations ?? []).filter((relation) => relation.id !== id), updatedAt: now, updatedByName: user?.displayName ?? null });
  }
}
