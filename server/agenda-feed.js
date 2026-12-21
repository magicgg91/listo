// L'Agenda en abonnement (carte « Agenda en abonnement (adresse webcal
// secrète) », lancée le 21 décembre 2026) : une adresse secrète que le
// calendrier du téléphone ou de l'ordinateur relit tout seul, au lieu du
// fichier fait une seule fois (« Exporter l'agenda », routes/calendar.js).
//
// - DÉSACTIVÉ par défaut : l'Admin l'active dans Administration › Agenda
//   (table agenda_settings, décision du propriétaire : jamais de variable
//   d'environnement). L'état est gardé dans ctx.config.agendaFeeds (comme
//   config.oidc) et revu à chaque requête : désactivé, l'adresse du flux et
//   les routes du réglage répondent 404 ; les adresses déjà créées restent
//   et remarchent si l'Admin le réactive.
// - Une adresse par compte (table agenda_feeds, migration 76) : « Créer
//   l'adresse », « Nouvelle adresse » (l'ancienne cesse aussitôt de
//   marcher), « Retirer l'adresse ».
// - Le jeton (32 octets aléatoires, 43 caractères) n'est jamais écrit en
//   clair : son empreinte SHA-256 sert à le retrouver, et une copie chiffrée
//   (clé des liens publics, liée au compte) permet de réafficher l'adresse
//   à son propriétaire, comme les liens publics. Le journal ne le cite
//   jamais.
// - À chaque lecture, tout est revérifié : jeton connu, compte actif,
//   Agenda utilisé (agendaRefusal, case de l'Admin d'un invité comprise).
//   Sinon 404, toujours la même réponse.
// - Contenu : les mêmes règles que l'écran « Agenda » (public/js/deadlines.js),
//   appliquées à la synchronisation complète du compte (changesSince : mêmes
//   droits, listes archivées et réservations exclues) : les rendez-vous
//   (séries comprises, fois changées ou supprimées), les tâches avec
//   échéance pas cochées des listes de tâches avec l'option « Échéance »,
//   les cartes pas faites des projets montrés dans l'Agenda. Jamais une
//   personne du partage, jamais une alarme (Listo envoie déjà les rappels).
// - Lecture seule : rien ne revient du calendrier vers Listo.

import { hashToken } from './auth.js';
import { encryptSecret, decryptSecret } from './secrets.js';
import { newShareToken, TOKEN_PATTERN } from './shares.js';
import { appointmentsIcs } from './export.js';
import { userLocale } from './locale.js';
import { emptyState, loadSync } from '../public/js/store.js';
import { deadlineEntries, agendaAppointments } from '../public/js/deadlines.js';
import { translate } from '../public/js/i18n.js';

// Lectures d'une même adresse par heure (un calendrier relit toutes les
// quelques minutes au plus souvent) : au-delà, 429 jusqu'à l'heure suivante
export const FEED_READS_PER_HOUR = 120;
const HOUR_MS = 60 * 60 * 1000;

// Chemin de l'adresse : /agenda/<jeton>.ics
export const FEED_PREFIX = '/agenda/';
export const FEED_SUFFIX = '.ics';

