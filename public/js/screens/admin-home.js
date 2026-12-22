// Accueil de l'Administration (22 décembre 2026, maquette validée
// design/admin-refonte, carte « Administration : remplacer les onglets par
// des blocs repliables ou des pages dédiées » ; demande du propriétaire :
// « les onglets sont bof »). Une page de lignes, comme Réglages, en trois
// groupes :
// - Foyer : Comptes, Étiquettes des notes ;
// - Courses : Magasins, Rayons, Articles ;
//   (chacune de ces lignes mène à sa page, admin.js ; elle dit un nombre)
// - Serveur : les petits réglages, sur place. Connexion par un fournisseur
//   d'identité et Suivi des prix sont des blocs repliables (l'en-tête dit
//   l'état, un seul bloc ouvert à la fois) ; l'abonnement du calendrier,
//   un simple interrupteur sur sa ligne.
// Aucun texte d'explication (décision du propriétaire : « limiter »).
// #/administration/connexion et /prix ouvrent l'accueil, leur bloc déplié
// (retour du fournisseur d'identité, liens de l'aide). Jamais de curseur
// automatique.

import { h, icon, iconButton, replace } from '../dom.js';
import { get } from '../api.js';
import { navigate, goParent, backLabelNow } from '../router.js';
import { app } from '../app.js';
import { itemWords } from '../words.js';
import { t } from '../i18n.js';
import { loadOidc, oidcSummary } from './admin-oidc.js';
import { loadPrices, pricesSummary } from './admin-prices.js';
import { agendaRow } from './admin-agenda.js';
import { apiKeysSummary } from './admin-api-keys.js';

// Mot des listes de courses (words.js) : « Articles »
const ITEM = itemWords(true);

// Hors ligne : l'administration demande le serveur (aussi pour les pages,
// admin.js)
export const offlineBlock = () => h('div', { class: 'empty' },
  h('div', { class: 'empty__icon' }, icon('cloud-off', 'icon--lg')),
  h('h2', { class: 'empty__title' }, t('administration.horsLigne.titre')),
  h('p', { class: 'empty__text' }, t('administration.horsLigne.texte')));

// Ligne qui mène à une page : icône, titre, nombre (rempli à l'arrivée des
// réponses), chevron
function pageRow(iconName, title, tab, sub, extra = null) {
  return h('button', { class: 'row', type: 'button', onClick: () => navigate('admin', { tab }) },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(iconName)),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, title), sub),
    extra,
    icon('chev-r'));
}

// Bloc repliable (kit 17.01) : l'en-tête est un vrai bouton (aria-expanded,
// aria-controls), chevron vers le bas retourné quand il est ouvert ;
// le contenu se charge à la première ouverture et reste en place (une
// saisie non enregistrée n'est pas perdue en le repliant).
function foldBlock({ key, iconName, title, sub, load }) {
  const bodyId = `admin-bloc-${key}`;
  const body = h('div', { class: 'admin-fold__body', id: bodyId, hidden: true });
  const head = h('button', { class: 'row admin-fold__head', type: 'button', 'aria-expanded': 'false', 'aria-controls': bodyId },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(iconName)),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, title), sub),
    icon('chev-d', 'admin-fold__chev'));
  let loaded = false;
  const block = {
    key,
    isOpen: () => head.getAttribute('aria-expanded') === 'true',
    setOpen(open) {
      head.setAttribute('aria-expanded', String(open));
      body.hidden = !open;
      if (open && !loaded) {
        loaded = true;
        load(body);
      }
    },
    nodes: [head, body],
  };
  head.addEventListener('click', () => block.onToggle?.(!block.isOpen()));
  return block;
}

