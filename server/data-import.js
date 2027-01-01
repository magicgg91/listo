// « Importer mes données » (Mon compte › Mes données ; décisions du
// propriétaire du 14 décembre 2026, maquettes design/import-donnees/).
//
// On importe le fichier .zip que Listo exporte (server/export.js) : son
// listo.json (la version complète), et ses photos. Règles :
// - seulement ce dont la personne était propriétaire dans le fichier ;
//   jamais ce que d'autres lui partageaient ;
// - une liste, une note, un projet déjà là (même nom ; pour une liste, même
//   type ; pour une note, même titre et même texte) ou un rendez-vous déjà
//   là (même titre, même date, même heure de début) n'est pas recopié ;
// - tout est au compte de la personne, partagé avec personne : jamais de
//   partage, jamais de compte deviné d'après un prénom ; les attributions
//   et les personnes des cartes sont laissées de côté ; le bénéficiaire
//   d'une liste d'envies devient un simple prénom (ou « Moi ») ;
// - les commentaires des cartes, de tous, marqués « importé » (auteur
//   d'origine en simple texte, date d'origine), comme ceux d'un assistant
//   IA ;
// - les relations entre les cartes d'un projet (migration 74), recréées
//   entre les nouvelles cartes, une fois par paire ;
// - réglages non repris ; jamais une réservation (le fichier n'en contient
//   pas, et rien ici n'en écrit) ;
// - les fonctions que la personne n'utilise pas (listes, notes, projets,
//   Agenda, dépenses) : laissées de côté ;
// - les groupes de dépenses (partie 10 du cadrage des dépenses) : la
//   personne « moi » du fichier devient mon compte ; les autres, comptes
//   compris, deviennent des noms sans compte (jamais un compte deviné) ;
//   dépenses et remboursements recréés entre ces personnes ;
// - les photos : contrôlées comme celles de l'application (cleanJpeg :
//   JPEG seulement, métadonnées retirées).
// Toutes les écritures passent par les opérations de l'application
// (ctx.lists.applyOps), avec tous leurs contrôles et leurs plafonds ; une
// opération refusée laisse de côté la chose concernée, sans arrêter le reste.

import crypto from 'node:crypto';
import { EXPORT_FORMAT, EXPORT_VERSION, collectExport } from './export.js';
import { cleanJpeg, MAX_PHOTO_BYTES } from './photos.js';
import { fileKindOf } from './card-files.js';
import { CARD_FILE_MAX_BYTES, FILES_PER_CARD_MAX, cleanFileName } from '../public/js/projects.js';
import { labelKey } from '../public/js/labels.js';
import { RELATION_TYPES } from '../public/js/projects.js';
import { isRepeatRule } from '../public/js/repeat.js';
import { isCurrency, nameKey } from '../public/js/expenses.js';

export const IMPORT_FILE_BYTES_MAX = 200 * 1024 * 1024; // fichier envoyé : 200 Mo au plus
export const IMPORT_JSON_BYTES_MAX = 64 * 1024 * 1024;  // listo.json : 64 Mo au plus
const NAMES_SHOWN = 5;                                  // noms « déjà là » montrés, au plus

// Un fichier qui n'est pas un export de Listo, ou abîmé : key, le texte à
// montrer (dans la langue de la personne)
export class ImportError extends Error {
  constructor(key) {
    super(key);
    this.name = 'ImportError';
    this.key = key;
  }
}

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const arrayOf = (value) => (Array.isArray(value) ? value.filter(isObject) : []);
const textOf = (value) => (typeof value === 'string' ? value : '');
const sameName = (a, b) => labelKey(a) === labelKey(b);
const newId = () => crypto.randomUUID();

// --- Lire le fichier ---

// Le contenu de listo.json, vérifié dans ses grandes lignes (le détail est
// revérifié par chaque opération)
export function readExportJson(zip) {
  if (!zip.has('listo.json')) throw new ImportError('import.erreur.pasListo');
  let json;
  try {
    json = JSON.parse(zip.read('listo.json', IMPORT_JSON_BYTES_MAX).toString('utf8'));
  } catch (err) {
    if (err?.name === 'UnzipError' && /trop gros/.test(err.message)) throw new ImportError('import.erreur.tropGros');
    throw new ImportError('import.erreur.abime');
  }
  if (!isObject(json) || json.format !== EXPORT_FORMAT) throw new ImportError('import.erreur.pasListo');
  if (!Number.isInteger(json.version) || json.version < 1) throw new ImportError('import.erreur.abime');
  if (json.version > EXPORT_VERSION) throw new ImportError('import.erreur.tropRecent');
  return json;
}

