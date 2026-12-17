// Lecture d'une page de boutique par le serveur, pour le suivi du prix
// d'un souhait (design/suivi-prix, 15 décembre 2026). Le téléphone ne lit
// jamais la page lui-même.
//
// Listo est exposé sur Internet et l'adresse vient d'une personne : la
// lecture est faite pour ne jamais servir à atteindre autre chose qu'un
// site public.
// - https et http seulement, ports 443 et 80 seulement, jamais
//   d'identifiant ni de mot de passe dans l'adresse ;
// - adresses publiques seulement : jamais la machine elle-même, le réseau
//   local, les adresses réservées ou de documentation (IPv4 et IPv6),
//   vérifiées au moment de la connexion (l'adresse vérifiée est celle
//   utilisée : un nom qui changerait d'adresse entre-temps ne passe pas) et
//   de nouveau après chaque redirection (3 au plus) ;
// - 8 secondes en tout, 1,5 Mo au plus (après décompression) ; seulement
//   une page HTML ;
// - aucune identité : le site voit seulement l'adresse du serveur Listo ;
//   les cookies qu'un site pose pendant une lecture (Amazon en pose un au
//   premier passage et le redemande à la redirection suivante) ne servent
//   que le temps de cette lecture, jamais gardés ni envoyés à un autre site
//   (15 décembre 2026) ;
// - Amazon : l'adresse propre du produit (« /dp/<code produit> ») est lue
//   à la place d'un lien plein de paramètres de suivi, au départ comme
//   après une redirection (lien court amzn.eu, amzn.to, a.co).
// Le résultat ne dit jamais pourquoi une adresse a été refusée (réseau
// local, port…) : « failed », comme une page qui ne répond pas.

import http from 'node:http';
import https from 'node:https';
import http2 from 'node:http2';
import tls from 'node:tls';
import dns from 'node:dns';
import net from 'node:net';
import zlib from 'node:zlib';

export const FETCH_TIMEOUT_MS = 8000;
export const FETCH_MAX_BYTES = 1.5 * 1024 * 1024;
export const MAX_REDIRECTS = 3;
const PORTS = { 'http:': ['', '80'], 'https:': ['', '443'] };

// Adresses jamais lues (RFC 6890 et suivantes)
const BLOCKED = new net.BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) BLOCKED.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of [
  ['::', 128], ['::1', 128], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64],
  ['2001::', 32], ['2001:2::', 48], ['2001:10::', 28], ['2001:20::', 28], ['2001:db8::', 32], ['2002::', 16],
  ['3fff::', 20], ['5f00::', 16], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8],
]) BLOCKED.addSubnet(address, prefix, 'ipv6');

// Une adresse IP publique ? (texte « 93.184.216.34 », « 2606:2800::1 »)
export function isPublicAddress(address) {
  const family = net.isIP(address);
  if (!family) return false;
  // IPv4 écrite en IPv6 (« ::ffff:127.0.0.1 ») : jamais (un site public
  // n'en donne pas ; net.BlockList confondrait sinon les deux familles)
  if (family === 6 && /^::ffff:/i.test(address)) return false;
  return !BLOCKED.check(address, family === 4 ? 'ipv4' : 'ipv6');
}

// Adresse acceptée pour une lecture : l'objet URL, ou null
export function checkUrl(value, { anyPort = false } = {}) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!PORTS[url.protocol] || (!anyPort && !PORTS[url.protocol].includes(url.port))) return null;
  if (url.username || url.password || !url.hostname) return null;
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host) && !isPublicAddress(host)) return null;
  if (/^localhost$|\.localhost$|\.local$|\.internal$|\.home\.arpa$/i.test(host)) return null;
  url.hash = '';
  return url;
}

// Résolution du nom qui refuse toute adresse non publique : si une seule
// des adresses du nom est privée, rien n'est lu (un site public n'en a pas)
export function safeLookup(hostname, options, callback) {
  const done = typeof options === 'function' ? options : callback;
  const opts = typeof options === 'object' && options ? options : {};
  dns.lookup(hostname, { all: true, family: opts.family ?? 0 }, (err, addresses) => {
    if (err) return done(err);
    if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address))) {
      const refused = new Error('address refused');
      refused.code = 'EREFUSED_ADDRESS';
      return done(refused);
    }
    if (opts.all) return done(null, addresses);
    return done(null, addresses[0].address, addresses[0].family);
  });
}

