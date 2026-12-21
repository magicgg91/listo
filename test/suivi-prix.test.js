// Suivi du prix d'un souhait (15 décembre 2026, design/suivi-prix,
// migration 70) : lecture du prix dans une page (server/price-read.js),
// lecture sûre de la page (server/price-fetch.js) et le service
// (server/price-watch.js : option de la liste, vérifications, historique,
// « Utiliser ce prix », baisse notifiée, réglages propres à chacun,
// synchronisation, « Vérifier »).

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import http2 from 'node:http2';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';
import { once } from 'node:events';
import { startTestApp, setupAdmin, addUser, login } from './helpers.js';
import { readPrice, amountToCents } from '../server/price-read.js';
import { fetchPage, checkUrl, isPublicAddress, safeLookup, amazonProductUrl, keepCookies, cookieHeader, browserHeaders, validUserAgent, serverName, protectionOf, DEFAULT_USER_AGENT } from '../server/price-fetch.js';
import { createPriceWatch } from '../server/price-watch.js';
import { openDatabase, schemaVersion } from '../server/db.js';
import * as mcp from './mcp-helpers.js';

const uuid = () => crypto.randomUUID();
const HOUR = 60 * 60 * 1000;

// --- Lecture du prix dans une page ---

test('lecture du prix : informations produit (JSON-LD), balises, microdonnées', () => {
  const jsonld = `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BreadcrumbList"},{"@type":"Product","name":"Jeu","offers":{"@type":"Offer","price":"34.90","priceCurrency":"EUR"}}]}</script></head></html>`;
  assert.deepEqual(readPrice(jsonld, { currency: 'EUR' }), { cents: 3490, method: 'jsonld' });
  const aggregate = '<script type="application/ld+json">[{"@type":["Product"],"offers":{"@type":"AggregateOffer","lowPrice":19.5,"highPrice":30,"priceCurrency":"EUR"}}]</script>';
  assert.deepEqual(readPrice(aggregate, { currency: 'EUR' }), { cents: 1950, method: 'jsonld' });
  const meta = '<meta content="12.99" property="product:price:amount"><meta property="product:price:currency" content="EUR">';
  assert.deepEqual(readPrice(meta, { currency: 'EUR' }), { cents: 1299, method: 'meta' });
  const micro = '<div itemscope><span itemprop="price" content="7.50">7,50 €</span><meta itemprop="priceCurrency" content="EUR"></div>';
  assert.deepEqual(readPrice(micro, { currency: 'EUR' }), { cents: 750, method: 'microdata' });
});

test('lecture du prix : plateformes connues et Amazon', () => {
  const woo = '<p class="price"><del><span class="woocommerce-Price-amount amount"><bdi>39,90&nbsp;<span class="woocommerce-Price-currencySymbol">&euro;</span></bdi></span></del> <ins><span class="woocommerce-Price-amount amount"><bdi>29,90&nbsp;<span class="woocommerce-Price-currencySymbol">&euro;</span></bdi></span></ins></p>';
  assert.deepEqual(readPrice(woo, { currency: 'EUR' }), { cents: 2990, method: 'woocommerce' });
  const presta = '<div class="product-prices"><span class="current-price-value" content="15.2">15,20 €</span></div>';
  assert.deepEqual(readPrice(presta, { currency: 'EUR' }), { cents: 1520, method: 'prestashop' });
  const magento = '<span id="product-price-12" data-price-amount="89" data-price-type="finalPrice" class="price-wrapper">';
  assert.deepEqual(readPrice(magento, { currency: 'EUR' }), { cents: 8900, method: 'magento' });
  const shopify = '<script>var meta = {};\nwindow.ShopifyAnalytics = {}; ShopifyAnalytics.meta = {"product":{"id":1,"variants":[{"id":2,"price":2450}]},"page":{}};\nfor (var attr in meta) {}</script><script>Shopify.currency = {"active":"EUR","rate":"1.0"};</script>';
  assert.deepEqual(readPrice(shopify, { currency: 'EUR' }), { cents: 2450, method: 'shopify' });
  const amazon = '<div id="corePriceDisplay_desktop_feature_div"><span class="a-price priceToPay"><span class="a-offscreen">34,90&nbsp;€</span><span aria-hidden="true">34,90€</span></span></div><div>Autres vendeurs à partir de 31,00 €</div>';
  assert.deepEqual(readPrice(amazon, { host: 'amazon.fr', currency: 'EUR' }), { cents: 3490, method: 'amazon' });
  // La méthode qui a marché la fois d'avant est essayée d'abord
  assert.equal(readPrice(`${micro()}${jsonldPrice('20.00')}`, { currency: 'EUR', preferred: 'microdata' }).method, 'microdata');
});
const micro = () => '<span itemprop="price" content="10.00"></span>';
const jsonldPrice = (price) => `<script type="application/ld+json">{"@type":"Product","offers":{"price":"${price}","priceCurrency":"EUR"}}</script>`;

test('lecture du prix : texte de la page seulement sans hésitation, autre monnaie refusée, site qui refuse', () => {
  assert.deepEqual(readPrice('<body><h1>Vélo</h1><p class="x">Prix : 149,00 €</p><p>149,00 €</p></body>', { currency: 'EUR' }), { cents: 14900, method: 'text' });
  assert.deepEqual(readPrice('<body><p>149,00 €</p><p>Livraison 4,99 €</p></body>', { currency: 'EUR' }), { error: 'missing' });
  assert.deepEqual(readPrice('<body><p>Rien à vendre ici.</p></body>', { currency: 'EUR' }), { error: 'missing' });
  assert.deepEqual(readPrice(jsonld('25.00', 'USD'), { currency: 'EUR' }), { error: 'currency' });
  assert.deepEqual(readPrice('<html><form action="/errors/validateCaptcha"></form></html>', { host: 'amazon.fr', currency: 'EUR' }), { error: 'blocked' });
  assert.deepEqual(readPrice('', { currency: 'EUR' }), { error: 'missing' });
  // Montants
  for (const [text, cents] of [['34,90', 3490], ['1 234,56', 123456], ['1,234.56', 123456], ['12,5', 1250], ['0,99', 99], ['abc', null], ['-3', null], ['0', null], ['999999999', null]]) {
    assert.equal(amountToCents(text), cents, text);
  }
});
const jsonld = (price, currency) => `<script type="application/ld+json">{"@type":"Product","offers":{"price":"${price}","priceCurrency":"${currency}"}}</script>`;