// --- Le plan : ce qui sera ajouté, ce qui est déjà là, ce qui est laissé ---

// json : listo.json ; data : ce que le compte voit déjà (collectExport) ;
// used : fonctions utilisées par le compte { lists, notes, projects, agenda }
export function planDataImport(json, data, used) {
  const plan = {
    exportedAt: typeof json.exportedAt === 'string' ? json.exportedAt : null,
    exportedBy: typeof json.account?.name === 'string' ? json.account.name : null,
    lists: [], notes: [], projects: [], appointments: [], expenseGroups: [],
    already: { lists: [], notes: [], projects: [], appointments: 0, expenseGroups: [] },
    shared: { lists: 0, notes: 0, projects: 0, appointments: 0, expenseGroups: 0 },
    unused: { lists: 0, notes: 0, projects: 0, appointments: 0, expenseGroups: 0 },
  };

  // Listes : à moi (mine) ; déjà là : même nom et même type
  const liveLists = (data.lists ?? []).filter((l) => !l.deletedAt);
  for (const list of arrayOf(json.lists)) {
    if (list.mine !== true) plan.shared.lists += 1;
    else if (!used.lists) plan.unused.lists += 1;
    else if (liveLists.some((l) => l.type === list.type && sameName(l.name, list.name))
      || plan.lists.some((l) => l.type === list.type && sameName(l.name, list.name))) plan.already.lists.push(textOf(list.name));
    else plan.lists.push(list);
  }

  // Notes : à moi (owner) ; déjà là : même titre et même texte
  const liveNotes = (data.notes ?? []).filter((n) => !n.deletedAt);
  const noteKey = (title, text) => `${labelKey(title)}\n${textOf(text).trim()}`;
  const noteKeys = new Set(liveNotes.map((n) => noteKey(n.title ?? '', n.body ?? '')));
  for (const note of arrayOf(json.notes)) {
    const key = noteKey(textOf(note.title), note.text);
    if (note.access !== 'owner') plan.shared.notes += 1;
    else if (!used.notes) plan.unused.notes += 1;
    else if (noteKeys.has(key)) plan.already.notes.push(textOf(note.title));
    else {
      noteKeys.add(key);
      plan.notes.push(note);
    }
  }

  // Projets : à moi (owner) ; déjà là : même nom
  const liveProjects = (data.projects ?? []).filter((p) => !p.deletedAt);
  for (const project of arrayOf(json.projects)) {
    if (project.role !== 'owner') plan.shared.projects += 1;
    else if (!used.projects) plan.unused.projects += 1;
    else if (liveProjects.some((p) => sameName(p.name, project.name)) || plan.projects.some((p) => sameName(p.name, project.name))) {
      plan.already.projects.push(textOf(project.name));
    } else plan.projects.push(project);
  }

  // Rendez-vous : à moi (owner) ; déjà là : même titre, même date, même
  // heure de début (comme l'import .ics)
  const appointmentKey = (a) => `${labelKey(a.title)}|${a.date}|${a.allDay ? '' : a.start ?? ''}`;
  const appointmentKeys = new Set((data.appointments ?? []).filter((a) => !a.deletedAt).map(appointmentKey));
  for (const a of arrayOf(json.agenda)) {
    if (a.access !== 'owner') plan.shared.appointments += 1;
    else if (!used.agenda) plan.unused.appointments += 1;
    else if (appointmentKeys.has(appointmentKey(a))) plan.already.appointments += 1;
    else {
      appointmentKeys.add(appointmentKey(a));
      plan.appointments.push(a);
    }
  }

  // Groupes de dépenses : à moi (owner) ; déjà là : même nom
  const liveGroups = (data.expenseGroups ?? []).filter((g) => !g.deletedAt);
  for (const group of arrayOf(json.expenses)) {
    if (group.role !== 'owner') plan.shared.expenseGroups += 1;
    else if (!used.expenses) plan.unused.expenseGroups += 1;
    else if (liveGroups.some((g) => sameName(g.name, group.name)) || plan.expenseGroups.some((g) => sameName(g.name, group.name))) {
      plan.already.expenseGroups.push(textOf(group.name));
    } else plan.expenseGroups.push(group);
  }
  return plan;
}

