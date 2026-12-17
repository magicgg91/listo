// Lecture du prix dans une page de boutique (suivi du prix d'un souhait,
// design/suivi-prix, 15 décembre 2026). Fonctions pures : elles reçoivent
// le texte de la page (déjà lu par server/price-fetch.js) et n'appellent
// rien. Rien de la page n'est gardé : seul le prix (en centimes) et le nom
// de la méthode qui l'a trouvé sortent d'ici.
//
// Du plus sûr au moins sûr :
// 1. 'jsonld' : les informations « produit » préparées pour les moteurs de
//    recherche (JSON-LD schema.org Product / Offer) ;
// 2. 'meta' : les balises de partage (og:price:amount, product:price:amount) ;
// 3. 'microdata' : les microdonnées (itemprop="price") ;
// 4. 'shopify', 'woocommerce', 'prestashop', 'magento', 'amazon' : les
//    modèles connus de ces plateformes et sites ;
// 5. 'text' : un prix cherché dans le texte de la page, accepté seulement
//    s'il n'y a qu'un seul prix possible (aucune hésitation).
// La méthode qui a marché pour un site est essayée en premier la fois
// suivante (preferred). La monnaie doit être celle du serveur (LISTO_CURRENCY) :
// un prix dans une autre monnaie n'est pas pris ('currency').

import { PRICE_MAX_CENTS } from '../public/js/wishes.js';

export const METHODS = ['jsonld', 'meta', 'microdata', 'shopify', 'woocommerce', 'prestashop', 'magento', 'amazon', 'text'];

// Symboles des monnaies courantes, pour lire un prix écrit dans le texte
const SYMBOLS = { EUR: ['€', 'EUR'], USD: ['$', 'US$', 'USD'], GBP: ['£', 'GBP'], CHF: ['CHF', 'Fr.'], CAD: ['$', 'CA$', 'CAD'] };

// Entités HTML courantes dans un prix (« 34,90&nbsp;&euro; »)
const ENTITIES = { nbsp: ' ', euro: '€', pound: '£', dollar: '$', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', '#36': '$', '#163': '£', '#8364': '€', '#160': ' ', '#8239': ' ', '#x20ac': '€', '#xa0': ' ' };
export function decodeEntities(text) {
  return String(text).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, name) => ENTITIES[name.toLowerCase()] ?? all);
}

// Montant écrit (« 34,90 », « 1 234,56 », « 1,234.56 », « 34.9 », 34.9)
// -> centimes ; null s'il n'est pas lisible, nul ou trop grand
export function amountToCents(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    const cents = Math.round(value * 100);
    return cents >= 1 && cents <= PRICE_MAX_CENTS ? cents : null;
  }
  if (typeof value !== 'string') return null;
  let text = decodeEntities(value).replace(/[\s  ']/g, '').replace(/[^\d.,-]/g, '');
  if (!text || text.startsWith('-')) return null;
  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    // Les deux : le dernier est la virgule décimale, l'autre sépare les milliers
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    text = text.split(thousands).join('').replace(decimal, '.');
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? ',' : '.';
    const parts = text.split(sep);
    const tail = parts[parts.length - 1];
    if (parts.length > 2) {
      // « 1.234.567 » : séparateur des milliers, groupes de trois chiffres
      if (parts.slice(1).some((part) => part.length !== 3)) return null;
      text = parts.join('');
    } else if (tail.length === 3 && parts[0] !== '0') {
      text = parts.join(''); // « 1.234 », « 12,500 » : des milliers
    } else {
      text = `${parts[0]}.${tail}`;
    }
  }
  if (!text || !/^\d+(\.\d+)?$/.test(text)) return null;
  const number = Number(text);
  if (!Number.isFinite(number) || number <= 0) return null;
  const cents = Math.round(number * 100);
  return cents >= 1 && cents <= PRICE_MAX_CENTS ? cents : null;
}

// Valeur écrite pour les machines (JSON-LD, attributs : « 34.90 », 34.9) :
// le point est toujours la virgule décimale ; sinon, lue comme un texte
export function machineCents(value) {
  if (typeof value === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(value)) return amountToCents(Number(value));
  return amountToCents(value);
}