// --- Lecture sûre de la page ---

test('adresses : publiques seulement, ports 80 et 443, ni identifiant ni nom local', async () => {
  for (const address of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '224.0.0.1']) {
    assert.equal(isPublicAddress(address), false, address);
  }
  for (const address of ['93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946']) assert.equal(isPublicAddress(address), true, address);
  for (const link of ['http://127.0.0.1/', 'http://[::1]/', 'https://192.168.1.10/prix', 'https://exemple.fr:8080/', 'https://u:p@exemple.fr/', 'ftp://exemple.fr/', 'http://localhost/', 'http://nas.local/', 'javascript:alert(1)']) {
    assert.equal(checkUrl(link), null, link);
  }
  assert.ok(checkUrl('https://www.exemple-jouets.fr/jeu'));
  // Un nom qui mène à la machine elle-même : refusé à la résolution
  const err = await new Promise((resolve) => safeLookup('localhost', {}, (e) => resolve(e)));
  assert.equal(err?.code, 'EREFUSED_ADDRESS');
  // Et la lecture répond « failed », sans dire pourquoi
  assert.deepEqual(await fetchPage('http://localhost/'), { ok: false, reason: 'failed' });
  assert.deepEqual(await fetchPage('http://10.0.0.1/'), { ok: false, reason: 'failed' });
});

test('lecture d\'une page : redirections limitées et revérifiées, refus du site, taille, décompression', async (t) => {
  const seenCookies = [];
  let seenHeaders = null;
  const server = http.createServer((req, res) => {
    const port = server.address().port;
    if (req.url === '/prix') {
      seenHeaders = req.rawHeaders.filter((_, i) => i % 2 === 0).map((name) => name.toLowerCase());
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip' });
      return res.end(zlib.gzipSync(jsonldPrice('34.90')));
    }
    if (req.url === '/redir') { res.writeHead(302, { location: '/prix' }); return res.end(); }
    if (req.url.startsWith('/boucle')) { res.writeHead(301, { location: `/boucle${req.url.length}` }); return res.end(); }
    if (req.url === '/vers-local') { res.writeHead(302, { location: `http://127.0.0.1:${port}/prix` }); return res.end(); }
    if (req.url === '/refus') { res.writeHead(403); return res.end('non'); }
    // Protection anti-robots (DataDome, comme Darty) : page qui exige un vrai navigateur
    if (req.url === '/datadome') { res.writeHead(403, { 'x-datadome': 'protected', 'x-datadome-cid': 'abc' }); return res.end('<p>Please enable JS</p>'); }
    // Un cookie posé au premier passage, redemandé après la redirection
    if (req.url === '/cookie') { res.writeHead(302, { location: '/cookie-lu', 'set-cookie': ['session=abc; Path=/; HttpOnly', 'ailleurs=x; Domain=autre-site.test'] }); return res.end(); }
    if (req.url === '/cookie-lu') {
      seenCookies.push(req.headers.cookie ?? '');
      if (req.headers.cookie !== 'session=abc') { res.writeHead(503); return res.end('non'); }
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end(jsonldPrice('19.99'));
    }
    if (req.url === '/image') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end('x'); }
    if (req.url === '/gros') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.write(jsonldPrice('12.00'));
      res.end('x'.repeat(3 * 1024 * 1024));
      return undefined;
    }
    res.writeHead(404);
    return res.end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const port = server.address().port;
  // Le nom « boutique.test » mène au serveur d'essai (seuls les tests
  // remplacent la résolution des noms et acceptent un autre port)
  const lookup = (host, options, done) => (options.all ? done(null, [{ address: '127.0.0.1', family: 4 }]) : done(null, '127.0.0.1', 4));
  const get = (path) => fetchPage(`http://boutique.test:${port}${path}`, { lookup, anyPort: true });
  const page = await get('/prix');
  assert.equal(page.ok, true);
  assert.deepEqual(readPrice(page.html, { currency: 'EUR' }), { cents: 3490, method: 'jsonld' });
  // Les en-têtes d'un navigateur qui ouvre une page, dans son ordre ; ni
  // cookie au départ, ni rien de Listo
  assert.deepEqual(seenHeaders.filter((name) => !['host', 'connection'].includes(name)), [
    'sec-ch-ua', 'sec-ch-ua-mobile', 'sec-ch-ua-platform', 'upgrade-insecure-requests', 'user-agent', 'accept',
    'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-user', 'sec-fetch-dest', 'accept-encoding', 'accept-language',
  ]);
  assert.equal((await get('/redir')).ok, true);
  assert.deepEqual(await get('/boucle'), { ok: false, reason: 'failed' });
  assert.deepEqual(await get('/vers-local'), { ok: false, reason: 'failed' }, 'redirection vers la machine elle-même');
  // Un refus dit l'adresse qui a refusé et son code (rien d'autre)
  assert.deepEqual(await get('/refus'), { ok: false, reason: 'blocked', url: `http://boutique.test:${port}/refus`, status: 403, protection: null, server: '' });
  // Protection anti-robots reconnue, nommée faute d'en-tête Server
  assert.deepEqual(await get('/datadome'), { ok: false, reason: 'blocked', url: `http://boutique.test:${port}/datadome`, status: 403, protection: 'datadome', server: 'DataDome' });
  // Cookies d'une seule lecture : renvoyés au même site après la
  // redirection, jamais ceux annoncés pour un autre site, jamais gardés
  assert.equal((await get('/cookie')).ok, true);
  assert.deepEqual(seenCookies, ['session=abc']);
  await get('/cookie-lu');
  assert.deepEqual(seenCookies, ['session=abc', ''], 'rien de gardé d\'une lecture à l\'autre');
  assert.deepEqual(await get('/image'), { ok: false, reason: 'failed' });
  assert.deepEqual(await get('/absente'), { ok: false, reason: 'failed' });
  const big = await get('/gros');
  assert.equal(big.ok, true, 'le début d\'une page trop grande est lu');
  assert.ok(big.html.length <= 1.5 * 1024 * 1024);
});