// open : le bloc à déplier à l'arrivée (« connexion », « prix »), sinon aucun
export function renderAdminHome(onLeave, { open = null } = {}) {
  let alive = true;
  onLeave(() => {
    alive = false;
  });
  const isAlive = () => alive;

  // Nombres des lignes (rien tant que la réponse n'est pas arrivée ; une
  // réponse en erreur laisse la ligne sans nombre)
  const subOf = () => h('span', { class: 'row__sub' });
  const accountsSub = subOf();
  const labelsSub = subOf();
  const storesSub = subOf();
  const aislesSub = subOf();
  const namesSub = subOf();
  const oidcSub = h('span', { class: 'row__sub', id: 'oidc-etat' });
  const pricesSub = subOf();
  const apiKeysSub = subOf();
  // Demandes de compte en attente : la même pastille que dans Réglages
  const requestCount = app.user?.accountRequests ?? 0;
  const requestBadge = requestCount
    ? h('span', { class: 'news-badge', role: 'img', 'aria-label': t('reglages.demandesCompte', { count: requestCount }), title: t('reglages.demandesCompte', { count: requestCount }) }, String(requestCount))
    : null;

  const oidcBlock = foldBlock({
    key: 'connexion', iconName: 'shield', title: t('administration.connexion.titre'), sub: oidcSub,
    load: (body) => {
      const panel = h('div', {});
      const actions = h('div', { class: 'admin-fold__save' });
      replace(body, panel, actions);
      loadOidc(panel, actions, isAlive, { stateSub: oidcSub });
    },
  });
  const pricesBlock = foldBlock({
    key: 'prix', iconName: 'euro', title: t('administration.prix.titre'), sub: pricesSub,
    load: (body) => {
      const panel = h('div', {});
      const actions = h('div', { class: 'admin-fold__save' });
      replace(body, panel, actions);
      loadPrices(panel, actions, isAlive, { stateSub: pricesSub });
    },
  });
  // Un seul bloc ouvert à la fois
  const blocks = [oidcBlock, pricesBlock];
  for (const block of blocks) {
    block.onToggle = (next) => {
      for (const other of blocks) if (other !== block && other.isOpen()) other.setOpen(false);
      block.setOpen(next);
    };
  }

  const content = h('div', { class: 'admin-home' },
    h('h2', { class: 'section-title' }, t('administration.groupe.foyer')),
    h('div', { class: 'group' },
      pageRow('users', t('administration.comptes.titre'), 'comptes', accountsSub, requestBadge),
      pageRow('tag', t('administration.etiquettes.titre'), 'etiquettes', labelsSub)),
    h('h2', { class: 'section-title' }, t('administration.groupe.courses')),
    h('div', { class: 'group' },
      pageRow('store', t('administration.magasins'), 'magasins', storesSub),
      pageRow('layers', t('administration.rayons'), 'rayons', aislesSub),
      pageRow('basket', ITEM.many.charAt(0).toUpperCase() + ITEM.many.slice(1), 'noms', namesSub)),
    h('h2', { class: 'section-title' }, t('administration.groupe.serveur')),
    h('div', { class: 'group' }, oidcBlock.nodes, pricesBlock.nodes, agendaRow(isAlive), pageRow('plug', t('cles.titre'), 'cles-api', apiKeysSub)));

  const panel = h('div', { class: 'body admin-list' });

  // Les nombres et les états des blocs : une réponse par rubrique, sans
  // attendre les autres
  const fill = (url, paint) => get(url).then((data) => {
    if (alive) paint(data);
  }, () => {});
  const load = () => {
    replace(panel, content);
    fill('/api/admin/users', ({ users = [] }) => {
      const guests = users.filter((user) => user.role === 'guest').length;
      accountsSub.textContent = guests
        ? `${t('administration.comptes.nombre', { count: users.length })} · ${t('administration.invites.nombre', { count: guests })}`
        : t('administration.comptes.nombre', { count: users.length });
    });
    fill('/api/admin/labels', ({ items = [] }) => {
      labelsSub.textContent = t('administration.etiquettes.nombre', { count: items.length });
    });
    fill('/api/admin/stores', ({ items = [] }) => {
      storesSub.textContent = t('administration.magasins.nombre', { count: items.length });
    });
    fill('/api/admin/aisles', ({ items = [] }) => {
      aislesSub.textContent = t('administration.rayons.nombre', { count: items.length });
    });
    fill('/api/admin/names', ({ total = 0 }) => {
      namesSub.textContent = t('administration.noms.nombre', { count: total });
    });
    fill('/api/admin/oidc', (data) => {
      if (!oidcBlock.isOpen()) oidcSub.textContent = oidcSummary(data);
    });
    fill('/api/admin/prices', (data) => {
      if (!pricesBlock.isOpen()) pricesSub.textContent = pricesSummary(data);
    });
    fill('/api/admin/cles-api', (data) => {
      apiKeysSub.textContent = apiKeysSummary(data);
    });
    const first = blocks.find((block) => block.key === open);
    if (first) first.onToggle(true);
  };
  // Hors ligne : indisponible ; se charge d'elle-même au retour du réseau
  if (navigator.onLine) load();
  else replace(panel, offlineBlock());
  const onOnline = () => {
    if (alive && !panel.contains(content)) load();
  };
  window.addEventListener('online', onOnline);
  onLeave(() => window.removeEventListener('online', onOnline));

  return h('div', { class: 'screen' },
    h('header', { class: 'topbar' },
      iconButton('chev-l', t(backLabelNow()), goParent),
      h('div', { class: 'topbar__main' }, h('h1', { class: 'topbar__title' }, t('administration.titre')))),
    panel);
}
