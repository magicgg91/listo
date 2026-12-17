// Journal « Quoi de neuf » côté serveur (décisions du propriétaire du
// 10 décembre 2026 ; règles communes dans public/js/changelog.js).
//
// - Le journal installé (public/changelog.json, livré avec l'image) est lu
//   une fois au démarrage et contrôlé (cleanChangelog) : un fichier abîmé
//   arrête le démarrage (c'est une erreur de développement, attrapée par
//   les tests).
// - Pour chaque compte, deux numéros (migration 63) : la dernière mise à
//   jour vue dans « Quoi de neuf » (changelog_seen) et celle du bandeau de
//   l'Accueil fermé (changelog_dismissed). Lus et écrits ici seulement.
// - La synchronisation donne { latest, date, seen, dismissed } : latest est la
//   plus récente mise à jour qui a une ligne pour ce compte (les lignes
//   « Admin » comptent pour l'Admin seulement). Rien d'autre sur les
//   autres comptes, jamais.

import fs from 'node:fs';
import { cleanChangelog, entriesFor, newestVersion, changelogChangeProblem, applyChangelogChange } from '../public/js/changelog.js';
import { accountRole } from '../public/js/access.js';

export const CHANGELOG_FILE = new URL('../public/changelog.json', import.meta.url);

// Journal installé, contrôlé ; erreur s'il est abîmé
export function loadChangelog(file = CHANGELOG_FILE) {
  const entries = cleanChangelog(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (!entries) throw new Error('public/changelog.json : journal « Quoi de neuf » invalide');
  return entries;
}

export function createChangelog(db, entries = loadChangelog()) {
  const newest = newestVersion(entries);
  const read = db.prepare('SELECT changelog_seen, changelog_dismissed FROM users WHERE id = ?');
  const write = db.prepare('UPDATE users SET changelog_seen = ?, changelog_dismissed = ? WHERE id = ?');

  // Numéros d'un compte. Compte créé depuis la migration 63 (vides) : la
  // dernière mise à jour, enregistrée tout de suite (un nouveau compte ne
  // reçoit pas « Listo a été mis à jour »).
  function numbersFor(userId) {
    const row = read.get(userId);
    if (!row) return { seen: newest, dismissed: newest };
    if (row.changelog_seen === null || row.changelog_dismissed === null) {
      const seen = row.changelog_seen ?? newest;
      const dismissed = row.changelog_dismissed ?? newest;
      write.run(seen, dismissed, userId);
      return { seen, dismissed };
    }
    return { seen: row.changelog_seen, dismissed: row.changelog_dismissed };
  }

  // Ce que reçoit la synchronisation (user : la ligne du compte connecté) :
  // la plus récente mise à jour qui a une ligne pour lui (numéro et date ;
  // 0 et null : aucune), et ses deux numéros
  function stateFor(user) {
    const last = entriesFor(entries, accountRole(user) === 'admin')[0];
    return { latest: last?.version ?? 0, date: last?.date ?? null, ...numbersFor(user.id) };
  }

  // Opération « account.changelog » { seen?, dismissed? } : des entiers
  // positifs ou nuls ; les numéros ne font que monter, jamais au-delà de la
  // dernière mise à jour installée. Renvoie { problem } ou { changed }.
  function setState(userId, change) {
    const problem = changelogChangeProblem(change);
    if (problem) return { problem };
    const before = numbersFor(userId);
    const next = applyChangelogChange(before, change, newest);
    if (next.seen === before.seen && next.dismissed === before.dismissed) return { changed: false };
    write.run(next.seen, next.dismissed, userId);
    return { changed: true };
  }

  return { entries, newest, stateFor, setState };
}