test('en-têtes : un navigateur ordinaire, cohérent, rien du compte', () => {
  const fr = browserHeaders('fr', null);
  assert.match(fr['user-agent'], /Chrome\/131\./);
  assert.match(fr['sec-ch-ua'], /"Google Chrome";v="131"/);
  assert.equal(fr['sec-fetch-mode'], 'navigate');
  assert.equal(fr['accept-language'].split(',')[0], 'fr-FR');
  assert.equal(fr.cookie, undefined);
  assert.equal(browserHeaders('en', 'a=1').cookie, 'a=1');
  assert.equal(browserHeaders('en', null)['accept-language'].split(',')[0], 'en-GB');
  assert.ok(!JSON.stringify(fr).toLowerCase().includes('listo'));
});

test('nom de navigateur choisi par l\'Admin : en-têtes qui vont avec, valeur contrôlée', () => {
  const firefox = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
  const ff = browserHeaders('fr', null, firefox);
  assert.equal(ff['user-agent'], firefox);
  assert.equal(ff['sec-ch-ua'], undefined, 'Firefox n\'envoie pas sec-ch-ua');
  assert.equal(ff['sec-fetch-mode'], 'navigate');
  const edge = browserHeaders('fr', null, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 Edg/132.0.0.0');
  assert.equal(edge['sec-ch-ua'], '"Microsoft Edge";v="132", "Chromium";v="132", "Not_A Brand";v="24"');
  assert.equal(edge['sec-ch-ua-platform'], '"macOS"');
  const android = browserHeaders('fr', null, 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36');
  assert.equal(android['sec-ch-ua-mobile'], '?1');
  assert.equal(android['sec-ch-ua-platform'], '"Android"');
  // Valeur mal formée : celle de Listo
  assert.equal(browserHeaders('fr', null, 'abc\r\nX: 1')['user-agent'], DEFAULT_USER_AGENT);
  assert.equal(validUserAgent('court'), false);
  assert.equal(validUserAgent('é'.repeat(10)), false);
  assert.equal(validUserAgent('x'.repeat(201)), false);
  assert.equal(validUserAgent(firefox), true);
  // Protections anti-robots reconnues à leurs en-têtes
  assert.equal(protectionOf({ 'x-datadome': 'protected' }), 'datadome');
  assert.equal(protectionOf({ 'x-datadome-cid': 'x' }), 'datadome');
  assert.equal(protectionOf({ 'cf-mitigated': 'challenge' }), 'cloudflare');
  assert.equal(protectionOf({ server: 'AkamaiGHost' }), null);
  assert.equal(protectionOf(undefined), null);
  // Nom du service qui refuse : quelques caractères simples, rien d'autre
  assert.equal(serverName({ server: 'AkamaiGHost' }), 'AkamaiGHost');
  assert.equal(serverName({ server: '<b>x</b>;"y"' }), 'bx/by');
  assert.equal(serverName({}), '');
  assert.equal(serverName({ server: 'a'.repeat(80) }).length, 40);
});

test('lecture chiffrée : HTTP/2 quand le site le propose, sinon HTTP/1.1 ; nom du service qui refuse', async (t) => {
  // Certificat d'essai fabriqué pour ce test (jamais gardé dans le dépôt)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'listo-tls-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '1',
    '-subj', '/CN=boutique.test', '-addext', 'subjectAltName=DNS:boutique.test',
    '-keyout', path.join(dir, 'key.pem'), '-out', path.join(dir, 'cert.pem')], { stdio: 'ignore' });
  const key = fs.readFileSync(path.join(dir, 'key.pem'));
  const cert = fs.readFileSync(path.join(dir, 'cert.pem'));
  const seen = [];
  const handler = (req, res) => {
    seen.push({ version: req.httpVersion, agent: req.headers['user-agent'], hints: req.headers['sec-ch-ua'] ?? null });
    if (req.url === '/refus') {
      res.writeHead(403, { server: 'AkamaiGHost', 'content-type': 'text/html' });
      return res.end('<html>Access Denied</html>');
    }
    if (req.url === '/redir') {
      res.writeHead(302, { location: '/prix', 'set-cookie': 'session=abc' });
      return res.end();
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'br' });
    return res.end(zlib.brotliCompressSync(jsonldPrice('59.99')));
  };
  const h2server = http2.createSecureServer({ key, cert, allowHTTP1: true }, handler);
  const h1server = https.createServer({ key, cert }, handler);
  for (const server of [h2server, h1server]) {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
  }
  const lookup = (host, options, done) => (options.all ? done(null, [{ address: '127.0.0.1', family: 4 }]) : done(null, '127.0.0.1', 4));
  const get = (server, pathname, options = {}) => fetchPage(`https://boutique.test:${server.address().port}${pathname}`, { lookup, anyPort: true, tlsOptions: { ca: cert }, ...options });
  const viaH2 = await get(h2server, '/redir');
  assert.equal(viaH2.ok, true);
  assert.deepEqual(readPrice(viaH2.html, { currency: 'EUR' }), { cents: 5999, method: 'jsonld' });
  assert.deepEqual(seen.map((s) => s.version), ['2.0', '2.0'], 'HTTP/2, redirection comprise');
  assert.equal(seen[0].agent, DEFAULT_USER_AGENT);
  assert.match(seen[0].hints, /"Google Chrome";v="131"/);
  const viaH1 = await get(h1server, '/prix', { agent: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0' });
  assert.equal(viaH1.ok, true);
  assert.equal(seen.at(-1).version, '1.1', 'pas de HTTP/2 proposé : HTTP/1.1');
  assert.match(seen.at(-1).agent, /Firefox\/133/);
  assert.equal(seen.at(-1).hints, null);
  assert.deepEqual(await get(h2server, '/refus'), { ok: false, reason: 'blocked', url: `https://boutique.test:${h2server.address().port}/refus`, status: 403, protection: null, server: 'AkamaiGHost' });
  // Certificat inconnu : refusé, comme une page qui ne répond pas
  assert.deepEqual(await fetchPage(`https://boutique.test:${h2server.address().port}/prix`, { lookup, anyPort: true }), { ok: false, reason: 'failed' });
});

test('Amazon : adresse propre du produit ; cookies gardés pour le seul site qui les pose', () => {
  const clean = (link) => amazonProductUrl(new URL(link))?.href ?? null;
  assert.equal(clean('https://www.amazon.fr/LEGO-Jeu/dp/b0abcdefgh/ref=sr_1_3?crid=X&keywords=lego&th=1'), 'https://www.amazon.fr/dp/B0ABCDEFGH');
  assert.equal(clean('https://www.amazon.fr/gp/product/B0ABCDEFGH?psc=1'), 'https://www.amazon.fr/dp/B0ABCDEFGH');
  assert.equal(clean('https://www.amazon.co.uk/gp/aw/d/B0ABCDEFGH/'), 'https://www.amazon.co.uk/dp/B0ABCDEFGH');
  assert.equal(clean('https://www.amazon.fr/dp/B0ABCDEFGH'), null, 'déjà propre');
  assert.equal(clean('https://www.amazon.fr/s?k=lego'), null, 'pas un produit');
  assert.equal(clean('https://amzn.eu/d/abc1234'), null, 'lien court : suivi tel quel');
  assert.equal(clean('https://www.notamazon.fr/dp/B0ABCDEFGH'), null);
  assert.equal(clean('https://amazon.fr.exemple.com/dp/B0ABCDEFGH'), null, 'jamais un autre site');

  const jar = new Map();
  const site = new URL('https://www.amazon.fr/dp/B0ABCDEFGH');
  keepCookies(jar, [
    'session-id=123; Domain=.amazon.fr; Path=/; Secure',
    'i18n=fr; Path=/',
    'pistage=1; Domain=exemple.com',
    'trop=1; Domain=fr',
    'vide=; Path=/',
    `gros=${'x'.repeat(5000)}`,
  ], site);
  assert.deepEqual([...jar.keys()].sort(), ['amazon.fr|session-id', 'www.amazon.fr|i18n']);
  assert.equal(cookieHeader(jar, site), 'session-id=123; i18n=fr');
  assert.equal(cookieHeader(jar, new URL('https://smile.amazon.fr/')), 'session-id=123', 'domaine parent seulement');
  assert.equal(cookieHeader(jar, new URL('https://exemple.com/')), null, 'jamais à un autre site');
  keepCookies(jar, 'session-id=; Domain=amazon.fr; Max-Age=0', site);
  assert.equal(cookieHeader(jar, site), 'i18n=fr', 'cookie effacé');
  for (let n = 0; n < 50; n += 1) keepCookies(jar, `c${n}=1`, site);
  assert.equal(jar.size, 30, '30 cookies au plus');
});

// --- Le service ---

// Un foyer : Gabriel (Admin, propriétaire), Léa (« Peut modifier »), Tom
// (« Lecture seule »), Zoé (bénéficiaire, compte), Max (pas membre)
async function household(t) {
  const pages = new Map();
  const asked = [];
  const priceRequest = async (link) => {
    asked.push(link);
    const page = pages.get(link);
    if (page === undefined) return { ok: false, reason: 'failed' };
    if (page === 'blocked') return { ok: false, reason: 'blocked' };
    return { ok: true, html: page, url: link };
  };
  const app = await startTestApp(t, { priceRequest });
  const people = { gabriel: { client: await setupAdmin(app), id: 1 } };
  for (const [username, name] of [['lea', 'Léa'], ['tom', 'Tom'], ['zoe', 'Zoé'], ['max', 'Max']]) {
    const id = await addUser(app.db, { username, password: `MotDePasse-${username}` });
    app.db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(name, id);
    const client = app.client();
    await login(client, username, `MotDePasse-${username}`);
    people[username] = { client, id };
  }
  const one = async (who, op) => {
    const res = await people[who].client.post('/api/ops', { ops: [{ id: uuid(), ...op }] });
    assert.equal(res.status, 200, res.text);
    return res.body.results[0];
  };
  const ok = async (who, op) => {
    const res = await one(who, op);
    assert.equal(res.status, 200, JSON.stringify(res));
    return res;
  };
  const listId = uuid();
  await ok('gabriel', { type: 'list.create', listId, name: 'Envies de Zoé', listType: 'wishes', forUserId: people.zoe.id });
  const share = await people.gabriel.client.request('PUT', `/api/lists/${listId}/members`, {
    userIds: [people.lea.id, people.tom.id, people.zoe.id], access: { [people.lea.id]: 'modification', [people.tom.id]: 'lecture' },
  });
  assert.equal(share.status, 200, share.text);
  const LINK = 'https://www.exemple-jouets.fr/jeu';
  const itemId = uuid();
  await ok('gabriel', { type: 'item.create', listId, itemId, name: 'Jeu de construction', link: LINK, priceCents: 3990 });
  const sync = async (who) => (await people[who].client.get('/api/sync')).body;
  const tick = async (hours = 0) => {
    app.clock.now += hours * HOUR;
    await app.ctx.prices.tick();
  };
  const inbox = (who) => app.db.prepare("SELECT text_key, params FROM inbox WHERE user_id = ? AND category = 'prices'").all(people[who].id);
  const price = () => app.db.prepare('SELECT price_cents FROM items WHERE id = ?').pluck().get(itemId);
  const history = () => app.db.prepare('SELECT cents FROM price_history WHERE item_id = ? ORDER BY id').pluck().all(itemId);
  return { app, people, one, ok, listId, itemId, LINK, pages, asked, sync, tick, inbox, price, history };
}

test('migrations 70 à 72 : tables du suivi, catégorie « prices » acceptée par la page Notifications, réglage de l\'Admin', async () => {
  const db = openDatabase(':memory:');
  assert.equal(schemaVersion(db), 74);
  for (const table of ['price_watch', 'price_history', 'price_sites', 'price_alerts', 'price_settings']) {
    assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table), table);
  }
  const columns = db.prepare('PRAGMA table_info(lists)').all().map((c) => c.name);
  assert.ok(columns.includes('price_watch') && columns.includes('price_every'));
  assert.ok(db.prepare('PRAGMA table_info(push_settings)').all().some((c) => c.name === 'prices'));
  const userId = await addUser(db, { username: 'gabriel', password: 'MotDePasse-gabriel' });
  db.prepare("INSERT INTO inbox (user_id, num, category, text_key, created_at, updated_at) VALUES (?, 1, 'prices', 'price.drop', 'now', 'now')").run(userId);
  assert.throws(() => db.prepare("INSERT INTO inbox (user_id, num, category, text_key, created_at, updated_at) VALUES (?, 2, 'autre', 'x', 'now', 'now')").run(userId));
  assert.throws(() => db.prepare("INSERT INTO lists (id, name, type, owner_id, price_every, created_at, updated_at) VALUES ('l', 'L', 'wishes', ?, 5, 'now', 'now')").run(userId));
  // Migration 72 : protection anti-robots du dernier refus, valeurs connues seulement
  assert.ok(db.prepare('PRAGMA table_info(price_watch)').all().some((c) => c.name === 'protection'));
  // Réglage de l'Admin : une seule ligne, 200 caractères au plus
  db.prepare("INSERT INTO price_settings (id, user_agent, updated_at) VALUES (1, 'Mozilla/5.0', 'now')").run();
  assert.throws(() => db.prepare("INSERT INTO price_settings (id, user_agent, updated_at) VALUES (2, '', 'now')").run());
  assert.throws(() => db.prepare('UPDATE price_settings SET user_agent = ?').run('x'.repeat(201)));
});

