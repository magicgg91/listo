// Actions de l'utilisateur sur les projets (docs/cadrage-projets.md) : la
// couche de données que les écrans des projets utilisent.
//
// Comme pour les listes (actions.js) : chaque action entre dans la file
// d'attente, s'applique aussitôt à la copie locale (project-store.js, même
// effet que le serveur), puis part vers le serveur dès que possible. Les
// identifiants (projet, colonnes, étiquettes, cartes) sont créés ici, sur le
// téléphone : tout marche hors ligne. Le serveur revérifie chaque opération ;
// un refus (rôle changé pendant une coupure) est signalé et la copie locale
// reprend l'état du serveur (app.js).
//
// En ligne seulement (comme pour les listes) : partager, quitter, supprimer
// définitivement, vider une corbeille.

import { app, refreshData, dataChanged, flushSoon, queueEntry, queuedEntries, replaceQueuedOp, isQueuedSending } from './app.js';
import { uuid, get, post, put, cardPhotoUrl, putCardFile } from './api.js';
import { perform } from './actions.js';
import { copyName, todayKey, dueDateLabel } from './format.js';
import { t } from './i18n.js';
import { DEFAULT_COLUMNS, PROJECT_NAME_MAX, CARD_TITLE_MAX, CARD_DESCRIPTION_MAX, afterIdForStep, cleanDescription, blockedBy, deadlinesOn } from './projects.js';
import { isRepeatRule, nextDue } from './repeat.js';
import { columnCards, addLocalCardPhoto, addLocalCardFile } from './project-store.js';

const enc = encodeURIComponent;

// --- Projets ---

// Nouveau projet : trois colonnes « À faire », « En cours », « Fait », dans
// la langue de l'écran. Renvoie son identifiant.
export async function createProject(name) {
  const projectId = uuid();
  const columns = DEFAULT_COLUMNS.map((column) => ({ columnId: uuid(), name: t(column.text), color: column.color }));
  await perform({ type: 'project.create', projectId, name, columns });
  return projectId;
}

export const renameProject = (projectId, name) => perform({ type: 'project.update', projectId, name });
export const setProjectPriority = (projectId, priorityEnabled) => perform({ type: 'project.update', projectId, priorityEnabled });
// Option « Échéances » du projet (propriétaire et « Peut modifier »)
export const setProjectDeadlines = (projectId, deadlinesEnabled) => perform({ type: 'project.update', projectId, deadlinesEnabled });

// Dupliquer (tout membre) : un projet à moi, « (copie) », mêmes colonnes et
// étiquettes, sans cartes. Renvoie l'identifiant de la copie.
export async function duplicateProject(projectId) {
  const source = app.data.projects.get(projectId);
  if (!source) return null;
  const newProjectId = uuid();
  const columnIds = Object.fromEntries((source.columns ?? []).map((column) => [column.id, uuid()]));
  const labelIds = Object.fromEntries((source.labels ?? []).map((label) => [label.id, uuid()]));
  await perform({ type: 'project.duplicate', projectId, newProjectId, name: copyName(source.name, PROJECT_NAME_MAX), columnIds, labelIds });
  return newProjectId;
}

export const deleteProject = (projectId) => perform({ type: 'project.delete', projectId });
export const restoreProject = (projectId) => perform({ type: 'project.restore', projectId });

// Réglages à moi : { mutedNews }, { mutedPush }, { inDeadlines }
export const setProjectState = (projectId, change) => perform({ type: 'project.state', projectId, ...change });

// Nouveautés : le projet ouvert est vu (sur tous mes appareils)
export function markProjectSeen(projectId) {
  const mine = app.data.projectMine?.[projectId];
  if (!mine?.unread) return null;
  return perform({ type: 'project.seen', projectId, upTo: mine.lastEvent ?? 0 });
}

// Partager (propriétaire, en ligne) : { userIds, access } avec les droits
// 'modification', 'contribution' ou 'lecture'
export async function shareProject(projectId, { userIds, access }) {
  await refreshData({ quiet: true });
  const result = await put(`/api/projects/${enc(projectId)}/members`, { userIds, access });
  await refreshData({ quiet: true });
  return result;
}

