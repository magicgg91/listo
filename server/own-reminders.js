// Rappels propres à chacun (14 décembre 2026, design/rappels-perso,
// migration 69) : chaque personne qui reçoit les rappels d'une tâche,
// d'une carte ou d'un rendez-vous peut les remplacer pour elle seule.
//
// Seul module qui lit et écrit la table own_reminders. Une ligne par
// personne qui a fait un choix ; aucune ligne : « Comme tout le monde »
// (les rappels communs de la tâche, de la carte ou du rendez-vous) ;
// reminders = '' : « Aucun rappel pour moi » ; sinon ses règles (une ou
// deux, public/js/reminders.js).
//
// Règles de confidentialité : le choix d'une personne n'est lu que pour
// elle (synchronisation de son compte, ses rappels à remettre, ses
// assistants IA, son export) ; jamais envoyé à une autre personne, à
// l'Admin ni sur le lien public. Qui peut faire un choix (recevoir ces
// rappels) est vérifié par le module de la chose (server/lists.js,
// server/projects.js, server/appointments.js), puis par setOwn ici.
//
// Effacé avec la chose (déclencheurs de la migration 69) et avec le
// compte ; purgeLost efface chaque nuit le choix d'une personne qui ne
// reçoit plus ces rappels (plus membre, plus attribuée…), d'après le
// module de la chose.

import { readReminders, remindersText } from '../public/js/reminders.js';

export const OWN_TYPES = ['item', 'card', 'appointment'];

export function createOwnReminders(ctx) {
  const { db } = ctx;
  const nowIso = () => new Date(ctx.now()).toISOString();
  const q = {
    one: db.prepare('SELECT reminders, set_at FROM own_reminders WHERE target_type = ? AND target_id = ? AND user_id = ?'),
    ofTarget: db.prepare('SELECT user_id, reminders, set_at FROM own_reminders WHERE target_type = ? AND target_id = ?'),
    mine: db.prepare('SELECT target_type, target_id, reminders FROM own_reminders WHERE user_id = ? ORDER BY target_type, target_id'),
    targets: db.prepare('SELECT DISTINCT target_id FROM own_reminders WHERE target_type = ?').pluck(),
    all: db.prepare('SELECT target_type, target_id, user_id FROM own_reminders'),
    upsert: db.prepare(`INSERT INTO own_reminders (target_type, target_id, user_id, reminders, set_at)
      VALUES (:type, :id, :userId, :reminders, :now)
      ON CONFLICT (target_type, target_id, user_id) DO UPDATE SET reminders = excluded.reminders, set_at = excluded.set_at`),
    drop: db.prepare('DELETE FROM own_reminders WHERE target_type = ? AND target_id = ? AND user_id = ?'),
  };

  // Une ligne lue -> { rules, setAt } ([] : « Aucun rappel pour moi »)
  const read = (row) => (row ? { rules: row.reminders ? readReminders(row.reminders) : [], setAt: row.set_at } : null);

  // Le choix de cette personne pour cette chose, ou null (« Comme tout le monde »)
  const ownOf = (type, id, userId) => read(q.one.get(type, id, userId));

  // Les choix de toutes les personnes pour cette chose (remise des
  // rappels) : Map userId -> { rules, setAt }
  function ofTarget(type, id) {
    return new Map(q.ofTarget.all(type, id).map((row) => [row.user_id, read(row)]));
  }

  // Identifiants des choses de ce type où quelqu'un a fait un choix
  const targetsOf = (type) => new Set(q.targets.all(type));

  // Enregistre le choix (rules : null pour « Comme tout le monde », []
  // pour « Aucun rappel pour moi », sinon des règles déjà vérifiées).
  // Renvoie le choix tel qu'enregistré (null ou une liste).
  function setOwn(type, id, userId, rules) {
    if (!OWN_TYPES.includes(type)) throw new Error(`type inconnu : ${type}`);
    if (rules === null) {
      q.drop.run(type, id, userId);
      return null;
    }
    q.upsert.run({ type, id, userId, reminders: remindersText(rules) ?? '', now: nowIso() });
    return [...rules];
  }

  // Synchronisation de MON compte : mes seuls choix, en entier à chaque
  // fois ({ item: { id: règles }, card: {…}, appointment: {…} }). La copie
  // du téléphone ignore une chose qu'elle n'a pas.
  function forUser(userId) {
    const out = { item: {}, card: {}, appointment: {} };
    for (const row of q.mine.all(userId)) out[row.target_type][row.target_id] = row.reminders ? readReminders(row.reminders) : [];
    return out;
  }

  // Ménage : efface les choix des personnes qui ne reçoivent plus ces
  // rappels. receives(type, id, userId) : la règle du module de la chose.
  function purgeLost(receives) {
    let removed = 0;
    for (const row of q.all.all()) {
      if (receives(row.target_type, row.target_id, row.user_id)) continue;
      removed += q.drop.run(row.target_type, row.target_id, row.user_id).changes;
    }
    return removed;
  }

  return { ownOf, ofTarget, targetsOf, setOwn, forUser, purgeLost };
}
