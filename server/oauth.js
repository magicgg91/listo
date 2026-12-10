// Autorisation OAuth de Listo pour les assistants IA (étape A de
// docs/mcp-cadrage.md).
//
// Listo est son propre « serveur d'autorisation » : une personne connectée
// à Listo autorise un assistant IA (par exemple Claude : claude.ai, mobile,
// Desktop, Claude Code) à lire ses listes, et éventuellement à y ajouter,
// sans jamais lui donner son mot de passe. Étapes :
// 1. l'assistant ouvre /oauth/authorize dans le navigateur : la demande est
//    vérifiée puis gardée 10 minutes (oauth_requests) ;
// 2. la personne accepte sur l'écran « Autoriser un assistant IA », en
//    confirmant son mot de passe : une « connexion » est créée
//    (oauth_grants), avec un code à usage unique valable 60 s, renvoyé à
//    l'assistant ;
// 3. l'assistant échange ce code (et la preuve PKCE) contre un jeton d'accès
//    (1 heure) et un jeton de renouvellement (30 jours glissants, remplacé à
//    chaque usage).
//
// Codes et jetons : 256 bits aléatoires ; la base ne garde que leur
// empreinte SHA-256 ; ils ne sont jamais écrits dans le journal.
//
// Règles de sécurité principales :
// - PKCE S256 obligatoire ; code à usage unique : un code rejoué révoque la
//   connexion entière (et donc les jetons nés de ce code) ;
// - jeton de renouvellement réutilisé après usage : révocation de toute la
//   connexion (journalisée), sauf s'il est rejoué dans les 60 s : la même
//   réponse est alors renvoyée (copie gardée en mémoire seulement) ;
// - 5 connexions actives au plus par compte ; réautoriser la même
//   application remplace son ancienne connexion ;
// - changement de mot de passe, désactivation du compte : toutes ses
//   connexions sont révoquées (revokeAllForUser).

import crypto from 'node:crypto';
import { hashToken } from './auth.js';
import { allowedFromRow } from './features.js';
import { translate } from '../public/js/i18n.js';
import { oncePer } from './audit.js';
import {
  cimdUrl, checkCimdDocument, fetchClientMetadata, checkRegistration, redirectMatches, redirectHost,
  trustedRedirect, sitesOf, grantSiteAllowed,
} from './oauth-clients.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const ACCESS_TTL = HOUR;
export const REFRESH_TTL = 30 * DAY;
export const CODE_TTL = 60 * SECOND;
export const REQUEST_TTL = 10 * MINUTE;
// Demandes d'autorisation gardées au plus : au-delà, les plus anciennes sont
// oubliées (relecture de sécurité du 8 décembre 2026 : sans plafond, des
// demandes envoyées sans compte pouvaient remplir le disque)
export const MAX_REQUESTS = 300;
export const REUSE_GRACE = 60 * SECOND;
export const MAX_GRANTS = 5;
export const MAX_DCR_CLIENTS = 50;
export const DCR_PER_IP_HOUR = 5;
const CIMD_CACHE = HOUR;
// Échec de lecture d'un document CIMD : retenu 5 minutes (pas de nouvel
// appel ni de nouvelle ligne au journal pour la même application)
export const CIMD_FAILURE_MS = 5 * MINUTE;

// Portées, et les deux niveaux d'accord qu'une personne peut choisir :
// - « Lecture seule » (read) : lists:read ;
// - « Lecture et écriture » (write) : + lists:write (add_items, set_checked,
//   update_items).
// Un troisième niveau (lists:edit) a existé brièvement (migrations 21 et
// 22) : une application qui demande encore lists:edit est traitée comme
// si elle demandait lists:write (LEGACY_EDIT), sans erreur ; il n'est plus
// proposé ni enregistré.
export const SCOPE_READ = 'lists:read';
export const SCOPE_WRITE = 'lists:write';
export const LEGACY_EDIT = 'lists:edit';
export const SCOPES = [SCOPE_READ, SCOPE_WRITE];
export const GRANT_SCOPES = { read: SCOPE_READ, write: `${SCOPE_READ} ${SCOPE_WRITE}` };
// Niveau d'une connexion d'après ses portées : 'read' ou 'write'
export const accessOf = (scopes) => (scopes.includes(SCOPE_WRITE) ? 'write' : 'read');

export const PKCE_CHALLENGE = /^[A-Za-z0-9_-]{43}$/;          // BASE64URL(SHA256(…)), sans « = »
const PKCE_VERIFIER = /^[A-Za-z0-9\-._~]{43,128}$/;    // RFC 7636, §4.1
export const REQUEST_ID = /^[A-Za-z0-9_-]{22}$/;

// Erreur à renvoyer telle quelle : status HTTP, code OAuth, explication.
// Une erreur montrée sur l'écran « Autoriser un assistant IA » porte aussi le nom de
// son texte (key) et ses valeurs (params), traduits par la route.
export class OAuthError extends Error {
  constructor(status, error, description) {
    super(description);
    this.status = status;
    this.error = error;
  }
}

const newSecret = () => crypto.randomBytes(32).toString('base64url');
const newId = (bytes) => crypto.randomBytes(bytes).toString('base64url');