test('option de la liste : propriétaire seulement, listes d\'envies seulement, de 6 heures à 30 jours', async (t) => {
  const h = await household(t);
  let list = (await h.sync('lea')).lists.find((l) => l.id === h.listId);
  assert.equal(list.priceWatch, false);
  assert.equal(list.priceEvery, 12);
  assert.equal((await h.one('lea', { type: 'list.update', listId: h.listId, priceWatch: true })).status, 403);
  for (const priceEvery of [5, 721, 1.5, '12']) {
    assert.equal((await h.one('gabriel', { type: 'list.update', listId: h.listId, priceEvery })).status, 400, String(priceEvery));
  }
  assert.equal((await h.one('gabriel', { type: 'list.update', listId: h.listId, priceWatch: 'oui' })).status, 400);
  await h.ok('gabriel', { type: 'list.update', listId: h.listId, priceWatch: true, priceEvery: 48 });
  list = (await h.sync('tom')).lists.find((l) => l.id === h.listId);
  assert.equal(list.priceWatch, true);
  assert.equal(list.priceEvery, 48);
  // Une liste de tâches : refusé ; et pas de champ priceWatch
  const tasks = uuid();
  assert.equal((await h.one('gabriel', { type: 'list.create', listId: tasks, name: 'T', listType: 'tasks', priceWatch: true })).status, 400);
  await h.ok('gabriel', { type: 'list.create', listId: tasks, name: 'T', listType: 'tasks' });
  assert.equal((await h.sync('gabriel')).lists.find((l) => l.id === tasks).priceWatch, undefined);
  assert.ok(h.app.logs.some((line) => line.includes('price_watch_changed')));
});

