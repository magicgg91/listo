// L'Agenda en abonnement, à l'écran (carte « Agenda en abonnement »,
// lancée le 21 décembre 2026 ; serveur : server/agenda-feed.js) :
// - téléphone : ligne « S'abonner depuis un calendrier » en bas de la vue
//   « Liste » de l'Agenda, avec « Importer » et « Exporter l'agenda » ;
// - ordinateur : bouton « S'abonner » à côté des choix de vue ;
// - la feuille « Abonnement du calendrier » : ce que contient l'adresse,
//   puis « Créer l'adresse » ; ensuite l'adresse, « S'abonner sur cet
//   appareil » (lien webcal://, ouvert par le calendrier du téléphone ou de
//   l'ordinateur), « Copier l'adresse », « Nouvelle adresse » et « Retirer
//   l'adresse » (chacune après confirmation).
// Seulement si le serveur l'a activée (LISTO_ICAL=on : app.user.agendaFeed).
// Rien hors ligne (grisé). Tout est posé avec textContent (h()) : jamais de
// HTML. L'adresse n'est jamais gardée sur l'appareil.

import { h, icon } from '../dom.js';
import { app } from '../app.js';
import { openSheet, toast, confirmDialog } from '../ui.js';
import { get, post, del, errorMessage } from '../api.js';
import { relativeTime, dateTimeLabel } from '../format.js';
import { t } from '../i18n.js';

export const FEED_API = '/api/agenda/abonnement';

// L'abonnement est-il proposé ? (serveur avec LISTO_ICAL=on)
export const agendaFeedOffered = () => app.user?.agendaFeed === true;

// Adresse webcal:// de l'adresse https:// (le calendrier du téléphone ou
// de l'ordinateur s'ouvre et propose de s'abonner)
export const webcalUrl = (url) => url.replace(/^https?:\/\//, 'webcal://');

// Ligne du téléphone (dans le groupe d'« Exporter l'agenda »)
export function agendaFeedRow() {
  const sub = h('span', { class: 'row__sub' });
  const button = h('button', { class: 'row tap agenda-feed', type: 'button', 'aria-haspopup': 'dialog', onClick: (event) => openAgendaFeed(event.currentTarget) },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('sync')),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, t('agenda.abonnement.ligne')), sub),
    h('span', { class: 'row__end', 'aria-hidden': 'true' }, icon('chev-r', 'icon--sm')));
  return watchOffline(button, sub);
}

// Bouton de l'ordinateur (à côté des choix de vue)
export function agendaFeedButton() {
  const button = h('button', { class: 'btn btn--secondary btn--sm agenda-feed-pc', type: 'button', 'aria-haspopup': 'dialog', onClick: (event) => openAgendaFeed(event.currentTarget) },
    icon('sync', 'icon--sm'), t('agenda.abonnement.bouton'));
  return watchOffline(button);
}

// Grisé et non touchable hors ligne (comme « Importer »)
const offlineWatch = new Set();
function watchOffline(el, sub = null) {
  const paint = () => {
    const off = !navigator.onLine;
    el.disabled = off;
    el.classList.toggle('is-offline', off);
    if (sub) sub.textContent = off ? t('agenda.ics.horsLigne') : t('agenda.abonnement.ligne.sous');
  };
  paint.el = el;
  offlineWatch.add(paint);
  paint();
  return el;
}
const repaintAll = () => {
  for (const paint of offlineWatch) {
    if (!paint.el.isConnected) offlineWatch.delete(paint);
    else paint();
  }
};
globalThis.addEventListener?.('online', repaintAll);
globalThis.addEventListener?.('offline', repaintAll);

