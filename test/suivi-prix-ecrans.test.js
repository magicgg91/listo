// Suivi du prix d'un souhait, côté téléphone (15 décembre 2026,
// design/suivi-prix) : règles pures (public/js/price-watch.js), copie
// locale (store.js), écrans (options de la liste, fiche, historique,
// pastille, menu, page Notifications), textes et styles du kit.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PRICE_EVERY_MIN, PRICE_EVERY_MAX, PRICE_EVERY_DEFAULT, everyParts, clampEvery, everyHours,
  lastChange, priceChanges, recentDrop, priceStage, priceAlertFor, listPriceAlert, watchesPrices, priceOf,
} from '../public/js/price-watch.js';
import { PRICE_EVERY_MIN as SERVER_MIN, PRICE_EVERY_MAX as SERVER_MAX, PRICE_EVERY_DEFAULT as SERVER_DEFAULT } from '../server/price-watch.js';
import { emptyState, loadSync, applyOp, pricesFrom, toSnapshot, fromSnapshot } from '../public/js/store.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const DAY = 24 * 60 * 60 * 1000;

test('fréquence : de 6 heures à 30 jours, en heures ou en jours, mêmes bornes que le serveur', () => {
  assert.deepEqual([PRICE_EVERY_MIN, PRICE_EVERY_MAX, PRICE_EVERY_DEFAULT], [SERVER_MIN, SERVER_MAX, SERVER_DEFAULT]);
  assert.deepEqual([PRICE_EVERY_MIN, PRICE_EVERY_MAX, PRICE_EVERY_DEFAULT], [6, 720, 12]);
  assert.deepEqual(everyParts(12), { unit: 'hours', count: 12 });
  assert.deepEqual(everyParts(48), { unit: 'days', count: 2 });
  assert.deepEqual(everyParts(720), { unit: 'days', count: 30 });
  assert.deepEqual(everyParts(3), { unit: 'hours', count: 12 }, 'valeur hors bornes : celle de départ');
  assert.deepEqual(everyParts('12'), { unit: 'hours', count: 12 });
  assert.equal(clampEvery('hours', 2), 6);
  assert.equal(clampEvery('hours', 99), 48);
  assert.equal(clampEvery('days', 0), 1);
  assert.equal(clampEvery('days', 45), 30);
  assert.equal(everyHours('days', 3), 72);
  assert.equal(everyHours('hours', 8), 8);
  assert.equal(everyHours('semaines', 8), 8, 'unité inconnue : des heures');
});

test('historique : dernier changement, changements du plus récent au plus ancien, baisse de moins de 7 jours', () => {
  const now = Date.parse('2026-11-22T10:00:00Z');
  const price = { history: [[3790, '2026-10-12T08:00:00Z'], [4290, '2026-11-02T08:00:00Z'], [3990, '2026-11-09T08:00:00Z'], [3490, '2026-11-20T08:00:00Z']] };
  assert.deepEqual(lastChange(price), { cents: 3490, at: '2026-11-20T08:00:00Z', diff: -500 });
  assert.deepEqual(priceChanges(price).map((c) => c.diff), [-500, -300, 500, null]);
  assert.equal(recentDrop(price, now), -500);
  assert.equal(recentDrop(price, now + 8 * DAY), null, 'plus de 7 jours : plus de pastille');
  assert.equal(recentDrop({ history: [[3490, '2026-11-20T08:00:00Z']] }, now), null, 'premier relevé : pas une baisse');
  assert.equal(recentDrop({ history: [[3000, '2026-11-19T08:00:00Z'], [3490, '2026-11-20T08:00:00Z']] }, now), null, 'une hausse : rien');
  assert.equal(lastChange(null), null);
  assert.deepEqual(priceChanges(undefined), []);
});

test('étapes de la fiche : en attente, prix trouvé, pas trouvé, suivi', () => {
  assert.equal(priceStage(null), 'waiting');
  assert.equal(priceStage({ status: 'ok', foundCents: 1499, follow: null, history: [[1499, 'x']] }), 'found');
  assert.equal(priceStage({ status: 'blocked', foundCents: null, follow: null, history: [] }), 'failed');
  assert.equal(priceStage({ status: 'ok', foundCents: 3490, follow: true, history: [[3490, 'x']] }), 'watched');
  assert.equal(priceStage({ status: 'ok', foundCents: 3490, follow: false, history: [[3490, 'x']] }), 'watched', '« Non merci » : courbe gardée, prix à la main');
  assert.equal(priceStage({ status: 'blocked', foundCents: 3490, follow: true, history: [[3490, 'x']] }), 'watched', 'échec après un relevé : la courbe reste');
});

