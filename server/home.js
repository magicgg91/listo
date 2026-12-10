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
// l'activer masque la tuile « Compte » d'office). Le même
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

import { normalizeHome, homeChangeProblem, applyHomeChange, homeOptionsToKeep, projectsTileTakesOver } from '../public/js/home-tiles.js';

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
  const read = db.prepare('SELECT home_enabled, home_start, home_tiles, home_projects, home_project_id, home_options FROM users WHERE id = ?');
  const write = db.prepare('UPDATE users SET home_enabled = ?, home_start = ?, home_tiles = ?, home_projects = ?, home_project_id = ?, home_options = ? WHERE id = ?');

  // Réglage d'une personne
  const homeFor = (userId) => homeFromRow(read.get(userId));

  // Modifie le réglage de la personne. change : { enabled?, start?, order?,
  // hidden?, projectsTile?, widths?, agendaTile?, listsTile?, notesTile?,
  // giftsTile?, tabbar? }. « Compte » masquée est vérifiée sur le résultat
  // (avec le réglage actuel : la barre de menu sur l'Accueil, demandée ou
  // déjà là). Renvoie { problem } (nom du texte de refus) si la
  // modification n'est pas valable (rien n'est écrit), sinon { changed }.
  // checkProject(projectId) : appelée pour « Un projet », une fois la forme
  // vérifiée et avant d'écrire ; elle lève une erreur si la personne ne
  // voit pas ce projet. checkLists(listIds) : de même pour les listes
  // choisies de la tuile « Listes » (même vide : la personne utilise-t-elle
  // les listes ?) ; elle lève une erreur si la personne n'utilise pas les
  // listes ou n'est pas membre d'une de ces listes (opération
  // « account.home », server/lists.js).
  function setHome(userId, rawChange, { checkProject = null, checkLists = null } = {}) {
    // Identifiants enregistrés en minuscules, comme partout ailleurs (sinon
    // la tuile ne les reconnaîtrait pas)
    const tile = rawChange?.projectsTile;
    const lists = rawChange?.listsTile;
    const extra = rawChange?.projectsTiles;
    const lowered = (choice) => (typeof choice?.projectId === 'string' ? { ...choice, projectId: choice.projectId.toLowerCase() } : choice);
    const change = {
      ...rawChange,
      ...(typeof tile?.projectId === 'string' ? { projectsTile: { ...tile, projectId: tile.projectId.toLowerCase() } } : {}),
      ...(Array.isArray(lists?.listIds) && lists.listIds.every((listId) => typeof listId === 'string')
        ? { listsTile: { ...lists, listIds: lists.listIds.map((listId) => listId.toLowerCase()) } } : {}),
      ...(extra && typeof extra === 'object' && !Array.isArray(extra)
        ? { projectsTiles: Object.fromEntries(Object.entries(extra).map(([name, choice]) => [name, lowered(choice)])) } : {}),
    };
    const before = homeFor(userId);
    const problem = homeChangeProblem(change, before);
    if (problem) return { problem };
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
    const next = applyHomeChange(before, change);
    // Ordre de départ et rien de masqué : rien à garder (vide)
    const tiles = JSON.stringify({ order: next.order, hidden: next.hidden });
    const plain = JSON.stringify({ order: normalizeHome(null).order, hidden: [] });
    const { mode, projectId } = next.projectsTile;
    // « À la carte » et barre de menu : seulement ce qui diffère du départ
    const options = homeOptionsToKeep(next);
    write.run(next.enabled ? 1 : 0, next.start, tiles === plain ? null : tiles, mode, mode === 'project' ? projectId : null, options ? JSON.stringify(options) : null, userId);
    return { changed: JSON.stringify(next) !== JSON.stringify(before) };
  }

  return { homeFor, setHome };
}