test('aucune lecture tant que la liste ne suit pas les prix', async (t) => {
  const h = await household(t);
  h.pages.set(h.LINK, jsonldPrice('34.90'));
  await h.tick();
  assert.deepEqual(h.asked, []);
  assert.deepEqual((await h.sync('gabriel')).prices.items, {});
});

test('premier relevé, « Utiliser ce prix », baisse notifiée à chaque membre qui la veut, jamais une hausse', async (t) => {
  const h = await household(t);
  h.pages.set(h.LINK, jsonldPrice('34.90'));
  await h.ok('gabriel', { type: 'list.update', listId: h.listId, priceWatch: true });
  await h.tick();
  assert.deepEqual(h.asked, [h.LINK]);
  assert.deepEqual(h.history(), [3490]);
  assert.equal(h.price(), 3990, 'le prix indicatif attend la réponse');
  let seen = (await h.sync('zoe')).prices.items[h.itemId];
  assert.equal(seen.status, 'ok');
  assert.equal(seen.foundCents, 3490);
  assert.equal(seen.follow, null);
  assert.equal(seen.host, 'exemple-jouets.fr');
  assert.equal(seen.history.length, 1);
  // Lecture seule : ne répond pas à la question ; « Peut modifier » : oui
  assert.equal((await h.one('tom', { type: 'price.follow', itemId: h.itemId, follow: true })).status, 403);
  assert.equal((await h.one('max', { type: 'price.follow', itemId: h.itemId, follow: true })).status, 404);
  await h.ok('lea', { type: 'price.follow', itemId: h.itemId, follow: true });
  assert.equal(h.price(), 3490);
  // Pas encore l'heure : rien n'est relu
  await h.tick(1);
  assert.equal(h.asked.length, 1);
  // Même prix : pas de nouvelle ligne d'historique
  await h.tick(14);
  assert.equal(h.asked.length, 2);
  assert.deepEqual(h.history(), [3490]);
  // Tom ne veut plus être prévenu pour cette liste ; Léa non plus, mais
  // « Oui » pour ce souhait
  await h.ok('tom', { type: 'price.alert', targetType: 'list', targetId: h.listId, alert: false });
  await h.ok('lea', { type: 'price.alert', targetType: 'list', targetId: h.listId, alert: false });
  await h.ok('lea', { type: 'price.alert', targetType: 'item', targetId: h.itemId, alert: true });
  // Baisse
  h.pages.set(h.LINK, jsonldPrice('29.90'));
  await h.tick(14);
  assert.deepEqual(h.history(), [3490, 2990]);
  assert.equal(h.price(), 2990, 'le prix indicatif suit le relevé');
  assert.equal(h.inbox('gabriel').length, 1);
  assert.deepEqual(JSON.parse(h.inbox('gabriel')[0].params), { item: 'Jeu de construction', list: 'Envies de Zoé', cents: 2990, diff: 500, currency: 'EUR' });
  assert.equal(h.inbox('zoe').length, 1, 'le bénéficiaire aussi : un prix n\'est pas une réservation');
  assert.equal(h.inbox('lea').length, 1, 'réglage du souhait : oui');
  assert.equal(h.inbox('tom').length, 0, 'réglage de la liste : non');
  assert.equal(h.inbox('max').length, 0);
  // La page Notifications : « Jeu de construction : 29,90 € (−5,00 €) »
  const rows = (await h.people.zoe.client.get('/api/inbox')).body.rows;
  const row = rows.find((r) => r.kind === 'prices');
  assert.equal(row.text, 'Jeu de construction : 29,90 € (−5,00 €)');
  assert.equal(row.sub, 'Prix en baisse · Envies de Zoé');
  // Hausse : rien n'est notifié
  h.pages.set(h.LINK, jsonldPrice('31.00'));
  await h.tick(14);
  assert.deepEqual(h.history(), [3490, 2990, 3100]);
  assert.equal(h.inbox('gabriel').length, 1);
  // Réglages : chacun les siens seulement
  const lea = (await h.sync('lea')).prices.alerts;
  assert.deepEqual(lea, { lists: { [h.listId]: false }, items: { [h.itemId]: true } });
  assert.deepEqual((await h.sync('gabriel')).prices.alerts, { lists: {}, items: {} });
  // Catégorie « Baisses de prix » coupée : rien
  const settings = await h.people.gabriel.client.request('PUT', '/api/push/settings', { prices: false });
  assert.equal(settings.status, 200, settings.text);
  h.pages.set(h.LINK, jsonldPrice('20.00'));
  await h.tick(14);
  assert.equal(h.inbox('gabriel').length, 1);
  assert.equal(h.inbox('zoe').length, 2);
});