// Quitter un projet qu'on m'a partagé (en ligne) : ce qui attend dans la
// file part d'abord ; le projet disparaît ensuite de ce téléphone
export async function leaveProject(projectId) {
  await refreshData({ quiet: true });
  await post(`/api/projects/${enc(projectId)}/leave`);
  await refreshData({ quiet: true, full: true });
}

// Corbeille (onglet « Projets », propriétaire, en ligne)
export async function purgeProject(projectId) {
  await refreshData({ quiet: true });
  const result = await post(`/api/projects/${enc(projectId)}/purge`);
  await refreshData({ quiet: true, full: true });
  return result;
}
export async function emptyProjectTrash(projectIds) {
  await refreshData({ quiet: true });
  const result = await post('/api/projects/deleted/purge', { ids: projectIds });
  await refreshData({ quiet: true, full: true });
  return result;
}

// --- Colonnes (propriétaire et « Peut modifier ») ---

export async function createColumn(projectId, { name, color, afterId }) {
  const columnId = uuid();
  await perform({ type: 'column.create', projectId, columnId, name, ...(color ? { color } : {}), ...(afterId !== undefined ? { afterId } : {}) });
  return columnId;
}
export const updateColumn = (projectId, columnId, change) => perform({ type: 'column.update', projectId, columnId, ...change });
// afterId : la colonne qui précède (null : en premier)
export const moveColumn = (projectId, columnId, afterId) => perform({ type: 'column.move', projectId, columnId, afterId });
// Avec des cartes : { moveTo: <colonne> } ou { deleteCards: true }
export const deleteColumn = (projectId, columnId, choice = {}) => perform({ type: 'column.delete', projectId, columnId, ...choice });

// --- Étiquettes du projet (propriétaire et « Peut modifier ») ---

export async function createProjectLabel(projectId, { name, color }) {
  const labelId = uuid();
  await perform({ type: 'label.create', projectId, labelId, name, ...(color ? { color } : {}) });
  return labelId;
}
export const updateProjectLabel = (projectId, labelId, change) => perform({ type: 'label.update', projectId, labelId, ...change });
export const deleteProjectLabel = (projectId, labelId) => perform({ type: 'label.delete', projectId, labelId });

// --- Cartes ---

// Nouvelle carte, en bas de la colonne (afterId : null en haut, ou la carte
// qui précède). Renvoie son identifiant.
export async function createCard(projectId, columnId, title, { afterId, labelIds } = {}) {
  const cardId = uuid();
  await perform({ type: 'card.create', projectId, cardId, columnId, title, ...(afterId !== undefined ? { afterId } : {}), ...(labelIds ? { labelIds } : {}) });
  return cardId;
}
export const renameCard = (cardId, title) => perform({ type: 'card.update', cardId, title });
// « Déplacer vers… » : columnId, et afterId (null : en haut ; absent : en bas)
export const moveCard = (cardId, { columnId, afterId } = {}) => perform({
  type: 'card.move', cardId, ...(columnId !== undefined ? { columnId } : {}), ...(afterId !== undefined ? { afterId } : {}),
});
// « Monter » / « Descendre » : rien si la carte est déjà au bout
export function stepCard(cardId, direction) {
  const card = app.data.cards.get(cardId);
  if (!card) return null;
  const afterId = afterIdForStep(columnCards(app.data, card.columnId), cardId, direction);
  if (afterId === undefined) return null;
  return perform({ type: 'card.move', cardId, afterId });
}
export const deleteCard = (cardId) => perform({ type: 'card.delete', cardId });
export const restoreCard = (cardId) => perform({ type: 'card.restore', cardId });
// Dupliquer : juste dessous, « (copie) », à moi, avec sa description, ses
// liens (nouveaux identifiants, choisis ici), son échéance (« Fait »
// décoché). Renvoie l'identifiant.
export async function duplicateCard(cardId) {
  const card = app.data.cards.get(cardId);
  if (!card) return null;
  const newCardId = uuid();
  const linkIds = Object.fromEntries((card.links ?? []).map((link) => [link.id, uuid()]));
  await perform({ type: 'card.duplicate', cardId, newCardId, title: copyName(card.title, CARD_TITLE_MAX), ...(Object.keys(linkIds).length ? { linkIds } : {}) });
  return newCardId;
}
export const setCardLabels = (cardId, labelIds) => perform({ type: 'card.labels', cardId, labelIds });
export const setCardAssignees = (cardId, userIds) => perform({ type: 'card.assign', cardId, userIds });