// La feuille « Abonnement du calendrier »
export function openAgendaFeed(returnTo = null) {
  const body = h('div', { class: 'form-body agenda-feed-sheet' });
  // undefined : pas encore lu ; null : pas d'adresse ; sinon { url, createdAt, lastReadAt, reads }
  let feed;
  let failed = false;
  let busy = false;

  const row = (iconName, title, sub) => h('div', { class: 'row' },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(iconName)),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, title), sub ? h('span', { class: 'row__sub' }, sub) : null));
  const about = () => [
    h('div', { class: 'group' },
      row('calendar-clock', t('agenda.abonnement.contenu'), t('agenda.abonnement.contenu.sous')),
      row('bell', t('agenda.abonnement.rappels'), t('agenda.abonnement.rappels.sous'))),
    h('p', { class: 'muted agenda-feed__text' }, t('agenda.abonnement.texte')),
  ];

  // Une action vers le serveur (créer, refaire, retirer), puis on redessine
  const act = async (run, done) => {
    if (busy || !navigator.onLine) return;
    busy = true;
    draw();
    try {
      feed = (await run()).feed ?? null;
      if (done) toast(done);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      busy = false;
      draw();
    }
  };
  const create = () => act(() => post(FEED_API), null);
  const renew = async () => {
    const ok = await confirmDialog({ title: t('agenda.abonnement.nouvelle.titre'), text: t('agenda.abonnement.nouvelle.texte'), confirmLabel: t('agenda.abonnement.nouvelle'), danger: false });
    if (ok) act(() => post(FEED_API), t('agenda.abonnement.nouvelle.faite'));
  };
  const remove = async () => {
    const ok = await confirmDialog({ title: t('agenda.abonnement.retirer.titre'), text: t('agenda.abonnement.retirer.texte'), confirmLabel: t('agenda.abonnement.retirer.bouton') });
    if (ok) act(() => del(FEED_API), t('agenda.abonnement.retiree'));
  };
  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast(t('agenda.abonnement.copiee'));
    } catch {
      toast(t('partage.copie.impossible'));
    }
  };

  function addressBlock() {
    if (!feed.url) return [h('div', { class: 'note', role: 'status' }, icon('alert', 'icon--sm'), h('p', {}, t('agenda.abonnement.illisible')))];
    const off = !navigator.onLine;
    const address = h('input', { class: 'input agenda-feed__url', type: 'text', readonly: true, value: feed.url, 'aria-label': t('agenda.abonnement.adresse'), spellcheck: 'false', autocomplete: 'off' });
    const read = feed.reads > 0 && feed.lastReadAt
      ? t('agenda.abonnement.lue', { count: feed.reads, when: relativeTime(feed.lastReadAt) })
      : t('agenda.abonnement.jamaisLue');
    return [
      address,
      h('p', { class: 'muted agenda-feed__meta' }, `${t('agenda.abonnement.creee', { date: dateTimeLabel(feed.createdAt) })} · ${read}`),
      off
        ? h('button', { class: 'btn btn--primary btn--block', type: 'button', disabled: true }, icon('calendar', 'icon--sm'), t('agenda.abonnement.sabonner'))
        : h('a', { class: 'btn btn--primary btn--block', href: webcalUrl(feed.url) }, icon('calendar', 'icon--sm'), t('agenda.abonnement.sabonner')),
      h('button', { class: 'btn btn--secondary btn--block', type: 'button', onClick: () => copy(feed.url) }, icon('copy', 'icon--sm'), t('agenda.abonnement.copier')),
    ];
  }

  function draw() {
    const off = !navigator.onLine;
    const parts = [];
    if (feed === undefined) {
      parts.push(h('p', { class: 'muted', role: 'status' }, failed ? t('agenda.abonnement.erreur') : t('agenda.abonnement.chargement')));
    } else if (feed === null) {
      parts.push(...about(), h('button', { class: 'btn btn--primary btn--block', type: 'button', disabled: off || busy, onClick: create }, icon('link', 'icon--sm'), t('agenda.abonnement.creer')));
    } else {
      parts.push(...addressBlock(), ...about(),
        h('div', { class: 'agenda-feed__more' },
          h('button', { class: 'btn btn--secondary btn--block', type: 'button', disabled: off || busy, onClick: renew }, icon('reset', 'icon--sm'), t('agenda.abonnement.nouvelle')),
          h('button', { class: 'btn btn--danger-outline btn--block', type: 'button', disabled: off || busy, onClick: remove }, icon('link-off', 'icon--sm'), t('agenda.abonnement.retirer'))));
    }
    if (off) parts.push(h('div', { class: 'note', role: 'status' }, icon('cloud-off', 'icon--sm'), h('p', {}, t('agenda.ics.horsLigne'))));
    body.replaceChildren(...parts);
  }

  async function load() {
    failed = false;
    draw();
    try {
      feed = (await get(FEED_API)).feed ?? null;
    } catch {
      feed = undefined;
      failed = true;
    }
    draw();
  }

  load();
  const onLine = () => (feed === undefined ? load() : draw());
  window.addEventListener('online', onLine);
  window.addEventListener('offline', draw);
  const stop = () => {
    window.removeEventListener('online', onLine);
    window.removeEventListener('offline', draw);
  };
  return openSheet({ title: t('agenda.abonnement.titre'), sub: t('agenda.abonnement.sous'), content: body, returnTo, onClose: stop, size: 'sm' });
}