// Les photos que le plan reprendra (chemins dans le .zip)
function planPhotos(plan, zip) {
  const paths = [];
  for (const list of plan.lists) for (const item of arrayOf(list.items)) if (typeof item.photo === 'string' && zip.has(item.photo)) paths.push(item.photo);
  for (const note of plan.notes) for (const photo of Array.isArray(note.photos) ? note.photos : []) if (typeof photo === 'string' && zip.has(photo)) paths.push(photo);
  for (const project of plan.projects) {
    for (const column of arrayOf(project.columns)) {
      for (const card of arrayOf(column.cards)) for (const photo of Array.isArray(card.photos) ? card.photos : []) if (typeof photo === 'string' && zip.has(photo)) paths.push(photo);
    }
  }
  return paths;
}

// Ce que montre l'aperçu (construit champ par champ)
export function importPreview(plan, zip) {
  const cards = plan.projects.flatMap((p) => arrayOf(p.columns).flatMap((c) => arrayOf(c.cards)));
  const names = (list) => ({ count: list.length, names: list.slice(0, NAMES_SHOWN).map((n) => n.slice(0, 80)) });
  return {
    exportedAt: plan.exportedAt,
    exportedBy: plan.exportedBy ? plan.exportedBy.slice(0, 60) : null,
    add: {
      lists: plan.lists.length,
      archived: plan.lists.filter((l) => l.archivedAt).length,
      notes: plan.notes.length,
      projects: plan.projects.length,
      cards: cards.length,
      comments: cards.reduce((sum, card) => sum + arrayOf(card.comments).length, 0),
      appointments: plan.appointments.length,
      expenseGroups: plan.expenseGroups.length,
      photos: planPhotos(plan, zip).length,
    },
    already: {
      lists: names(plan.already.lists),
      notes: names(plan.already.notes),
      projects: names(plan.already.projects),
      appointments: plan.already.appointments,
      expenseGroups: names(plan.already.expenseGroups),
    },
    shared: { ...plan.shared },
    unused: { ...plan.unused },
  };
}

// Le plan d'un fichier, pour ce compte
export function planFor(ctx, user, json) {
  const data = collectExport(ctx, user);
  const used = {
    lists: ctx.features.listsRefusal(user.id) === null,
    notes: !!data.features.notes,
    projects: !!data.features.projects,
    agenda: ctx.features.agendaRefusal(user.id) === null,
    expenses: ctx.features.expensesRefusal(user.id) === null,
  };
  return { plan: planDataImport(json, data, used), data };
}

// --- L'import ---