// Amazon : l'adresse propre d'un produit (https://www.amazon.fr/dp/B0…),
// sans les paramètres de suivi ; null si l'adresse n'est pas celle d'un
// produit d'Amazon. Même site (jamais un autre nom), donc mêmes contrôles.
const AMAZON_HOST = /(^|\.)amazon\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/i;
const AMAZON_PRODUCT = /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/asin)\/([a-z0-9]{10})(?=[/?#]|$)/i;
export function amazonProductUrl(url) {
  if (!url || !AMAZON_HOST.test(url.hostname)) return null;
  const code = AMAZON_PRODUCT.exec(url.pathname)?.[1];
  if (!code) return null;
  const clean = new URL(`/dp/${code.toUpperCase()}`, url);
  return clean.href === url.href ? null : clean;
}

// Cookies d'une seule lecture : jar (Map) rempli par les réponses, relu
// pour les requêtes suivantes de la même lecture. Un cookie n'est accepté
// que pour le site qui l'a posé (ou son domaine parent annoncé), et n'est
// renvoyé qu'à ce site. 30 cookies et 4 Ko par cookie au plus.
const COOKIES_MAX = 30;
export function keepCookies(jar, setCookie, url) {
  const host = url.hostname.toLowerCase();
  for (const line of [].concat(setCookie ?? [])) {
    const [pair, ...attrs] = String(line).split(';');
    const at = pair.indexOf('=');
    if (at <= 0 || pair.length > 4096) continue;
    const name = pair.slice(0, at).trim();
    const value = pair.slice(at + 1).trim();
    let domain = host;
    let gone = !value;
    for (const attr of attrs) {
      const [key, ...rest] = attr.split('=');
      const k = key.trim().toLowerCase();
      const v = rest.join('=').trim();
      if (k === 'domain' && v) domain = v.replace(/^\./, '').toLowerCase();
      if (k === 'max-age' && Number(v) <= 0) gone = true;
    }
    // Un domaine qui n'est pas celui du site (ou un parent avec un point)
    if (!(domain === host || (domain.includes('.') && host.endsWith(`.${domain}`)))) continue;
    const key = `${domain}|${name}`;
    if (gone) jar.delete(key);
    else if (jar.has(key) || jar.size < COOKIES_MAX) jar.set(key, { domain, name, value });
  }
}
export function cookieHeader(jar, url) {
  const host = url.hostname.toLowerCase();
  const pairs = [...jar.values()].filter((c) => host === c.domain || host.endsWith(`.${c.domain}`)).map((c) => `${c.name}=${c.value}`);
  return pairs.length ? pairs.join('; ') : null;
}

// En-têtes envoyés : ceux d'un navigateur ordinaire qui ouvre une page,
// dans le même ordre (beaucoup de boutiques refusent une page à un
// programme qui ne se présente pas, ou dont les en-têtes ne vont pas
// ensemble ; Darty, 15 décembre 2026). Rien du compte ni de Listo. Le nom du
// navigateur peut être choisi par l'Admin (Administration › Suivi des prix,
// par exemple celui de son propre navigateur ; idée reprise d'hexamus) ;
// les en-têtes « sec-ch-ua » suivent ce nom (envoyés seulement pour un
// navigateur Chrome ou Edge, comme le font ces navigateurs). Pas de
// déguisement au-delà : ni « signature » de chiffrement d'un navigateur, ni
// adresse de sortie louée, ni captcha résolu.
const CHROME = '131';
export const DEFAULT_USER_AGENT = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME}.0.0.0 Safari/537.36`;
const LANGUAGES = { fr: 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7', en: 'en-GB,en;q=0.9' };

// Nom de navigateur accepté (Administration › Suivi des prix) : 8 à 200 caractères
// imprimables simples, sans retour à la ligne (il va dans un en-tête HTTP)
export function validUserAgent(value) {
  return typeof value === 'string' && /^[\x20-\x7e]{8,200}$/.test(value) && value.trim() === value;
}

// « sec-ch-ua » d'un nom de navigateur Chrome ou Edge, sinon null (Firefox,
// Safari… ne les envoient pas)
function clientHints(agent) {
  if (/Firefox\/|FxiOS\//.test(agent)) return null;
  const chrome = /(?:Chrome|CriOS)\/(\d{2,4})\./.exec(agent)?.[1];
  if (!chrome) return null;
  const edge = /Edg(?:A|iOS)?\/(\d{2,4})\./.exec(agent)?.[1];
  const platform = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Windows/.test(agent) ? 'Windows'
    : /CrOS/.test(agent) ? 'Chrome OS' : /Macintosh|Mac OS X/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : null;
  return {
    'sec-ch-ua': edge
      ? `"Microsoft Edge";v="${edge}", "Chromium";v="${chrome}", "Not_A Brand";v="24"`
      : `"Google Chrome";v="${chrome}", "Chromium";v="${chrome}", "Not_A Brand";v="24"`,
    'sec-ch-ua-mobile': /Mobile/.test(agent) ? '?1' : '?0',
    ...(platform ? { 'sec-ch-ua-platform': `"${platform}"` } : {}),
  };
}

export function browserHeaders(lang, cookie, agent = DEFAULT_USER_AGENT) {
  const name = validUserAgent(agent) ? agent : DEFAULT_USER_AGENT;
  return {
    ...clientHints(name),
    'upgrade-insecure-requests': '1',
    'user-agent': name,
    accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'sec-fetch-site': 'none',
    'sec-fetch-mode': 'navigate',
    'sec-fetch-user': '?1',
    'sec-fetch-dest': 'document',
    'accept-encoding': 'gzip, deflate, br',
    'accept-language': LANGUAGES[lang] ?? LANGUAGES.en,
    ...(cookie ? { cookie } : {}),
  };
}

// Nom du service qui répond (en-tête « server » : « AkamaiGHost »,
// « cloudflare »…), pour savoir qui refuse ; lettres, chiffres et . _ / -
// seulement, 40 caractères au plus ; jamais rien d'autre de la réponse
export function serverName(headers) {
  return String(headers?.server ?? '').replace(/[^A-Za-z0-9 ._/-]/g, '').trim().slice(0, 40);
}

// Protection anti-robots qui exige un vrai navigateur (15 décembre 2026,
// Darty) : la page de refus fait exécuter du JavaScript et, au besoin,
// demande un captcha. Aucun en-tête ni nom de navigateur ne la passe, et
// Listo ne va pas plus loin (décision du propriétaire : le prix reste à
// taper à la main). Reconnue à ses en-têtes : 'datadome', 'cloudflare', ou
// null. Son nom va dans la ligne des journaux.
export const PROTECTIONS = { datadome: 'DataDome', cloudflare: 'Cloudflare' };
export function protectionOf(headers) {
  if (headers?.['x-datadome'] !== undefined || headers?.['x-datadome-cid'] !== undefined) return 'datadome';
  if (String(headers?.['cf-mitigated'] ?? '').toLowerCase() === 'challenge') return 'cloudflare';
  return null;
}

// Décodage du texte selon le jeu de caractères annoncé (UTF-8 sinon)
function decode(buffer, contentType) {
  const charset = /charset\s*=\s*["']?([\w-]+)/i.exec(contentType ?? '')?.[1]?.toLowerCase() ?? 'utf-8';
  try {
    return new TextDecoder(['iso-8859-1', 'latin1', 'windows-1252', 'iso-8859-15'].includes(charset) ? 'windows-1252' : 'utf-8').decode(buffer);
  } catch {
    return buffer.toString('utf8');
  }
}

// Lecture d'une réponse (HTTP/1.1 ou HTTP/2) : { status, headers, body }.
// source : le flux du corps ; stop() : coupe la connexion.
function readResponse({ status, headers, source, stop }, resolve, reject) {
  if (status >= 300 && status < 400) {
    stop();
    resolve({ status, headers, body: null });
    return;
  }
  const type = String(headers['content-type'] ?? '');
  if (status >= 200 && status < 300 && type && !/text\/html|application\/xhtml/i.test(type)) {
    stop();
    resolve({ status, headers, body: '' });
    return;
  }
  // Taille annoncée trop grande : inutile de lire
  if (Number(headers['content-length']) > FETCH_MAX_BYTES * 4) {
    stop();
    reject(new Error('too large'));
    return;
  }
  const encoding = String(headers['content-encoding'] ?? '').toLowerCase().trim();
  const stream = encoding === 'gzip' || encoding === 'x-gzip' ? source.pipe(zlib.createGunzip())
    : encoding === 'deflate' ? source.pipe(zlib.createInflate())
      : encoding === 'br' ? source.pipe(zlib.createBrotliDecompress())
        : source;
  const chunks = [];
  let size = 0;
  stream.on('data', (chunk) => {
    size += chunk.length;
    if (size > FETCH_MAX_BYTES) {
      // Page trop grande : on garde le début (le prix est presque
      // toujours en haut de la page) et on arrête de lire
      stream.destroy();
      stop();
      resolve({ status, headers, body: decode(Buffer.concat(chunks), type) });
      return;
    }
    chunks.push(chunk);
  });
  stream.on('end', () => {
    stop();
    resolve({ status, headers, body: decode(Buffer.concat(chunks), type) });
  });
  stream.on('error', reject);
  source.on('error', reject);
}

// Connexion chiffrée vers le site, adresse vérifiée par lookup (safeLookup)
// au moment de la connexion ; ALPN : HTTP/2 si le site le propose, comme un
// navigateur, sinon HTTP/1.1 sur la même connexion. tlsOptions : les tests
// seulement (certificat d'essai).
function connectTls(url, { signal, lookup, tlsOptions }) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({
      host: url.hostname,
      port: Number(url.port) || 443,
      servername: net.isIP(url.hostname) ? undefined : url.hostname,
      ALPNProtocols: ['h2', 'http/1.1'],
      lookup,
      ...tlsOptions,
    });
    const abort = () => socket.destroy(new Error('aborted'));
    signal.addEventListener('abort', abort, { once: true });
    socket.once('secureConnect', () => {
      signal.removeEventListener('abort', abort);
      resolve(socket);
    });
    socket.once('error', (err) => {
      signal.removeEventListener('abort', abort);
      reject(err);
    });
  });
}

// HTTP/2 sur la connexion déjà ouverte
function requestH2(url, socket, { signal, headers }) {
  return new Promise((resolve, reject) => {
    const session = http2.connect(url.origin, { createConnection: () => socket });
    const stop = () => {
      session.destroy();
      socket.destroy();
    };
    const fail = (err) => {
      stop();
      reject(err);
    };
    const abort = () => fail(new Error('aborted'));
    signal.addEventListener('abort', abort, { once: true });
    session.on('error', fail);
    const req = session.request({ ':method': 'GET', ':path': `${url.pathname}${url.search}`, ...headers });
    req.on('response', (h) => {
      const status = Number(h[':status']) || 0;
      readResponse({ status, headers: h, source: req, stop }, (value) => {
        signal.removeEventListener('abort', abort);
        resolve(value);
      }, fail);
    });
    req.on('error', fail);
    req.end();
  });
}

// HTTP/1.1 (sur la connexion chiffrée déjà ouverte, ou http simple)
function requestH1(url, { signal, lookup, headers, socket }) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http;
    const req = client.request(url, {
      method: 'GET',
      signal,
      ...(socket ? { createConnection: () => socket } : { lookup }),
      headers,
    }, (res) => {
      readResponse({ status: res.statusCode ?? 0, headers: res.headers, source: res, stop: () => res.destroy() }, resolve, reject);
    });
    req.on('error', reject);
    req.end();
  });
}

// Une seule requête (sans suivre les redirections) : { status, headers, body }
async function requestOnce(url, { signal, lang, lookup, cookie, agent, tlsOptions }) {
  const headers = browserHeaders(lang, cookie, agent);
  if (url.protocol !== 'https:') return requestH1(url, { signal, lookup, headers });
  const socket = await connectTls(url, { signal, lookup, tlsOptions });
  if (socket.alpnProtocol === 'h2') return requestH2(url, socket, { signal, headers });
  return requestH1(url, { signal, headers, socket });
}

// Lit une page. Renvoie { ok: true, html, url } ou { ok: false, reason }
// ('blocked' : le site a refusé, avec url, l'adresse qui a refusé,
// status, son code (0 : page « prouvez que vous n'êtes pas un robot »
// reconnue plus tard), server, le nom du service qui a répondu, et
// protection, la protection anti-robots reconnue (protectionOf) ou null ; 'failed' : page pas ouverte, adresse refusée, trop
// de redirections, pas une page HTML, sans rien dire de plus).
// options.lookup, anyPort et tlsOptions : résolution des noms, tous les
// ports, certificat d'essai (les tests seulement : jamais autre chose en
// production) ; options.lang : langue de l'installation ; options.agent :
// nom de navigateur choisi par l'Admin, sinon celui de Listo.
export async function fetchPage(link, { lang = 'fr', agent = DEFAULT_USER_AGENT, lookup = safeLookup, timeoutMs = FETCH_TIMEOUT_MS, anyPort = false, tlsOptions = {} } = {}) {
  let url = checkUrl(link, { anyPort });
  if (!url) return { ok: false, reason: 'failed' };
  url = amazonProductUrl(url) ?? url;
  const jar = new Map(); // cookies de cette lecture seulement
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  timer.unref?.();
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await requestOnce(url, { signal: controller.signal, lang, lookup, agent, tlsOptions, cookie: cookieHeader(jar, url) });
      keepCookies(jar, res.headers['set-cookie'], url);
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.location ? checkUrl(new URL(String(res.headers.location), url).href, { anyPort }) : null;
        if (!next) return { ok: false, reason: 'failed' };
        url = amazonProductUrl(next) ?? next;
        continue;
      }
      if ([401, 403, 429, 503].includes(res.status)) {
        const protection = protectionOf(res.headers);
        return {
          ok: false, reason: 'blocked', url: url.href, status: res.status, protection,
          // Nom du service qui a répondu, sinon celui de la protection
          server: serverName(res.headers) || (protection ? PROTECTIONS[protection] : ''),
        };
      }
      if (res.status < 200 || res.status >= 300) return { ok: false, reason: 'failed' };
      if (!res.body) return { ok: false, reason: 'failed' };
      return { ok: true, html: res.body, url: url.href };
    }
    return { ok: false, reason: 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  } finally {
    clearTimeout(timer);
  }
}
