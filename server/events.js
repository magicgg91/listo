// Temps réel : flux « Server-Sent Events » (GET /api/events).
//
// Chaque téléphone connecté garde ouverte une connexion vers le serveur. Quand
// une liste change, le serveur envoie à ses membres un message très court :
//
//   event: list
//   data: {"listId":"<identifiant de la liste>"}
//
// Le message ne contient AUCUNE donnée de la liste (ni nom, ni article, ni
// photo) : le téléphone demande ensuite lui-même les changements par
// /api/sync, avec tous les contrôles d'accès habituels. Pour les notes
// (server/notes.js) : « event: note », sans données non plus, aux seuls
// appareils des comptes concernés ; pour les projets (server/projects.js) :
// « event: project », de même ; pour la page Notifications
// (server/inbox.js) : « event: inbox », sans données, aux seuls appareils
// de la personne. Après un changement
// de catégorie, de magasin ou de rayon par l'Admin, tous les téléphones
// connectés reçoivent « event: refs » (sans données non plus).
//
// Règles :
// - seulement les comptes connectés ; la session est revérifiée à chaque
//   signal de maintien (25 s) : session fermée, expirée ou compte désactivé,
//   le flux est coupé ;
// - un message ne part qu'aux membres actifs de la liste, après l'écriture
//   réussie en base ;
// - un compte qui n'utilise pas les listes (un invité sans « Listes »,
//   docs/cadrage-comptes.md, étape 3) ne reçoit ni « event: list », ni le
//   « event: refs » des magasins et rayons (LE contrôle de
//   server/features.js, relu à chaque envoi) ; il garde « event: refs »
//   sans données pour son propre réglage et les étiquettes des notes ;
// - de même, « event: note » ne part qu'aux comptes dont l'Admin autorise
//   les notes, et « event: project » qu'aux comptes qui utilisent les
//   projets (comme la synchronisation) ;
// - 5 connexions au plus par compte : au-delà, la plus ancienne est fermée ;
// - une connexion fermée est retirée tout de suite (aucune fuite de mémoire).

export const KEEPALIVE_MS = 25 * 1000;
export const MAX_CONNECTIONS_PER_USER = 5;