// Applique le plan ; renvoie ce qui a été ajouté et de quoi l'annuler
export function runDataImport(ctx, user, plan, zip, data) {
  const created = { lists: [], notes: [], projects: [], appointments: [], expenseGroups: [] };
  let photos = 0;
  let files = 0;
  let skipped = 0;
  const apply = (ops) => ctx.lists.applyOps(user, ops.map((op) => ({ id: newId(), ...op })), { importing: true });
  const ok = (outcome) => outcome?.status === 200;
  const one = (op) => {
    const [outcome] = apply([op]);
    if (!ok(outcome)) skipped += 1;
    return ok(outcome);
  };
  // Une photo du .zip, contrôlée comme celles de l'application (ou null)
  const photoOf = (path) => {
    if (typeof path !== 'string' || !zip.has(path)) return null;
    try {
      const checked = cleanJpeg(zip.read(path, MAX_PHOTO_BYTES));
      return checked.ok && checked.jpeg.length <= MAX_PHOTO_BYTES ? checked : null;
    } catch {
      return null;
    }
  };

  // Un fichier joint du .zip ({ name, path } de listo.json), ou null
  const fileOf = (attached) => {
    const name = cleanFileName(attached?.name);
    if (!name || typeof attached.path !== 'string' || !zip.has(attached.path) || !ctx.cardFiles) return null;
    try {
      const bytes = zip.read(attached.path, CARD_FILE_MAX_BYTES);
      return bytes.length > 0 && bytes.length <= CARD_FILE_MAX_BYTES ? { name, bytes } : null;
    } catch {
      return null;
    }
  };

  // --- Listes ---
  const stores = (data.stores ?? []).filter((s) => s.active !== false);
  const aisles = (data.aisles ?? []).filter((a) => a.active !== false);
  for (const list of plan.lists) {
    const listId = newId();
    const store = list.type === 'shopping' && list.store ? stores.find((s) => sameName(s.name, list.store)) ?? null : null;
    const forWho = list.type === 'wishes' && isObject(list.for) && !list.for.me && typeof list.for.name === 'string' && list.for.name.trim()
      ? { forName: list.for.name }
      : {};
    const options = isObject(list.options) ? list.options : {};
    if (!one({
      type: 'list.create', listId, name: list.name, listType: list.type,
      ...(typeof list.icon === 'string' && list.icon ? { icon: list.icon } : {}),
      ...(store ? { storeId: store.id } : {}),
      priorityEnabled: options.priority === true,
      dueEnabled: options.due === true,
      subtasksEnabled: options.subtasks === true,
      ...(list.type === 'shopping' ? { laneSort: options.aisleSort === true } : {}),
      ...forWho,
    })) continue;
    created.lists.push(listId);
    // Éléments : les principales d'abord, puis les sous-tâches
    const items = arrayOf(list.items);
    const ids = new Map();
    const multi = !!store?.isMulti;
    const ordered = [...items.filter((i) => !i.parentId), ...items.filter((i) => i.parentId)];
    const checks = [];
    for (const item of ordered) {
      const itemId = newId();
      const parentId = item.parentId ? ids.get(item.parentId) : undefined;
      if (item.parentId && !parentId) {
        skipped += 1;
        continue;
      }
      const op = { type: 'item.create', listId, itemId, name: item.name };
      if (item.quantity) op.quantity = item.quantity;
      if (item.note) op.note = item.note;
      if (parentId) op.parentId = parentId;
      if (list.type === 'shopping') {
        if (multi) {
          // Seulement un magasin proposé par ce magasin « multi » ; sinon,
          // le magasin habituel de l'article (comme un ajout dans l'application)
          const itemStore = item.store ? stores.find((s) => sameName(s.name, item.store) && (store.storeIds ?? []).includes(s.id)) : null;
          if (itemStore) op.storeId = itemStore.id;
        } else {
          const aisle = item.aisle ? aisles.find((a) => sameName(a.name, item.aisle) && (a.storeId === null || a.storeId === undefined || a.storeId === store?.id)) : null;
          op.aisleId = aisle?.id ?? null;
        }
        if (item.barcode) op.ean = item.barcode;
      }
      if (options.priority === true && typeof item.priority === 'string') op.priority = item.priority;
      if (options.due === true && isObject(item.due) && item.due.date) {
        op.dueDate = item.due.date;
        if (item.due.time) op.dueTime = item.due.time;
        if (Array.isArray(item.due.reminders) && item.due.reminders.length) op.reminders = item.due.reminders;
        if (item.repeat && !parentId) op.repeat = item.repeat;
      }
      if (list.type === 'wishes') {
        if (item.link) op.link = item.link;
        if (isObject(item.price) && Number.isInteger(item.price.cents)) op.priceCents = item.price.cents;
      }
      if (!one(op)) continue;
      ids.set(item.id, itemId);
      // Une tâche qui se répète ne reste jamais cochée (elle revient à sa
      // date suivante) : seulement les autres
      if (item.checked === true && !op.repeat) checks.push({ itemId, parent: !item.parentId });
      const photo = photoOf(item.photo);
      if (photo) {
        ctx.photos.saveSync(itemId, photo.jpeg);
        ctx.lists.setPhotoDate(itemId, ctx.lists.nowIso(), user);
        photos += 1;
      }
    }
    // Cochées : les sous-tâches d'abord (la dernière coche sa principale)
    for (const check of [...checks.filter((c) => !c.parent), ...checks.filter((c) => c.parent)]) {
      apply([{ type: 'item.check', itemId: check.itemId, checked: true }]);
    }
    if (list.archivedAt) one({ type: 'list.archive', listId, archived: true });
  }

  // --- Notes ---
  for (const note of plan.notes) {
    const noteId = newId();
    if (!one({ type: 'note.create', noteId, title: textOf(note.title), body: textOf(note.text), ...(note.pinned === true ? { pinned: true } : {}) })) continue;
    created.notes.push(noteId);
    // Étiquettes : celles qui existent déjà (même nom) ou créées, comme
    // dans l'application (plafond par heure : au-delà, laissées de côté)
    const labelIds = [];
    for (const label of arrayOf(note.labels)) {
      try {
        const made = ctx.labels.create(user, { name: label.name, ...(typeof label.color === 'string' ? { color: label.color } : {}) });
        if (!labelIds.includes(made.label.id)) labelIds.push(made.label.id);
      } catch {
        try {
          const plain = ctx.labels.create(user, { name: label.name });
          if (!labelIds.includes(plain.label.id)) labelIds.push(plain.label.id);
        } catch {
          skipped += 1;
        }
      }
    }
    if (labelIds.length) one({ type: 'note.labels', noteId, labelIds: labelIds.slice(0, 10) });
    // Photos jointes (migration 73) : contrôlées, puis notées comme dans
    // l'application (10 au plus : au-delà, laissées de côté)
    for (const path of Array.isArray(note.photos) ? note.photos : []) {
      const photo = photoOf(path);
      if (!photo) continue;
      const photoId = newId();
      ctx.notePhotos.saveSync(photoId, photo.jpeg);
      try {
        ctx.notes.addNotePhoto(user, noteId, photoId, { width: photo.width, height: photo.height, bytes: photo.jpeg.length });
        photos += 1;
      } catch {
        ctx.notePhotos.remove(photoId);
        skipped += 1;
      }
    }
  }

  // --- Projets ---
  for (const project of plan.projects) {
    const projectId = newId();
    const columns = arrayOf(project.columns).map((c) => ({ columnId: newId(), name: c.name, color: c.color ?? undefined, source: c }));
    if (!one({
      type: 'project.create', projectId, name: project.name,
      ...(columns.length ? { columns: columns.map(({ columnId, name, color }) => ({ columnId, name, ...(color ? { color } : {}) })) } : {}),
    })) continue;
    created.projects.push(projectId);
    const options = isObject(project.options) ? project.options : {};
    const priority = options.priority === true;
    const deadlines = options.deadlines !== false;
    if (priority || !deadlines) one({ type: 'project.update', projectId, priorityEnabled: priority, deadlinesEnabled: deadlines });
    const labelIds = new Map();
    for (const label of arrayOf(project.labels)) {
      const labelId = newId();
      if (one({ type: 'label.create', projectId, labelId, name: label.name, ...(label.color ? { color: label.color } : {}) })) labelIds.set(labelKey(label.name), labelId);
    }
    // Relations (migration 74) : l'ancien identifiant de chaque carte, puis
    // une seconde passe une fois toutes les cartes du projet créées ; chaque
    // relation est dans le fichier sur ses deux cartes, ajoutée une fois
    const newCardId = new Map();
    const withRelations = [];
    for (const column of columns) {
      for (const card of arrayOf(column.source.cards)) {
        const cardId = newId();
        const cardLabels = (Array.isArray(card.labels) ? card.labels : []).map((name) => labelIds.get(labelKey(name))).filter(Boolean);
        if (!one({
          type: 'card.create', projectId, cardId, columnId: column.columnId, title: card.title,
          ...(cardLabels.length ? { labelIds: cardLabels } : {}),
          ...(typeof card.description === 'string' && card.description ? { description: card.description } : {}),
        })) continue;
        if (typeof card.id === 'string') newCardId.set(card.id, cardId);
        if (Array.isArray(card.relations) && card.relations.length) withRelations.push({ cardId, relations: card.relations });
        if (priority && typeof card.priority === 'string' && card.priority !== 'normal') one({ type: 'card.update', projectId, cardId, priority: card.priority });
        if (deadlines && isObject(card.due) && card.due.date) {
          const due = { date: card.due.date, ...(card.due.time ? { time: card.due.time } : {}), ...(Array.isArray(card.due.reminders) && card.due.reminders.length ? { reminders: card.due.reminders } : {}) };
          const placed = one({ type: 'card.update', projectId, cardId, due });
          if (placed && card.done === true) one({ type: 'card.done', projectId, cardId, done: true });
          // Répétition (migration 75) posée après « Fait » : cochée avant,
          // une carte qui se répète reviendrait à sa date suivante
          if (placed && isRepeatRule(card.repeat)) one({ type: 'card.update', projectId, cardId, due: { ...due, repeat: card.repeat } });
        }
        for (const link of arrayOf(card.links)) one({ type: 'link.create', projectId, cardId, linkId: newId(), url: link.url, ...(link.title ? { title: link.title } : {}) });
        for (const path of Array.isArray(card.photos) ? card.photos : []) {
          const photo = photoOf(path);
          if (!photo) continue;
          const photoId = newId();
          ctx.cardPhotos.saveSync(photoId, photo.jpeg);
          try {
            ctx.projects.addCardPhoto(user, cardId, photoId, { width: photo.width, height: photo.height, bytes: photo.jpeg.length }, 'app');
            photos += 1;
          } catch {
            ctx.cardPhotos.remove(photoId);
            skipped += 1;
          }
        }
        // Fichiers joints (migration 78) : relus du .zip, 10 Mo au plus,
        // famille relue dans le contenu
        for (const attached of arrayOf(card.files).slice(0, FILES_PER_CARD_MAX)) {
          const content = fileOf(attached);
          if (!content) continue;
          const fileId = newId();
          ctx.cardFiles.saveSync(fileId, content.bytes);
          try {
            ctx.projects.addCardFile(user, cardId, fileId, { name: content.name, kind: fileKindOf(content.bytes), bytes: content.bytes.length }, 'app');
            files += 1;
          } catch {
            ctx.cardFiles.remove(fileId);
            skipped += 1;
          }
        }
        // Commentaires : tous marqués « importé » (auteur d'origine, date
        // d'origine), dans l'ordre du fichier
        for (const comment of arrayOf(card.comments)) {
          const author = typeof comment.author === 'string' && comment.author.trim() ? comment.author : (user.display_name || '?');
          one({
            type: 'comment.create', projectId, cardId, commentId: newId(), text: comment.text,
            importedAuthor: author.slice(0, 60),
            ...(typeof comment.createdAt === 'string' ? { importedAt: comment.createdAt } : {}),
          });
        }
      }
    }
    const pairs = new Set();
    for (const { cardId, relations } of withRelations) {
      for (const relation of relations) {
        if (!isObject(relation) || !RELATION_TYPES.includes(relation.type)) continue;
        const otherCardId = newCardId.get(relation.card);
        if (!otherCardId || otherCardId === cardId) continue;
        const pair = [cardId, otherCardId].sort().join('|');
        if (pairs.has(pair)) continue;
        pairs.add(pair);
        one({ type: 'relation.create', projectId, cardId, relationId: newId(), otherCardId, relation: relation.type });
      }
    }
  }

  // --- Rendez-vous ---
  for (const a of plan.appointments) {
    const appointmentId = newId();
    const days = typeof a.endDate === 'string' && a.endDate > a.date ? Math.round((Date.parse(`${a.endDate}T00:00:00Z`) - Date.parse(`${a.date}T00:00:00Z`)) / 86400000) + 1 : 1;
    const fields = {
      title: a.title, date: a.date, days, allDay: a.allDay === true,
      start: a.allDay ? null : a.start ?? null, end: a.allDay ? null : a.end ?? null,
      place: a.place ?? '', note: a.note ?? '',
      repeat: isObject(a.repeat) ? a.repeat.unit : null,
      repeatInterval: isObject(a.repeat) && Number.isInteger(a.repeat.interval) ? a.repeat.interval : 1,
      repeatUntil: isObject(a.repeat) ? a.repeat.until ?? null : null,
      repeatCount: isObject(a.repeat) ? a.repeat.count ?? null : null,
      reminders: Array.isArray(a.reminders) ? a.reminders : [],
    };
    if (!one({ type: 'appointment.create', appointmentId, fields })) continue;
    created.appointments.push(appointmentId);
    // Fois supprimées ou modifiées seules (une série seulement)
    if (!fields.repeat) continue;
    for (const e of arrayOf(a.exceptions)) {
      if (e.deleted) {
        apply([{ type: 'appointment.delete', appointmentId, scope: 'this', occurrence: e.date }]);
        continue;
      }
      const changes = {};
      if (e.newDate) changes.date = e.newDate;
      for (const name of ['days', 'title', 'allDay', 'start', 'end', 'place', 'note']) if (e[name] !== null && e[name] !== undefined) changes[name] = e[name];
      if (Object.keys(changes).length) apply([{ type: 'appointment.update', appointmentId, scope: 'this', occurrence: e.date, fields: changes }]);
    }
  }

  // --- Groupes de dépenses ---
  for (const group of plan.expenseGroups) {
    const groupId = newId();
    const people = arrayOf(group.people);
    const mine = people.find((p) => p.isMe === true) ?? null;
    const myPersonId = newId();
    if (!one({ type: 'expenseGroup.create', groupId, personId: myPersonId, name: group.name, ...(isCurrency(group.currency) ? { currency: group.currency } : {}) })) continue;
    created.expenseGroups.push(groupId);
    // Personnes : « moi » est déjà là ; les autres, des noms sans compte.
    // Un nom déjà pris (mon prénom d'aujourd'hui, par exemple) : « Nom (2) »
    const personOf = new Map();
    if (mine && typeof mine.id === 'string') personOf.set(mine.id, myPersonId);
    const taken = new Set([nameKey(user.display_name ?? '')]);
    for (const person of people) {
      if (person === mine || typeof person.id !== 'string' || typeof person.name !== 'string') continue;
      let name = person.name;
      for (let n = 2; taken.has(nameKey(name)) && n < 10; n++) name = `${person.name} (${n})`;
      const personId = newId();
      if (!one({ type: 'expensePerson.add', groupId, personId, name })) continue;
      taken.add(nameKey(name));
      personOf.set(person.id, personId);
    }
    const mapped = (list, key) => arrayOf(list).map((entry) => ({ personId: personOf.get(entry.person) ?? '', [key]: entry[key] }));
    // Dépenses : de la plus ancienne à la plus récente (l'ordre d'origine)
    for (const e of [...arrayOf(group.expenses)].reverse()) {
      const paid = mapped(e.paid, 'amount');
      const shares = mapped(e.shares, 'value');
      if ([...paid, ...shares].some((entry) => !entry.personId)) {
        skipped += 1;
        continue;
      }
      one({ type: 'expense.create', groupId, expenseId: newId(), fields: { title: e.title, date: e.date, total: e.total, split: e.split, paid, shares } });
    }
    for (const r of [...arrayOf(group.repayments)].reverse()) {
      const from = personOf.get(r.from);
      const to = personOf.get(r.to);
      if (!from || !to) {
        skipped += 1;
        continue;
      }
      one({ type: 'repayment.create', groupId, repaymentId: newId(), fields: { from, to, amount: r.amount, date: r.date } });
    }
  }

  return {
    created: {
      lists: created.lists.length, notes: created.notes.length, projects: created.projects.length, appointments: created.appointments.length,
      expenseGroups: created.expenseGroups.length, photos, files,
    },
    skipped,
    undo: created,
  };
}

// Annuler un import : tout ce qu'il a ajouté va à la corbeille (par les
// opérations de l'application ; seulement ce dont le compte est encore
// propriétaire). Renvoie le nombre de choses mises à la corbeille.
export function undoDataImport(ctx, user, undo) {
  const ops = [
    ...undo.lists.map((listId) => ({ type: 'list.delete', listId })),
    ...undo.notes.map((noteId) => ({ type: 'note.delete', noteId })),
    ...undo.projects.map((projectId) => ({ type: 'project.delete', projectId })),
    ...undo.appointments.map((appointmentId) => ({ type: 'appointment.delete', appointmentId, scope: 'all' })),
    ...(undo.expenseGroups ?? []).map((groupId) => ({ type: 'expenseGroup.delete', groupId })),
  ].map((op) => ({ id: newId(), ...op }));
  return ctx.lists.applyOps(user, ops).filter((outcome) => outcome.status === 200).length;
}