test('« Non merci », lien changé, échec de lecture, liste archivée, synchronisation des seuls membres', async (t) => {
  const h = await household(t);
  h.pages.set(h.LINK, jsonldPrice('34.90'));
  await h.ok('gabriel', { type: 'list.update', listId: h.listId, priceWatch: true });
  await h.tick();
  await h.ok('gabriel', { type: 'price.follow', itemId: h.itemId, follow: false });
  h.pages.set(h.LINK, jsonldPrice('30.00'));
  await h.tick(14);
  assert.equal(h.price(), 3990, '« Non merci » : le prix reste à la main');
  assert.equal((await h.sync('gabriel')).prices.items[h.itemId].foundCents, 3000);
  // Un autre lien : l'historique repart de zéro et la question revient
  const OTHER = 'https://www.amazon.fr/dp/B0EXEMPLE';
  h.pages.set(OTHER, 'blocked');
  await h.ok('gabriel', { type: 'item.update', itemId: h.itemId, link: OTHER });
  assert.equal((await h.sync('gabriel')).prices.items[h.itemId], undefined, 'pas encore relu');
  await h.tick(0.02);
  const state = (await h.sync('gabriel')).prices.items[h.itemId];
  assert.equal(state.status, 'blocked');
  assert.equal(state.host, 'amazon.fr');
  assert.equal(state.foundCents, null);
  assert.equal(state.follow, null);
  assert.deepEqual(h.history(), []);
  assert.equal((await h.one('gabriel', { type: 'price.follow', itemId: h.itemId, follow: true })).status, 409);
  // Max ne voit rien de la liste
  assert.deepEqual((await h.sync('max')).prices.items, {});
  assert.equal((await h.one('max', { type: 'price.alert', targetType: 'list', targetId: h.listId, alert: false })).status, 404);
  // Liste archivée : plus rien n'est lu ni envoyé
  await h.ok('gabriel', { type: 'list.archive', listId: h.listId, archived: true });
  const before = h.asked.length;
  await h.tick(30);
  assert.equal(h.asked.length, before);
  assert.deepEqual((await h.sync('gabriel')).prices.items, {});
});

test('« Vérifier » : qui peut modifier, liste qui suit les prix, 20 par heure', async (t) => {
  const h = await household(t);
  h.pages.set(h.LINK, jsonldPrice('34.90'));
  const check = (who) => h.people[who].client.post(`/api/items/${h.itemId}/price-check`, {});
  assert.equal((await check('gabriel')).status, 409, 'liste qui ne suit pas les prix');
  await h.ok('gabriel', { type: 'list.update', listId: h.listId, priceWatch: true });
  assert.equal((await check('tom')).status, 403);
  assert.equal((await check('max')).status, 404);
  const res = await check('lea');
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.price.foundCents, 3490);
  assert.deepEqual(Object.keys(res.body.price).sort(), ['checkedAt', 'follow', 'foundCents', 'history', 'host', 'method', 'protected', 'status']);
  for (let i = 1; i < 20; i++) assert.equal((await check('lea')).status, 200);
  assert.equal((await check('lea')).status, 429);
  assert.equal((await check('gabriel')).status, 200, 'chaque compte a son plafond');
});

test('réglages d\'une personne qui ne voit plus la liste : effacés au ménage', async (t) => {
  const h = await household(t);
  await h.ok('tom', { type: 'price.alert', targetType: 'list', targetId: h.listId, alert: false });
  await h.ok('tom', { type: 'price.alert', targetType: 'item', targetId: h.itemId, alert: false });
  const count = () => h.app.db.prepare('SELECT COUNT(*) FROM price_alerts WHERE user_id = ?').pluck().get(h.people.tom.id);
  assert.equal(count(), 2);
  assert.equal(h.app.ctx.prices.prune(), 0);
  const res = await h.people.tom.client.post(`/api/lists/${h.listId}/leave`, {});
  assert.equal(res.status, 200, res.text);
  assert.equal(h.app.ctx.prices.prune(), 2);
  assert.equal(count(), 0);
});

