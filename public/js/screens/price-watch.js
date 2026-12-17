// Écrans du suivi des prix d'une liste d'envies (maquettes design/suivi-prix,
// validées le 15 décembre 2026 ; kit 16.90). Règles : public/js/price-watch.js.
//
// - priceEveryControl : « Vérifier le prix : Toutes les [N] [heures | jours] »
//   (formulaire de la liste, écran 1) ;
// - priceCards : dans la fiche d'un souhait, la carte « Prix trouvé sur la
//   page » (écran 4) ou « Prix pas trouvé pour l'instant » (écran 5) sous le
//   lien, la ligne sous le prix indicatif, et la carte « Prix suivi » (écran
//   2 : dernière variation, dernière vérification, courbe, « Me prévenir
//   d'une baisse », « Historique ») et l'icône « Vérifier le prix
//   maintenant » au bout du champ du prix (design/verif-prix) ;
// - priceHistoryContent : l'historique du prix (écran 3), graphique en
//   escalier et liste des changements ;
// - priceDropChip : la pastille « ↓ −5,00 € » de la liste (écran 6).
//
// Rien de la page de la boutique n'est montré : seulement le prix, le nom
// du site et la date. Textes par textContent (h), jamais de HTML.

import { h, icon, replace } from '../dom.js';
import { t, formatDate, formatTime, currencyName, formatList, formatMoney } from '../i18n.js';
import { formatPrice } from '../wishes.js';
import { dateTimeLabel } from '../format.js';
import { app } from '../app.js';
import * as actions from '../actions.js';
import { errorMessage } from '../api.js';
import { toast } from '../ui.js';
import {
  PRICE_EVERY_UNITS, everyParts, everyHours, clampEvery, priceOf, lastChange, priceChanges,
  recentDrop, priceStage, priceAlertFor, watchesPrices,
} from '../price-watch.js';

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  return el;
};
const shortDate = (iso) => formatDate(new Date(iso), { day: 'numeric', month: 'short' });
const money = (cents) => formatPrice(Math.abs(cents));

// --- 1. Fréquence (« Vérifier le prix ») ---
// Le contrôle ne garde rien : l'écran garde les heures, reçoit chaque
// changement (onChange(heures)) et redessine avec set(heures).
export function priceEveryControl({ onChange }) {
  let unit = 'hours';
  let count = 12;
  const lead = h('span', { class: 'repeat-every__lead' });
  const input = h('input', {
    class: 'stepper__input', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '2',
    autocomplete: 'off', enterkeyhint: 'done',
  });
  const step = (delta) => {
    const next = count + delta;
    const { min, max } = PRICE_EVERY_UNITS[unit];
    if (next < min || next > max) return;
    onChange(everyHours(unit, next));
  };
  const minus = h('button', { class: 'stepper__btn', type: 'button', 'aria-label': t('repetition.reglage.moins'), onClick: () => step(-1) }, icon('minus'));
  const plus = h('button', { class: 'stepper__btn', type: 'button', 'aria-label': t('repetition.reglage.plus'), onClick: () => step(1) }, icon('plus'));
  // Nombre écrit : pris dès qu'il est valable ; en sortant du champ, ramené dans les bornes
  input.addEventListener('input', () => {
    const value = Number(input.value);
    const { min, max } = PRICE_EVERY_UNITS[unit];
    if (/^\d{1,2}$/.test(input.value) && value >= min && value <= max && value !== count) onChange(everyHours(unit, value));
  });
  input.addEventListener('change', () => {
    const typed = /^\d{1,2}$/.test(input.value) ? clampEvery(unit, Number(input.value)) : count;
    input.value = String(typed);
    if (typed !== count) onChange(everyHours(unit, typed));
  });
  const stepper = h('div', { class: 'stepper', role: 'group' }, minus, input, plus);
  // Unité : liste de choix du téléphone, posée invisible sur un champ qui
  // affiche l'unité (comme « Se répète »)
  const select = h('select', { class: 'due-picker__input', 'aria-label': t('prix.frequence.unite') });
  const text = h('span', { class: 'input__value' });
  const picker = h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, text, icon('chev-d')), select);
  select.addEventListener('change', () => {
    const next = select.value === 'days' ? 'days' : 'hours';
    // Changer d'unité : 12 heures, ou 1 jour
    onChange(next === unit ? everyHours(unit, count) : next === 'days' ? 24 : 12);
  });
  const element = h('div', { class: 'price-every' }, lead, stepper, picker);
  function set(hours) {
    ({ unit, count } = everyParts(hours));
    const unitWord = (value) => t(value === 'days' ? 'prix.frequence.jours' : 'prix.frequence.heures', { count });
    replace(select, ['hours', 'days'].map((value) => h('option', { value }, unitWord(value))));
    select.value = unit;
    text.textContent = unitWord(unit);
    lead.textContent = t(unit === 'days' ? 'prix.frequence.toutes.jours' : 'prix.frequence.toutes.heures');
    const name = t(unit === 'days' ? 'prix.frequence.nombre.jours' : 'prix.frequence.nombre.heures');
    stepper.setAttribute('aria-label', name);
    input.setAttribute('aria-label', name);
    if (document.activeElement !== input || Number(input.value) !== count) input.value = String(count);
    minus.setAttribute('aria-disabled', String(count <= PRICE_EVERY_UNITS[unit].min));
    plus.setAttribute('aria-disabled', String(count >= PRICE_EVERY_UNITS[unit].max));
  }
  return { element, set };
}

