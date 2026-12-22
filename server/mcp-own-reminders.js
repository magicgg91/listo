// Outil MCP « set_my_reminders » (rappels propres à chacun, 14 décembre
// 2026, design/rappels-perso) : un assistant IA lit (read_list, read_card,
// read_project, read_event : my_reminders) et règle les rappels de la
// personne connectée, jamais ceux d'une autre.
//
// Une tâche (list_id et item_id), une carte (card_id) ou un rendez-vous
// (event_id), un seul des trois. reminders : null (« Comme tout le monde » :
// les rappels communs), [] (« Aucun rappel pour moi ») ou un ou deux
// rappels (mêmes mots et objets que partout, public/js/reminders.js).
//
// Contrôles dans l'ordre de chaque fonction, comme ses autres outils :
// - tâche : listes utilisées (listsRefusal), portée (écriture), liste de la
//   connexion dont le compte est membre (« Liste introuvable. »), tâche de
//   cette liste ;
// - carte : projets utilisés, « Certaines listes », portée ;
// - rendez-vous : Agenda utilisé (agendaRefusal), « Certaines listes »,
//   portée ;
// puis LA règle de la chose (qui reçoit ses rappels, datée…) :
// ownItemTarget (server/lists.js), ownReminderTarget (server/projects.js,
// server/appointments.js) ; enfin l'opération « reminders.own » par
// applyOps (source « mcp »), comme l'application. Rien d'écrit sur un
// refus. Ni nouveauté, ni notification, ni journal pour les autres.
// 100 changements par heure et par connexion.

import crypto from 'node:crypto';
import { ASSISTANT_REMINDERS_SCHEMA, rulesFromAssistant, remindersForAssistant } from '../public/js/reminders.js';
import { AGENDA_NOT_ALLOWED as FEATURE_AGENDA_NOT_ALLOWED, LISTS_OFF as FEATURE_LISTS_OFF } from './features.js';

export const OWN_REMINDERS_PER_HOUR = 100;
const HOUR = 60 * 60 * 1000;
const NOTHING_WRITTEN = 'Rien n\'a été écrit.';