test('assistants IA : read_list donne le prix suivi en lecture seule, jamais les réglages d\'une personne', async (t) => {
  const h = await mcp.household(t);
  const listId = uuid();
  const itemId = uuid();
  const other = uuid();
  const LINK = 'https://www.exemple-jouets.fr/jeu';
  const ops = (list) => h.gabriel.post('/api/ops', { ops: list.map((op) => ({ id: uuid(), ...op })) });
  await ops([
    { type: 'list.create', listId, name: 'Envies', listType: 'wishes', forName: 'Zoé' },
    { type: 'item.create', listId, itemId, name: 'Jeu', link: LINK, priceCents: 3990 },
    { type: 'item.create', listId, itemId: other, name: 'Livre', link: 'https://www.amazon.fr/dp/B0' },
  ]);
  // Relevés écrits directement (la lecture des pages est testée plus haut)
  const now = new Date().toISOString();
  const save = h.app.db.prepare("INSERT INTO price_watch (item_id, link, status, host, method, found_cents, follow, checked_at, next_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  save.run(itemId, LINK, 'ok', 'exemple-jouets.fr', 'jsonld', 3490, 1, now, now);
  save.run(other, 'https://www.amazon.fr/dp/B0', 'blocked', 'amazon.fr', null, null, null, now, now);
  h.app.db.prepare('INSERT INTO price_history (item_id, cents, at) VALUES (?, ?, ?), (?, ?, ?)').run(itemId, 3990, '2026-11-01T08:00:00.000Z', itemId, 3490, '2026-11-20T08:00:00.000Z');
  h.app.db.prepare("INSERT INTO price_alerts (user_id, target_type, target_id, alert) VALUES (1, 'list', ?, 0)").run(listId);
  const { access_token: token } = await mcp.connect(h, h.gabriel, mcp.PASSWORD, { scope: 'read' });
  const claude = mcp.claude(h, token);
  // Liste qui ne suit pas les prix : rien
  let read = mcp.data(await claude.tool('read_list', { list_id: listId }));
  assert.equal(read.list.price_watch, undefined);
  assert.ok(read.items.every((item) => !('price_tracking' in item)));
  await ops([{ type: 'list.update', listId, priceWatch: true, priceEvery: 24 }]);
  read = mcp.data(await claude.tool('read_list', { list_id: listId }));
  assert.equal(read.list.price_watch, true);
  assert.equal(read.list.price_every_hours, 24);
  const jeu = read.items.find((item) => item.id === itemId);
  assert.deepEqual(jeu.price_tracking, {
    status: 'ok', site: 'exemple-jouets.fr', checked_at: now,
    history: [{ price: 39.9, date: '2026-11-01T08:00:00.000Z' }, { price: 34.9, date: '2026-11-20T08:00:00.000Z' }],
  });
  const livre = read.items.find((item) => item.id === other);
  assert.deepEqual(Object.keys(livre.price_tracking), ['status', 'site', 'checked_at', 'history']);
  assert.equal(livre.price_tracking.status, 'blocked');
  // Jamais le réglage « Me prévenir » ni d'où vient le prix
  assert.doesNotMatch(JSON.stringify(read), /alert|jsonld|method|follow/);
  // Prix trouvé en attente de réponse : found_price
  h.app.db.prepare('UPDATE price_watch SET follow = NULL WHERE item_id = ?').run(itemId);
  read = mcp.data(await claude.tool('read_list', { list_id: listId }));
  assert.equal(read.items.find((item) => item.id === itemId).price_tracking.found_price, 34.9);
  // Lien changé (pas encore relu) : rien pour ce souhait
  await ops([{ type: 'item.update', itemId, link: 'https://www.exemple-jouets.fr/autre' }]);
  read = mcp.data(await claude.tool('read_list', { list_id: listId }));
  assert.equal(read.items.find((item) => item.id === itemId).price_tracking, undefined);
  // Liste archivée : plus de suivi montré
  await ops([{ type: 'list.archive', listId, archived: true }]);
  read = mcp.data(await claude.tool('read_list', { list_id: listId }));
  assert.equal(read.list.price_watch, undefined);
  assert.ok(read.items.every((item) => !('price_tracking' in item)));
});

test('refus d\'un site : site de la page lue, nouvel essai une heure plus tard, une ligne par site et par jour', async (t) => {
  const h = await household(t);
  const SHORT = 'https://amzn.eu/d/abc1234';
  await h.ok('gabriel', { type: 'item.update', itemId: h.itemId, link: SHORT });
  await h.ok('gabriel', { type: 'list.update', listId: h.listId, priceWatch: true, priceEvery: 24 });
  const logs = [];
  const asked = [];
  // Le lien court mène à amazon.fr, qui refuse la page
  const watch = createPriceWatch(h.app.ctx, {
    request: async (link, options) => {
      asked.push(options);
      return { ok: false, reason: 'blocked', url: 'https://www.amazon.fr/dp/B0ABCDEFGH', status: 503, server: 'AkamaiGHost' };
    },
    random: () => 0.5,
    log: (line) => logs.push(line),
  });
  const row = () => h.app.db.prepare('SELECT status, host, fails, next_at FROM price_watch WHERE item_id = ?').get(h.itemId);
  await watch.tick();
  assert.equal(row().status, 'blocked');
  assert.equal(row().host, 'amazon.fr', 'le site qui a refusé, pas celui du lien court');
  assert.equal(row().fails, 1);
  assert.equal(Date.parse(row().next_at), h.app.clock.now + HOUR, 'premier refus : nouvel essai une heure plus tard');
  assert.equal(logs.length, 1);
  assert.match(logs[0], /amazon\.fr/);
  assert.match(logs[0], /code 503, AkamaiGHost/, 'le code et le service qui a refusé');
  assert.equal(asked[0].agent, undefined, 'sans réglage : le nom de navigateur de Listo');
  assert.doesNotMatch(logs[0], /amzn|B0ABCDEFGH|abc1234/, 'jamais l\'adresse du produit');
  // Deuxième refus : la fréquence de la liste, et pas de nouvelle ligne
  h.app.clock.now += HOUR;
  await watch.tick();
  assert.equal(row().fails, 2);
  assert.equal(Date.parse(row().next_at), h.app.clock.now + 24 * HOUR);
  assert.equal(logs.length, 1, 'une ligne par site et par jour');
  // Un jour plus tard : une nouvelle ligne ; nom de navigateur choisi par
  // l'Admin (Administration › Suivi des prix) passé à la lecture
  assert.equal(watch.setBrowser('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0', null), true);
  h.app.clock.now += 24 * HOUR;
  await watch.tick();
  assert.equal(row().fails, 3);
  assert.equal(logs.length, 2);
  assert.match(asked.at(-1).agent, /Firefox\/133/);
});

test('Administration › Suivi des prix : nom de navigateur réglé par l\'Admin seul, pour tous les sites, jamais dans le journal', async (t) => {
  const asked = [];
  const priceRequest = async (link, options) => {
    asked.push({ link, agent: options.agent });
    return { ok: false, reason: 'failed' };
  };
  const h = await startTestApp(t, { priceRequest });
  const admin = await setupAdmin(h);
  await addUser(h.db, { username: 'lea', password: 'MotDePasseLea!' });
  const lea = h.client();
  await login(lea, 'lea', 'MotDePasseLea!');
  const firefox = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';

  // Réservé à l'Admin
  assert.equal((await lea.get('/api/admin/prices')).status, 403);
  assert.equal((await lea.request('PUT', '/api/admin/prices', { userAgent: firefox })).status, 403);
  assert.equal(h.ctx.prices.browser(), '');

  // Au départ : le nom de Listo
  const start = await admin.get('/api/admin/prices');
  assert.equal(start.status, 200);
  assert.deepEqual(start.body, { userAgent: '', defaultUserAgent: DEFAULT_USER_AGENT });

  // Valeurs refusées : rien n'est écrit
  for (const bad of ['court', 'navigateur à moi', 'abc\r\nX-Autre: 1', 'x'.repeat(201), 42, null, undefined]) {
    const res = await admin.request('PUT', '/api/admin/prices', bad === undefined ? {} : { userAgent: bad });
    assert.equal(res.status, 400, String(bad));
    assert.match(res.body.error, /8 à 200/);
  }
  assert.equal(h.ctx.prices.browser(), '');

  // Enregistré (espaces retirés), valable tout de suite pour tous les sites
  const logsBefore = h.logs.length;
  const saved = await admin.request('PUT', '/api/admin/prices', { userAgent: `  ${firefox}  ` });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.userAgent, firefox);
  assert.equal((await admin.get('/api/admin/prices')).body.userAgent, firefox);
  const journal = h.logs.slice(logsBefore).join('\n');
  assert.match(journal, /admin_price_browser_changed/);
  assert.match(journal, /custom/);
  assert.doesNotMatch(journal, /Firefox|Gecko/, 'jamais le nom choisi dans le journal');

  // Lu à chaque lecture de page, quel que soit le site
  const LINK = 'https://www.darty.com/nav/achat/produit.html';
  const listId = uuid();
  const itemId = uuid();
  const ops = await admin.post('/api/ops', { ops: [
    { id: uuid(), type: 'list.create', listId, name: 'Envies', listType: 'wishes', forUserId: 1, priceWatch: true },
    { id: uuid(), type: 'item.create', listId, itemId, name: 'Machine à café', link: LINK },
  ] });
  assert.equal(ops.status, 200, ops.text);
  assert.ok(ops.body.results.every((r) => r.status === 200), JSON.stringify(ops.body.results));
  const row = { id: itemId, list_id: listId, link: LINK, owner_id: 1, price_every: 12 };
  await h.ctx.prices.check(row);
  assert.equal(asked.at(-1).agent, firefox);

  // Même valeur : rien de nouveau dans le journal
  const logsSame = h.logs.length;
  assert.equal((await admin.request('PUT', '/api/admin/prices', { userAgent: firefox })).status, 200);
  assert.equal(h.logs.slice(logsSame).join('\n').includes('admin_price_browser_changed'), false);

  // Retour au nom par défaut
  const reset = await admin.request('PUT', '/api/admin/prices', { userAgent: '' });
  assert.equal(reset.status, 200);
  assert.equal(reset.body.userAgent, '');
  assert.match(h.logs.at(-1), /admin_price_browser_changed.*default/);
  await h.ctx.prices.check(row);
  assert.equal(asked.at(-1).agent, undefined, 'par défaut : le nom de Listo');

  // Valeur abîmée en base : le nom de Listo
  h.db.prepare("UPDATE price_settings SET user_agent = 'x'").run();
  assert.equal(h.ctx.prices.browser(), '');
});

