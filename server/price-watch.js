// Suivi du prix d'un souhait (design/suivi-prix, décisions du propriétaire
// du 15 décembre 2026 ; migration 70). SEUL module qui lit et écrit les
// tables price_watch, price_history, price_sites, price_alerts et
// price_settings (migration 71 : nom de navigateur choisi par l'Admin).
//
// - Option de chaque liste d'envies, choisie par son propriétaire
//   (« Suivre les prix », désactivée au départ, et « Vérifier le prix
//   toutes les … », de 6 heures à 30 jours) : c'est le seul accord, il n'y
//   a pas d'interrupteur de l'Admin (le site de la boutique voit l'adresse
//   du serveur Listo, jamais qui consulte la liste).
// - Le serveur lit la page du lien (server/price-fetch.js) et y cherche le
//   prix (server/price-read.js) : au premier relevé d'un lien, à chaque
//   lien ajouté ou changé (dans la minute), puis à la fréquence choisie,
//   étalée (±10 %) ; quatre vérifications par minute au plus, une par site
//   toutes les 30 secondes, 60 par heure pour les listes d'un même
//   propriétaire. « Vérifier » (qui peut modifier le souhait) : tout de
//   suite, 20 par heure et par compte.
// - Historique : une ligne seulement quand le prix change (100 au plus par
//   souhait), remis à zéro quand le lien change (un autre produit).
// - Premier prix trouvé : la question « Utiliser ce prix » (follow NULL) ;
//   accepté, le prix indicatif suit chaque changement de prix relevé
//   (décision du propriétaire) ; « Non merci » : le prix reste à la main,
//   le suivi continue d'être affiché.
// - Baisse : une notification par baisse, à chaque membre qui la veut
//   (server/notify.js, priceDrop ; catégorie « Baisses de prix ») ; jamais
//   pour une hausse. « Me prévenir d'une baisse » : réglage de la liste
//   (menu ⋮) et de chaque souhait, propres à chaque personne, jamais
//   envoyés à une autre.
// - Tous les membres voient le prix suivi et son historique, le
//   bénéficiaire compris (un prix n'est pas une réservation). Jamais sur le
//   lien public. Liste archivée, supprimée, souhait reçu ou supprimé : plus
//   rien n'est lu.

import { fetchPage, validUserAgent, DEFAULT_USER_AGENT } from './price-fetch.js';
import { readPrice } from './price-read.js';
import { createSaveCounter } from './notes.js';
import { OpError, ITEM_NOT_FOUND, READ_ONLY, LIST_NOT_FOUND, canEdit, requireUuid } from './list-fields.js';
import { reportTaskError } from './safe-task.js';
import { consoleLocale } from './config.js';
import { translate } from '../public/js/i18n.js';
// Fréquence de vérification (heures) : mêmes bornes que l'écran
// (public/js/price-watch.js)
import { PRICE_EVERY_MIN, PRICE_EVERY_MAX, PRICE_EVERY_DEFAULT } from '../public/js/price-watch.js';

export { PRICE_EVERY_MIN, PRICE_EVERY_MAX, PRICE_EVERY_DEFAULT };
export const PRICE_HISTORY_MAX = 100;
export const PRICE_TICK_MS = 60 * 1000;
export const PRICE_PER_TICK = 4;
export const PRICE_HOST_GAP_MS = 30 * 1000;
export const PRICE_OWNER_PER_HOUR = 60;
export const PRICE_CHECKS_PER_HOUR = 20; // « Vérifier », par compte
const HOUR = 60 * 60 * 1000;
const STATUSES = ['ok', 'blocked', 'missing', 'currency', 'failed'];
const PROTECTION_KINDS = ['datadome', 'cloudflare'];

// Fréquence demandée (heures) : un entier de 6 à 720, sinon null
export function priceEveryOf(value) {
  return Number.isInteger(value) && value >= PRICE_EVERY_MIN && value <= PRICE_EVERY_MAX ? value : null;
}

// Site d'un lien, sans « www. » (« exemple-jouets.fr »), ou ''
export function hostOf(link) {
  try {
    return new URL(link).hostname.replace(/^www\./i, '').slice(0, 253);
  } catch {
    return '';
  }
}

