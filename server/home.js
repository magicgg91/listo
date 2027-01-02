// Réglage « Accueil » d'un compte (Réglages › Accueil, migrations 40, 50
// et 56) : Accueil affiché ou désactivé, premier écran, ordre des tuiles,
// tuiles masquées, contenu de la tuile « Projets » (« Mes cartes », « Mes
// projets » ou « Un projet »), et, depuis le 1er décembre 2026 (« Accueil à
// la carte », docs/cadrage-accueil-perso.md), la largeur de chaque tuile et
// ce que montrent les tuiles Agenda, Listes, Notes et « À offrir », et,
// depuis le 10 décembre 2026, les tuiles Projets en plus (« projectsTiles »
// de home_options, sans migration ; six tuiles Projets au plus), et,
// depuis le 3 décembre 2026 (docs/cadrage-barre-retour.md), la barre de
// menu aussi sur l'Accueil (« tabbar » de home_options, sans migration ;
// l'activer masque la tuile « Compte » d'office), et, depuis le
// 10 décembre 2026 (migration 64), deux Accueils séparés, celui du
// téléphone et celui de l'ordinateur (home_layouts : { tabbar?, phone?,
// pc? }), avec les tuiles « Une liste », « Une note » et les emplacements
// vides de l'ordinateur. Le même réglage
// sur tous les appareils de la personne : envoyé avec /api/me et chaque
// synchronisation (/api/sync, « home »), modifié par l'opération
// « account.home » (/api/ops, file d'attente : hors ligne compris).
//
// Chacun ne lit et ne modifie que son propre réglage : le compte vient
// toujours de la session (jamais d'un identifiant envoyé par le téléphone).
// Les règles (tuiles connues, chacune une fois, « Compte » masqué seulement
// avec la barre de menu sur l'Accueil, premier écran possible, choix « à la
// carte » connus) sont celles de
// public/js/home-tiles.js, vérifiées ici avant toute écriture. Rien de tout
// cela n'est montré aux autres comptes, aux assistants IA ni sur le lien
// public, et rien n'est écrit dans les journaux.

import { normalizeHome, homeChangeProblem, applyHomeChange, homeToKeep, projectsTileTakesOver, deviceHome } from '../public/js/home-tiles.js';