test('site protégé contre les lectures automatiques (DataDome, Darty) : la fiche le dit, pas de nouvel essai rapproché', async (t) => {
  const h = await household(t);
  const LINK = 'https://www.darty.com/nav/achat/produit.html';
  await h.ok('gabriel', { type: 'item.update', itemId: h.itemId, link: LINK });
  await h.ok('gabriel', { type: 'list.update', listId: h.listId, priceWatch: true, priceEvery: 24 });
  const logs = [];
  let answer = { ok: false, reason: 'blocked', url: LINK, status: 403, protection: 'datadome', server: 'DataDome' };
  const watch = createPriceWatch(h.app.ctx, { request: async () => answer, random: () => 0.5, log: (line) => logs.push(line) });
  const row = () => h.app.db.prepare('SELECT status, protection, next_at FROM price_watch WHERE item_id = ?').get(h.itemId);
  await watch.tick();
  assert.equal(row().status, 'blocked');
  assert.equal(row().protection, 'datadome');
  assert.equal(Date.parse(row().next_at), h.app.clock.now + 24 * HOUR, 'pas de nouvel essai une heure plus tard : la fréquence de la liste');
  assert.match(logs[0], /darty\.com.*code 403, DataDome/);
  // Tous les membres voient que le prix est à taper (le bénéficiaire compris)
  for (const who of ['gabriel', 'lea', 'tom', 'zoe']) {
    const price = (await h.sync(who)).prices.items[h.itemId];
    assert.equal(price.protected, true, who);
    assert.equal(price.status, 'blocked');
  }
  // Une protection inconnue n'est jamais enregistrée
  answer = { ...answer, protection: 'autre' };
  h.app.clock.now += 24 * HOUR;
  await watch.tick();
  assert.equal(row().protection, null);
  assert.equal((await h.sync('gabriel')).prices.items[h.itemId].protected, false);
  // Un refus ordinaire, puis un prix trouvé : plus de protection
  answer = { ok: false, reason: 'blocked', url: LINK, status: 403, protection: 'datadome', server: 'DataDome' };
  h.app.clock.now += 24 * HOUR;
  await watch.tick();
  assert.equal(row().protection, 'datadome');
  answer = { ok: true, url: LINK, html: '<script type="application/ld+json">{"@type":"Product","offers":{"@type":"Offer","price":"199.99","priceCurrency":"EUR"}}</script>' };
  h.app.clock.now += 24 * HOUR;
  await watch.tick();
  assert.equal(row().status, 'ok');
  assert.equal(row().protection, null);
  assert.equal((await h.sync('gabriel')).prices.items[h.itemId].protected, false);
});
