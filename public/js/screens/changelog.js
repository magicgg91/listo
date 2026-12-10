// Page « Quoi de neuf » (Réglages › À propos › Quoi de neuf,
// #/reglages/a-propos/quoi-de-neuf ; décisions du propriétaire du
// 10 décembre 2026, maquettes de la carte « Journal des versions »).
//
// - Une section par mise à jour, la plus récente en haut : sa date, et
//   « Votre version » sur celle installée ; chaque ligne a une pastille
//   « Nouveau », « Amélioré » ou « Corrigé » (icône ET mot, jamais la
//   couleur seule), et « Admin » pour une ligne montrée à l'Admin seulement.
// - Le journal vient de public/changelog.json (livré avec l'application,
//   gardé par le service worker : lisible hors ligne), contrôlé par
//   cleanChangelog (changelog.js). Textes posés avec textContent, jamais de HTML.
// - Ouvrir la page marque le journal comme vu sur tous les appareils
//   (opération « account.changelog », file d'attente, hors ligne compris) :
//   la pastille « Quoi de neuf » et le bandeau de l'Accueil disparaissent.
// - Admin, une version plus récente pas encore installée : ce qu'elle
//   apporte, en tête (lu sur GitHub par le serveur, update-check.js).

import { h, icon, replace } from '../dom.js';
import { get } from '../api.js';
import { goParent } from '../router.js';
import { app } from '../app.js';
import * as actions from '../actions.js';
import { t, getLocale } from '../i18n.js';
import { changelogDate } from '../format.js';
import { cleanChangelog, entriesFor, newestVersion, itemText } from '../changelog.js';
import { topbar } from './settings.js';

// Fichier du journal (servi avec l'application, dans APP_FILES de sw.js)
export const CHANGELOG_URL = '/changelog.json';

// Pastille de chaque genre de ligne : icône et nom du texte
const KINDS = {
  new: { icon: 'star', key: 'reglages.quoiDeNeuf.genre.new', tone: 'cl__kind--new' },
  better: { icon: 'sliders', key: 'reglages.quoiDeNeuf.genre.better', tone: '' },
  fix: { icon: 'wrench', key: 'reglages.quoiDeNeuf.genre.fix', tone: 'cl__kind--fix' },
};

// Journal installé, contrôlé : les mises à jour, ou null (introuvable, abîmé)
export async function loadChangelog() {
  const response = await fetch(CHANGELOG_URL, { credentials: 'same-origin' });
  if (!response.ok) return null;
  return cleanChangelog(await response.json());
}

export function renderChangelog() {
  const admin = app.user.role === 'admin';
  const next = h('div');
  const content = h('div', {}, h('p', { class: 'muted cl__status', role: 'status' }, t('reglages.quoiDeNeuf.chargement')));
  const screen = h('div', { class: 'screen' },
    topbar(t('reglages.quoiDeNeuf.titre'), goParent),
    h('div', { class: 'body' }, next, content));

  // Page ouverte : tout le journal de ce compte est vu
  const state = app.data.changelog;
  if (state && state.latest > state.seen) actions.setChangelog({ seen: state.latest });

  loadChangelog().then((entries) => {
    if (!entries) throw new Error('journal');
    const mine = entriesFor(entries, admin);
    const installed = newestVersion(entries);
    replace(content, mine.length
      ? mine.map((entry) => updateSection(entry, entry.version === installed))
      : h('p', { class: 'muted cl__status' }, t('reglages.quoiDeNeuf.vide')));
  }).catch(() => {
    replace(content, h('p', { class: 'muted cl__status', role: 'status' }, t('reglages.quoiDeNeuf.erreur')));
  });

  // Admin : la version suivante, si elle existe et que GitHub a répondu
  if (admin && navigator.onLine) {
    get('/api/admin/update-check').then((answer) => {
      if (answer?.state === 'ok' && !answer.upToDate && Array.isArray(answer.upcoming) && answer.upcoming.length) {
        replace(next, nextVersionNote(answer.latest, answer.upcoming));
      }
    }, () => {});
  }
  return screen;
}

// Une mise à jour : sa date (titre de section), « Votre version » sur
// celle installée, puis ses lignes
function updateSection(entry, mine) {
  const id = `cl-${entry.version}`;
  return [
    h('div', { class: 'cl__head' },
      h('h2', { class: 'section-title', id }, changelogDate(entry.date)),
      mine ? h('span', { class: 'chip chip--ok' }, icon('check', 'icon--xs'), t('reglages.quoiDeNeuf.votreVersion')) : null),
    h('ul', { class: 'group cl__list', 'aria-labelledby': id }, entry.items.map(itemRow)),
  ];
}

// Une ligne : pastille du genre (icône et mot), « Admin » s'il y a lieu, texte
function itemRow(item) {
  const kind = KINDS[item.kind];
  return h('li', { class: 'cl__item' },
    h('span', { class: `cl__kind ${kind.tone}`.trim() }, icon(kind.icon, 'icon--xs'), t(kind.key)),
    item.admin ? h('span', { class: 'chip chip--line cl__who' }, t('reglages.quoiDeNeuf.admin')) : null,
    h('p', { class: 'cl__text' }, itemText(item, getLocale())));
}

// Admin : « Nouvelle version disponible : 3c1a9e2 », pas encore
// installée, et ce qu'elle apporte (une ligne par changement, avec son genre)
function nextVersionNote(commit, upcoming) {
  const items = upcoming.flatMap((entry) => entry.items);
  return h('div', { class: 'note cl__next', role: 'status' }, icon('alert'),
    h('div', { class: 'grow' },
      h('p', { class: 'cl__next-title' }, t('reglages.quoiDeNeuf.suivante.titre', { short: String(commit).slice(0, 7) })),
      h('p', { class: 'cl__next-how' }, t('reglages.quoiDeNeuf.suivante.detail')),
      h('ul', { class: 'cl__next-list' }, items.map((item) => h('li', { class: 'cl__next-item' },
        h('span', { class: `cl__kind ${KINDS[item.kind].tone}`.trim() }, icon(KINDS[item.kind].icon, 'icon--xs'), t(KINDS[item.kind].key)),
        h('span', {}, itemText(item, getLocale())))))));
}