test('« Me prévenir d\'une baisse » : réglage du souhait, sinon celui de la liste (oui au départ)', () => {
  const data = { prices: { items: {}, alerts: { lists: { L1: false }, items: { A: true, B: false } } } };
  assert.deepEqual(priceAlertFor(data, 'L1', 'A'), { own: true, list: false, wants: true });
  assert.deepEqual(priceAlertFor(data, 'L1', 'C'), { own: null, list: false, wants: false });
  assert.deepEqual(priceAlertFor(data, 'L2', 'B'), { own: false, list: true, wants: false });
  assert.deepEqual(priceAlertFor({}, 'L2', 'C'), { own: null, list: true, wants: true });
  assert.equal(listPriceAlert(data, 'L1'), false);
  assert.equal(listPriceAlert(data, 'L2'), true);
  assert.equal(watchesPrices({ type: 'wishes', priceWatch: true }), true);
  assert.equal(watchesPrices({ type: 'wishes', priceWatch: false }), false);
  assert.equal(watchesPrices({ type: 'tasks', priceWatch: true }), false);
  assert.equal(priceOf({ prices: { items: { A: { status: 'ok' } } } }, 'A').status, 'ok');
  assert.equal(priceOf({}, 'A'), null);
});

test('copie locale : relevés contrôlés champ par champ, gardés hors ligne, réponses et réglages appliqués tout de suite', () => {
  const clean = pricesFrom({
    items: {
      A: { status: 'ok', host: 'exemple-jouets.fr', method: 'jsonld', checkedAt: '2026-11-20T08:00:00Z', foundCents: 3490, follow: null, history: [[3490, '2026-11-20T08:00:00Z']], html: '<b>' },
      B: { status: 'inconnu', host: 'x', history: [] },
      C: 'pas un objet',
    },
    alerts: { lists: { L1: false, L2: 'non' }, items: { A: true } },
  });
  assert.deepEqual(Object.keys(clean.items), ['A']);
  assert.ok(!('html' in clean.items.A), 'jamais un champ inconnu');
  assert.deepEqual(clean.alerts, { lists: { L1: false }, items: { A: true } });
  assert.deepEqual(pricesFrom(null), { items: {}, alerts: { lists: {}, items: {} } });

  const state = emptyState();
  loadSync(state, {
    serverTime: '2026-11-22T10:00:00Z',
    stores: [],
    aisles: [],
    listIds: ['L1'],
    history: [],
    users: [],
    lists: [{ id: 'L1', name: 'Envies', type: 'wishes', priceWatch: true, priceEvery: 12, access: 'owner', isOwner: true, updatedAt: 'x', lastActivity: 'x', deletedAt: null }],
    items: [{ id: 'A', listId: 'L1', name: 'Jeu', priceCents: 3990, link: 'https://www.exemple-jouets.fr/jeu', checked: false, updatedAt: 'x' }],
    prices: { items: { A: { status: 'ok', host: 'exemple-jouets.fr', checkedAt: '2026-11-20T08:00:00Z', foundCents: 3490, follow: null, history: [[3490, '2026-11-20T08:00:00Z']] } }, alerts: { lists: {}, items: {} } },
  });
  assert.equal(state.prices.items.A.foundCents, 3490);
  // « Utiliser ce prix » : le prix indicatif suit tout de suite
  applyOp(state, { type: 'price.follow', itemId: 'A', follow: true });
  assert.equal(state.prices.items.A.follow, true);
  assert.equal(state.items.get('A').priceCents, 3490);
  // Réglages : « Non » pour la liste, « Oui » pour le souhait, puis « Comme la liste »
  applyOp(state, { type: 'price.alert', targetType: 'list', targetId: 'L1', alert: false });
  applyOp(state, { type: 'price.alert', targetType: 'item', targetId: 'A', alert: true });
  assert.deepEqual(state.prices.alerts, { lists: { L1: false }, items: { A: true } });
  applyOp(state, { type: 'price.alert', targetType: 'item', targetId: 'A', alert: null });
  applyOp(state, { type: 'price.alert', targetType: 'list', targetId: 'L1', alert: true });
  assert.deepEqual(state.prices.alerts, { lists: {}, items: {} });
  // Option de la liste
  applyOp(state, { type: 'list.update', listId: 'L1', priceWatch: false, priceEvery: 48 });
  assert.equal(state.lists.get('L1').priceWatch, false);
  assert.equal(state.lists.get('L1').priceEvery, 48);
  // Copie gardée sur l'appareil, relue à l'identique
  const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(state, '2026-11-22T10:00:00Z'))));
  assert.deepEqual(back.prices, state.prices);
});

