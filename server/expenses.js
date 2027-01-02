// Dépenses à partager : droits, opérations, synchronisation et ménage
// (cadrage des dépenses à partager, décisions du 1er janvier 2027,
// migrations 80 et 81).
//
// Règle d'or, comme pour les notes et les projets : chaque opération relit
// le groupe dans la base et vérifie le droit du compte connecté avec UNE
// seule fonction, expenseAccess. Un groupe inconnu, ou qu'on n'a pas le
// droit de voir, reçoit exactement la même réponse (404 « Groupe de
// dépenses introuvable. »). L'Admin n'a aucun droit sur les groupes des
// autres. Avant tout, LE contrôle de la fonction (server/features.js,
// expensesRefusal) : un compte qui n'utilise pas les dépenses ne reçoit et
// ne change rien.
//
// Un groupe est envoyé au téléphone en entier (nom, devise, personnes,
// dépenses, remboursements) dès qu'il change : changed_at monte à chaque
// écriture. Les soldes ne sont jamais enregistrés : ils sont recalculés à
// partir des dépenses et des remboursements (public/js/expense-calc.js).
//
// Les dates sont posées ici, par le serveur. Ni un nom, ni un titre, ni un
// montant n'est écrit dans le journal de sécurité.

import crypto from 'node:crypto';
import {
  GROUPS_MAX, PEOPLE_MAX, GROUP_NAME_MAX, PERSON_NAME_MAX, EXPENSE_TRASH_DAYS, DEFAULT_CURRENCY, MEMBER_ACCESS,
  expenseRights, cleanGroupName, cleanPersonName, isCurrency, nameKey,
  mayEditEntry, EXPENSE_ACCESS,
} from '../public/js/expenses.js';
import { readExpense, expenseProblem, readRepayment, repaymentProblem, balances, transfers, expenseShares } from '../public/js/expense-calc.js';
import { createFeatures } from './features.js';
import { createDirectory } from './directory.js';
import { accountRole, mayShareOwn } from '../public/js/access.js';

const DAY = 24 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Refus (noms des textes, public/js/i18n/fr/ops.js)
export const GROUP_NOT_FOUND = 'ops.groupeDepensesIntrouvable';
export const GROUP_READ_ONLY = 'ops.groupeDepensesLectureSeule';
export const GROUP_OWNER_ONLY = 'ops.groupeDepensesProprietaireSeulement';
export const PERSON_NOT_FOUND = 'ops.personneIntrouvable';
export const EXPENSE_NOT_FOUND = 'ops.depenseIntrouvable';
export const EXPENSE_NOT_YOURS = 'ops.depensePasLaVotre';
export const REPAYMENT_NOT_FOUND = 'ops.remboursementIntrouvable';
export const REPAYMENT_NOT_YOURS = 'ops.remboursementPasLeVotre';

// Opérations des dépenses (file d'attente, POST /api/ops)
export const EXPENSE_OP_PREFIXES = ['expenseGroup.', 'expensePerson.', 'expense.', 'repayment.'];

// Droit d'un compte sur un groupe : 'owner', 'editor', 'contributor',
// 'reader' ou null (aucun : le groupe est traité comme inconnu). group : la
// ligne de la base, avec member_access, le droit de CE compte dans
// expense_group_members. Un groupe dans la corbeille n'est visible que par
// son propriétaire.
export function expenseAccess(user, group) {
  if (!user || !group) return null;
  if (group.owner_id === user.id) return 'owner';
  if (group.deleted_at) return null;
  return MEMBER_ACCESS[group.member_access] ?? null;
}

// Droits écrits dans le journal de sécurité (en anglais)
const JOURNAL_ACCESS = { modification: 'edit', contribution: 'contribute', lecture: 'read' };