// Cartes supprimées d'un projet effacées pour de bon (propriétaire, en ligne)
export async function purgeCards(projectId, cardIds) {
  await refreshData({ quiet: true });
  const result = await post(`/api/projects/${enc(projectId)}/cards/purge`, { cardIds });
  await refreshData({ quiet: true });
  return result;
}

// --- Détails d'une carte (étape 2) ---

// Échéance : { date, time, reminders, repeat } (heure, rappels et
// répétition facultatifs, reminders.js et repeat.js ; repeat absent :
// inchangée), ou null pour la retirer (avec « Fait » et la répétition)
export const setCardDue = (cardId, due) => perform({ type: 'card.update', cardId, due });
// Date à laquelle une carte qui se répète revient quand elle est faite
// (repeat.js, avec la date du téléphone, hors ligne compris ; vérifiée par
// le serveur) ; null si elle ne se répète pas
export function cardNextDue(card) {
  const project = card ? app.data.projects.get(card.projectId) : null;
  if (!card?.repeat || !card.dueDate || !deadlinesOn(project) || !isRepeatRule(card.repeat)) return null;
  return nextDue(card.repeat, card.dueDate, todayKey());
}
// Case « Fait » de l'échéance ; une carte qui se répète, faite, revient à
// sa date suivante (pas faite)
export function setCardDone(cardId, done) {
  const next = done ? cardNextDue(app.data.cards.get(cardId)) : null;
  return perform({ type: 'card.done', cardId, done, ...(next ? { nextDue: next } : {}) });
}
// Faire une carte (« Fait » coché depuis la carte ou l'écran Échéances) :
// renvoie le message à montrer (ou null) et ce que fait « Annuler ». Une
// carte qui se répète revient à sa date suivante : « « Changer le filtre »
// faite · prochaine fois : lun. 22 juin » ; « Annuler » remet sa date
// (comme une tâche qui se répète : les cases décochées le restent). Sinon,
// « Annuler » la décoche ; message : « Fait, mais encore bloquée par… »
// si une carte la bloque encore.
export function doCard(cardId) {
  const card = app.data.cards.get(cardId);
  if (!card) return { message: null, undo: () => {} };
  const blocked = stillBlockedText(blockingCards(cardId));
  const next = cardNextDue(card);
  const before = { date: card.dueDate, time: card.dueTime ?? null, reminders: card.reminders ?? [] };
  setCardDone(cardId, true);
  if (next) {
    return {
      message: t('projets.echeance.prochaineFois', { name: card.title, date: dueDateLabel(next) }),
      repeated: true,
      undo: () => {
        if (app.data.cards.get(cardId)?.dueDate === next) setCardDue(cardId, before);
      },
    };
  }
  return { message: blocked, repeated: false, undo: () => {
    if (app.data.cards.get(cardId)?.done) setCardDone(cardId, false);
  } };
}
// Cartes qui bloquent encore celle-ci (relations : présentes, pas faites ;
// option « Échéances » du projet activée), pour le message « Fait, mais
// encore bloquée par… » (cocher « Fait » reste permis : c'est une
// information)
export function blockingCards(cardId) {
  const card = app.data.cards.get(cardId);
  const project = card ? app.data.projects.get(card.projectId) : null;
  if (!card || !project) return [];
  return blockedBy({ ...card, done: false }, (id) => app.data.cards.get(id), project).map((relation) => app.data.cards.get(relation.cardId));
}
// Le message à montrer après avoir coché « Fait » sur une carte encore
// bloquée (blockers : blockingCards, relevé AVANT de cocher), ou null
export function stillBlockedText(blockers) {
  if (!blockers.length) return null;
  return t('projets.relations.faitMaisBloquee', { count: blockers.length, name: blockers[0].title });
}
// Priorité (option « Priorité » du projet) : 'low', 'normal', 'high'
export const setCardPriority = (cardId, priority) => perform({ type: 'card.update', cardId, priority });

// Liens : titre facultatif, adresse http ou https
// linkId : choisi par l'appelant quand il doit pouvoir retirer ce lien
// juste après (« Annuler » d'un lien collé dans la carte ouverte)
export const addCardLink = (cardId, { title, url }, linkId = uuid()) => perform({ type: 'link.create', cardId, linkId, title, url });
export const updateCardLink = (cardId, linkId, change) => perform({ type: 'link.update', cardId, linkId, ...change });
export const removeCardLink = (cardId, linkId) => perform({ type: 'link.delete', cardId, linkId });