export function createEventHub(ctx, { keepaliveMs = KEEPALIVE_MS, maxPerUser = MAX_CONNECTIONS_PER_USER } = {}) {
  const { db } = ctx;
  const byUser = new Map(); // compte -> connexions (dans l'ordre d'ouverture)

  const stillValid = db.prepare(`
    SELECT 1 FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.id = ? AND sessions.expires_at > ? AND users.active = 1
  `).pluck();
  const activeMembers = db.prepare(`
    SELECT list_members.user_id FROM list_members JOIN users ON users.id = list_members.user_id
    WHERE list_members.list_id = ? AND users.active = 1
  `).pluck();

  // Ferme une connexion et l'oublie
  function close(connection) {
    if (connection.closed) return;
    connection.closed = true;
    clearInterval(connection.timer);
    const list = byUser.get(connection.userId);
    if (list) {
      list.delete(connection);
      if (list.size === 0) byUser.delete(connection.userId);
    }
    connection.res.end();
  }

  function write(connection, text) {
    if (!connection.closed) connection.res.write(text);
  }

  // Ouvre le flux pour le compte connecté de cette requête
  function connect(req, res) {
    res.status(200).set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // Nginx : ne pas retenir les messages
    });
    res.flushHeaders();

    const connection = { userId: req.user.id, sessionId: req.sessionId, res, closed: false, timer: null };
    let list = byUser.get(connection.userId);
    if (!list) {
      list = new Set();
      byUser.set(connection.userId, list);
    }
    // Plafond : la plus ancienne connexion de ce compte laisse la place
    while (list.size >= maxPerUser) close(list.values().next().value);
    list.add(connection);

    // Premier message : le téléphone sait que le flux est ouvert
    write(connection, 'retry: 5000\nevent: ready\ndata: {}\n\n');

    // Signal de maintien, et nouvelle vérification de la session
    connection.timer = setInterval(() => {
      if (stillValid.get(connection.sessionId, new Date(ctx.now()).toISOString()) !== 1) close(connection);
      else write(connection, ': ping\n\n');
    }, keepaliveMs);
    connection.timer.unref?.();

    // Téléphone parti (réseau coupé, onglet fermé…) : connexion libérée
    req.on('close', () => close(connection));
    res.on('error', () => close(connection));
  }

  // Le compte utilise-t-il les listes ? (server/features.js ; sans ce
  // service, comme avant : oui)
  const usesLists = (userId) => ctx.features?.listsUsed(userId) ?? true;
  // Les mêmes règles que la synchronisation (server/features.js) : notes
  // AUTORISÉES par l'Admin (autorisées mais éteintes par la personne, elles
  // se synchronisent comme avant, donc le signal part aussi), projets
  // UTILISÉS (autorisés et allumés : sinon la synchronisation n'en envoie
  // rien)
  const usesNotes = (userId) => ctx.features?.allowedFor(userId).notes ?? true;
  const usesProjects = (userId) => ctx.features?.featuresFor(userId).projects ?? true;
  // Rendez-vous de l'Agenda UTILISÉS (server/features.js, agendaRefusal)
  const usesAgenda = (userId) => ctx.features?.agendaOn(userId) ?? true;
  // Dépenses UTILISÉES (server/features.js, expensesRefusal)
  const usesExpenses = (userId) => ctx.features?.expensesOn(userId) ?? true;

  // Prévient les comptes donnés qu'une liste a changé (jamais un compte
  // qui n'utilise pas les listes : il n'en apprend rien, pas même le
  // numéro de la liste)
  function notifyUsers(userIds, listId) {
    const message = `event: list\ndata: ${JSON.stringify({ listId })}\n\n`;
    for (const userId of new Set(userIds)) {
      if (!byUser.has(userId) || !usesLists(userId)) continue;
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Prévient les comptes donnés que leurs notes ont changé (une note, une
  // catégorie, un rangement) : « event: note », sans aucune donnée ; le
  // téléphone fait une synchronisation (droits vérifiés par /api/sync)
  function notifyNotes(userIds) {
    const message = 'event: note\ndata: {}\n\n';
    for (const userId of new Set(userIds)) {
      if (!byUser.has(userId) || !usesNotes(userId)) continue;
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Prévient les comptes donnés que leurs projets ont changé (un projet,
  // ses colonnes, ses cartes, son partage : server/projects.js) :
  // « event: project », sans aucune donnée ; le téléphone fait une
  // synchronisation (droits vérifiés par /api/sync)
  function notifyProjects(userIds) {
    const message = 'event: project\ndata: {}\n\n';
    for (const userId of new Set(userIds)) {
      if (!byUser.has(userId) || !usesProjects(userId)) continue;
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Prévient les comptes donnés que leurs rendez-vous de l'Agenda ont
  // changé (server/appointments.js) : « event: appointment », sans aucune
  // donnée ; le téléphone fait une synchronisation (droits vérifiés par
  // /api/sync). Jamais un compte qui n'utilise pas l'Agenda.
  function notifyAppointments(userIds) {
    const message = 'event: appointment\ndata: {}\n\n';
    for (const userId of new Set(userIds)) {
      if (!byUser.has(userId) || !usesAgenda(userId)) continue;
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Prévient les comptes donnés que leurs groupes de dépenses ont changé
  // (server/expenses.js) : « event: expense », sans aucune donnée ; le
  // téléphone fait une synchronisation (droits vérifiés par /api/sync).
  // Jamais un compte qui n'utilise pas les dépenses.
  function notifyExpenses(userIds) {
    const message = 'event: expense\ndata: {}\n\n';
    for (const userId of new Set(userIds)) {
      if (!byUser.has(userId) || !usesExpenses(userId)) continue;
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Prévient les comptes donnés que leur page Notifications a changé (une
  // ligne ajoutée, regroupée, lue ou effacée : server/inbox.js) :
  // « event: inbox », sans aucune donnée ; le téléphone relit sa page
  // (GET /api/inbox, ses lignes seulement). Lu sur un appareil = lu sur tous.
  function notifyInbox(userIds) {
    const message = 'event: inbox\ndata: {}\n\n';
    for (const userId of new Set(userIds)) {
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Prévient les membres actifs d'une liste (relus dans la base au moment de
  // l'envoi : une personne retirée du partage ou un compte désactivé ne reçoit plus rien)
  function notifyList(listId, { alsoUsers = [] } = {}) {
    notifyUsers([...activeMembers.all(listId), ...alsoUsers], listId);
  }

  // Prévient tous les téléphones connectés que les données de référence
  // (catégories, magasins, rayons) ont changé : chacun refait une
  // synchronisation, qui les renvoie en entier. Le message ne dit pas quoi
  // (aucune donnée), comme pour une liste. lists : changement qui ne
  // concerne que les listes (magasins, rayons, noms des articles) : pas
  // envoyé à un compte qui ne les utilise pas.
  function notifyReferences({ lists = false } = {}) {
    const message = 'event: refs\ndata: {}\n\n';
    for (const [userId, connections] of byUser) {
      if (lists && !usesLists(userId)) continue;
      for (const connection of connections) write(connection, message);
    }
  }

  // Prévient les appareils des comptes donnés que LEUR réglage a changé
  // (fonctions autorisées par l'Admin, docs/cadrage-comptes.md, étape 2) :
  // le même « event: refs », sans données, mais à eux seuls ; chacun refait
  // une synchronisation (qui renvoie ses fonctions et ses autorisations)
  function notifyAccount(userIds) {
    const message = 'event: refs\ndata: {}\n\n';
    for (const userId of new Set(userIds)) {
      for (const connection of byUser.get(userId) ?? []) write(connection, message);
    }
  }

  // Coupe les flux d'un compte (désactivation, toutes ses sessions fermées)
  function disconnectUser(userId) {
    for (const connection of [...(byUser.get(userId) ?? [])]) close(connection);
  }

  // Coupe les flux ouverts avec une session (déconnexion)
  function disconnectSession(sessionId) {
    for (const list of [...byUser.values()]) {
      for (const connection of [...list]) if (connection.sessionId === sessionId) close(connection);
    }
  }

  // Nombre de connexions ouvertes (pour un compte, ou en tout)
  function count(userId) {
    if (userId !== undefined) return byUser.get(userId)?.size ?? 0;
    let total = 0;
    for (const list of byUser.values()) total += list.size;
    return total;
  }

  function closeAll() {
    for (const list of [...byUser.values()]) for (const connection of [...list]) close(connection);
  }

  return { connect, notifyList, notifyUsers, notifyNotes, notifyProjects, notifyAppointments, notifyExpenses, notifyInbox, notifyReferences, notifyAccount, disconnectUser, disconnectSession, count, closeAll };
}

// Refuse un flux demandé depuis un autre site. Un navigateur n'envoie pas
// toujours l'en-tête Origin sur une lecture (GET) : quand il est là, ou quand
// Sec-Fetch-Site dit « autre site », il doit correspondre à Listo. (Le cookie
// de session, SameSite=Lax, n'est de toute façon pas envoyé par un autre site.)
export function sameSiteOnly(publicUrl) {
  const allowed = new URL(publicUrl).origin;
  return (req, res, next) => {
    const origin = req.get('origin');
    if ((origin && origin !== allowed) || req.get('sec-fetch-site') === 'cross-site') {
      return res.status(403).json({ error: 'Requête refusée : origine inconnue.' });
    }
    next();
  };
}