// Texte JSON gardé, lu sans jamais lever d'erreur (texte abîmé : rien)
function parsed(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Réglage lu dans une ligne de la table users (complet ; valeurs de départ
// si rien n'est choisi, ou pour une valeur abîmée). Sert aussi à /api/me
// (server/auth.js, publicUser) : à l'ouverture, le téléphone connaît le
// premier écran avant même la synchronisation.
export function homeFromRow(row) {
  if (!row || row.home_enabled === undefined) return normalizeHome(null);
  // Depuis la migration 64 : tout dans home_layouts (texte abîmé : l'Accueil
  // de départ, comme les colonnes d'avant)
  if (row.home_layouts) {
    const layouts = parsed(row.home_layouts);
    return normalizeHome({ enabled: row.home_enabled === 1, start: row.home_start, tabbar: layouts?.tabbar, bar: layouts?.bar, ...(layouts?.phone ?? {}), pc: layouts?.pc });
  }
  // Pas encore de home_layouts : les colonnes d'avant (l'ordinateur reprend
  // la disposition du téléphone, home-tiles.js, pcFromPhone)
  const tiles = parsed(row.home_tiles); // texte abîmé : ordre de départ
  const options = parsed(row.home_options); // texte abîmé : l'Accueil d'avant
  return normalizeHome({
    enabled: row.home_enabled === 1, start: row.home_start, order: tiles?.order, hidden: tiles?.hidden,
    projectsTile: { mode: row.home_projects, projectId: row.home_project_id },
    widths: options?.widths, agendaTile: options?.agendaTile, listsTile: options?.listsTile, notesTile: options?.notesTile, giftsTile: options?.giftsTile,
    tabbar: options?.tabbar, projectsTiles: options?.projectsTiles,
  });
}

export function createHome(db) {
  const read = db.prepare('SELECT home_enabled, home_start, home_tiles, home_projects, home_project_id, home_options, home_layouts FROM users WHERE id = ?');
  // (les colonnes d'avant la migration 64 remises à vide : home_layouts
  // garde tout)
  const write = db.prepare(`UPDATE users SET home_enabled = ?, home_start = ?, home_layouts = ?,
    home_tiles = NULL, home_projects = 'cards', home_project_id = NULL, home_options = NULL WHERE id = ?`);

  // Réglage d'une personne
  const homeFor = (userId) => homeFromRow(read.get(userId));

  // Modifie le réglage de la personne. change : { enabled?, start?, order?,
  // hidden?, projectsTile?, widths?, agendaTile?, listsTile?, notesTile?,
  // giftsTile?, tabbar?, bar? }. « Compte » masquée est vérifiée sur le résultat
  // (avec le réglage actuel : la barre de menu sur l'Accueil, demandée ou
  // déjà là). Renvoie { problem } (nom du texte de refus) si la
  // modification n'est pas valable (rien n'est écrit), sinon { changed }.
  // checkProject(projectId) : appelée pour « Un projet », une fois la forme
  // vérifiée et avant d'écrire ; elle lève une erreur si la personne ne
  // voit pas ce projet. checkLists(listIds) : de même pour les listes
  // choisies de la tuile « Listes » (même vide : la personne utilise-t-elle
  // les listes ?) ; elle lève une erreur si la personne n'utilise pas les
  // listes ou n'est pas membre d'une de ces listes (opération
  // « account.home », server/lists.js). checkListTile(listId) et
  // checkNote(noteId) : de même pour la liste d'une tuile « Une liste »
  // (jamais une liste d'envies) et la note d'une tuile « Une note »
  // nouvellement choisies (10 décembre 2026). device : 'pc' change
  // l'Accueil de l'ordinateur (sinon celui du téléphone) ; chaque
  // vérification lit la disposition de cet appareil.
  function setHome(userId, rawChange, { checkProject = null, checkLists = null, checkListTile = null, checkNote = null } = {}) {
    // Identifiants enregistrés en minuscules, comme partout ailleurs (sinon
    // la tuile ne les reconnaîtrait pas)
    const tile = rawChange?.projectsTile;
    const lists = rawChange?.listsTile;
    const extra = rawChange?.projectsTiles;
    const lowered = (choice) => (typeof choice?.projectId === 'string' ? { ...choice, projectId: choice.projectId.toLowerCase() } : choice);
    const loweredIds = (tiles, field) => (tiles && typeof tiles === 'object' && !Array.isArray(tiles)
      ? Object.fromEntries(Object.entries(tiles).map(([name, tile]) => [name, typeof tile?.[field] === 'string' ? { ...tile, [field]: tile[field].toLowerCase() } : tile]))
      : tiles);
    const change = {
      ...rawChange,
      ...(typeof tile?.projectId === 'string' ? { projectsTile: { ...tile, projectId: tile.projectId.toLowerCase() } } : {}),
      ...(Array.isArray(lists?.listIds) && lists.listIds.every((listId) => typeof listId === 'string')
        ? { listsTile: { ...lists, listIds: lists.listIds.map((listId) => listId.toLowerCase()) } } : {}),
      ...(extra && typeof extra === 'object' && !Array.isArray(extra)
        ? { projectsTiles: Object.fromEntries(Object.entries(extra).map(([name, choice]) => [name, lowered(choice)])) } : {}),
      ...(rawChange?.listTiles !== undefined ? { listTiles: loweredIds(rawChange.listTiles, 'listId') } : {}),
      ...(rawChange?.noteTiles !== undefined ? { noteTiles: loweredIds(rawChange.noteTiles, 'noteId') } : {}),
    };
    const all = homeFor(userId);
    const problem = homeChangeProblem(change, all);
    if (problem) return { problem };
    // La disposition de l'appareil changé (les vérifications la lisent)
    const before = deviceHome(all, change.device === 'pc' ? 'pc' : 'phone');
    // Tuiles « Une liste » et « Une note » : seule une liste (ou une note)
    // nouvellement choisie pour CETTE tuile est vérifiée (comme les projets)
    for (const [name, tile] of Object.entries(change.listTiles ?? {})) {
      if (before.listTiles[name]?.listId !== tile.listId) checkListTile?.(tile.listId);
    }
    for (const [name, tile] of Object.entries(change.noteTiles ?? {})) {
      if (before.noteTiles[name]?.noteId !== tile.noteId) checkNote?.(tile.noteId);
    }
    // Tuiles Projets en plus (10 décembre 2026) : envoyées toutes ensemble ;
    // seul un projet nouvellement choisi pour CETTE tuile est vérifié (une
    // tuile restée sur un projet que la personne ne voit plus n'empêche pas
    // d'en ajouter une autre ; ce projet ne passe pas sur une autre tuile)
    for (const [name, choice] of Object.entries(change.projectsTiles ?? {})) {
      if (choice.mode === 'project' && before.projectsTiles[name]?.projectId !== choice.projectId) checkProject?.(choice.projectId);
    }
    // Tuile « Projets » de base : de même, sauf quand elle reprend le projet
    // d'une tuile en plus retirée par la même modification (retirer la
    // première tuile : la suivante prend sa place avec son projet)
    const base = change.projectsTile;
    if (base?.mode === 'project' && before.projectsTile.projectId !== base.projectId
      && !projectsTileTakesOver(before, change)) checkProject?.(base.projectId);
    if (change.listsTile) checkLists?.(change.listsTile.listIds);
    const next = applyHomeChange(all, change);
    // Seulement ce qui diffère du départ (rien : vide), la disposition de
    // l'ordinateur dès qu'elle n'est plus la copie de celle du téléphone
    const kept = homeToKeep(next);
    write.run(next.enabled ? 1 : 0, next.start, kept ? JSON.stringify(kept) : null, userId);
    return { changed: JSON.stringify(next) !== JSON.stringify(all) };
  }

  return { homeFor, setHome };
}