// --- Photos d'une carte (migration 60) ---
// Comme la photo d'un article (actions.js) : réduite sur le téléphone, puis
// gardée dans la file d'attente et envoyée à sa place, même hors ligne. En
// attendant, elle s'affiche depuis le téléphone (/photo-locale/…).
// Renvoie l'identifiant de la photo, ou null si elle n'a pas pu être
// ajoutée (10 photos, droit retiré).
export async function addCardPhoto(cardId, jpeg) {
  const photoId = uuid();
  const entry = await queueEntry({ kind: 'cardPhoto', cardId, photoId, blob: jpeg });
  const added = addLocalCardPhoto(app.data, entry, app.user);
  dataChanged();
  flushSoon();
  return added ? photoId : null;
}

// Retirer une photo : par la file (opération photo.delete). Une photo pas
// encore envoyée ne part plus (queue.js : deletedLater).
export const removeCardPhoto = (cardId, photoId) => perform({ type: 'photo.delete', cardId, photoId });

// Joindre un fichier (migration 78) : envoyé tout de suite, réseau
// nécessaire (jamais mis en file d'attente : jusqu'à 10 Mo) ; onProgress de
// 0 à 1. Renvoie le fichier décrit par le serveur.
export async function addCardFile(cardId, file, name, onProgress) {
  const fileId = uuid();
  const data = await putCardFile(cardId, fileId, file, name, onProgress);
  if (data?.file && addLocalCardFile(app.data, cardId, data.file)) dataChanged();
  return data?.file ?? null;
}

// Retirer un fichier : par la file (opération file.delete), comme une photo
export const removeCardFile = (cardId, fileId) => perform({ type: 'file.delete', cardId, fileId });

// Adresse à afficher : celle du téléphone tant que la photo attend dans la
// file, sinon celle du serveur
export function cardPhotoSrc(cardId, photo) {
  if (photo.localSeq) return `/photo-locale/${app.user.id}/${photo.localSeq}`;
  return cardPhotoUrl(cardId, photo.id);
}

// Cocher ou décocher UNE case de la description (sans passer en saisie) :
// son numéro et son texte ; seule cette case change, même si quelqu'un en
// coche une autre au même moment
export const tickCardTask = (cardId, { index, text, checked }) => perform({ type: 'card.task', cardId, index, text, checked });

// --- Description : enregistrement automatique, version, conflit (comme
// les notes, actions.js) ---

// Dernier enregistrement de la description de cette carte encore en file
function lastQueuedDescription(cardId) {
  return queuedEntries().filter((entry) => entry.kind === 'op' && entry.op.cardId === cardId && entry.op.type === 'card.describe').at(-1) ?? null;
}
// Vrai si un enregistrement de la description attend encore d'être envoyé
export const cardDescriptionPending = (cardId) => Boolean(lastQueuedDescription(cardId));

// Enregistre la description. baseVersion : la version sur laquelle l'écran
// a écrit. Renvoie 'queued' (parti dans la file), 'conflict' (la
// description a changé entre-temps, ou était déjà « À vérifier » : mon
// texte est gardé sur ce téléphone jusqu'à mon choix, rien n'est envoyé) ou
// 'gone'. Enregistrements rapprochés : le précédent, pas encore parti, est
// remplacé ; sinon le nouveau le suit (afterOp : refusé si le précédent
// l'est).
export async function saveCardDescription(cardId, { description, baseVersion }) {
  const card = app.data.cards.get(cardId);
  if (!card || card.deletedAt) return 'gone';
  const text = String(description ?? '').slice(0, CARD_DESCRIPTION_MAX);
  const kept = app.data.cardConflicts.get(cardId);
  if (kept || card.descriptionVersion !== baseVersion) {
    app.data.cardConflicts.set(cardId, { ...(kept ?? {}), description: text, at: new Date().toISOString() });
    dataChanged();
    return 'conflict';
  }
  const previous = lastQueuedDescription(cardId);
  if (previous && !isQueuedSending(previous.seq) && await replaceQueuedOp(previous.seq, { ...previous.op, description: text })) {
    app.data.cards.set(cardId, { ...card, description: cleanDescription(text) ?? card.description, updatedAt: new Date().toISOString() });
    dataChanged();
    flushSoon();
    return 'queued';
  }
  await perform({ type: 'card.describe', cardId, description: text, baseVersion: card.descriptionVersion, ...(previous ? { afterOp: previous.op.id } : {}) });
  return 'queued';
}