export const OWN_REMINDER_TOOLS = [
  {
    name: 'set_my_reminders',
    title: 'Régler mes rappels',
    description: `Règle les rappels de la personne connectée, pour elle seule, sur une tâche (list_id et item_id), une carte (card_id) ou un rendez-vous (event_id) : un seul des trois. Les rappels communs (reminders, choisis par qui peut modifier) ne changent pas ; les autres personnes ne voient jamais ce choix. reminders : null pour revenir à « Comme tout le monde » (les rappels communs), [] pour « Aucun rappel pour moi », ou un ou deux rappels rien que pour elle (mêmes mots et objets que reminders ailleurs). read_list, read_card, read_project et read_event donnent my_reminders quand la personne a choisi les siens, et next_reminder, le prochain qu'elle recevra. Seulement sur une chose datée dont la personne reçoit les rappels (pour une tâche ou une carte attribuée : les personnes attribuées), « Lecture seule » comprise. ${OWN_REMINDERS_PER_HOUR} changements par heure au plus. Exige une connexion « Lecture et écriture ».`,
    inputSchema: {
      type: 'object',
      properties: {
        list_id: { type: 'string', description: 'Tâche : identifiant de sa liste (donné par list_lists), avec item_id.' },
        item_id: { type: 'string', description: 'Tâche : son identifiant (donné par read_list).' },
        card_id: { type: 'string', description: 'Carte d\'un projet (donnée par read_project).' },
        event_id: { type: 'string', description: 'Rendez-vous de l\'Agenda (donné par list_events) ; règles de la série, pour chaque fois.' },
        reminders: { anyOf: [{ type: 'null' }, { type: 'array', maxItems: 2, items: ASSISTANT_REMINDERS_SCHEMA }], description: 'null : comme tout le monde ; [] : aucun rappel pour moi ; sinon un ou deux rappels.' },
      },
      required: ['reminders'],
      additionalProperties: false,
    },
    annotations: { title: 'Régler mes rappels', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];
export const OWN_REMINDER_TOOL_NAMES = OWN_REMINDER_TOOLS.map((tool) => tool.name);

// texts : les refus des autres modules (mêmes mots partout)
export function createMcpOwnReminderTools(ctx, { ParamsError, READ_ONLY_GRANT, texts }) {
  const changes = new Map(); // connexion -> heures des changements
  const recent = (grantId) => (changes.get(grantId) ?? []).filter((at) => ctx.now() - at < HOUR);

  const textArg = (value, key) => {
    if (typeof value !== 'string' || !value) throw new ParamsError(`${key} : texte attendu.`);
    return value;
  };

  // La carte est-elle dans un de ces projets ? (inconnue ou pas vue : non)
  function cardInProjects(user, cardId, projectIds) {
    try {
      return projectIds.includes(ctx.projects.cardFor(user, cardId).project.id);
    } catch {
      return false;
    }
  }

  // La chose visée et ses contrôles d'accès. Renvoie { type, id, error? }
  function targetOf({ user, grant }, args) {
    const asked = ['item_id', 'card_id', 'event_id'].filter((key) => args[key] !== undefined);
    if (asked.length !== 1) throw new ParamsError('Un seul de item_id (avec list_id), card_id ou event_id.');
    const write = grant.scope.includes('lists:write');
    if (args.item_id !== undefined) {
      const listId = textArg(args.list_id, 'list_id').toLowerCase();
      const itemId = textArg(args.item_id, 'item_id').toLowerCase();
      const refusal = ctx.features.listsRefusal(user.id);
      if (refusal) return { error: refusal === FEATURE_LISTS_OFF ? texts.LISTS_OFF : texts.LISTS_NOT_ALLOWED };
      if (!write) return { error: READ_ONLY_GRANT };
      const inGrant = grant.allLists || grant.listIds.includes(listId);
      const read = inGrant ? ctx.lists.readList(user, listId) : null;
      if (!read) return { error: texts.LIST_NOT_FOUND };
      if (!read.groups.some((group) => group.items.some((item) => item.id === itemId))) return { error: texts.ITEM_NOT_FOUND };
      return { type: 'item', id: itemId };
    }
    if (args.list_id !== undefined) throw new ParamsError('list_id va seulement avec item_id.');
    if (args.card_id !== undefined) {
      const cardId = textArg(args.card_id, 'card_id').toLowerCase();
      if (!ctx.features.allowedFor(user.id).projects) return { error: texts.PROJECTS_NOT_ALLOWED };
      if (!ctx.features.featuresFor(user.id).projects) return { error: texts.PROJECTS_OFF };
      if (!grant.allLists && !grant.projectIds) return { error: texts.PROJECTS_NEED_ALL_LISTS };
      // Clé d'API limitée à certains projets : une carte d'un autre projet
      // est « introuvable » (le contrôle des droits suit, ruleTarget)
      if (!grant.allLists && !cardInProjects(user, cardId, grant.projectIds)) return { error: texts.CARD_NOT_FOUND };
      if (!write) return { error: READ_ONLY_GRANT };
      return { type: 'card', id: cardId };
    }
    const eventId = textArg(args.event_id, 'event_id').toLowerCase();
    const refusal = ctx.features.agendaRefusal(user.id);
    if (refusal) return { error: refusal === FEATURE_AGENDA_NOT_ALLOWED ? texts.AGENDA_NOT_ALLOWED : texts.AGENDA_OFF };
    if (!grant.allLists) return { error: texts.AGENDA_NEED_ALL_LISTS };
    if (!write) return { error: READ_ONLY_GRANT };
    return { type: 'appointment', id: eventId };
  }

  // LA règle de la chose : { hasTime, time } ou le refus (en français)
  function ruleTarget(user, type, id) {
    try {
      if (type === 'item') return ctx.lists.ownItemTarget(user, id);
      if (type === 'card') return ctx.projects.ownReminderTarget(user, id);
      return ctx.appointments.ownReminderTarget(user, id);
    } catch (error) {
      if (error?.status) return { error: error.message };
      throw error;
    }
  }

  function setMyReminders(access, args) {
    if (args.reminders !== null && !Array.isArray(args.reminders)) throw new ParamsError('reminders : null, [] ou une liste de rappels.');
    const target = targetOf(access, args);
    if (target.error) return { error: target.error };
    const { user, grant } = access;
    const rule = ruleTarget(user, target.type, target.id);
    if (rule.error) return { error: `${rule.error} ${NOTHING_WRITTEN}` };
    let rules = null;
    if (args.reminders !== null) {
      const checked = args.reminders.length ? rulesFromAssistant(args.reminders, { hasTime: rule.hasTime, time: rule.time }) : { rules: [] };
      if (checked.error) return { error: `${checked.error} ${NOTHING_WRITTEN}` };
      rules = checked.rules;
    }
    const times = recent(grant.id);
    if (times.length >= OWN_REMINDERS_PER_HOUR) return { error: `Plafond atteint : ${OWN_REMINDERS_PER_HOUR} changements de rappels par heure et par connexion. Réessayez plus tard. ${NOTHING_WRITTEN}` };
    const [outcome] = ctx.lists.applyOps(user, [{ id: crypto.randomUUID(), type: 'reminders.own', targetType: target.type, targetId: target.id, reminders: rules }], { source: 'mcp' });
    if (outcome.status !== 200) return { error: `${outcome.error} ${NOTHING_WRITTEN}` };
    changes.set(grant.id, [...times, ctx.now()]);
    const own = outcome.ownReminders ?? null;
    const key = { item: 'item_id', card: 'card_id', appointment: 'event_id' }[target.type];
    return {
      data: {
        [key]: target.id,
        status: 'updated',
        mode: own === null ? 'same_as_everyone' : own.length ? 'my_own' : 'none_for_me',
        my_reminders: own === null ? null : remindersForAssistant(own, { hasTime: rule.hasTime }),
      },
      count: 1,
      log: { updated: 1 },
    };
  }

  function prune() {
    for (const [grantId] of changes) {
      const kept = recent(grantId);
      if (kept.length) changes.set(grantId, kept);
      else changes.delete(grantId);
    }
  }

  return { handlers: { set_my_reminders: setMyReminders }, prune };
}