// --- Textes communs ---
// Quand : « à l'instant », « il y a 2 h » (aujourd'hui), sinon « le 12 oct. »
function whenText(iso, now = Date.now()) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diff = now - date.getTime();
  if (diff < 60 * 1000) return t('format.relatif.instant');
  if (diff < 60 * 60 * 1000) return t('format.relatif.minutes', { minutes: Math.floor(diff / 60000) });
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (date >= today) return t('format.relatif.heures', { hours: Math.floor(diff / 3600000) });
  return t('prix.quand.date', { date: shortDate(iso) });
}

// Pourquoi aucun prix (une phrase)
const reasonText = (price) => {
  const params = { host: price?.host ?? '', currency: currencyName() };
  switch (price?.status) {
    case 'blocked': return t('prix.raison.blocked', params);
    case 'missing': return t('prix.raison.missing', params);
    case 'currency': return t('prix.raison.currency', params);
    default: return t('prix.raison.failed', params);
  }
};

// D'où vient le prix trouvé
const sourceText = (price) => {
  const params = { host: price.host };
  switch (price.method) {
    case 'jsonld':
    case 'microdata': return t('prix.trouve.source.produit', params);
    case 'meta': return t('prix.trouve.source.balises', params);
    case 'text': return t('prix.trouve.source.texte', params);
    default: return t('prix.trouve.source.bloc', params);
  }
};

// Dernière variation : « ↓ −5,00 € le 20 nov. » (flèche ET signe, jamais la
// couleur seule), « ↑ +5,00 € le 2 nov. », « Premier relevé le 12 oct. »
function changeChip(change) {
  if (!change) return null;
  const date = shortDate(change.at);
  if (change.diff === null) return h('span', { class: 'chip chip--neutral' }, t('prix.variation.premier', { date }));
  if (change.diff < 0) return h('span', { class: 'chip chip--ok' }, icon('arrow-down', 'icon--xs'), t('prix.variation.baisse', { diff: money(change.diff), date }));
  return h('span', { class: 'chip chip--line' }, icon('arrow-up', 'icon--xs'), t('prix.variation.hausse', { diff: money(change.diff), date }));
}

// « Vérifié il y a 2 h sur exemple-jouets.fr, toutes les 12 heures. »
function checkedText(price, list) {
  const when = whenText(price.checkedAt);
  if (price.status !== 'ok') return `${t('prix.derniere.echec', { when })} ${reasonText(price)}`;
  const { unit, count } = everyParts(list?.priceEvery);
  return t(unit === 'days' ? 'prix.verifie.jours' : 'prix.verifie.heures', { when, host: price.host, count });
}