export function createAgendaFeedService(ctx) {
  const { db } = ctx;
  const nowIso = () => new Date(ctx.now()).toISOString();
  const q = {
    mine: db.prepare('SELECT * FROM agenda_feeds WHERE user_id = ?'),
    put: db.prepare(`INSERT INTO agenda_feeds (user_id, token_hash, token_sealed, created_at, last_read_at, read_count)
      VALUES (@userId, @hash, @sealed, @now, NULL, 0)
      ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash, token_sealed = excluded.token_sealed,
        created_at = excluded.created_at, last_read_at = NULL, read_count = 0`),
    remove: db.prepare('DELETE FROM agenda_feeds WHERE user_id = ?'),
    // Adresse retrouvée par l'empreinte de son jeton, compte actif seulement
    byHash: db.prepare(`SELECT agenda_feeds.user_id, users.* FROM agenda_feeds
      JOIN users ON users.id = agenda_feeds.user_id AND users.active = 1
      WHERE agenda_feeds.token_hash = ?`),
    read: db.prepare('UPDATE agenda_feeds SET last_read_at = ?, read_count = read_count + 1 WHERE user_id = ?'),
    locale: db.prepare('SELECT locale FROM users WHERE id = ?').pluck(),
    enabled: db.prepare('SELECT feeds_enabled FROM agenda_settings WHERE id = 1').pluck(),
    setEnabled: db.prepare(`INSERT INTO agenda_settings (id, feeds_enabled, updated_at, updated_by) VALUES (1, @on, @now, @userId)
      ON CONFLICT (id) DO UPDATE SET feeds_enabled = excluded.feeds_enabled, updated_at = excluded.updated_at, updated_by = excluded.updated_by`),
  };
  // L'interrupteur de l'Admin, lu une fois au démarrage
  ctx.config.agendaFeeds = q.enabled.get() === 1;
  const sealContext = (userId) => `agenda-feed:${userId}`;
  // Adresse construite à partir de LISTO_PUBLIC_URL (jamais de l'en-tête
  // Host envoyé par le navigateur)
  const urlOf = (token) => new URL(`${FEED_PREFIX}${token}${FEED_SUFFIX}`, ctx.config.publicUrl).href;
  const origin = () => new URL(ctx.config.publicUrl).origin;

  // Ce que le réglage montre : l'adresse (null si elle ne se déchiffre plus,
  // clé de secrets/ changée : il faut en faire une nouvelle), les dates et
  // le nombre de lectures ; null : pas d'adresse
  function describe(row) {
    if (!row) return null;
    let url;
    try {
      url = urlOf(decryptSecret(ctx.keys.share, row.token_sealed, sealContext(row.user_id)));
    } catch {
      url = null;
    }
    return { url, createdAt: row.created_at, lastReadAt: row.last_read_at ?? null, reads: row.read_count };
  }

  const reads = new Map(); // empreinte -> moments des lectures (une heure)

  return {
    // Administration › Agenda : activé ? (true / false)
    enabled: () => ctx.config.agendaFeeds === true,
    setEnabled(on, userId) {
      q.setEnabled.run({ on: on ? 1 : 0, now: nowIso(), userId });
      ctx.config.agendaFeeds = on === true;
    },

    get: (user) => describe(q.mine.get(user.id)),

    // Crée l'adresse, ou la remplace (l'ancienne cesse aussitôt de marcher)
    create(user) {
      const token = newShareToken();
      const before = q.mine.get(user.id);
      if (before) reads.delete(before.token_hash);
      q.put.run({ userId: user.id, hash: hashToken(token), sealed: encryptSecret(ctx.keys.share, token, sealContext(user.id)), now: nowIso() });
      return { feed: describe(q.mine.get(user.id)), replaced: Boolean(before) };
    },

    remove(user) {
      const before = q.mine.get(user.id);
      if (before) reads.delete(before.token_hash);
      return q.remove.run(user.id).changes > 0;
    },

    // Compte d'une adresse valable (jeton bien formé et connu, compte actif,
    // Agenda utilisé), ou null ; 'busy' : trop de lectures cette heure-ci
    reader(token) {
      if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
      const hash = hashToken(token);
      const user = q.byHash.get(hash);
      if (!user || ctx.features.agendaRefusal(user.id)) return null;
      const now = ctx.now();
      const recent = (reads.get(hash) ?? []).filter((at) => at > now - HOUR_MS);
      if (recent.length >= FEED_READS_PER_HOUR) {
        reads.set(hash, recent);
        return 'busy';
      }
      reads.set(hash, [...recent, now]);
      q.read.run(nowIso(), user.id);
      return user;
    },

    // Le calendrier du compte, au format .ics
    icsFor(user) {
      const state = loadSync(emptyState(), ctx.lists.changesSince(user, null));
      // Listes non utilisées par ce compte : aucune tâche (comme l'export)
      if (state.features?.lists === false) state.items = new Map();
      const locale = userLocale({ locale: q.locale.get(user.id) }, ctx.config);
      const base = origin();
      const dues = deadlineEntries(state, { withAppointments: false }).map((entry) => (entry.item ? {
        uid: `tache-${entry.item.id}@listo`,
        date: entry.item.dueDate,
        time: entry.item.dueTime ?? null,
        title: entry.item.name,
        note: translate(locale, 'agenda.abonnement.flux.tache', { list: entry.list.name }),
        url: `${base}/#/listes/${entry.list.id}`,
      } : {
        uid: `carte-${entry.card.id}@listo`,
        date: entry.card.dueDate,
        time: entry.card.dueTime ?? null,
        title: entry.card.title,
        note: entry.column
          ? translate(locale, 'agenda.abonnement.flux.carte', { project: entry.project.name, column: entry.column.name })
          : translate(locale, 'agenda.abonnement.flux.carte.seule', { project: entry.project.name }),
        url: `${base}/#/projets/${entry.project.id}/cartes/${entry.card.id}`,
      }));
      return appointmentsIcs(agendaAppointments(state), new Date(ctx.now()), {
        feed: { name: translate(locale, 'agenda.abonnement.flux.nom') },
        dues,
        urlOf: (a) => `${base}/#/agenda/rendez-vous/${a.id}`,
      });
    },
  };
}