// Preuve PKCE : BASE64URL(SHA256(code_verifier)) doit être égal au défi
export function pkceMatches(verifier, challenge) {
  if (typeof verifier !== 'string' || !PKCE_VERIFIER.test(verifier)) return false;
  const computed = crypto.createHash('sha256').update(verifier).digest('base64url');
  const a = Buffer.from(computed);
  const b = Buffer.from(String(challenge));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Portées demandées (« lists:read lists:write ») : liste sans doublon, ou
// null si une portée est inconnue. Rien de demandé : les deux (la personne
// choisit ensuite son niveau, « Lecture seule » étant proposée d'abord).
// lists:edit (ancien troisième niveau) compte comme lists:write.
export function parseScope(value) {
  if (value === undefined || value === null || String(value).trim() === '') return [...SCOPES];
  if (typeof value !== 'string') return null;
  const asked = [...new Set(value.trim().split(/\s+/).map((s) => (s === LEGACY_EDIT ? SCOPE_WRITE : s)))];
  return asked.every((s) => SCOPES.includes(s)) ? asked : null;
}

// Ajoute des paramètres à une adresse de retour (ceux qui y sont déjà restent)
export function withParams(uri, params) {
  const url = new URL(uri);
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(name, value);
  }
  return url.href;
}

// ctx : db, now, audit, config. options.fetchMetadata : lecture d'un
// document CIMD (les tests la remplacent : aucun vrai réseau).
export function createOAuthService(ctx, { fetchMetadata = fetchClientMetadata } = {}) {
  const { db } = ctx;
  const origin = new URL(ctx.config.publicUrl).origin;
  const issuer = origin;
  const resource = `${origin}/mcp`;
  const iso = (ms = ctx.now()) => new Date(ms).toISOString();
  const audit = (event, details) => ctx.audit?.(event, details);
  // Sites de LISTO_MCP_SITES, ou null (tout assistant IA accepté) ; relus
  // à chaque fois (la configuration ne change qu'au redémarrage)
  const sites = () => sitesOf(ctx.config);

  // Réponses déjà envoyées pour un renouvellement, gardées 60 s EN MÉMOIRE
  // seulement (jamais en base) : empreinte de l'ancien jeton -> réponse
  const recentRefresh = new Map();
  // Enregistrements automatiques par adresse IP et par heure
  const dcrByIp = new Map();

  const q = {
    client: db.prepare('SELECT * FROM oauth_clients WHERE client_id = ?'),
    countDcr: db.prepare("SELECT COUNT(*) FROM oauth_clients WHERE kind = 'dcr'").pluck(),
    insertClient: db.prepare(`INSERT INTO oauth_clients (client_id, kind, client_name, redirect_uris, created_ip, created_at, fetched_at)
      VALUES (@clientId, @kind, @clientName, @redirectUris, @ip, @now, @fetchedAt)
      ON CONFLICT (client_id) DO UPDATE SET client_name = excluded.client_name, redirect_uris = excluded.redirect_uris, fetched_at = excluded.fetched_at`),
    useClient: db.prepare('UPDATE oauth_clients SET last_used_at = ? WHERE client_id = ?'),
    insertRequest: db.prepare(`INSERT INTO oauth_requests (id, client_id, redirect_uri, state, code_challenge, resource, scope, created_at, expires_at)
      VALUES (@id, @clientId, @redirectUri, @state, @codeChallenge, @resource, @scope, @now, @expiresAt)`),
    request: db.prepare(`SELECT oauth_requests.*, oauth_clients.kind, oauth_clients.client_name
      FROM oauth_requests JOIN oauth_clients ON oauth_clients.client_id = oauth_requests.client_id
      WHERE oauth_requests.id = ? AND oauth_requests.expires_at > ?`),
    deleteRequest: db.prepare('DELETE FROM oauth_requests WHERE id = ?'),
    countRequests: db.prepare('SELECT COUNT(*) FROM oauth_requests').pluck(),
    deleteExpiredRequests: db.prepare('DELETE FROM oauth_requests WHERE expires_at <= ?'),
    deleteOldestRequests: db.prepare('DELETE FROM oauth_requests WHERE id IN (SELECT id FROM oauth_requests ORDER BY created_at, rowid LIMIT ?)'),
    activeGrants: db.prepare(`SELECT * FROM oauth_grants
      WHERE user_id = ? AND revoked_at IS NULL AND COALESCE(last_used_at, created_at) > ?`),
    // Connexions actives d'un compte, pour l'écran « Assistants IA »
    myGrants: db.prepare(`SELECT oauth_grants.*, oauth_clients.kind, oauth_clients.client_name
      FROM oauth_grants JOIN oauth_clients ON oauth_clients.client_id = oauth_grants.client_id
      WHERE oauth_grants.user_id = ? AND oauth_grants.revoked_at IS NULL AND COALESCE(oauth_grants.last_used_at, oauth_grants.created_at) > ?
      ORDER BY oauth_grants.created_at DESC, oauth_grants.id DESC`),
    // Noms des listes choisies encore existantes dont le compte est membre
    grantListNames: db.prepare(`SELECT lists.name FROM oauth_grant_lists
      JOIN lists ON lists.id = oauth_grant_lists.list_id AND lists.deleted_at IS NULL
      JOIN list_members ON list_members.list_id = lists.id AND list_members.user_id = ?
      WHERE oauth_grant_lists.grant_id = ? ORDER BY lists.name COLLATE NOCASE`).pluck(),
    // last_used_at : dernier appel de /mcp (vide tant que l'assistant n'a rien demandé)
    insertGrant: db.prepare(`INSERT INTO oauth_grants (user_id, client_id, app_key, client_host, redirect_host, scope, all_lists, asked_write, created_at)
      VALUES (@userId, @clientId, @appKey, @clientHost, @redirectHost, @scope, @allLists, @askedWrite, @now)`),
    // Modification d'une connexion depuis l'écran « Assistants IA » (migration 59)
    updateGrant: db.prepare('UPDATE oauth_grants SET scope = ?, all_lists = ? WHERE id = ? AND revoked_at IS NULL'),
    clearGrantLists: db.prepare('DELETE FROM oauth_grant_lists WHERE grant_id = ?'),
    // Listes choisies encore existantes dont le compte est membre (identifiants)
    grantListIds: db.prepare(`SELECT lists.id FROM oauth_grant_lists
      JOIN lists ON lists.id = oauth_grant_lists.list_id AND lists.deleted_at IS NULL
      JOIN list_members ON list_members.list_id = lists.id AND list_members.user_id = ?
      WHERE oauth_grant_lists.grant_id = ? ORDER BY lists.id`).pluck(),
    insertGrantList: db.prepare('INSERT INTO oauth_grant_lists (grant_id, list_id) VALUES (?, ?)'),
    grant: db.prepare('SELECT * FROM oauth_grants WHERE id = ?'),
    grantLists: db.prepare('SELECT list_id FROM oauth_grant_lists WHERE grant_id = ? ORDER BY list_id').pluck(),
    useGrant: db.prepare('UPDATE oauth_grants SET last_used_at = ? WHERE id = ?'),
    revokeGrant: db.prepare('UPDATE oauth_grants SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL'),
    revokeGrantTokens: db.prepare('UPDATE oauth_tokens SET revoked_at = ? WHERE grant_id = ? AND revoked_at IS NULL'),
    userGrants: db.prepare('SELECT id FROM oauth_grants WHERE user_id = ? AND revoked_at IS NULL').pluck(),
    insertCode: db.prepare(`INSERT INTO oauth_codes (code_hash, grant_id, client_id, redirect_uri, code_challenge, resource, scope, expires_at)
      VALUES (@codeHash, @grantId, @clientId, @redirectUri, @codeChallenge, @resource, @scope, @expiresAt)`),
    code: db.prepare('SELECT * FROM oauth_codes WHERE code_hash = ?'),
    useCode: db.prepare('UPDATE oauth_codes SET used_at = ? WHERE code_hash = ? AND used_at IS NULL'),
    insertToken: db.prepare(`INSERT INTO oauth_tokens (token_hash, grant_id, kind, resource, scope, created_at, expires_at)
      VALUES (@tokenHash, @grantId, @kind, @resource, @scope, @now, @expiresAt)`),
    token: db.prepare('SELECT * FROM oauth_tokens WHERE token_hash = ?'),
    useToken: db.prepare('UPDATE oauth_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL'),
    user: db.prepare('SELECT * FROM users WHERE id = ?'),
  };

  // --- Applications (clients) ---

  // Retrouve l'application d'un client_id. CIMD : document lu sur la liste
  // courte seulement (sinon refus SANS appel réseau), relu au plus une
  // fois par heure. DCR : enregistrée auparavant par /oauth/register.
  // L'adresse de retour est vérifiée ensuite (clientRedirect), avec la
  // règle du moment.
  const cimdFailures = new Map(); // adresse du document -> date de l'échec (1 000 au plus)
  const cimdRetryDue = (clientId) => ctx.now() - (cimdFailures.get(clientId) ?? -Infinity) >= CIMD_FAILURE_MS;
  function cimdFailed(clientId) {
    cimdFailures.delete(clientId);
    if (cimdFailures.size >= 1000) cimdFailures.delete(cimdFailures.keys().next().value);
    cimdFailures.set(clientId, ctx.now());
  }
  // 10 lectures de documents par minute au plus pour un même site (des
  // adresses inventées sur ce site ne déclenchent pas un appel chacune)
  const fetchTimes = new Map(); // site -> dates des dernières lectures
  function fetchAllowed(host) {
    const recent = (fetchTimes.get(host) ?? []).filter((time) => time > ctx.now() - MINUTE);
    if (recent.length >= 10) return false;
    recent.push(ctx.now());
    fetchTimes.set(host, recent);
    return true;
  }
  const refusedLogDue = oncePer(CIMD_FAILURE_MS, { now: () => ctx.now() }); // « application refusée » : une ligne par site et par 5 minutes
  async function resolveClient(clientId) {
    if (typeof clientId !== 'string' || !clientId || clientId.length > 500) return null;
    const known = q.client.get(clientId);
    if (known?.kind === 'dcr') return known;
    const url = cimdUrl(clientId, sites());
    if (!url) return null;
    if (known && Date.parse(known.fetched_at) > ctx.now() - CIMD_CACHE) return known;
    // Échec récent pour cette même adresse : refus sans nouvel appel (sinon
    // chaque demande envoyée sans compte appelait le site de l'application ;
    // relecture de sécurité du 8 décembre 2026)
    if (!cimdRetryDue(clientId) || !fetchAllowed(url.hostname)) return null;
    let doc;
    try {
      doc = checkCimdDocument(clientId, await fetchMetadata(url), sites());
    } catch (error) {
      if (refusedLogDue(url.hostname)) audit('claude.client_refused', { client: url.hostname, reason: error.message });
      cimdFailed(clientId);
      return null;
    }
    cimdFailures.delete(clientId);
    const now = iso();
    q.insertClient.run({ clientId, kind: 'cimd', clientName: doc.clientName, redirectUris: JSON.stringify(doc.redirectUris), ip: null, now, fetchedAt: now });
    return q.client.get(clientId);
  }

  // Enregistrement automatique (DCR). Renvoie la description du client
  // (RFC 7591, §3.2.1) ou lance une OAuthError.
  function register(body, ip) {
    const checked = checkRegistration(body, sites());
    if (checked.error) throw new OAuthError(400, checked.error, checked.description);
    const time = ctx.now();
    let entry = dcrByIp.get(ip);
    if (!entry || time - entry.start >= HOUR) entry = { start: time, count: 0 };
    if (entry.count >= DCR_PER_IP_HOUR) throw new OAuthError(429, 'temporarily_unavailable', 'Trop d\'enregistrements : réessayez dans une heure.');
    if (q.countDcr.get() >= MAX_DCR_CLIENTS) throw new OAuthError(503, 'temporarily_unavailable', 'Nombre maximal d\'applications enregistrées atteint.');
    entry.count += 1;
    dcrByIp.set(ip, entry);
    const clientId = `dcr_${newId(16)}`;
    q.insertClient.run({ clientId, kind: 'dcr', clientName: checked.clientName, redirectUris: JSON.stringify(checked.redirectUris), ip, now: iso(time), fetchedAt: null });
    audit('claude.registered', { client: redirectHost(checked.redirectUris[0]), ip });
    return {
      client_id: clientId,
      client_id_issued_at: Math.floor(time / 1000),
      client_name: checked.clientName || undefined,
      redirect_uris: checked.redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    };
  }

  // L'adresse de retour demandée est-elle une de celles du client, et
  // passe-t-elle encore la règle du moment (LISTO_MCP_SITES resserrée
  // depuis l'enregistrement : refusée) ?
  function clientRedirect(client, requested) {
    const registered = JSON.parse(client.redirect_uris);
    return registered.some((uri) => redirectMatches(requested, uri, sites()));
  }

  // Une erreur peut-elle être renvoyée sans écran vers cette adresse ?
  const canSendErrorTo = (redirectUri) => trustedRedirect(redirectUri, sites());

  // Hôte qui représente l'application : celui du document CIMD (claude.ai),
  // ou celui de l'adresse de retour pour un client DCR
  const clientHost = (client, redirectUri) => (client.kind === 'cimd' ? new URL(client.client_id).hostname : redirectHost(redirectUri));

  // --- Demandes d'autorisation ---

  // Garde une demande déjà vérifiée (10 minutes). Renvoie son identifiant.
  function createRequest({ client, redirectUri, state, codeChallenge, scope }) {
    const id = newId(16);
    const time = ctx.now();
    if (q.countRequests.get() >= MAX_REQUESTS) {
      q.deleteExpiredRequests.run(iso(time));
      const extra = q.countRequests.get() - MAX_REQUESTS + 1;
      if (extra > 0) q.deleteOldestRequests.run(extra);
    }
    q.insertRequest.run({
      id, clientId: client.client_id, redirectUri, state: state ?? null, codeChallenge,
      resource, scope: scope.join(' '), now: iso(time), expiresAt: iso(time + REQUEST_TTL),
    });
    return id;
  }

  function findRequest(id) {
    if (typeof id !== 'string' || !REQUEST_ID.test(id)) return null;
    return q.request.get(id, iso()) ?? null;
  }

  // Ce que l'écran « Autoriser un assistant IA » affiche (aucun secret)
  function describeRequest(request) {
    const kind = request.kind;
    return {
      id: request.id,
      app: {
        host: clientHost({ kind, client_id: request.client_id }, request.redirect_uri),
        name: request.client_name || null,
        nameFromApp: kind === 'dcr',
      },
      redirect: { host: redirectHost(request.redirect_uri), local: !request.redirect_uri.startsWith('https:') },
      write: request.scope.split(' ').includes(SCOPE_WRITE),
      expiresAt: request.expires_at,
    };
  }

  // Adresse de retour d'une réponse d'autorisation (avec state et iss, RFC 9207)
  const answer = (request, params) => withParams(request.redirect_uri, { ...params, state: request.state, iss: issuer });

  // Refus par la personne : retour vers l'assistant avec access_denied
  function refuse(request, user, ip) {
    q.deleteRequest.run(request.id);
    const host = describeRequest(request).app.host;
    audit('claude.refused', { user: user.username, client: host, ip });
    return answer(request, { error: 'access_denied' });
  }

  // Accord : crée la connexion et son code. choice : { scope: 'read' |
  // 'write', lists: 'all' | [identifiants] } ; listIds déjà vérifiés par
  // l'appelant (listes dont le compte est membre). Renvoie l'adresse de retour.
  function approve(request, user, { scope, allLists, listIds }, ip) {
    // Compte sans « Assistants IA » (case de l'Admin) : jamais de connexion
    // (l'écran le dit avant ; revérifié ici, au moment d'écrire, sur sa
    // ligne relue en base : la vérification du mot de passe, juste avant,
    // laisse la main, et l'Admin a pu décocher la case ou désactiver le
    // compte entre-temps)
    const fresh = q.user.get(user.id);
    if (!fresh || fresh.active !== 1 || !allowedFromRow(fresh).mcp) {
      const error = new OAuthError(403, 'access_denied', translate('fr', 'autorisation.compteNonAutorise'));
      error.key = 'autorisation.compteNonAutorise';
      throw error;
    }
    const granted = GRANT_SCOPES[scope];
    const host = describeRequest(request).app.host;
    const redirectHostName = redirectHost(request.redirect_uri);
    const appKey = request.kind === 'cimd' ? request.client_id : `dcr:${redirectHostName}`;
    const time = ctx.now();
    const code = newSecret();
    db.transaction(() => {
      // 5 connexions actives au plus, sans compter celle de la même
      // application : la réautoriser remplace son ancienne connexion
      const active = q.activeGrants.all(user.id, iso(time - REFRESH_TTL));
      if (active.filter((grant) => grant.app_key !== appKey).length >= MAX_GRANTS) {
        const error = new OAuthError(409, 'too_many_grants', translate('fr', 'autorisation.tropDeConnexions', { max: MAX_GRANTS }));
        error.key = 'autorisation.tropDeConnexions';
        error.params = { max: MAX_GRANTS };
        throw error;
      }
      for (const grant of active) {
        if (grant.app_key === appKey) revokeGrant(grant.id, { reason: 'replaced by a new authorization', user });
      }
      const grantId = Number(q.insertGrant.run({
        userId: user.id, clientId: request.client_id, appKey, clientHost: host, redirectHost: redirectHostName,
        scope: granted, allLists: allLists ? 1 : 0, askedWrite: describeRequest(request).write ? 1 : 0, now: iso(time),
      }).lastInsertRowid);
      if (!allLists) for (const listId of listIds) q.insertGrantList.run(grantId, listId);
      q.insertCode.run({
        codeHash: hashToken(code), grantId, clientId: request.client_id, redirectUri: request.redirect_uri,
        codeChallenge: request.code_challenge, resource: request.resource, scope: granted, expiresAt: iso(time + CODE_TTL),
      });
      q.deleteRequest.run(request.id);
      q.useClient.run(iso(time), request.client_id);
    })();
    audit('claude.connected', {
      user: user.username, client: host, redirect: redirectHostName, scopes: granted,
      lists: allLists ? 'all' : listIds.length, ip,
    });
    return answer(request, { code });
  }

  // --- Jetons ---

  // Crée une paire de jetons pour une connexion ; renvoie la réponse /oauth/token
  function issueTokens(grant, time) {
    const access = newSecret();
    const refresh = newSecret();
    const base = { grantId: grant.id, resource, scope: grant.scope, now: iso(time) };
    q.insertToken.run({ ...base, tokenHash: hashToken(access), kind: 'access', expiresAt: iso(time + ACCESS_TTL) });
    q.insertToken.run({ ...base, tokenHash: hashToken(refresh), kind: 'refresh', expiresAt: iso(time + REFRESH_TTL) });
    return { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TTL / SECOND, refresh_token: refresh, scope: grant.scope };
  }

  // Connexion utilisable : non révoquée, compte actif et autorisé à
  // relier un assistant IA (case « Assistants IA » de l'Admin,
  // docs/cadrage-comptes.md, étape 2 ; relue à chaque appel : ses connexions
  // sont aussi révoquées quand l'Admin décoche), et site de l'application
  // toujours accepté (LISTO_MCP_SITES resserrée après l'accord : refusée,
  // sans être effacée ; elle revient si le site est remis)
  function liveGrant(grantId) {
    const grant = q.grant.get(grantId);
    if (!grant || grant.revoked_at) return null;
    if (!grantSiteAllowed(grant, sites())) return null;
    const user = q.user.get(grant.user_id);
    return user?.active === 1 && allowedFromRow(user).mcp ? { grant, user } : null;
  }

  const invalidGrant = (description) => new OAuthError(400, 'invalid_grant', description);

  function checkResource(value) {
    if (value !== undefined && value !== resource) throw new OAuthError(400, 'invalid_target', `Ressource inconnue : seule ${resource} est servie.`);
  }

  // Échange d'un code d'autorisation (grant_type=authorization_code)
  function exchangeCode(params) {
    const { code, redirect_uri: redirectUri, client_id: clientId, code_verifier: verifier } = params;
    if (typeof code !== 'string' || typeof redirectUri !== 'string' || typeof clientId !== 'string' || typeof verifier !== 'string') {
      throw new OAuthError(400, 'invalid_request', 'Paramètres manquants : code, redirect_uri, client_id et code_verifier sont exigés.');
    }
    checkResource(params.resource);
    if (!q.client.get(clientId)) throw new OAuthError(401, 'invalid_client', 'Application inconnue.');
    const time = ctx.now();
    // Les refus sont RENVOYÉS (et non lancés) par la transaction : une
    // révocation décidée dedans doit être enregistrée, pas annulée.
    const result = db.transaction(() => {
      const row = q.code.get(hashToken(code));
      if (!row) return { error: invalidGrant('Code inconnu.') };
      if (row.used_at) {
        // Code rejoué : la connexion et tous les jetons nés de ce code tombent
        revokeGrant(row.grant_id, { reason: 'authorization code replayed' });
        return { error: invalidGrant('Code déjà utilisé.') };
      }
      if (Date.parse(row.expires_at) <= time) return { error: invalidGrant('Code expiré.') };
      if (row.client_id !== clientId || row.redirect_uri !== redirectUri) return { error: invalidGrant('Code émis pour une autre application ou une autre adresse de retour.') };
      if (!pkceMatches(verifier, row.code_challenge)) return { error: invalidGrant('Preuve PKCE incorrecte.') };
      q.useCode.run(iso(time), row.code_hash);
      const live = liveGrant(row.grant_id);
      if (!live) return { error: invalidGrant('Connexion révoquée.') };
      return { body: issueTokens(live.grant, time) };
    })();
    if (result.error) throw result.error;
    return result.body;
  }

  // Renouvellement (grant_type=refresh_token) : l'ancien jeton est
  // consommé, une nouvelle paire est émise. Rejoué dans les 60 s : même
  // réponse ; plus tard : réutilisation, toute la connexion est révoquée.
  function refresh(params) {
    const { refresh_token: token, client_id: clientId } = params;
    if (typeof token !== 'string' || typeof clientId !== 'string') {
      throw new OAuthError(400, 'invalid_request', 'Paramètres manquants : refresh_token et client_id sont exigés.');
    }
    checkResource(params.resource);
    const time = ctx.now();
    const tokenHash = hashToken(token);
    // Refus renvoyés (et non lancés) : une révocation doit rester enregistrée
    const result = db.transaction(() => {
      const row = q.token.get(tokenHash);
      if (!row || row.kind !== 'refresh') return { error: invalidGrant('Jeton de renouvellement inconnu.') };
      const grant = q.grant.get(row.grant_id);
      if (!grant || grant.client_id !== clientId) return { error: invalidGrant('Jeton émis pour une autre application.') };
      if (params.scope !== undefined) {
        const asked = parseScope(params.scope);
        const allowed = grant.scope.split(' ');
        if (!asked || !asked.every((s) => allowed.includes(s))) return { error: new OAuthError(400, 'invalid_scope', 'Portée plus large que celle accordée.') };
      }
      if (row.revoked_at || grant.revoked_at) return { error: invalidGrant('Connexion révoquée.') };
      if (row.used_at) {
        if (time - Date.parse(row.used_at) <= REUSE_GRACE) {
          const kept = recentRefresh.get(tokenHash);
          if (kept && liveGrant(grant.id)) return { body: kept.body };   // même réponse, aucune seconde chaîne
          return { error: invalidGrant('Renouvellement déjà effectué : recommencez la connexion.') };
        }
        const user = q.user.get(grant.user_id);
        revokeGrant(grant.id, { reason: 'refresh token reused', silent: true });
        audit('claude.refresh', { reuse: true, user: user?.username ?? null, client: grant.client_host, scopes: grant.scope });
        return { error: invalidGrant('Jeton de renouvellement déjà utilisé : connexion révoquée.') };
      }
      if (Date.parse(row.expires_at) <= time) return { error: invalidGrant('Jeton de renouvellement expiré.') };
      const live = liveGrant(grant.id);
      if (!live) return { error: invalidGrant('Connexion révoquée.') };
      q.useToken.run(iso(time), tokenHash);
      const body = issueTokens(live.grant, time);
      recentRefresh.set(tokenHash, { body, expiresAt: time + REUSE_GRACE });
      return { body };
    })();
    if (result.error) throw result.error;
    return result.body;
  }

  // --- Révocations ---

  // Révoque une connexion et tous ses jetons. reason : texte pour le
  // journal ; user : compte concerné (pour le journal) ; silent : sans ligne
  // de journal (l'appelant en écrit une plus précise)
  function revokeGrant(grantId, { reason, user = null, by = null, silent = false } = {}) {
    const time = iso();
    const grant = q.grant.get(grantId);
    if (!grant) return false;
    const changed = q.revokeGrant.run(time, grantId).changes > 0;
    q.revokeGrantTokens.run(time, grantId);
    if (changed && !silent) {
      const owner = user ?? q.user.get(grant.user_id);
      audit('claude.revoked', { user: owner?.username ?? null, client: grant.client_host, scopes: grant.scope, reason, by });
    }
    return changed;
  }

  // Connexions actives d'un compte, construites champ par champ (jamais de
  // jeton, d'empreinte ni d'identifiant d'application)
  function listGrants(user) {
    return q.myGrants.all(user.id, iso(ctx.now() - REFRESH_TTL)).map((grant) => ({
      id: grant.id,
      app: {
        host: grant.client_host,
        name: grant.client_name || null,
        nameFromApp: grant.kind === 'dcr',
      },
      redirect: { host: grant.redirect_host, local: grant.redirect_host === 'localhost' || grant.redirect_host === '127.0.0.1' },
      access: accessOf(grant.scope.split(' ')),
      allLists: grant.all_lists === 1,
      // (aucun nom de liste pour un compte qui ne les utilise pas : un
      // invité sans « Listes », docs/cadrage-comptes.md, étape 3)
      lists: grant.all_lists === 1 || ctx.features?.listsUsed(user.id) === false ? [] : q.grantListNames.all(user.id, grant.id),
      createdAt: grant.created_at,
      lastUsedAt: grant.last_used_at,
    }));
  }

  // Une connexion active du compte (même règle que l'écran « Assistants IA » :
  // pas révoquée, utilisée dans les 30 derniers jours), sinon null : une
  // connexion d'un autre compte répond comme une connexion inconnue
  function ownGrant(user, grantId) {
    const grant = Number.isSafeInteger(grantId) ? q.grant.get(grantId) : null;
    if (!grant || grant.user_id !== user.id || grant.revoked_at) return null;
    if (Date.parse(grant.last_used_at ?? grant.created_at) <= ctx.now() - REFRESH_TTL) return null;
    return grant;
  }

  // Écran « Modifier la connexion » : ce qui est accordé aujourd'hui,
  // construit champ par champ (jamais de jeton ni d'identifiant
  // d'application). listIds : seulement les listes encore existantes dont
  // le compte est membre.
  function describeOwnGrant(user, grantId) {
    const grant = ownGrant(user, grantId);
    if (!grant) return null;
    const shown = listGrants(user).find((one) => one.id === grant.id);
    if (!shown) return null;
    return {
      ...shown,
      askedWrite: grant.asked_write === 1,
      listIds: grant.all_lists === 1 ? [] : q.grantListIds.all(user.id, grant.id),
    };
  }

  // Ce que change une modification : « élargir » (passer en écriture,
  // passer à « Toutes mes listes… », ajouter une liste) demande une
  // confirmation, comme une nouvelle autorisation ; restreindre, non.
  // choice : { scope: 'read' | 'write', allLists, listIds } (déjà vérifiés)
  // Renvoie null pour une connexion inconnue ou d'un autre compte.
  function widensGrant(user, grantId, { scope, allLists, listIds }) {
    const grant = ownGrant(user, grantId);
    if (!grant) return null;
    if (scope === 'write' && accessOf(grant.scope.split(' ')) !== 'write') return true;
    if (grant.all_lists === 1) return false;
    if (allLists) return true;
    const current = new Set(q.grantListIds.all(user.id, grant.id));
    return listIds.some((id) => !current.has(id));
  }

  // Modifie une connexion active du compte : niveau et listes. Renvoie
  // false pour une connexion inconnue ou d'un autre compte. Les jetons
  // déjà donnés à l'assistant restent valables : les droits sont relus en
  // base à chaque appel (verifyAccess), le changement vaut donc dès l'appel
  // suivant. L'appelant a vérifié les listes et, pour un élargissement, la
  // confirmation.
  function updateOwnGrant(user, grantId, { scope, allLists, listIds }, { widened, ip }) {
    const fresh = q.user.get(user.id);
    if (!fresh || fresh.active !== 1 || !allowedFromRow(fresh).mcp) return false;
    const granted = GRANT_SCOPES[scope];
    const done = db.transaction(() => {
      const grant = ownGrant(user, grantId);
      if (!grant) return null;
      q.updateGrant.run(granted, allLists ? 1 : 0, grant.id);
      q.clearGrantLists.run(grant.id);
      if (!allLists) for (const listId of listIds) q.insertGrantList.run(grant.id, listId);
      return grant;
    })();
    if (!done) return false;
    // Journal : jamais le nom d'une liste, seulement leur nombre
    audit('claude.changed', {
      user: user.username, client: done.client_host, scopes: granted,
      lists: allLists ? 'all' : listIds.length, widened, ip,
    });
    return true;
  }

  // Déconnexion depuis l'écran « Assistants IA » : seulement une
  // connexion active du compte (sinon false, comme une connexion inconnue)
  function revokeOwnGrant(user, grantId) {
    const grant = Number.isSafeInteger(grantId) ? q.grant.get(grantId) : null;
    if (!grant || grant.user_id !== user.id || grant.revoked_at) return false;
    return revokeGrant(grant.id, { reason: 'disconnected from AI assistants', user, by: 'account' });
  }

  // « Tout déconnecter » : renvoie le nombre de connexions révoquées
  function revokeAllOwn(user) {
    let count = 0;
    for (const grantId of q.userGrants.all(user.id)) {
      if (revokeGrant(grantId, { reason: 'disconnected from AI assistants (disconnect all)', user, by: 'account' })) count += 1;
    }
    return count;
  }

  // Toutes les connexions d'un compte (mot de passe changé, compte désactivé…)
  function revokeAllForUser(userId, reason) {
    let count = 0;
    for (const grantId of q.userGrants.all(userId)) if (revokeGrant(grantId, { reason })) count += 1;
    return count;
  }

  // Révocation demandée par l'application (RFC 7009) : le jeton présenté
  // fait tomber sa connexion. Jeton inconnu ou d'une autre application :
  // rien ne se passe (la réponse est la même).
  function revokeToken(token, clientId) {
    if (typeof token !== 'string' || !token) return;
    const row = q.token.get(hashToken(token));
    if (!row) return;
    const grant = q.grant.get(row.grant_id);
    if (!grant || (clientId !== undefined && grant.client_id !== clientId)) return;
    revokeGrant(grant.id, { reason: 'requested by the application' });
  }

  // Vérifie un jeton d'accès (pour /mcp, étape B). Renvoie { user, grant }
  // ou null : inconnu, expiré, révoqué, autre ressource, compte inactif.
  function verifyAccess(token) {
    if (typeof token !== 'string' || !token) return null;
    const row = q.token.get(hashToken(token));
    if (!row || row.kind !== 'access' || row.revoked_at || row.resource !== resource) return null;
    if (Date.parse(row.expires_at) <= ctx.now()) return null;
    return accessForGrant(row.grant_id);
  }

  // Une connexion relue telle qu'elle est maintenant (niveau, listes), sous
  // la même forme que verifyAccess, ou null si elle n'est plus utilisable
  // (liveGrant). Sert aussi à l'envoi d'une photo par fichier
  // (server/mcp-photo-upload.js), qui relit la connexion à la réception.
  function accessForGrant(grantId) {
    const live = liveGrant(grantId);
    if (!live) return null;
    const { grant, user } = live;
    return {
      user,
      grant: {
        id: grant.id, clientHost: grant.client_host, scope: grant.scope.split(' '),
        allLists: grant.all_lists === 1, listIds: grant.all_lists ? null : q.grantLists.all(grant.id),
      },
    };
  }

  // Dernière utilisation d'une connexion (appel de /mcp) : écrite en base
  // au plus une fois par minute et par connexion, pas à chaque appel
  const lastWrites = new Map(); // connexion -> heure de la dernière écriture
  function useGrant(grantId) {
    const time = ctx.now();
    if (time - (lastWrites.get(grantId) ?? -Infinity) < MINUTE) return false;
    lastWrites.set(grantId, time);
    q.useGrant.run(iso(time), grantId);
    return true;
  }

  // --- Ménage (tâche périodique) ---
  function purge() {
    const time = ctx.now();
    const now = iso(time);
    for (const [key, entry] of recentRefresh) if (entry.expiresAt <= time) recentRefresh.delete(key);
    for (const [ip, entry] of dcrByIp) if (time - entry.start >= HOUR) dcrByIp.delete(ip);
    for (const [grantId, at] of lastWrites) if (time - at >= MINUTE) lastWrites.delete(grantId);
    db.transaction(() => {
      db.prepare('DELETE FROM oauth_requests WHERE expires_at <= ?').run(now);
      db.prepare('DELETE FROM oauth_codes WHERE expires_at <= ?').run(iso(time - HOUR));
      db.prepare('DELETE FROM oauth_tokens WHERE expires_at <= ?').run(iso(time - DAY));
      // Connexion inutilisée depuis 30 jours : ses jetons sont expirés, elle se libère
      const idle = db.prepare('SELECT id FROM oauth_grants WHERE revoked_at IS NULL AND COALESCE(last_used_at, created_at) <= ?').pluck().all(iso(time - REFRESH_TTL));
      for (const grantId of idle) revokeGrant(grantId, { reason: 'unused for 30 days', silent: true });
      db.prepare('DELETE FROM oauth_grants WHERE revoked_at IS NOT NULL AND revoked_at <= ?').run(iso(time - REFRESH_TTL));
      // Applications sans connexion : DCR jamais utilisée après 24 h, ou toute
      // application inutilisée depuis 30 jours (un document CIMD sera relu)
      db.prepare(`DELETE FROM oauth_clients
        WHERE NOT EXISTS (SELECT 1 FROM oauth_grants WHERE oauth_grants.client_id = oauth_clients.client_id)
          AND NOT EXISTS (SELECT 1 FROM oauth_requests WHERE oauth_requests.client_id = oauth_clients.client_id)
          AND ((kind = 'dcr' AND last_used_at IS NULL AND created_at <= @day)
            OR COALESCE(last_used_at, fetched_at, created_at) <= @month)`).run({ day: iso(time - DAY), month: iso(time - REFRESH_TTL) });
    })();
  }

  return {
    issuer, resource,
    resolveClient, register, clientRedirect, canSendErrorTo, createRequest, findRequest, describeRequest,
    approve, refuse, exchangeCode, refresh, revokeGrant, revokeAllForUser, revokeToken, verifyAccess, accessForGrant, useGrant, purge,
    listGrants, revokeOwnGrant, revokeAllOwn, describeOwnGrant, widensGrant, updateOwnGrant,
  };
}