// --- Courbe en escalier (le prix reste le même jusqu'au relevé suivant) ---
// Une seule série, un seul axe, ligne de 2 px, points de 8 px aux
// changements, grille discrète ; dans l'historique, le dernier prix écrit
// au bout de la courbe. Nom lu : toutes les valeurs (role="img").
export function priceChart(price, { compact = false, now = Date.now() } = {}) {
  const points = (price?.history ?? []).map(([cents, at]) => ({ cents, at: new Date(at).getTime() })).filter((p) => !Number.isNaN(p.at));
  if (!points.length) return null;
  const width = compact ? 300 : 460;
  const height = compact ? 56 : 200;
  const padL = compact ? 6 : 52;
  const padR = compact ? 6 : 76;
  const padT = compact ? 8 : 12;
  const padB = compact ? 8 : 28;
  const start = points[0].at;
  const end = Math.max(now, points.at(-1).at + 60 * 60 * 1000);
  const values = points.map((p) => p.cents);
  // Échelle : bornes rondes autour des prix (4 lignes de grille)
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(high - low, Math.max(100, Math.round(high * 0.1)));
  const stepRaw = span / 3;
  const magnitude = 10 ** Math.floor(Math.log10(stepRaw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= stepRaw) ?? stepRaw;
  const min = Math.max(0, Math.floor((low - span * 0.15) / step) * step);
  const max = min + step * Math.max(3, Math.ceil((high + span * 0.15 - min) / step));
  const x = (time) => padL + ((time - start) / Math.max(1, end - start)) * (width - padL - padR);
  const y = (cents) => padT + (1 - (cents - min) / (max - min)) * (height - padT - padB);
  const label = t('prix.courbe.lu', {
    points: formatList(points.map((p, i) => t(i === points.length - 1 ? 'prix.courbe.dernier' : 'prix.courbe.point', { price: formatPrice(p.cents), date: shortDate(p.at) }))),
  });
  const chart = svg('svg', { class: 'price-chart', viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label });
  if (!compact) {
    for (let value = min; value <= max + 1; value += step) {
      chart.append(svg('line', { class: 'price-chart__grid', x1: padL, x2: width - padR + 8, y1: y(value), y2: y(value) }));
      const tick = svg('text', { class: 'price-chart__axis', x: padL - 8, y: y(value) + 4, 'text-anchor': 'end' });
      tick.textContent = formatMoney(Math.round(value), { whole: true });
      chart.append(tick);
    }
    // Dates : le premier relevé, puis le début de chaque mois s'il y a la
    // place (au moins 56 unités entre deux dates, jamais sur le dernier prix)
    const dates = [start];
    const month = new Date(start);
    month.setDate(1);
    month.setHours(0, 0, 0, 0);
    for (;;) {
      month.setMonth(month.getMonth() + 1);
      if (month.getTime() >= end) break;
      dates.push(month.getTime());
    }
    let lastX = -Infinity;
    for (const date of dates) {
      const at = x(date);
      if (at - lastX < 56 || at > width - padR - 24) continue;
      const tick = svg('text', { class: 'price-chart__axis', x: at, y: height - 8 });
      tick.textContent = shortDate(date);
      chart.append(tick);
      lastX = at;
    }
  }
  let path = `M ${x(points[0].at)} ${y(points[0].cents)}`;
  for (const point of points.slice(1)) path += ` H ${x(point.at)} V ${y(point.cents)}`;
  path += ` H ${x(end)}`;
  chart.append(svg('path', { class: 'price-chart__line', d: path }));
  for (const point of points) chart.append(svg('circle', { class: 'price-chart__dot', cx: x(point.at), cy: y(point.cents), r: compact ? 3 : 4 }));
  if (!compact) {
    const last = svg('text', { class: 'price-chart__last', x: x(end) + 8, y: y(points.at(-1).cents) + 4 });
    last.textContent = formatPrice(points.at(-1).cents);
    chart.append(last);
  }
  return chart;
}

// --- 3. Historique du prix ---
export function priceHistoryContent(item, price) {
  const rows = priceChanges(price).map((change) => {
    const chip = change.diff === null ? h('span', { class: 'chip chip--neutral' }, t('prix.historique.premier'))
      : change.diff < 0 ? h('span', { class: 'chip chip--ok' }, icon('arrow-down', 'icon--xs'), `−${money(change.diff)}`)
        : h('span', { class: 'chip chip--line' }, icon('arrow-up', 'icon--xs'), `+${money(change.diff)}`);
    return h('li', { class: 'price-history__row' },
      h('span', { class: 'grow' }, h('span', { class: 'row__title' }, formatPrice(change.cents)), h('span', { class: 'row__sub' }, t('prix.historique.le', { date: shortDate(change.at) }))),
      chip);
  });
  return h('div', { class: 'price-history' },
    h('p', { class: 'row__sub' }, t('prix.historique.sous', { item: item.name, host: price.host })),
    h('div', { class: 'card price-history__chart' }, priceChart(price)),
    h('h4', { class: 'section-title' }, t('prix.historique.changements')),
    h('ul', { class: 'card price-history__rows' }, rows),
    price.checkedAt ? h('p', { class: 'row__sub' }, t('prix.historique.pied', { when: lastCheckText(price.checkedAt) })) : null);
}
// « aujourd'hui à 8:30 », sinon la date et l'heure
const lastCheckText = (iso) => {
  const date = new Date(iso);
  const today = new Date();
  return date.toDateString() === today.toDateString() ? t('prix.quand.aujourdhui', { time: formatTime(date) }) : dateTimeLabel(iso);
};

// --- 6. Pastille de la liste : baisse de moins de 7 jours ---
export function priceDropChip(data, list, item, now = Date.now()) {
  if (!watchesPrices(list)) return null;
  const drop = recentDrop(priceOf(data, item.id), now);
  if (drop === null) return null;
  // data-spoken : ce que lit le nom de la ligne (« Prix en baisse de 5,00 € »)
  return h('span', { class: 'chip chip--ok', 'data-spoken': t('prix.liste.baisse.lu', { diff: money(drop) }) }, icon('arrow-down', 'icon--xs'), t('prix.liste.baisse', { diff: money(drop) }));
}

// --- 2, 4, 5. Fiche d'un souhait ---
// getItem() : le souhait tel qu'il est maintenant ; linkSaved() : vrai si le
// lien du champ est celui enregistré (un lien en cours de frappe n'a pas
// encore de prix) ; editable : la personne peut modifier le souhait ;
// openHistory() : ouvre l'historique ; quietly(travail) : la fiche fait le
// travail (réponse « Utiliser ce prix », « Vérifier ») sans y voir une
// modification faite par quelqu'un d'autre, et le champ du prix suit.
// Renvoie { top, hint, card, checkIcon, paint } : top sous le lien, hint
// sous le prix indicatif, card après le prix indicatif, checkIcon dans le
// champ du prix ; paint() redessine.
export function priceCards({ getItem, listId, linkSaved = () => true, editable, openHistory, quietly = (work) => work() }) {
  const top = h('div', { class: 'price-slot' });
  const hint = h('span', { class: 'field__hint', hidden: true }, t('prix.indicatif.suivi'));
  const card = h('div', { class: 'price-slot' });
  let busy = false;
  // Icône « Vérifier le prix maintenant » au bout du champ « Prix indicatif »
  // (15 décembre 2026, design/verif-prix, version A) : dans tous les états,
  // pour qui peut modifier, lien enregistré ; tourne pendant la lecture
  const checkIcon = h('button', { class: 'icon-btn price-check', type: 'button', hidden: true, 'aria-label': t('prix.verifier.maintenant') }, icon('sync'));
  checkIcon.addEventListener('click', () => checkNow(checkIcon));

  // « Vérifier » / « Réessayer » : en ligne seulement
  async function checkNow(button) {
    if (busy || !navigator.onLine) return;
    busy = true;
    button.disabled = true;
    checkIcon.classList.add('is-busy');
    checkIcon.setAttribute('aria-busy', 'true');
    try {
      let price = null;
      await quietly(async () => {
        price = await actions.checkPriceNow(getItem().id);
      });
      toast(price?.status === 'ok' && price.foundCents ? t('prix.verifier.trouve', { price: formatPrice(price.foundCents) }) : t('prix.verifier.rien'));
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      busy = false;
      checkIcon.classList.remove('is-busy');
      checkIcon.removeAttribute('aria-busy');
      paint();
    }
  }
  const checkButton = (iconName, label) => {
    const offline = !navigator.onLine;
    const button = h('button', { class: 'btn btn--secondary btn--sm', type: 'button', disabled: offline || busy, title: offline ? t('prix.verifier.horsLigne') : null }, icon(iconName, 'icon--sm'), label);
    button.addEventListener('click', () => checkNow(button));
    return button;
  };

  // « Me prévenir d'une baisse » : Comme la liste, Oui, Non (pour soi seul)
  function alertField(item) {
    const choice = priceAlertFor(app.data, listId, item.id);
    const select = h('select', { class: 'due-picker__input', 'aria-label': t('prix.alerte.titre') },
      h('option', { value: '' }, t(choice.list ? 'prix.alerte.commeListe.oui' : 'prix.alerte.commeListe.non')),
      h('option', { value: 'yes' }, t('prix.alerte.oui')),
      h('option', { value: 'no' }, t('prix.alerte.non')));
    select.value = choice.own === null ? '' : choice.own ? 'yes' : 'no';
    const shown = h('span', { class: 'input__value' }, select.selectedOptions[0]?.textContent ?? '');
    select.addEventListener('change', () => {
      actions.setPriceAlert('item', item.id, select.value === '' ? null : select.value === 'yes');
    });
    return h('div', { class: 'price-card__alert' },
      h('span', { class: 'row__title', 'aria-hidden': 'true' }, t('prix.alerte.titre')),
      h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, shown, icon('chev-d')), select),
      h('span', { class: 'row__sub' }, t('prix.alerte.detail')));
  }

  function paint() {
    const item = getItem();
    const list = app.data.lists.get(listId);
    const watched = watchesPrices(list) && item?.link && linkSaved();
    const price = watched ? priceOf(app.data, item.id) : null;
    const stage = watched ? priceStage(price) : null;
    hint.hidden = !(stage === 'watched' && price.follow === true);
    const offline = !navigator.onLine;
    checkIcon.hidden = !(watched && editable());
    checkIcon.disabled = offline || busy;
    checkIcon.title = offline ? t('prix.verifier.horsLigne') : t('prix.verifier.maintenant');
    // Sous le lien : premier prix trouvé, ou prix pas trouvé (qui peut
    // modifier) ; prix pas encore cherché : une phrase
    if (stage === 'found' && editable()) {
      replace(top, h('div', { class: 'card price-card price-card--found' },
        h('div', { class: 'price-card__title' }, icon('euro'), h('span', { class: 'row__title' }, t('prix.trouve.titre', { price: formatPrice(price.foundCents) }))),
        h('span', { class: 'row__sub' }, sourceText(price)),
        h('div', { class: 'price-card__actions' },
          h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => quietly(() => actions.setPriceFollow(item.id, false)) }, t('prix.trouve.non')),
          h('button', { class: 'btn btn--primary btn--sm', type: 'button', onClick: async () => {
            await quietly(() => actions.setPriceFollow(item.id, true));
            toast(t('prix.trouve.utilise'));
          } }, t('prix.trouve.oui')))));
    } else if (stage === 'failed' && editable() && price?.protected) {
      // Site protégé contre les lectures automatiques (DataDome… : Darty,
      // décision du propriétaire du 15 décembre 2026) : le prix est à taper
      // à la main, sans « Réessayer » (l'icône du champ Prix reste)
      replace(top, h('div', { class: 'card price-card' },
        h('div', { class: 'price-card__title' }, icon('alert'), h('span', { class: 'row__title' }, t('prix.protege.titre'))),
        h('span', { class: 'row__sub' }, t('prix.protege.texte', { host: price.host ?? '' }))));
    } else if (stage === 'failed' && editable()) {
      replace(top, h('div', { class: 'card price-card' },
        h('div', { class: 'price-card__title' }, icon('alert'), h('span', { class: 'row__title' }, t('prix.echec.titre'))),
        h('span', { class: 'row__sub' }, `${reasonText(price)} ${t('prix.echec.suite')}`),
        checkButton('sync', t('prix.echec.reessayer'))));
    } else if (stage === 'waiting' && editable()) {
      replace(top, h('p', { class: 'field__hint' }, t('prix.attente')));
    } else {
      replace(top);
    }
    top.hidden = !top.firstChild;
    // Après le prix indicatif : le prix suivi
    if (stage === 'watched') {
      replace(card, h('div', { class: 'card price-card' },
        h('div', { class: 'price-card__head' }, h('span', { class: 'row__title' }, t('prix.suivi.titre')), changeChip(lastChange(price))),
        h('span', { class: 'row__sub' }, checkedText(price, list)),
        priceChart(price, { compact: true }),
        alertField(item),
        h('div', { class: 'price-card__actions' },
          h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: openHistory }, icon('history', 'icon--sm'), t('prix.historique')))));
    } else {
      replace(card);
    }
    card.hidden = !card.firstChild;
  }
  paint();
  return { top, hint, card, checkIcon, paint };
}