// Attributs d'une balise (« <meta property="og:price:amount" content="34.90"> »)
export function attributes(tag) {
  const out = {};
  for (const match of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    const name = match[1].toLowerCase();
    if (!(name in out)) out[name] = decodeEntities(match[3] ?? match[4] ?? match[5] ?? '');
  }
  return out;
}

// Toutes les balises d'un nom (« meta », « span »…), avec leurs attributs
// et leur place dans la page
function tags(html, name) {
  const out = [];
  const re = new RegExp(`<${name}\\b[^>]*>`, 'gi');
  for (const match of html.matchAll(re)) out.push({ attrs: attributes(match[0]), index: match.index, end: match.index + match[0].length });
  return out;
}

// Texte affiché entre une balise ouvrante et la suivante qui ferme (sans balises)
function textAfter(html, from, limit = 400) {
  const chunk = html.slice(from, from + limit);
  return decodeEntities(chunk.replace(/<[^>]*>/g, ' ').split('<')[0]).replace(/\s+/g, ' ').trim();
}

const sameCurrency = (found, wanted) => !found || String(found).trim().toUpperCase() === wanted;

// --- 1. JSON-LD ---
function jsonBlocks(html) {
  const out = [];
  for (const match of html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = match[1].replace(/^\s*<!--/, '').replace(/-->\s*$/, '').replace(/^\s*\/\/\s*<!\[CDATA\[/, '').replace(/\/\/\s*\]\]>\s*$/, '').trim();
    try {
      out.push(JSON.parse(raw));
    } catch {
      // bloc illisible : ignoré
    }
  }
  return out;
}
const typesOf = (node) => (Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']]).map((type) => String(type ?? '').replace(/^.*[/#]/, ''));
// Tous les objets d'un bloc (graphes, tableaux, objets imbriqués), 2 000 au plus
function walk(value, out = [], depth = 0) {
  if (out.length > 2000 || depth > 12 || !value || typeof value !== 'object') return out;
  if (Array.isArray(value)) {
    for (const entry of value) walk(entry, out, depth + 1);
    return out;
  }
  out.push(value);
  for (const entry of Object.values(value)) if (entry && typeof entry === 'object') walk(entry, out, depth + 1);
  return out;
}
// Prix d'une offre : { cents, currency } ou null
function offerPrice(offer) {
  if (!offer || typeof offer !== 'object') return null;
  const list = Array.isArray(offer) ? offer : [offer];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const types = typesOf(entry);
    if (types.includes('AggregateOffer')) {
      if (entry.offers) {
        const inner = offerPrice(entry.offers);
        if (inner) return inner;
      }
      const cents = machineCents(entry.lowPrice ?? entry.price);
      if (cents) return { cents, currency: entry.priceCurrency };
      continue;
    }
    const spec = Array.isArray(entry.priceSpecification) ? entry.priceSpecification[0] : entry.priceSpecification;
    const cents = machineCents(entry.price ?? spec?.price);
    if (cents) return { cents, currency: entry.priceCurrency ?? spec?.priceCurrency };
  }
  return null;
}
export function fromJsonLd(html) {
  for (const block of jsonBlocks(html)) {
    for (const node of walk(block)) {
      const types = typesOf(node);
      if (!types.includes('Product') && !types.includes('ProductGroup')) continue;
      const found = offerPrice(node.offers) ?? (node.hasVariant ? offerPrice(walk(node.hasVariant).flatMap((variant) => variant.offers ?? [])) : null);
      if (found) return found;
    }
  }
  return null;
}

// --- 2. Balises de partage ---
export function fromMeta(html) {
  const metas = tags(html, 'meta');
  const value = (...names) => metas.find((m) => names.includes((m.attrs.property ?? m.attrs.name ?? '').toLowerCase()))?.attrs.content;
  const cents = machineCents(value('product:price:amount', 'og:price:amount', 'product:sale_price:amount'));
  if (!cents) return null;
  return { cents, currency: value('product:price:currency', 'og:price:currency', 'product:sale_price:currency') };
}

