// Écran « Dépenses » (#/depenses) : les groupes de dépenses à partager
// (cadrage des dépenses à partager, maquette validée le 1er janvier 2027,
// écran B ; ordinateur, écran K).
//
// Une carte par groupe (par nom) : icône, nom, « 4 personnes · 3 dépenses »,
// menu ⋮, avatars des personnes et mon solde (« On vous doit 24,50 € »,
// « Vous devez 12,00 € », « À jour »). « + » (ordinateur : « Nouveau groupe »)
// ouvre la fenêtre « Nouveau groupe ». Seulement quand la fonction
// « Dépenses » est utilisée (Réglages › Fonctions, et pour un invité la
// case de l'Admin ; sinon app.js mène au premier écran).
//
// Téléphone : un écran de la barre de menu depuis le 2 janvier 2027 (dans
// la barre ou dans « Plus », tabbar.js), sans « ‹ », comme « Projets ».
// Ordinateur : l'entrée « Dépenses » du menu de gauche (pc-side.js).

import { h, icon, iconButton, asMenuButton, avatar, replace } from '../dom.js';
import { navigate, pathFor } from '../router.js';
import { namesList } from '../format.js';
import { app, onDataChange, refreshData, isDesktop } from '../app.js';
import { syncPill, drawWhenIdle, offlineBanner, openMenu, onPc } from '../ui.js';
import { t } from '../i18n.js';
import { topBell } from '../bell.js';
import { liveExpenseGroups, expenseGroupUnread } from '../expense-store.js';
import { openNewGroup, groupMenuItems, groupCounts, groupPeople, myBalance, balanceBadge } from './expense-parts.js';

// État vide : aucun groupe
const empty = () => h('div', { class: 'empty' },
  h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
  h('h2', { class: 'empty__title' }, t('depenses.vide.titre')),
  h('p', { class: 'empty__text' }, t('depenses.vide.texte')),
  h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openNewGroup() }, icon('plus', 'icon--sm'), t('depenses.nouveau')));

// Carte d'un groupe (maquette B)
function groupCard(group) {
  const people = groupPeople(group);
  const label = t('depenses.carte.actions', { name: group.name });
  const menuButton = iconButton('more', label, () => openMenu(groupMenuItems(group), { label, anchor: menuButton }));
  asMenuButton(menuButton);
  const unread = expenseGroupUnread(app.data, group.id);
  const balance = myBalance(group);
  const card = h('article', { class: 'card proj-card exp-card' },
    h('div', { class: 'proj-card__head' },
      h('span', { class: 'proj-card__icon' }, icon('euro'),
        unread ? h('span', { class: 'news-badge news-badge--dot', role: 'img', 'aria-label': t('depenses.carte.nouveautes'), title: t('depenses.carte.nouveautes') }) : null),
      h('div', { class: 'proj-card__title' },
        h('h2', { class: 'proj-card__name' }, h('a', {
          class: 'proj-card__link',
          href: pathFor('expenseGroup', { id: group.id }),
          onClick: (event) => {
            event.preventDefault();
            navigate('expenseGroup', { id: group.id });
          },
        }, group.name)),
        h('span', { class: 'proj-card__sub' }, groupCounts(group))),
      menuButton),
    h('div', { class: 'exp-card__foot' },
      people.length > 1 ? h('span', { class: 'exp-card__people', role: 'img', 'aria-label': t('depenses.carte.personnes', { names: namesList(people.map((p) => p.name)) }) },
        people.slice(0, 6).map((p, i) => avatar(p.name, { second: i % 2 === 1 }))) : h('span'),
      balance === null ? null : balanceBadge(group, balance)));
  card.addEventListener('contextmenu', (event) => {
    if (!onPc()) return;
    event.preventDefault();
    openMenu(groupMenuItems(group), { label, at: { x: event.clientX, y: event.clientY } });
  });
  return card;
}

export function renderExpenses(onLeave) {
  const pc = isDesktop();
  const content = h('div', { class: 'scroll' });
  const sub = h('p', { class: 'pc-head__sub' });

  const draw = () => {
    if (!app.data.loaded) {
      replace(content, h('p', { class: 'empty muted', role: 'status' }, t('depenses.chargement')));
      return;
    }
    const groups = liveExpenseGroups(app.data);
    sub.textContent = t('depenses.nombreGroupes', { count: groups.length });
    replace(content, groups.length ? h('div', { class: pc ? 'pc-cards' : 'cards' }, groups.map(groupCard)) : empty());
  };
  const idle = drawWhenIdle(content, draw);
  onLeave(onDataChange(idle.request));
  onLeave(idle.stop);
  draw();
  refreshData({ quiet: true });

  if (pc) {
    return h('div', { class: 'screen' },
      h('header', { class: 'pc-head' },
        h('div', { class: 'pc-head__main' }, h('h1', { class: 'pc-head__title' }, t('depenses.titre')), sub),
        h('div', { class: 'pc-head__tools' },
          syncPill(() => refreshData({ full: true })),
          h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openNewGroup() }, icon('plus', 'icon--sm'), t('depenses.nouveau')))),
      offlineBanner(),
      content);
  }
  return h('div', { class: 'screen' },
    // « À jour » et la cloche (Accueil coupé) comme sur les autres écrans
    // de la barre (2 janvier 2027)
    h('header', { class: 'topbar topbar--plain topbar--status' },
      h('div', { class: 'topbar__main' }, h('h1', { class: 'topbar__title' }, t('depenses.titre'))),
      syncPill(() => refreshData({ full: true }), { inBar: true }),
      topBell(onLeave),
      iconButton('plus', t('depenses.nouveau'), () => openNewGroup(), 'icon-btn--accent')),
    content);
}