export function createPriceWatch(ctx, { request = fetchPage, random = Math.random, log = (line) => console.warn(line) } = {}) {
  const { db } = ctx;
  const nowIso = () => new Date(ctx.now()).toISOString();
  const manualChecks = createSaveCounter({ limit: PRICE_CHECKS_PER_HOUR, now: ctx.now });

  const q = {
    // Nom de navigateur choisi par l'Admin (Administration › Suivi des prix)
    browser: db.prepare('SELECT user_agent FROM price_settings WHERE id = 1'),
    saveBrowser: db.prepare(`INSERT INTO price_settings (id, user_agent, updated_at, updated_by) VALUES (1, @agent, @now, @userId)
      ON CONFLICT(id) DO UPDATE SET user_agent = excluded.user_agent, updated_at = excluded.updated_at, updated_by = excluded.updated_by`),
    // Souhaits à vérifier maintenant : liste d'envies qui suit les prix
    // (présente, pas archivée, propriétaire actif), souhait présent, pas
    // reçu, avec un lien ; jamais vérifié, lien changé, ou moment venu
    // (lien changé ou nouveau d'abord)
    due: db.prepare(`SELECT items.id, items.list_id, items.link, lists.owner_id, lists.price_every
      FROM items
      JOIN lists ON lists.id = items.list_id AND lists.type = 'wishes' AND lists.price_watch = 1
        AND lists.deleted_at IS NULL AND lists.archived_at IS NULL
      JOIN users ON users.id = lists.owner_id AND users.active = 1
      LEFT JOIN price_watch ON price_watch.item_id = items.id
      WHERE items.deleted_at IS NULL AND items.checked = 0 AND items.link IS NOT NULL AND items.link <> ''
        AND (price_watch.item_id IS NULL OR price_watch.link <> items.link OR price_watch.next_at <= :now)
      ORDER BY CASE WHEN price_watch.item_id IS NULL OR price_watch.link <> items.link THEN 0 ELSE 1 END, price_watch.next_at
      LIMIT 40`),
    // Un souhait tel que ce compte le voit (droit lu dans list_members)
    item: db.prepare(`SELECT items.id, items.list_id, items.link, items.checked, items.deleted_at,
        lists.owner_id, lists.type, lists.price_watch, lists.price_every, lists.archived_at, lists.deleted_at AS list_deleted_at,
        (SELECT access FROM list_members WHERE list_members.list_id = lists.id AND list_members.user_id = :userId) AS member_access
      FROM items JOIN lists ON lists.id = items.list_id WHERE items.id = :itemId`),
    list: db.prepare(`SELECT lists.id, lists.type, lists.deleted_at, lists.archived_at,
        (SELECT access FROM list_members WHERE list_members.list_id = lists.id AND list_members.user_id = :userId) AS member_access
      FROM lists WHERE lists.id = :listId`),
    state: db.prepare('SELECT * FROM price_watch WHERE item_id = ?'),
    save: db.prepare(`INSERT INTO price_watch (item_id, link, status, host, method, found_cents, follow, checked_at, next_at, fails, protection)
      VALUES (:itemId, :link, :status, :host, :method, :foundCents, :follow, :checkedAt, :nextAt, :fails, :protection)
      ON CONFLICT (item_id) DO UPDATE SET link = :link, status = :status, host = :host, method = :method, found_cents = :foundCents,
        follow = :follow, checked_at = :checkedAt, next_at = :nextAt, fails = :fails, protection = :protection`),
    setFollow: db.prepare('UPDATE price_watch SET follow = ? WHERE item_id = ?'),
    setItemPrice: db.prepare('UPDATE items SET price_cents = ?, updated_at = ? WHERE id = ?'),
    lastPrice: db.prepare('SELECT cents FROM price_history WHERE item_id = ? ORDER BY id DESC LIMIT 1').pluck(),
    addHistory: db.prepare('INSERT INTO price_history (item_id, cents, at) VALUES (?, ?, ?)'),
    trimHistory: db.prepare(`DELETE FROM price_history WHERE item_id = :itemId
      AND id NOT IN (SELECT id FROM price_history WHERE item_id = :itemId ORDER BY id DESC LIMIT ${PRICE_HISTORY_MAX})`),
    clearHistory: db.prepare('DELETE FROM price_history WHERE item_id = ?'),
    history: db.prepare('SELECT cents, at FROM price_history WHERE item_id = ? ORDER BY id'),
    site: db.prepare('SELECT method FROM price_sites WHERE host = ?').pluck(),
    saveSite: db.prepare(`INSERT INTO price_sites (host, method, updated_at) VALUES (?, ?, ?)
      ON CONFLICT (host) DO UPDATE SET method = excluded.method, updated_at = excluded.updated_at`),
    // Ce que voit un compte : les souhaits suivis de ses listes (présentes,
    // pas archivées, qui suivent les prix), avec le lien du dernier relevé
    // (un lien changé pas encore relu : rien)
    mine: db.prepare(`SELECT price_watch.*, items.list_id FROM price_watch
      JOIN items ON items.id = price_watch.item_id AND items.deleted_at IS NULL AND items.link = price_watch.link
      JOIN lists ON lists.id = items.list_id AND lists.deleted_at IS NULL AND lists.archived_at IS NULL AND lists.price_watch = 1 AND lists.type = 'wishes'
      JOIN list_members ON list_members.list_id = lists.id AND list_members.user_id = ?`),
    mineHistory: db.prepare(`SELECT price_history.item_id, price_history.cents, price_history.at FROM price_history
      JOIN price_watch ON price_watch.item_id = price_history.item_id
      JOIN items ON items.id = price_history.item_id AND items.deleted_at IS NULL AND items.link = price_watch.link
      JOIN lists ON lists.id = items.list_id AND lists.deleted_at IS NULL AND lists.archived_at IS NULL AND lists.price_watch = 1 AND lists.type = 'wishes'
      JOIN list_members ON list_members.list_id = lists.id AND list_members.user_id = ?
      ORDER BY price_history.item_id, price_history.id`),
    // Les souhaits suivis d'une liste (assistants IA : read_list)
    ofList: db.prepare(`SELECT price_watch.* FROM price_watch
      JOIN items ON items.id = price_watch.item_id AND items.deleted_at IS NULL AND items.link = price_watch.link AND items.list_id = ?`),
    // Réglages « Me prévenir d'une baisse » d'une personne
    alerts: db.prepare('SELECT target_type, target_id, alert FROM price_alerts WHERE user_id = ?'),
    alert: db.prepare('SELECT alert FROM price_alerts WHERE user_id = ? AND target_type = ? AND target_id = ?').pluck(),
    setAlert: db.prepare(`INSERT INTO price_alerts (user_id, target_type, target_id, alert) VALUES (?, ?, ?, ?)
      ON CONFLICT (user_id, target_type, target_id) DO UPDATE SET alert = excluded.alert`),
    dropAlert: db.prepare('DELETE FROM price_alerts WHERE user_id = ? AND target_type = ? AND target_id = ?'),
    // Ménage : les réglages d'une personne qui ne voit plus la liste
    purgeLost: db.prepare(`DELETE FROM price_alerts WHERE
      (target_type = 'list' AND NOT EXISTS (SELECT 1 FROM list_members WHERE list_members.list_id = price_alerts.target_id AND list_members.user_id = price_alerts.user_id))
      OR (target_type = 'item' AND NOT EXISTS (SELECT 1 FROM items JOIN list_members ON list_members.list_id = items.list_id
        WHERE items.id = price_alerts.target_id AND list_members.user_id = price_alerts.user_id))`),
  };

  // --- Une vérification ---
  // Moment de la vérification suivante : la fréquence de la liste, à
  // ±10 % (les vérifications ne tombent pas toutes en même temps)
  const nextAt = (every) => new Date(ctx.now() + (every ?? PRICE_EVERY_DEFAULT) * HOUR * (0.9 + 0.2 * random())).toISOString();

  // Écrit le résultat d'une lecture. row : { id, list_id, link, price_every } ;
  // found : { cents, method } ou { error }.
  const apply = db.transaction((row, found) => {
    const now = nowIso();
    // Site montré : celui de la page lue (amazon.fr pour un lien court
    // amzn.eu), sinon celui du lien
    const host = found.host || hostOf(row.link) || '?';
    const before = q.state.get(row.id);
    const sameLink = Boolean(before && before.link === row.link);
    // Un autre lien : un autre produit, l'historique repart de zéro
    if (before && !sameLink) q.clearHistory.run(row.id);
    const follow = sameLink ? before.follow : null;
    if (!found.cents) {
      const fails = (sameLink ? before.fails : 0) + 1;
      // Protection anti-robots (DataDome…) : le site refuse toute lecture
      // automatique, la fiche le dit ; jamais de nouvel essai rapproché
      const protection = found.error === 'blocked' && PROTECTION_KINDS.includes(found.protection) ? found.protection : null;
      // Premier refus d'un site : un nouvel essai une heure plus tard (un
      // refus est souvent passager), puis la fréquence de la liste
      const retry = found.error === 'blocked' && !protection && fails === 1 && (row.price_every ?? PRICE_EVERY_DEFAULT) > 1
        ? new Date(ctx.now() + HOUR * (0.9 + 0.2 * random())).toISOString() : nextAt(row.price_every);
      q.save.run({
        itemId: row.id, link: row.link, status: STATUSES.includes(found.error) ? found.error : 'failed', host,
        method: sameLink ? before.method : null, foundCents: sameLink ? before.found_cents : null, follow,
        checkedAt: now, nextAt: retry, fails, protection,
      });
      return { drop: null };
    }
    const last = q.lastPrice.get(row.id) ?? null;
    const changed = last !== found.cents;
    if (changed) {
      q.addHistory.run(row.id, found.cents, now);
      q.trimHistory.run({ itemId: row.id });
    }
    q.save.run({
      itemId: row.id, link: row.link, status: 'ok', host, method: found.method, foundCents: found.cents, follow,
      checkedAt: now, nextAt: nextAt(row.price_every), fails: 0, protection: null,
    });
    q.saveSite.run(host, found.method, now);
    // Prix indicatif : suit chaque changement, une fois le premier prix accepté
    if (changed && follow === 1) q.setItemPrice.run(found.cents, now, row.id);
    return { drop: last !== null && found.cents < last ? { before: last, cents: found.cents } : null };
  });

  // Refus d'un site : une ligne discrète dans les journaux du conteneur
  // (docker logs), au plus une par site et par jour ; le site et le code
  // seulement, jamais l'adresse du produit (15 décembre 2026)
  const refusals = new Map(); // site -> dernière ligne écrite
  function noteRefusal(host, status, server) {
    const time = ctx.now();
    if (time - (refusals.get(host) ?? -Infinity) < 24 * HOUR) return;
    refusals.set(host, time);
    // Code du refus, et le nom du service qui a répondu (« AkamaiGHost »…)
    const code = `${status || 'captcha'}${server ? `, ${server}` : ''}`;
    log(translate(consoleLocale(ctx.config), 'demarrage.prixRefuse', { host: host || '?', status: code }));
  }

  // --- Nom de navigateur envoyé aux boutiques ---
  // Celui choisi par l'Admin, ou '' (le nom par défaut de Listo, un Chrome
  // ordinaire). Une valeur abîmée en base vaut ''.
  function browser() {
    const agent = q.browser.get()?.user_agent ?? '';
    return validUserAgent(agent) ? agent : '';
  }
  // Enregistre le choix de l'Admin : '' (par défaut) ou un nom accepté par
  // validUserAgent (espaces du début et de la fin retirés). Renvoie false
  // pour une valeur refusée (rien n'est écrit).
  function setBrowser(value, userId) {
    if (typeof value !== 'string') return false;
    const agent = value.trim();
    if (agent && !validUserAgent(agent)) return false;
    q.saveBrowser.run({ agent, now: nowIso(), userId });
    return true;
  }
  const browserView = () => ({ userAgent: browser(), defaultUserAgent: DEFAULT_USER_AGENT });

  const running = new Map(); // souhait -> vérification en cours (une seule à la fois)
  async function check(row) {
    if (running.has(row.id)) return running.get(row.id);
    const work = (async () => {
      // Nom de navigateur relu à chaque lecture : un changement de l'Admin
      // vaut tout de suite, pour tous les sites
      const page = await request(row.link, { lang: ctx.config.lang, agent: browser() || undefined });
      // Site de la page lue (après les redirections), sinon celui du lien
      const host = hostOf(page?.url ?? row.link);
      let found;
      if (!page?.ok) found = { error: page?.reason === 'blocked' ? 'blocked' : 'failed', protection: page?.protection ?? null };
      else found = readPrice(page.html, { host, currency: ctx.config.currency ?? 'EUR', preferred: host ? q.site.get(host) : null });
      found.host = host;
      if (found.error === 'blocked') noteRefusal(host, page?.ok ? 0 : page?.status ?? 0, page?.ok ? '' : page?.server ?? '');
      // Le souhait a pu changer pendant la lecture (lien modifié, supprimé,
      // reçu, liste qui ne suit plus) : rien n'est écrit, il sera relu
      const now = q.item.get({ itemId: row.id, userId: 0 });
      if (!now || now.deleted_at || now.list_deleted_at || now.archived_at || now.price_watch !== 1 || now.link !== row.link) return;
      const { drop } = apply({ ...row, price_every: now.price_every }, found);
      ctx.events?.notifyList(row.list_id);
      if (drop) ctx.notify?.priceDrop?.({ listId: row.list_id, itemId: row.id, ...drop });
    })().finally(() => running.delete(row.id));
    running.set(row.id, work);
    return work;
  }

  // --- Les vérifications régulières ---
  const hostAt = new Map();    // site -> dernière lecture
  const ownerAt = new Map();   // propriétaire -> lectures de la dernière heure
  let busy = false;
  async function tick() {
    if (busy) return;
    busy = true;
    try {
      let done = 0;
      for (const row of q.due.all({ now: nowIso() })) {
        if (done >= PRICE_PER_TICK) break;
        if (running.has(row.id)) continue;
        const host = hostOf(row.link);
        const time = ctx.now();
        if (host && time - (hostAt.get(host) ?? 0) < PRICE_HOST_GAP_MS) continue;
        const recent = (ownerAt.get(row.owner_id) ?? []).filter((at) => at > time - HOUR);
        if (recent.length >= PRICE_OWNER_PER_HOUR) continue;
        if (ctx.features?.listsRefusal(row.owner_id)) continue;
        ownerAt.set(row.owner_id, [...recent, time]);
        if (host) hostAt.set(host, time);
        done += 1;
        await check(row);
      }
    } finally {
      busy = false;
    }
  }

  // --- Ce que voit chaque compte ---
  // Un relevé tel qu'on le montre : champ par champ, jamais la page
  const describe = (state, history) => ({
    status: state.status,
    host: state.host,
    method: state.method ?? null, // d'où vient le prix (jamais un bout de la page)
    checkedAt: state.checked_at,
    // Refusé par une protection anti-robots : le prix est à taper à la main
    protected: state.status === 'blocked' && state.protection !== null,
    foundCents: state.found_cents ?? null,
    follow: state.follow === null ? null : state.follow === 1,
    history: history.map((h) => [h.cents, h.at]),
  });

  // Synchronisation : { items: { <souhait> : relevé }, alerts: { lists: {
  // <liste> : false }, items: { <souhait> : vrai | faux } } } (mes réglages
  // seulement), en entier à chaque fois
  function forUser(user) {
    const history = new Map();
    for (const row of q.mineHistory.all(user.id)) {
      if (!history.has(row.item_id)) history.set(row.item_id, []);
      history.get(row.item_id).push(row);
    }
    const items = {};
    for (const state of q.mine.all(user.id)) items[state.item_id] = describe(state, history.get(state.item_id) ?? []);
    const alerts = { lists: {}, items: {} };
    for (const row of q.alerts.all(user.id)) {
      if (row.target_type === 'list' && q.list.get({ listId: row.target_id, userId: user.id })?.member_access) alerts.lists[row.target_id] = row.alert === 1;
      if (row.target_type === 'item' && q.item.get({ itemId: row.target_id, userId: user.id })?.member_access) alerts.items[row.target_id] = row.alert === 1;
    }
    return { items, alerts };
  }

  // Les souhaits suivis d'une liste (l'appelant a vérifié les droits)
  function forList(listId) {
    const out = new Map();
    for (const state of q.ofList.all(listId)) out.set(state.item_id, describe(state, q.history.all(state.item_id)));
    return out;
  }

  // Cette personne veut-elle être prévenue d'une baisse de ce souhait ?
  // Réglage du souhait, sinon celui de la liste, sinon oui
  function wantsAlert(userId, listId, itemId) {
    const own = q.alert.get(userId, 'item', itemId);
    if (own !== undefined) return own === 1;
    return q.alert.get(userId, 'list', listId) !== 0;
  }

  // Le souhait, pour ce compte : membre (sinon 404, comme un souhait
  // inconnu) ; edit : il faut pouvoir le modifier (sinon 403)
  function itemFor(user, itemId, { edit = false } = {}) {
    const id = requireUuid(itemId);
    const row = q.item.get({ itemId: id, userId: user.id });
    if (!row || row.deleted_at || row.list_deleted_at || (!row.member_access && row.owner_id !== user.id) || row.type !== 'wishes') {
      throw new OpError(404, ITEM_NOT_FOUND);
    }
    if (edit && !canEdit(user, row)) throw new OpError(403, READ_ONLY);
    return row;
  }

  // « Vérifier » (route, en ligne) : tout de suite, pour qui peut modifier
  // le souhait ; la liste doit suivre les prix et le souhait avoir un lien
  // Contrôles de « Vérifier » (qui peut modifier le souhait, souhait suivi,
  // plafond du compte), faits tout de suite ; lance la lecture
  function launchCheck(user, itemId) {
    const row = itemFor(user, itemId, { edit: true });
    if (row.price_watch !== 1 || row.archived_at || !row.link) throw new OpError(409, 'ops.prixPasSuivi');
    if (!manualChecks.take(user.id)) throw new OpError(429, 'ops.prixTropDeVerifications');
    return { row, work: check({ id: row.id, list_id: row.list_id, link: row.link, price_every: row.price_every }) };
  }
  // Assistants IA (server/mcp-list-actions.js) : la lecture continue seule,
  // le résultat arrive dans read_list
  function startCheck(user, itemId) {
    const { row, work } = launchCheck(user, itemId);
    work.catch(() => {});
    return { listId: row.list_id };
  }
  async function checkNow(user, itemId) {
    const { row, work } = launchCheck(user, itemId);
    await work;
    const state = q.state.get(row.id);
    return { listId: row.list_id, price: state && state.link === row.link ? describe(state, q.history.all(row.id)) : null };
  }

  // --- Opérations (file d'attente : marchent aussi hors ligne) ---
  // « Utiliser ce prix » / « Non merci » : { itemId, follow } (qui peut
  // modifier le souhait). Accepté : le prix indicatif prend le prix trouvé.
  function follow(user, op) {
    if (typeof op.follow !== 'boolean') throw new OpError(400, 'ops.prixReponseInvalide');
    const row = itemFor(user, op.itemId, { edit: true });
    const state = q.state.get(row.id);
    if (row.price_watch !== 1 || !state || state.link !== row.link || !state.found_cents) throw new OpError(409, 'ops.prixPasTrouve');
    db.transaction(() => {
      q.setFollow.run(op.follow ? 1 : 0, row.id);
      if (op.follow) q.setItemPrice.run(state.found_cents, nowIso(), row.id);
    })();
    return { listId: row.list_id };
  }

  // « Me prévenir d'une baisse », pour soi seul : { targetType: 'list',
  // targetId, alert: vrai | faux } ou { targetType: 'item', targetId,
  // alert: vrai | faux | null (« Comme la liste ») } ; membre de la liste
  // (lecture seule comprise)
  function setAlert(user, op) {
    if (op.targetType === 'list') {
      if (typeof op.alert !== 'boolean') throw new OpError(400, 'ops.prixReglageInvalide');
      const listId = requireUuid(op.targetId);
      const list = q.list.get({ listId, userId: user.id });
      if (!list || list.deleted_at || !list.member_access || list.type !== 'wishes') throw new OpError(404, LIST_NOT_FOUND);
      if (op.alert) q.dropAlert.run(user.id, 'list', listId);
      else q.setAlert.run(user.id, 'list', listId, 0);
      return;
    }
    if (op.targetType !== 'item' || (op.alert !== null && typeof op.alert !== 'boolean')) throw new OpError(400, 'ops.prixReglageInvalide');
    const row = itemFor(user, op.targetId);
    if (op.alert === null) q.dropAlert.run(user.id, 'item', row.id);
    else q.setAlert.run(user.id, 'item', row.id, op.alert ? 1 : 0);
  }

  // --- Marche et arrêt ---
  const failed = (task) => reportTaskError(ctx.config, task);
  let timer = null;
  let first = null;
  function start() {
    if (timer) return;
    timer = setInterval(() => { tick().catch(failed('prices')); }, PRICE_TICK_MS);
    timer.unref?.();
    first = setTimeout(() => { tick().catch(failed('prices')); }, 20 * 1000);
    first.unref?.();
  }
  function stop() {
    clearInterval(timer);
    clearTimeout(first);
    timer = null;
  }

  return {
    tick, check, checkNow, startCheck, forUser, forList, wantsAlert, follow, setAlert, start, stop,
    browser, setBrowser, browserView,
    // Ménage de chaque heure (server/app.js)
    prune() {
      manualChecks.prune();
      const time = ctx.now();
      for (const [host, at] of hostAt) if (time - at >= PRICE_HOST_GAP_MS) hostAt.delete(host);
      for (const [owner, times] of ownerAt) if (!times.some((at) => at > time - HOUR)) ownerAt.delete(owner);
      return q.purgeLost.run().changes;
    },
  };
}