export function createExpenseService(ctx, { OpError }) {
  const { db } = ctx;
  const features = ctx.features ?? (ctx.features = createFeatures(db));
  const directory = ctx.directory ?? (ctx.directory = createDirectory(db));
  const nowIso = () => new Date(ctx.now()).toISOString();
  const purgeLimit = () => new Date(ctx.now() - EXPENSE_TRASH_DAYS * DAY).toISOString();

  const q = {
    // Un groupe, avec le droit de CE compte (member_access)
    forUser: db.prepare(`SELECT expense_groups.*,
        (SELECT access FROM expense_group_members m WHERE m.group_id = expense_groups.id AND m.user_id = :userId) AS member_access
      FROM expense_groups WHERE expense_groups.id = :id`),
    row: db.prepare('SELECT * FROM expense_groups WHERE id = ?'),
    countMine: db.prepare('SELECT COUNT(*) FROM expense_groups WHERE owner_id = ?').pluck(),
    insert: db.prepare(`INSERT INTO expense_groups (id, owner_id, name, currency, version, created_at, updated_at, updated_by, changed_at)
      VALUES (:id, :ownerId, :name, :currency, 1, :now, :now, :by, :now)`),
    setName: db.prepare('UPDATE expense_groups SET name = ? WHERE id = ?'),
    setCurrency: db.prepare('UPDATE expense_groups SET currency = ? WHERE id = ?'),
    // Un changement du groupe : nouvelle version (Nouveautés), revient dans
    // la synchronisation de ceux qui le voient
    bump: db.prepare('UPDATE expense_groups SET version = version + 1, updated_at = :now, updated_by = :by, changed_at = :now WHERE id = :id'),
    trash: db.prepare('UPDATE expense_groups SET deleted_at = :now, deleted_by = :by, version = version + 1, updated_at = :now, updated_by = :by, changed_at = :now WHERE id = :id'),
    touch: db.prepare('UPDATE expense_groups SET changed_at = ? WHERE id = ?'),
    untrash: db.prepare('UPDATE expense_groups SET deleted_at = NULL, deleted_by = NULL, changed_at = ? WHERE id = ?'),
    erase: db.prepare('DELETE FROM expense_groups WHERE id = ?'),
    // Personnes
    people: db.prepare(`SELECT p.id, p.user_id, p.name, p.position, users.display_name
      FROM expense_people p LEFT JOIN users ON users.id = p.user_id WHERE p.group_id = ? ORDER BY p.position, p.id`),
    person: db.prepare('SELECT * FROM expense_people WHERE id = ?'),
    countPeople: db.prepare('SELECT COUNT(*) FROM expense_people WHERE group_id = ?').pluck(),
    nextPosition: db.prepare('SELECT COALESCE(MAX(position) + 1, 0) FROM expense_people WHERE group_id = ?').pluck(),
    addPerson: db.prepare('INSERT INTO expense_people (id, group_id, user_id, name, position, created_at) VALUES (:id, :groupId, :userId, :name, :position, :now)'),
    renamePerson: db.prepare('UPDATE expense_people SET name = ? WHERE id = ?'),
    removePerson: db.prepare('DELETE FROM expense_people WHERE id = ?'),
    // Une personne figure-t-elle dans une dépense ou un remboursement ?
    personUsed: db.prepare(`SELECT EXISTS (SELECT 1 FROM expense_paid WHERE person_id = :id)
      OR EXISTS (SELECT 1 FROM expense_shares WHERE person_id = :id)
      OR EXISTS (SELECT 1 FROM expense_repayments WHERE from_person = :id OR to_person = :id)`).pluck(),
    // Le groupe a-t-il déjà des dépenses ou des remboursements ?
    hasEntries: db.prepare(`SELECT EXISTS (SELECT 1 FROM expenses WHERE group_id = :id)
      OR EXISTS (SELECT 1 FROM expense_repayments WHERE group_id = :id)`).pluck(),
    countExpenses: db.prepare('SELECT COUNT(*) FROM expenses WHERE group_id = ?').pluck(),
    // Dépenses : la dépense, qui a payé, pour qui
    expense: db.prepare('SELECT * FROM expenses WHERE id = ?'),
    expensesOf: db.prepare('SELECT * FROM expenses WHERE group_id = ? ORDER BY date DESC, created_at DESC, id'),
    paidOf: db.prepare(`SELECT expense_paid.* FROM expense_paid JOIN expenses ON expenses.id = expense_paid.expense_id
      WHERE expenses.group_id = ?`),
    sharesOf: db.prepare(`SELECT expense_shares.* FROM expense_shares JOIN expenses ON expenses.id = expense_shares.expense_id
      WHERE expenses.group_id = ?`),
    insertExpense: db.prepare(`INSERT INTO expenses (id, group_id, title, date, total, split, created_by, created_at, updated_at, updated_by)
      VALUES (:id, :groupId, :title, :date, :total, :split, :by, :now, :now, :by)`),
    updateExpense: db.prepare('UPDATE expenses SET title = :title, date = :date, total = :total, split = :split, updated_at = :now, updated_by = :by WHERE id = :id'),
    deleteExpense: db.prepare('DELETE FROM expenses WHERE id = ?'),
    // Remboursements
    repayment: db.prepare('SELECT * FROM expense_repayments WHERE id = ?'),
    repaymentsOf: db.prepare('SELECT * FROM expense_repayments WHERE group_id = ? ORDER BY date DESC, created_at DESC, id'),
    insertRepayment: db.prepare(`INSERT INTO expense_repayments (id, group_id, from_person, to_person, amount, date, created_by, created_at, updated_at, updated_by)
      VALUES (:id, :groupId, :from, :to, :amount, :date, :by, :now, :now, :by)`),
    updateRepayment: db.prepare('UPDATE expense_repayments SET from_person = :from, to_person = :to, amount = :amount, date = :date, updated_at = :now, updated_by = :by WHERE id = :id'),
    deleteRepayment: db.prepare('DELETE FROM expense_repayments WHERE id = ?'),
    clearPaid: db.prepare('DELETE FROM expense_paid WHERE expense_id = ?'),
    clearShares: db.prepare('DELETE FROM expense_shares WHERE expense_id = ?'),
    addPaid: db.prepare('INSERT INTO expense_paid (expense_id, person_id, amount) VALUES (?, ?, ?)'),
    addShare: db.prepare('INSERT INTO expense_shares (expense_id, person_id, value) VALUES (?, ?, ?)'),
    // Comptes
    user: db.prepare('SELECT id, username, display_name, active, role, guest FROM users WHERE id = ?'),
    members: db.prepare(`SELECT users.id, users.display_name, users.active, m.access
      FROM expense_group_members m JOIN users ON users.id = m.user_id WHERE m.group_id = ? ORDER BY m.added_at, users.id`),
    allNames: db.prepare('SELECT id, display_name FROM users'),
    addMember: db.prepare('INSERT INTO expense_group_members (group_id, user_id, access, added_at) VALUES (?, ?, ?, ?)'),
    setAccess: db.prepare('UPDATE expense_group_members SET access = ? WHERE group_id = ? AND user_id = ?'),
    removeMember: db.prepare('DELETE FROM expense_group_members WHERE group_id = ? AND user_id = ?'),
    dropState: db.prepare('DELETE FROM expense_group_state WHERE group_id = ? AND user_id = ?'),
    personOfAccount: db.prepare('SELECT * FROM expense_people WHERE group_id = ? AND user_id = ?'),
    detachPerson: db.prepare('UPDATE expense_people SET user_id = NULL, name = ? WHERE id = ?'),
    linkPerson: db.prepare('UPDATE expense_people SET user_id = ?, name = ? WHERE id = ?'),
    newsEnabled: db.prepare('SELECT news_enabled FROM users WHERE id = ?').pluck(),
    // Mes réglages à moi
    setSeen: db.prepare(`INSERT INTO expense_group_state (group_id, user_id, last_seen_version) VALUES (:id, :userId, :version)
      ON CONFLICT (group_id, user_id) DO UPDATE SET last_seen_version = MAX(last_seen_version, :version)`),
    myStates: db.prepare('SELECT * FROM expense_group_state WHERE user_id = ?'),
    state: db.prepare('SELECT last_seen_version, muted_news, muted_push FROM expense_group_state WHERE group_id = ? AND user_id = ?'),
    setMutes: db.prepare(`INSERT INTO expense_group_state (group_id, user_id, muted_news, muted_push) VALUES (:id, :userId, :news, :push)
      ON CONFLICT (group_id, user_id) DO UPDATE SET muted_news = :news, muted_push = :push`),
    // Ce que je vois : les miens (corbeille comprise) et ceux qu'on m'a
    // partagés (hors corbeille)
    visible: db.prepare(`SELECT expense_groups.*, m.access AS member_access
      FROM expense_groups LEFT JOIN expense_group_members m ON m.group_id = expense_groups.id AND m.user_id = :me
      WHERE expense_groups.owner_id = :me OR (m.user_id IS NOT NULL AND expense_groups.deleted_at IS NULL)`),
  };

  // --- Après l'écriture réussie : temps réel, journal ---
  // Rien de tout cela n'est fait si l'opération est refusée (clearNotify)
  const touched = new Set();
  const changedFor = (userId) => touched.add(userId);
  const journal = [];
  // Notifications (page Notifications et téléphone, server/notify.js) :
  // ['changed', { kind ('expense', 'repayment'), groupId, actorId, version,
  // people }] ou ['shared', { groupId, userId, actorId }]
  const alerts = [];
  function flushNotify() {
    if (touched.size) ctx.events?.notifyExpenses?.([...touched]);
    touched.clear();
    for (const [type, fields] of journal.splice(0)) ctx.audit(type, fields);
    for (const [type, entry] of alerts.splice(0)) {
      if (type === 'changed') ctx.notify?.expenseChanged?.(entry);
      else ctx.notify?.expenseShared?.(entry);
    }
  }
  const clearNotify = () => {
    touched.clear();
    journal.length = 0;
    alerts.length = 0;
  };

  // Personnes qui voient le groupe (corbeille mise à part) : le
  // propriétaire et ses membres. Le temps réel les avertit (chacun
  // seulement s'il utilise les dépenses : server/events.js).
  function peopleOf(row) {
    return [row.owner_id, ...q.members.all(row.id).map((member) => member.id)];
  }
  const changedForGroup = (row) => {
    for (const id of peopleOf(row)) changedFor(id);
  };

  // --- Petits outils ---

  function requireUuid(value, key = 'ops.identifiantInvalide') {
    if (typeof value !== 'string' || !UUID.test(value)) throw new OpError(400, key);
    return value.toLowerCase();
  }

  // LE contrôle de la fonction (server/features.js) : dépenses utilisées ?
  function requireExpenses(user) {
    const refusal = features.expensesRefusal(user.id);
    if (refusal) throw new OpError(403, refusal);
  }

  // Groupe que le compte voit, avec son rôle ; sinon 404 comme un groupe
  // inconnu. trashed : il peut être dans la corbeille (restaurer, effacer :
  // propriétaire) ; sinon un groupe dans la corbeille est inconnu, même de
  // son propriétaire.
  function groupFor(user, id, { trashed = false } = {}) {
    requireExpenses(user);
    const row = q.forUser.get({ userId: user.id, id: requireUuid(id) });
    const role = expenseAccess(user, row);
    if (!role || (row.deleted_at && !trashed)) throw new OpError(404, GROUP_NOT_FOUND);
    return { row, role, rights: expenseRights(role) };
  }
  const deny = (role) => new OpError(403, role === 'reader' ? GROUP_READ_ONLY : GROUP_OWNER_ONLY);

  // Une personne du groupe ; sinon 404
  function personOf(row, personId) {
    const person = q.person.get(requireUuid(personId));
    if (!person || person.group_id !== row.id) throw new OpError(404, PERSON_NOT_FOUND);
    return person;
  }

  // Nom reçu, nettoyé ; sinon refus nommé avec sa longueur maximale
  function nameOf(value, clean, key, max) {
    const name = clean(value);
    if (name === null) throw new OpError(400, key, { max });
    return name;
  }
  const groupNameOf = (value) => nameOf(value, cleanGroupName, 'ops.nomGroupeDepensesInvalide', GROUP_NAME_MAX);
  const personNameOf = (value) => nameOf(value, cleanPersonName, 'ops.nomPersonneInvalide', PERSON_NAME_MAX);
  function currencyOf(value) {
    if (!isCurrency(value)) throw new OpError(400, 'ops.deviseInvalide');
    return value;
  }

  // Nom affiché d'une personne : le prénom actuel du compte, sinon le nom gardé
  const shownName = (person) => person.display_name ?? person.name;
  // Un nom déjà pris dans le groupe ? (majuscules et accents ignorés ; les
  // comptes comptent sous leur prénom)
  function nameTaken(row, name, exceptId = null) {
    const key = nameKey(name);
    return q.people.all(row.id).some((person) => person.id !== exceptId && nameKey(shownName(person)) === key);
  }

  // Le groupe a changé : nouvelle version, l'auteur l'a vue, ceux qui le
  // voient sont prévenus
  function bump(row, user) {
    q.bump.run({ id: row.id, now: nowIso(), by: user.id });
    q.setSeen.run({ id: row.id, userId: user.id, version: row.version + 1 });
    changedForGroup(row);
  }

  // --- Ce que reçoit le téléphone (construit champ par champ) ---

  // Comptes du groupe, le propriétaire d'abord : identifiant, prénom,
  // compte actif, rôle
  function membersOf(row, names) {
    const owner = q.user.get(row.owner_id);
    const people = owner ? [{ id: owner.id, displayName: owner.display_name, active: owner.active === 1, role: 'owner' }] : [];
    for (const m of q.members.all(row.id)) {
      people.push({ id: m.id, displayName: names?.get(m.id) ?? m.display_name, active: m.active === 1, role: MEMBER_ACCESS[m.access] });
    }
    return people;
  }

  // Dépenses d'un groupe, la plus récente d'abord (construites champ par
  // champ) : qui a payé, pour qui, qui l'a ajoutée et modifiée
  function expensesOf(row, names) {
    const paid = new Map();
    const shares = new Map();
    const push = (map, id, entry) => (map.get(id) ?? map.set(id, []).get(id)).push(entry);
    for (const p of q.paidOf.all(row.id)) push(paid, p.expense_id, { personId: p.person_id, amount: p.amount });
    for (const s of q.sharesOf.all(row.id)) push(shares, s.expense_id, { personId: s.person_id, value: s.value });
    const nameOf = (id) => (id ? (names?.get(id) ?? q.user.get(id)?.display_name ?? null) : null);
    return q.expensesOf.all(row.id).map((e) => ({
      id: e.id,
      title: e.title,
      date: e.date,
      total: e.total,
      split: e.split,
      paid: paid.get(e.id) ?? [],
      shares: shares.get(e.id) ?? [],
      createdBy: e.created_by ?? null,
      createdByName: nameOf(e.created_by),
      createdAt: e.created_at,
      updatedAt: e.updated_at,
      updatedBy: e.updated_by ?? null,
      updatedByName: nameOf(e.updated_by),
    }));
  }

  // Remboursements d'un groupe, le plus récent d'abord (champ par champ)
  function repaymentsOf(row, names) {
    const nameOf = (id) => (id ? (names?.get(id) ?? q.user.get(id)?.display_name ?? null) : null);
    return q.repaymentsOf.all(row.id).map((r) => ({
      id: r.id,
      from: r.from_person,
      to: r.to_person,
      amount: r.amount,
      date: r.date,
      createdBy: r.created_by ?? null,
      createdByName: nameOf(r.created_by),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      updatedBy: r.updated_by ?? null,
      updatedByName: nameOf(r.updated_by),
    }));
  }

  function describe(row, user, names = null) {
    const role = expenseAccess(user, row);
    const by = row.updated_by ?? null;
    return {
      id: row.id,
      name: row.name,
      currency: row.currency,
      ownerId: row.owner_id,
      access: role,
      version: row.version,
      people: q.people.all(row.id).map((person) => ({
        id: person.id,
        userId: person.user_id ?? null,
        name: shownName(person),
        position: person.position,
      })),
      members: membersOf(row, names),
      expenses: expensesOf(row, names),
      repayments: repaymentsOf(row, names),
      // Liens publics actifs (propriétaire seulement) : { count, expiresAt, until } ou null
      ...(role === 'owner' && ctx.expenseShares ? { publicLink: ctx.expenseShares.badgeFor(row.id) } : {}),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      updatedBy: by,
      updatedByName: by ? (names?.get(by) ?? q.user.get(by)?.display_name ?? null) : null,
      deletedAt: row.deleted_at ?? null,
    };
  }

  // --- Les opérations (appliquées par la file de server/lists.js) ---
  // meta.source : 'app' ou 'mcp' (journal : via=mcp)
  const via = (meta) => (meta?.source === 'mcp' ? { via: 'mcp' } : {});

  const handlers = {
    // Nouveau groupe : le créateur en est le propriétaire, et sa première
    // personne (personId : son identifiant, créé par le téléphone pour
    // marcher hors ligne). Il n'est partagé avec personne.
    'expenseGroup.create'(user, op) {
      requireExpenses(user);
      const id = requireUuid(op.groupId);
      if (q.row.get(id)) throw new OpError(409, 'ops.groupeDepensesExisteDeja');
      const personId = requireUuid(op.personId);
      if (q.person.get(personId)) throw new OpError(409, 'ops.personneExisteDeja');
      if (q.countMine.get(user.id) >= GROUPS_MAX) throw new OpError(400, 'ops.groupesDepensesLimite', { max: GROUPS_MAX });
      const name = groupNameOf(op.name);
      const currency = op.currency === undefined ? DEFAULT_CURRENCY : currencyOf(op.currency);
      const now = nowIso();
      q.insert.run({ id, ownerId: user.id, name, currency, now, by: user.id });
      q.addPerson.run({ id: personId, groupId: id, userId: user.id, name: q.user.get(user.id).display_name, position: 0, now });
      q.setSeen.run({ id, userId: user.id, version: 1 });
      changedFor(user.id);
      return { version: 1 };
    },

    // Renommer le groupe, changer sa devise (propriétaire). La devise d'un
    // groupe qui a déjà des dépenses ou des remboursements ne change plus
    // (les montants ne seraient plus justes).
    'expenseGroup.update'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.rename) throw deny(role);
      const hasName = op.name !== undefined;
      const hasCurrency = op.currency !== undefined;
      if (!hasName && !hasCurrency) throw new OpError(400, 'ops.rienAModifier');
      const name = hasName ? groupNameOf(op.name) : row.name;
      const currency = hasCurrency ? currencyOf(op.currency) : row.currency;
      if (currency !== row.currency && q.hasEntries.get({ id: row.id })) throw new OpError(409, 'ops.deviseGroupeUtilisee');
      if (name === row.name && currency === row.currency) return {};
      q.setName.run(name, row.id);
      q.setCurrency.run(currency, row.id);
      bump(row, user);
      return {};
    },

    // Mettre le groupe à la corbeille (propriétaire) : il disparaît pour
    // ses membres, restaurable 30 jours. Déjà dans la corbeille : 404.
    'expenseGroup.delete'(user, op, meta) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.trash) throw deny(role);
      const people = peopleOf(row);
      q.trash.run({ id: row.id, now: nowIso(), by: user.id });
      for (const id of people) changedFor(id);
      journal.push(['expense_group_deleted', { user: user.username, group: row.id, ...via(meta) }]);
      return {};
    },

    // Restaurer depuis la corbeille (propriétaire, moins de 30 jours) ; déjà
    // restauré : rien ne change (rejouable)
    'expenseGroup.restore'(user, op, meta) {
      const { row, role, rights } = groupFor(user, op.groupId, { trashed: true });
      if (!rights.trash) throw deny(role);
      if (row.deleted_at) {
        if (row.deleted_at < purgeLimit()) throw new OpError(404, GROUP_NOT_FOUND);
        q.untrash.run(nowIso(), row.id);
        changedForGroup(row);
        journal.push(['expense_group_restored', { user: user.username, group: row.id, ...via(meta) }]);
      }
      return {};
    },

    // Supprimer définitivement des groupes de MA corbeille (groupIds, 1 à
    // GROUPS_MAX). Un groupe inconnu, d'un autre ou pas dans la corbeille
    // est laissé tel quel (rien n'est dit de lui). Renvoie le nombre effacé.
    'expenseGroup.purge'(user, op, meta) {
      requireExpenses(user);
      if (!Array.isArray(op.groupIds) || op.groupIds.length === 0 || op.groupIds.length > GROUPS_MAX) throw new OpError(400, 'ops.groupesDepensesInvalides');
      let purged = 0;
      for (const value of op.groupIds) {
        const row = q.forUser.get({ userId: user.id, id: requireUuid(value) });
        if (expenseAccess(user, row) !== 'owner' || !row.deleted_at) continue;
        q.erase.run(row.id); // personnes, dépenses, remboursements, réglages : effacés avec lui
        journal.push(['expense_group_purged', { user: user.username, group: row.id, ...via(meta) }]);
        purged += 1;
      }
      if (purged) changedFor(user.id);
      return { purged };
    },

    // Ajouter une personne sans compte (propriétaire, « Peut modifier ») :
    // personId (créé par le téléphone), name, unique dans le groupe
    'expensePerson.add'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.people) throw deny(role);
      const personId = requireUuid(op.personId);
      if (q.person.get(personId)) throw new OpError(409, 'ops.personneExisteDeja');
      const name = personNameOf(op.name);
      if (nameTaken(row, name)) throw new OpError(409, 'ops.nomPersonneDejaPris');
      if (q.countPeople.get(row.id) >= PEOPLE_MAX) throw new OpError(400, 'ops.personnesLimite', { max: PEOPLE_MAX });
      q.addPerson.run({ id: personId, groupId: row.id, userId: null, name, position: q.nextPosition.get(row.id), now: nowIso() });
      bump(row, user);
      return {};
    },

    // Renommer une personne sans compte (propriétaire, « Peut modifier ») ;
    // un compte garde son prénom
    'expensePerson.rename'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.people) throw deny(role);
      const person = personOf(row, op.personId);
      if (person.user_id !== null) throw new OpError(403, 'ops.personneCompteNonRenommable');
      const name = personNameOf(op.name);
      if (name === person.name) return {};
      if (nameTaken(row, name, person.id)) throw new OpError(409, 'ops.nomPersonneDejaPris');
      q.renamePerson.run(name, person.id);
      bump(row, user);
      return {};
    },

    // Retirer une personne sans compte (propriétaire, « Peut modifier ») :
    // refusé tant qu'elle figure dans une dépense ou un remboursement (son
    // solde et celui des autres changeraient). Un compte se retire par le
    // partage.
    'expensePerson.remove'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.people) throw deny(role);
      const person = personOf(row, op.personId);
      if (person.user_id !== null) throw new OpError(403, 'ops.personneCompteRetraitPartage');
      if (q.personUsed.get({ id: person.id })) throw new OpError(409, 'ops.personneUtilisee', { name: person.name });
      q.removePerson.run(person.id);
      bump(row, user);
      return {};
    },

    // « C'est… » (carte « nombre de personnes », 2 janvier 2027) : une
    // personne sans compte devient un compte avec qui le groupe est partagé
    // (propriétaire, « Peut modifier »). Elle prend son prénom et garde ses
    // dépenses ; la personne que le partage avait créée pour ce compte
    // disparaît. Refusé si ce compte a déjà servi (dépense, remboursement :
    // les soldes changeraient) ; jamais le propriétaire (sa personne vient
    // avec le groupe).
    'expensePerson.link'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.people) throw deny(role);
      const person = personOf(row, op.personId);
      if (person.user_id !== null) throw new OpError(409, 'ops.personneDejaUnCompte', { name: person.name });
      const userId = op.userId;
      const member = Number.isInteger(userId) && userId !== row.owner_id ? q.members.all(row.id).find((m) => m.id === userId) : null;
      const target = member ? q.personOfAccount.get(row.id, userId) : null;
      if (!target) throw new OpError(404, 'ops.compteHorsGroupe');
      if (q.personUsed.get({ id: target.id })) throw new OpError(409, 'ops.compteDejaUtilise', { name: member.display_name });
      db.transaction(() => {
        q.removePerson.run(target.id);
        q.linkPerson.run(userId, member.display_name, person.id);
      })();
      bump(row, user);
      return {};
    },
  };

  // Écrit qui a payé et pour qui (après avoir vidé les anciennes lignes)
  function writeSplit(expenseId, expense) {
    q.clearPaid.run(expenseId);
    q.clearShares.run(expenseId);
    for (const p of expense.paid) q.addPaid.run(expenseId, p.personId, p.amount);
    for (const s of expense.shares) q.addShare.run(expenseId, s.personId, s.value);
  }
  // Dépense reçue, remise en forme et vérifiée (expense-calc.js) ; sinon 400
  function expenseOf(row, fields) {
    const expense = readExpense(fields);
    const problem = expenseProblem(expense, q.people.all(row.id).map((p) => ({ id: p.id, position: p.position })));
    if (problem) throw new OpError(400, problem);
    return expense;
  }
  // Une dépense du groupe ; sinon 404
  function expenseIn(row, expenseId) {
    const expense = q.expense.get(requireUuid(expenseId));
    if (!expense || expense.group_id !== row.id) throw new OpError(404, EXPENSE_NOT_FOUND);
    return expense;
  }

  Object.assign(handlers, {
    // Nouvelle dépense (propriétaire, « Peut modifier », Contributeur) :
    // expenseId (créé par le téléphone), fields { title, date, total,
    // split, paid, shares }
    'expense.create'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.addEntries) throw deny(role);
      const id = requireUuid(op.expenseId);
      if (q.expense.get(id)) throw new OpError(409, 'ops.depenseExisteDeja');
      const expense = expenseOf(row, op.fields);
      q.insertExpense.run({ id, groupId: row.id, title: expense.title, date: expense.date, total: expense.total, split: expense.split, by: user.id, now: nowIso() });
      writeSplit(id, expense);
      bump(row, user);
      alerts.push(['changed', { kind: 'expense', groupId: row.id, actorId: user.id, version: row.version + 1, people: peopleOf(row) }]);
      return {};
    },

    // Modifier une dépense : tous ses champs sont remplacés (propriétaire,
    // « Peut modifier » ; Contributeur : les siennes)
    'expense.update'(user, op) {
      const { row, role } = groupFor(user, op.groupId);
      const current = expenseIn(row, op.expenseId);
      if (!mayEditEntry(role, current.created_by, user.id)) throw role === 'reader' ? deny(role) : new OpError(403, EXPENSE_NOT_YOURS);
      const expense = expenseOf(row, op.fields);
      q.updateExpense.run({ id: current.id, title: expense.title, date: expense.date, total: expense.total, split: expense.split, by: user.id, now: nowIso() });
      writeSplit(current.id, expense);
      bump(row, user);
      return {};
    },

    // Supprimer une dépense (mêmes droits) ; déjà supprimée : 404
    'expense.delete'(user, op) {
      const { row, role } = groupFor(user, op.groupId);
      const current = expenseIn(row, op.expenseId);
      if (!mayEditEntry(role, current.created_by, user.id)) throw role === 'reader' ? deny(role) : new OpError(403, EXPENSE_NOT_YOURS);
      q.deleteExpense.run(current.id);
      bump(row, user);
      return {};
    },

    // Remboursement (« Remboursé ») : repaymentId (créé par le téléphone),
    // fields { from, to, amount, date } ; mêmes droits que les dépenses
    'repayment.create'(user, op) {
      const { row, role, rights } = groupFor(user, op.groupId);
      if (!rights.addEntries) throw deny(role);
      const id = requireUuid(op.repaymentId);
      if (q.repayment.get(id)) throw new OpError(409, 'ops.remboursementExisteDeja');
      const repayment = repaymentOf(row, op.fields);
      q.insertRepayment.run({ id, groupId: row.id, ...repayment, by: user.id, now: nowIso() });
      bump(row, user);
      alerts.push(['changed', { kind: 'repayment', groupId: row.id, actorId: user.id, version: row.version + 1, people: peopleOf(row) }]);
      return {};
    },
    'repayment.update'(user, op) {
      const { row, role } = groupFor(user, op.groupId);
      const current = repaymentIn(row, op.repaymentId);
      if (!mayEditEntry(role, current.created_by, user.id)) throw role === 'reader' ? deny(role) : new OpError(403, REPAYMENT_NOT_YOURS);
      const repayment = repaymentOf(row, op.fields);
      q.updateRepayment.run({ id: current.id, ...repayment, by: user.id, now: nowIso() });
      bump(row, user);
      return {};
    },
    'repayment.delete'(user, op) {
      const { row, role } = groupFor(user, op.groupId);
      const current = repaymentIn(row, op.repaymentId);
      if (!mayEditEntry(role, current.created_by, user.id)) throw role === 'reader' ? deny(role) : new OpError(403, REPAYMENT_NOT_YOURS);
      q.deleteRepayment.run(current.id);
      bump(row, user);
      return {};
    },

    // Mes réglages à moi, quel que soit mon rôle : mutedNews (« Masquer les
    // nouveautés »), mutedPush (« Couper les notifications »), seen (la
    // version que j'ai vue : Nouveautés ; ne fait que monter, jamais
    // au-delà de la version actuelle). Rejouable sans effet.
    'expenseGroup.state'(user, op) {
      const { row } = groupFor(user, op.groupId);
      const has = (name) => op[name] !== undefined;
      if (!has('mutedNews') && !has('mutedPush') && !has('seen')) throw new OpError(400, 'ops.rienAModifier');
      if ((has('mutedNews') && typeof op.mutedNews !== 'boolean') || (has('mutedPush') && typeof op.mutedPush !== 'boolean')) throw new OpError(400, 'ops.groupeReglageInvalide');
      if (has('seen') && (!Number.isSafeInteger(op.seen) || op.seen < 0)) throw new OpError(400, 'ops.groupeReglageInvalide');
      const before = q.state.get(row.id, user.id) ?? { last_seen_version: 0, muted_news: 0, muted_push: 0 };
      if (has('mutedNews') || has('mutedPush')) {
        const news = has('mutedNews') ? Number(op.mutedNews) : before.muted_news;
        const pushMuted = has('mutedPush') ? Number(op.mutedPush) : before.muted_push;
        if (news !== before.muted_news || pushMuted !== before.muted_push) {
          q.setMutes.run({ id: row.id, userId: user.id, news, push: pushMuted });
          changedFor(user.id);
        }
      }
      if (has('seen')) {
        const target = Math.min(op.seen, row.version);
        if (target > before.last_seen_version) {
          q.setSeen.run({ id: row.id, userId: user.id, version: target });
          changedFor(user.id);
        }
      }
      return {};
    },
  });

  // Remboursement reçu, vérifié (expense-calc.js) ; sinon 400
  function repaymentOf(row, fields) {
    const repayment = readRepayment(fields);
    const problem = repaymentProblem(repayment, q.people.all(row.id));
    if (problem) throw new OpError(400, problem);
    return repayment;
  }
  // Un remboursement du groupe ; sinon 404
  function repaymentIn(row, repaymentId) {
    const repayment = q.repayment.get(requireUuid(repaymentId));
    if (!repayment || repayment.group_id !== row.id) throw new OpError(404, REPAYMENT_NOT_FOUND);
    return repayment;
  }

  // --- Synchronisation (/api/sync) ---
  // Rien quand le compte n'utilise pas les dépenses. Les groupes changés
  // depuis « since » en entier ; expenseGroupIds : tous ceux que je vois
  // (un groupe absent n'est plus visible : le téléphone l'oublie) ;
  // expenseMine : mes réglages et mes nouveautés, par groupe.
  function syncFor(user, since) {
    if (!features.expensesOn(user.id)) return { expenseGroups: [], expenseGroupIds: [], expenseMine: {} };
    const from = since ?? '';
    const visible = q.visible.all({ me: user.id }).filter((row) => expenseAccess(user, row));
    const ids = new Set(visible.map((row) => row.id));
    const names = new Map(q.allNames.all().map((r) => [r.id, r.display_name]));
    const states = new Map(q.myStates.all(user.id).filter((s) => ids.has(s.group_id)).map((s) => [s.group_id, s]));
    const newsOn = q.newsEnabled.get(user.id) === 1;
    const expenseMine = {};
    for (const row of visible) {
      const state = states.get(row.id);
      const mutedNews = state?.muted_news === 1;
      expenseMine[row.id] = {
        mutedNews,
        mutedPush: state?.muted_push === 1,
        unread: newsOn && !mutedNews && !row.deleted_at && row.updated_by !== null && row.updated_by !== user.id && row.version > (state?.last_seen_version ?? 0),
      };
    }
    return {
      expenseGroups: visible.filter((row) => row.changed_at >= from).map((row) => describe(row, user, names)),
      expenseGroupIds: [...ids],
      expenseMine,
    };
  }

  // --- Ménage : groupes dans la corbeille depuis plus de 30 jours
  // (personnes, dépenses, remboursements, réglages : effacés avec eux) ---
  function purgeDeleted() {
    const groups = db.prepare('DELETE FROM expense_groups WHERE deleted_at IS NOT NULL AND deleted_at < ?').run(purgeLimit()).changes;
    return { groups };
  }

  // --- Partage (routes, en ligne seulement) ---

  // Solde d'une personne du groupe (même calcul que les écrans)
  function balanceOf(row, personId) {
    const group = { people: q.people.all(row.id).map((p) => ({ id: p.id, position: p.position })), expenses: expensesOf(row, null), repayments: repaymentsOf(row, null) };
    return balances(group).get(personId) ?? 0;
  }

  // Un compte quitte le groupe (retiré ou parti de lui-même) : refusé tant
  // que son solde n'est pas nul (409, son nom) ; sa personne garde son nom,
  // sans compte, si elle figure dans des dépenses ou des remboursements,
  // sinon elle est retirée. Ses réglages à lui sont effacés.
  function checkLeaving(row, userId) {
    const person = q.personOfAccount.get(row.id, userId);
    if (person && balanceOf(row, person.id) !== 0) {
      throw new OpError(409, 'ops.personneSoldeNonNul', { name: q.user.get(userId)?.display_name ?? person.name });
    }
    return person;
  }
  function detach(row, userId, person) {
    if (person) {
      if (q.personUsed.get({ id: person.id })) q.detachPerson.run(q.user.get(userId)?.display_name ?? person.name, person.id);
      else q.removePerson.run(person.id);
    }
    q.removeMember.run(row.id, userId);
    q.dropState.run(row.id, userId);
  }

  // Partager (propriétaire) : userIds, la liste COMPLÈTE des comptes voulus
  // (le propriétaire n'en fait jamais partie) ; access (facultatif) :
  // { "<id>": "modification" | "contribution" | "lecture" } ; une personne
  // ajoutée sans droit précisé est en lecture seule, un membre déjà là garde
  // le sien. Une personne ajoutée doit être dans MON annuaire
  // (directory.canSee ; sinon la réponse d'un compte inconnu) et avoir les
  // dépenses autorisées par l'Admin ; elle devient une personne du groupe,
  // sous son prénom. Toutes les vérifications passent AVANT la moindre
  // écriture.
  function setMembers(user, groupId, userIds, access = {}) {
    const { row, role } = groupFor(user, groupId);
    if (role !== 'owner') throw deny(role);
    if (!mayShareOwn(accountRole(user))) throw new OpError(403, 'ops.invitePartageInterdit');
    if (!Array.isArray(userIds) || userIds.length > PEOPLE_MAX || !userIds.every((id) => Number.isSafeInteger(Number(id)) && Number(id) > 0 && String(Number(id)) === String(id))) {
      throw new OpError(400, 'ops.listePersonnesInvalide');
    }
    if (access === null || typeof access !== 'object' || Array.isArray(access)) throw new OpError(400, 'ops.droitsPersonnesInvalides');
    const wanted = new Set(userIds.map(Number));
    wanted.delete(row.owner_id);
    const rights = new Map();
    for (const [key, value] of Object.entries(access)) {
      const id = Number(key);
      if (!Number.isSafeInteger(id) || id <= 0 || String(id) !== key || !EXPENSE_ACCESS.includes(value)) throw new OpError(400, 'ops.droitsPersonnesInvalides');
      if (id === row.owner_id || !wanted.has(id)) throw new OpError(400, 'ops.droitsPersonnesInvalides');
      rights.set(id, value);
    }
    const before = new Map(q.members.all(row.id).map((m) => [m.id, m.access]));
    const added = [...wanted].filter((id) => !before.has(id));
    const removed = [...before.keys()].filter((id) => !wanted.has(id));
    const changedRights = [...rights].filter(([id, value]) => before.has(id) && before.get(id) !== value);
    // Une personne sans compte qui porte déjà le prénom du compte devient ce
    // compte (comme « C'est… », carte « nombre de personnes », 2 janvier
    // 2027) : ses dépenses restent, aucune personne n'est ajoutée
    const linked = new Map();
    for (const id of added) {
      if (!directory.canSee(user, id)) {
        journal.push(['share_unknown_user', { user: user.username, group: row.id, count: directory.unseenCount(user, added) }]);
        flushNotify();
        throw new OpError(400, 'ops.utilisateurInconnu');
      }
      const name = q.user.get(id).display_name;
      // Un compte qui n'utilise pas les dépenses se partage quand même (il
      // était là) : il compte dans le groupe, mais ne le voit, ni ses
      // nouveautés ni ses notifications, qu'une fois les dépenses ouvertes
      // et activées pour lui (syncFor, visibleTo, expensesRefusal)
      const same = q.people.all(row.id).find((person) => person.user_id === null && nameKey(person.name) === nameKey(name));
      if (same && ![...linked.values()].includes(same.id)) linked.set(id, same.id);
      else if (nameTaken(row, name)) throw new OpError(409, 'ops.personneNomDejaPrisPartage', { name });
    }
    if (q.countPeople.get(row.id) + added.length - linked.size > PEOPLE_MAX) throw new OpError(409, 'ops.personnesLimite', { max: PEOPLE_MAX });
    const leaving = removed.map((id) => [id, checkLeaving(row, id)]);
    if (!added.length && !removed.length && !changedRights.length) return {};
    const now = nowIso();
    db.transaction(() => {
      for (const id of added) {
        q.addMember.run(row.id, id, rights.get(id) ?? 'lecture', now);
        if (linked.has(id)) q.linkPerson.run(id, q.user.get(id).display_name, linked.get(id));
        else q.addPerson.run({ id: crypto.randomUUID(), groupId: row.id, userId: id, name: q.user.get(id).display_name, position: q.nextPosition.get(row.id), now });
        q.setSeen.run({ id: row.id, userId: id, version: row.version + 1 }); // rien n'est une nouveauté pour elle
      }
      for (const [id, person] of leaving) detach(row, id, person);
      for (const [id, value] of changedRights) q.setAccess.run(value, row.id, id);
      bump(row, user);
    })();
    // Temps réel : aussi les personnes retirées (leurs appareils apprennent
    // qu'elles n'y ont plus accès)
    for (const id of removed) changedFor(id);
    const usernameOf = (id) => q.user.get(id)?.username ?? null;
    for (const id of added) journal.push(['expense_group_shared', { user: user.username, group: row.id, member: usernameOf(id), change: 'added', access: JOURNAL_ACCESS[rights.get(id) ?? 'lecture'] }]);
    for (const id of removed) journal.push(['expense_group_shared', { user: user.username, group: row.id, member: usernameOf(id), change: 'removed' }]);
    for (const [id, value] of changedRights) journal.push(['expense_group_shared', { user: user.username, group: row.id, member: usernameOf(id), change: 'access', access: JOURNAL_ACCESS[value] }]);
    for (const id of added) alerts.push(['shared', { groupId: row.id, userId: id, actorId: user.id }]);
    flushNotify();
    return {};
  }

  // Quitter un groupe qu'on m'a partagé : le propriétaire ne peut pas
  // (403) ; un solde non nul : 409
  function leaveGroup(user, groupId) {
    const { row, role } = groupFor(user, groupId);
    if (role === 'owner') throw new OpError(403, 'ops.proprietaireNePeutPasQuitterGroupe');
    const person = checkLeaving(row, user.id);
    db.transaction(() => {
      detach(row, user.id, person);
      bump(row, user);
    })();
    changedFor(user.id);
    journal.push(['expense_group_left', { user: user.username, group: row.id }]);
    flushNotify();
    return {};
  }

  // Lien public créé, changé ou arrêté : le groupe revient dans la
  // synchronisation de son propriétaire (badge « lien »), sans nouveauté
  function touchForOwner(row) {
    q.touch.run(nowIso(), row.id);
    ctx.events?.notifyExpenses?.([row.owner_id]);
  }

  // --- Lien public : ce que voit un visiteur (server/routes/public.js) ---
  // Construit champ par champ : le nom et la devise du groupe, les
  // personnes (un numéro d'ordre et le nom affiché, jamais un identifiant
  // ni un compte), les soldes, les virements proposés, les dépenses (titre,
  // date, montant, qui a payé, pour qui) et les remboursements. Jamais les
  // membres, les droits, qui a ajouté ou modifié quoi, ni le propriétaire.
  function publicView(groupId) {
    const row = q.row.get(groupId);
    if (!row || row.deleted_at) return null;
    const people = q.people.all(row.id);
    const ref = new Map(people.map((person, index) => [person.id, index + 1]));
    const expenses = expensesOf(row, null);
    const repayments = repaymentsOf(row, null);
    const calc = { people: people.map((p) => ({ id: p.id, position: p.position })), expenses, repayments };
    const money = balances(calc);
    return {
      name: row.name,
      currency: row.currency,
      people: people.map((person) => ({ ref: ref.get(person.id), name: shownName(person), account: person.user_id !== null })),
      balances: people.map((person) => ({ person: ref.get(person.id), amount: money.get(person.id) ?? 0 })),
      transfers: transfers(money, calc.people).map((t) => ({ from: ref.get(t.from), to: ref.get(t.to), amount: t.amount })),
      expenses: expenses.map((e) => ({
        title: e.title,
        date: e.date,
        total: e.total,
        paid: e.paid.map((p) => ({ person: ref.get(p.personId), amount: p.amount })),
        shares: expenseSharesOf(e, calc.people).map(([personId, amount]) => ({ person: ref.get(personId), amount })),
      })),
      repayments: repayments.map((r) => ({ from: ref.get(r.from), to: ref.get(r.to), amount: r.amount, date: r.date })),
    };
  }
  // Part de chacun d'une dépense (montant), dans l'ordre des personnes, sans les parts nulles
  const expenseSharesOf = (expense, people) => [...expenseShares(expense, people)].filter(([, amount]) => amount > 0);

  // Groupe du propriétaire, hors corbeille, pour ses liens publics ; sinon null
  function ownedGroup(user, groupId) {
    try {
      const { row, role } = groupFor(user, groupId);
      return role === 'owner' ? row : null;
    } catch (err) {
      if (err instanceof OpError) return null;
      throw err;
    }
  }

  // Pour les notifications (server/notify.js, server/inbox.js) : le groupe
  // tel que ce compte le voit maintenant (hors corbeille), avec ses
  // réglages à lui ; sinon null. Le contrôle de la fonction est fait par
  // l'appelant (features).
  function visibleTo(userId, groupId) {
    if (typeof groupId !== 'string' || !UUID.test(groupId)) return null;
    const row = q.forUser.get({ userId, id: groupId.toLowerCase() });
    if (!row || row.deleted_at || !expenseAccess({ id: userId }, row)) return null;
    return { row, state: q.state.get(row.id, userId) ?? { last_seen_version: 0, muted_news: 0, muted_push: 0 }, access: row.owner_id === userId ? 'owner' : row.member_access };
  }

  return { handlers, syncFor, flushNotify, clearNotify, visibleTo, groupFor, describe, purgeDeleted, setMembers, leaveGroup, touchForOwner, publicView, ownedGroup, countExpenses: (id) => q.countExpenses.get(id) };
}