test('options de la liste : « Suivre les prix » et « Vérifier le prix » pour les listes d\'envies seulement', () => {
  const form = read('public/js/screens/list-form.js');
  assert.match(form, /\['prices', t\('prix\.option\.suivre'\), t\('prix\.option\.suivre\.detail'\)\]/);
  assert.match(form, /row\.dataset\.switch === 'prices' \? !isWishList\(listType\)/);
  // Fréquence visible seulement quand le suivi est activé
  assert.match(form, /priceEveryRow\.hidden = !isWishList\(listType\) \|\| !options\.prices;/);
  // Création : envoyée seulement pour une liste d'envies
  assert.match(form, /isWishList\(listType\) \? \{ forUserId: beneficiaryId\(\) \?\? undefined, forName: forName \?\? undefined, priceWatch: options\.prices, priceEvery \} : \{\}/);
  const control = read('public/js/screens/price-watch.js');
  // Compteur « − 12 + » et unité ; jamais de curseur automatique
  assert.match(control, /export function priceEveryControl\(/);
  assert.doesNotMatch(control, /\.focus\(/);
  assert.doesNotMatch(control, /innerHTML/);
});

test('fiche d\'un souhait : carte sous le prix, prix trouvé au-dessus, historique en sous-page ; jamais de curseur automatique', () => {
  const sheet = read('public/js/screens/item-sheet.js');
  assert.ok(sheet.includes('const wishFields = wishes ? [linkField.field, linkRow, prices.top, priceField.field, prices.card] : null;'));
  assert.ok(sheet.includes('wishes ? [wishFields, priceHistorySub.page] : quantityField,'));
  // Le prix change sans afficher « Modifié ailleurs » (réponse de la personne)
  assert.match(sheet, /function quietPriceWork\(work\)/);
  // Lecture seule : carte sans « Vérifier » ni réponse
  assert.match(sheet, /priceCards\(\{\s*getItem: [^\n]*\n\s*listId,\s*editable: \(\) => false,/);
  const screen = read('public/js/screens/price-watch.js');
  // « Vérifier » grisé hors ligne ; courbe lue (role="img") avec toutes les valeurs
  assert.match(screen, /const offline = !navigator\.onLine;/);
  assert.match(screen, /role: 'img', 'aria-label': label/);
  // Flèche ET signe pour les variations (jamais la couleur seule)
  assert.match(screen, /icon\('arrow-down', 'icon--xs'\), `−\$\{money\(change\.diff\)\}`/);
  assert.match(screen, /icon\('arrow-up', 'icon--xs'\), `\+\$\{money\(change\.diff\)\}`/);
});

test('liste, menu et notifications : pastille de baisse, « Ne plus prévenir… », catégorie « Baisses de prix »', () => {
  const list = read('public/js/screens/list.js');
  assert.match(list, /const drop = item\.checked \? null : priceDropChip\(app\.data, view\?\.list, item\)/);
  const actions = read('public/js/screens/list-actions.js');
  assert.match(actions, /function priceAlertAction\(list\)/);
  assert.match(actions, /if \(!watchesPrices\(list\)\) return null;/);
  const notifications = read('public/js/screens/notifications.js');
  assert.match(notifications, /LIST_ONLY_KINDS = \['wishes', 'prices'\]/);
  assert.match(read('public/js/screens/inbox.js'), /prices: 'arrow-down'/);
  assert.equal(fr['prix.menu.couper'], 'Ne plus prévenir des baisses de prix');
  assert.equal(en['prix.menu.couper'], 'Stop price drop alerts');
});

test('textes : français et anglais complets', () => {
  const frKeys = Object.keys(fr).filter((k) => k.startsWith('prix.'));
  const enKeys = Object.keys(en).filter((k) => k.startsWith('prix.'));
  assert.deepEqual(enKeys.sort(), frKeys.sort());
  assert.ok(frKeys.length > 40);
  assert.equal(fr['prix.historique.titre'], 'Historique du prix');
  assert.equal(fr['prix.attente'], 'Listo va chercher le prix sur la page du lien : il apparaîtra ici dans quelques minutes.');
});

test('style : section 16.90 dans le kit et dans la copie de l\'application, variables du kit seulement', () => {
  for (const file of ['design/listo.css', 'public/css/listo.css']) {
    const css = read(file);
    const start = css.indexOf('16.90');
    assert.ok(start > 0, file);
    const block = css.slice(start, css.indexOf('\n/* ', start + 10));
    for (const name of ['.price-card', '.price-chart__line', '.price-chart__dot', '.price-history__row', '.price-every']) assert.ok(block.includes(name), `${file} : ${name}`);
    assert.doesNotMatch(block, /#[0-9a-f]{3,6}\b/i, `${file} : couleurs par les variables du kit`);
  }
});

// Icône « Vérifier le prix maintenant » (15 décembre 2026, design/verif-prix,
// version A) : au bout du champ « Prix indicatif », dans tous les états, pour
// qui peut modifier ; « Vérifier » retiré de la carte « Prix suivi »
test('icône « Vérifier le prix maintenant » : dans le champ du prix, qui peut modifier, grisée hors ligne', () => {
  const screen = read('public/js/screens/price-watch.js');
  assert.match(screen, /const checkIcon = h\('button', \{ class: 'icon-btn price-check', type: 'button', hidden: true, 'aria-label': t\('prix\.verifier\.maintenant'\) \}, icon\('sync'\)\);/);
  assert.match(screen, /checkIcon\.hidden = !\(watched && editable\(\)\);/);
  assert.match(screen, /checkIcon\.disabled = offline \|\| busy;/);
  assert.match(screen, /checkIcon\.classList\.add\('is-busy'\);/);
  assert.doesNotMatch(screen, /t\('prix\.verifier'\)/, '« Vérifier » retiré de la carte « Prix suivi »');
  assert.match(screen, /checkButton\('sync', t\('prix\.echec\.reessayer'\)\)/, '« Réessayer » gardé');
  assert.match(screen, /return \{ top, hint, card, checkIcon, paint \};/);
  const sheet = read('public/js/screens/item-sheet.js');
  assert.ok(sheet.includes("prices ? h('div', { class: 'input-wrap' }, priceInput, prices.checkIcon) : priceInput"));
  assert.match(sheet, /window\.addEventListener\('offline', repaintPrices\);/);
  assert.match(sheet, /window\.removeEventListener\('offline', repaintPrices\);/);
  // Jamais de curseur automatique
  assert.doesNotMatch(screen, /checkIcon[^\n]*focus\(/);
  assert.equal(fr['prix.verifier.maintenant'], 'Vérifier le prix maintenant');
  assert.equal(en['prix.verifier.maintenant'], 'Check the price now');
  assert.equal(fr['prix.verifier'], undefined);
  for (const file of ['design/listo.css', 'public/css/listo.css']) {
    const css = read(file);
    const start = css.indexOf('16.92');
    assert.ok(start > 0, file);
    const block = css.slice(start, css.indexOf('\n/* ', start + 10) > 0 ? css.indexOf('\n/* ', start + 10) : undefined);
    assert.match(block, /\.price-check\.is-busy \.icon \{ animation: spin/);
    assert.match(block, /prefers-reduced-motion/);
    assert.doesNotMatch(block, /#[0-9a-f]{3,6}\b/i);
  }
});

test('site protégé contre les lectures automatiques (Darty) : « Prix à taper vous-même », sans « Réessayer »', () => {
  // La copie locale garde la marque, et seulement un vrai booléen
  const clean = pricesFrom({ items: {
    A: { status: 'blocked', host: 'darty.com', protected: true, history: [] },
    B: { status: 'blocked', host: 'darty.com', protected: 'oui', history: [] },
  } });
  assert.equal(clean.items.A.protected, true);
  assert.equal(clean.items.B.protected, false);
  assert.equal(priceStage(clean.items.A), 'failed');
  const screen = read('public/js/screens/price-watch.js');
  const start = screen.indexOf("stage === 'failed' && editable() && price?.protected");
  assert.ok(start > 0, 'carte à part pour un site protégé');
  const block = screen.slice(start, screen.indexOf("} else if (stage === 'failed' && editable()) {", start));
  assert.match(block, /t\('prix\.protege\.titre'\)/);
  assert.match(block, /t\('prix\.protege\.texte', \{ host: price\.host \?\? '' \}\)/);
  assert.doesNotMatch(block, /reessayer|checkButton/, 'pas de « Réessayer » : le site refuse toujours');
  assert.equal(fr['prix.protege.titre'], 'Prix à taper vous-même');
  assert.match(fr['prix.protege.texte'], /^\{host\} refuse les lectures automatiques/);
  assert.match(en['prix.protege.texte'], /^\{host\} refuses automatic readings/);
});