// « Garder la mienne » : mon texte est enregistré sur la version actuelle
export async function keepMyCardDescription(cardId) {
  const kept = app.data.cardConflicts.get(cardId);
  const card = app.data.cards.get(cardId);
  if (!kept || !card) return;
  app.data.cardConflicts.delete(cardId);
  await perform({ type: 'card.describe', cardId, description: kept.description, baseVersion: card.descriptionVersion });
}

// « Prendre la leur » : mon texte est abandonné (après confirmation)
export function takeTheirCardDescription(cardId) {
  app.data.cardConflicts.delete(cardId);
  dataChanged();
}

// « Garder les deux » : ma version est ajoutée SOUS la leur, après une
// ligne « Version de Gabriel, 25 nov. 21:04 » (heading : cette ligne,
// écrite par l'écran dans sa langue) ; le tout tronqué à la taille
// permise
export async function keepBothCardDescriptions(cardId, heading) {
  const kept = app.data.cardConflicts.get(cardId);
  const card = app.data.cards.get(cardId);
  if (!kept || !card) return;
  app.data.cardConflicts.delete(cardId);
  const theirs = card.description ?? '';
  const joined = `${theirs}${theirs && !theirs.endsWith('\n') ? '\n' : ''}${theirs ? '\n' : ''}${heading}\n${kept.description}`.slice(0, CARD_DESCRIPTION_MAX);
  await perform({ type: 'card.describe', cardId, description: joined, baseVersion: card.descriptionVersion });
}

// --- Relations entre cartes (migration 74) ---
// type : vu depuis cardId ('blockedBy', 'blocks', 'subcard', 'parent',
// 'related') ; identifiant créé ici (hors ligne compris). Renvoie son
// identifiant.
export async function addCardRelation(cardId, otherCardId, relation) {
  const relationId = uuid();
  await perform({ type: 'relation.create', cardId, relationId, otherCardId, relation });
  return relationId;
}
export const changeCardRelation = (cardId, relationId, relation) => perform({ type: 'relation.update', cardId, relationId, relation });
export const removeCardRelation = (cardId, relationId) => perform({ type: 'relation.delete', cardId, relationId });

// « + Nouvelle sous-carte » : une carte au titre donné, dans la première
// colonne du projet, sans rien hériter, puis reliée aussitôt comme
// sous-carte (deux opérations à la suite, hors ligne compris). Renvoie
// son identifiant, ou null.
export async function createSubcard(parentId, title) {
  const parent = app.data.cards.get(parentId);
  const project = parent ? app.data.projects.get(parent.projectId) : null;
  const first = [...(project?.columns ?? [])].sort((a, b) => a.position - b.position)[0];
  if (!parent || !first) return null;
  const cardId = await createCard(project.id, first.id, title);
  await addCardRelation(parentId, cardId, 'subcard');
  return cardId;
}

// --- Commentaires, cartes suivies, historique (étape 3) ---

// Écrire un commentaire (identifiant créé ici : hors ligne compris).
// Renvoie son identifiant.
export async function addComment(cardId, text) {
  const commentId = uuid();
  await perform({ type: 'comment.create', cardId, commentId, text });
  return commentId;
}
// Modifier MON commentaire
export const editComment = (cardId, commentId, text) => perform({ type: 'comment.update', cardId, commentId, text });
// Supprimer mon commentaire (ou, propriétaire du projet, celui d'un autre)
export const deleteComment = (cardId, commentId) => perform({ type: 'comment.delete', cardId, commentId });
// « Suivre » (true) / « Ne plus suivre » (false) une carte
export const followCard = (cardId, following) => perform({ type: 'card.follow', cardId, following });

// Historique d'une carte : en ligne seulement (jamais copié sur le
// téléphone). Renvoie les lignes, la plus récente d'abord.
export async function loadCardHistory(projectId, cardId) {
  const result = await get(`/api/projects/${enc(projectId)}/cards/${enc(cardId)}/history`);
  return Array.isArray(result?.lines) ? result.lines : [];
}