// --- 3. Microdonnées ---
export function fromMicrodata(html) {
  for (const tag of [...tags(html, 'meta'), ...tags(html, 'span'), ...tags(html, 'div'), ...tags(html, 'p'), ...tags(html, 'data'), ...tags(html, 'strong')].sort((a, b) => a.index - b.index)) {
    if ((tag.attrs.itemprop ?? '').toLowerCase() !== 'price') continue;
    const cents = tag.attrs.content ?? tag.attrs.value ? machineCents(tag.attrs.content ?? tag.attrs.value) : amountToCents(textAfter(html, tag.end, 80));
    if (!cents) continue;
    const currencyTag = tags(html, 'meta').concat(tags(html, 'link'), tags(html, 'span')).find((t) => (t.attrs.itemprop ?? '').toLowerCase() === 'pricecurrency');
    return { cents, currency: currencyTag?.attrs.content ?? undefined };
  }
  return null;
}

// --- 4. Plateformes et sites connus ---
export function fromShopify(html) {
  const meta = html.match(/ShopifyAnalytics\.meta\s*=\s*(\{[\s\S]*?\});\s*(?:\n|for|var|window|<\/script>)/);
  if (!meta) return null;
  try {
    const data = JSON.parse(meta[1]);
    const variant = data?.product?.variants?.[0];
    const cents = Number.isInteger(variant?.price) && variant.price > 0 && variant.price <= PRICE_MAX_CENTS ? variant.price : null;
    if (!cents) return null;
    const currency = html.match(/Shopify\.currency\s*=\s*\{\s*"active"\s*:\s*"([A-Z]{3})"/)?.[1] ?? data?.currency;
    return { cents, currency };
  } catch {
    return null;
  }
}
export function fromWooCommerce(html) {
  const start = html.search(/<p\b[^>]*class\s*=\s*["'][^"']*\bprice\b[^"']*["'][^>]*>/i);
  if (start < 0 || !/woocommerce-Price-amount/.test(html)) return null;
  const block = html.slice(start, start + 3000).split(/<\/p>/i)[0];
  // En promotion : l'ancien prix est barré (<del>), le nouveau dans <ins>
  const part = block.match(/<ins\b[\s\S]*?<\/ins>/i)?.[0] ?? block;
  const amount = part.match(/class\s*=\s*["'][^"']*woocommerce-Price-amount[^"']*["'][^>]*>([\s\S]{0,300}?)<\/span>/i);
  const cents = amount ? amountToCents(decodeEntities(amount[1].replace(/<[^>]*>/g, ' '))) : null;
  return cents ? { cents } : null;
}
export function fromPrestaShop(html) {
  const tag = tags(html, 'span').find((t) => /\bcurrent-price-value\b/.test(t.attrs.class ?? ''));
  const cents = !tag ? null : tag.attrs.content ? machineCents(tag.attrs.content) : amountToCents(textAfter(html, tag.end, 80));
  return cents ? { cents } : null;
}
export function fromMagento(html) {
  const tag = [...tags(html, 'span'), ...tags(html, 'div')].find((t) => t.attrs['data-price-type'] === 'finalPrice' && t.attrs['data-price-amount']);
  const cents = tag ? machineCents(tag.attrs['data-price-amount']) : null;
  return cents ? { cents } : null;
}
// Amazon : le bloc du prix de la page produit (« corePrice »), son prix
// lisible par les lecteurs d'écran (« a-offscreen ») ; sinon le prix des
// données de la page (« priceAmount »)
export function fromAmazon(html, host = '') {
  if (!/amazon\./i.test(host) && !/id\s*=\s*["']corePrice/i.test(html)) return null;
  for (const id of ['corePrice_feature_div', 'corePriceDisplay_desktop_feature_div', 'apex_desktop', 'corePrice_desktop', 'price_inside_buybox', 'priceblock_ourprice', 'priceblock_dealprice']) {
    const at = html.search(new RegExp(`id\\s*=\\s*["']${id}["']`, 'i'));
    if (at < 0) continue;
    const zone = html.slice(at, at + 6000);
    const off = zone.match(/class\s*=\s*["'][^"']*\ba-offscreen\b[^"']*["'][^>]*>([^<]{1,40})</i);
    const cents = amountToCents(off?.[1] ?? textAfter(zone, zone.indexOf('>') + 1, 120));
    if (cents) return { cents, currency: currencyFromText(off?.[1] ?? '') ?? amazonCurrency(host) };
  }
  const json = html.match(/"priceAmount"\s*:\s*([\d.]+)/);
  const cents = json ? machineCents(json[1]) : null;
  return cents ? { cents, currency: html.match(/"currencySymbol"\s*:\s*"([^"]{1,4})"/) ? currencyFromText(html.match(/"currencySymbol"\s*:\s*"([^"]{1,4})"/)[1]) ?? amazonCurrency(host) : amazonCurrency(host) } : null;
}
function amazonCurrency(host) {
  if (/\.(fr|de|it|es|nl|be)$/i.test(host)) return 'EUR';
  if (/\.co\.uk$/i.test(host)) return 'GBP';
  if (/\.com$/i.test(host)) return 'USD';
  if (/\.ca$/i.test(host)) return 'CAD';
  return undefined;
}
function currencyFromText(text) {
  const clean = decodeEntities(text);
  if (/€|EUR/.test(clean)) return 'EUR';
  if (/£|GBP/.test(clean)) return 'GBP';
  if (/CHF/.test(clean)) return 'CHF';
  if (/US\$|USD/.test(clean)) return 'USD';
  return undefined;
}

// --- 5. Texte de la page ---
// Seulement les prix écrits avec le symbole de la monnaie du serveur ; un
// seul prix différent sur toute la page, sinon rien (hésitation)
export function fromText(html, currency) {
  const symbols = SYMBOLS[currency] ?? [currency];
  const body = decodeEntities(html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[\s  ]+/g, ' ');
  const number = String.raw`(\d{1,3}(?:[ .,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)`;
  const escaped = symbols.map((s) => s.replace(/[.$]/g, '\\$&')).join('|');
  const found = new Set();
  for (const match of body.matchAll(new RegExp(`(?:${escaped})\\s?${number}|${number}\\s?(?:${escaped})`, 'g'))) {
    const cents = amountToCents(match[1] ?? match[2]);
    if (cents) found.add(cents);
    if (found.size > 1) return { unsure: true };
  }
  return found.size === 1 ? { cents: [...found][0], currency } : null;
}

const READERS = {
  jsonld: (html) => fromJsonLd(html),
  meta: (html) => fromMeta(html),
  microdata: (html) => fromMicrodata(html),
  shopify: (html) => fromShopify(html),
  woocommerce: (html) => fromWooCommerce(html),
  prestashop: (html) => fromPrestaShop(html),
  magento: (html) => fromMagento(html),
  amazon: (html, { host }) => fromAmazon(html, host),
  text: (html, { currency }) => fromText(html, currency),
};

// Page d'Amazon qui demande de prouver qu'on n'est pas un robot : le site
// a refusé la lecture
export function looksBlocked(html) {
  return /\/errors\/validateCaptcha|captcha|api-services-support@amazon\.com|Robot Check|Toutes nos excuses|Sorry, we just need to make sure/i.test(html.slice(0, 20000))
    && !/<script\b[^>]*application\/ld\+json/i.test(html);
}

// Le prix d'une page. html : le texte de la page ; host : le site
// (« www.amazon.fr ») ; currency : la monnaie du serveur ; preferred : la
// méthode qui a marché la dernière fois pour ce site.
// Renvoie { cents, method } ou { error: 'missing' | 'currency' | 'blocked' }.
export function readPrice(html, { host = '', currency = 'EUR', preferred = null } = {}) {
  if (typeof html !== 'string' || !html) return { error: 'missing' };
  const order = METHODS.includes(preferred) ? [preferred, ...METHODS.filter((m) => m !== preferred)] : METHODS;
  let otherCurrency = false;
  for (const method of order) {
    let found;
    try {
      found = READERS[method](html, { host, currency });
    } catch {
      found = null; // une méthode qui échoue n'empêche jamais les suivantes
    }
    if (!found || found.unsure || !found.cents) continue;
    if (!sameCurrency(found.currency, currency)) {
      otherCurrency = true;
      continue;
    }
    return { cents: found.cents, method };
  }
  if (otherCurrency) return { error: 'currency' };
  if (looksBlocked(html)) return { error: 'blocked' };
  return { error: 'missing' };
}
