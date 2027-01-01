// Un groupe de dépenses ouvert (#/depenses/<id>) : cadrage des dépenses à
// partager, maquette validée le 1er janvier 2027 (écrans C à E ;
// ordinateur, écran K).
//
// En haut : « ‹ Retour aux dépenses », le nom du groupe et « 4 personnes ·
// Euro (€) », le menu ⋮ du groupe (réglages, supprimer). Pas de bandeau du
// bas dans un groupe ouvert.
//
// Partie 2 (groupes et personnes) : les personnes du groupe et l'état
// « Aucune dépense » ; les dépenses, les soldes et les remboursements
// arrivent avec les parties 3 et 4.

import { h, icon, iconButton, asMenuButton, avatar, replace } from '../dom.js';
import { navigate, goParent, backLabelNow } from '../router.js';
import { app, onDataChange, refreshData, isDesktop } from '../app.js';
import { drawWhenIdle, offlineBanner, openMenu } from '../ui.js';
import { t } from '../i18n.js';
import { liveGroup, groupMenuItems, currencyName, groupPeople, personLabel, personSub } from './expense-parts.js';

// Groupe introuvable (supprimé, plus partagé, adresse inconnue)
const gone = () => h('div', { class: 'empty' },
  h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
  h('h2', { class: 'empty__title' }, t('depenses.introuvable.titre')),
  h('p', { class: 'empty__text' }, t('depenses.introuvable.texte')),
  h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => navigate('expenses', {}, { replace: true }) }, t('navigation.retour.depenses')));

// « 4 personnes · Euro (€) »
const groupLine = (group) => `${t('depenses.nombrePersonnes', { count: group.people.length })} · ${currencyName(group.currency)}`;

export function renderExpenseGroup(groupId, onLeave) {
  const pc = isDesktop();
  const content = h('div', { class: 'scroll' });
  const title = h('h1', { class: pc ? 'pc-head__title' : 'topbar__title' });
  const sub = h('p', { class: pc ? 'pc-head__sub' : 'topbar__sub' });
  const menuLabel = t('depenses.groupe.actions');
  const menuButton = iconButton('more', menuLabel, () => {
    const group = liveGroup(groupId);
    if (group) openMenu(groupMenuItems(group, { inside: true, onGone: () => navigate('expenses', {}, { replace: true }) }), { label: menuLabel, anchor: menuButton });
  });
  asMenuButton(menuButton);

  const draw = () => {
    if (!app.data.loaded) {
      replace(content, h('p', { class: 'empty muted', role: 'status' }, t('depenses.chargement')));
      return;
    }
    const group = liveGroup(groupId);
    menuButton.hidden = !group;
    if (!group) {
      title.textContent = t('depenses.titre');
      sub.textContent = '';
      replace(content, gone());
      return;
    }
    title.textContent = group.name;
    sub.textContent = groupLine(group);
    document.title = `${group.name} · Listo`;
    replace(content,
      h('h2', { class: 'section-title' }, t('depenses.personnes')),
      h('div', { class: 'group' }, groupPeople(group).map((person, i) => h('div', { class: 'row exp-person' },
        avatar(person.name, { second: i % 2 === 1 }),
        h('span', { class: 'row__body' },
          h('span', { class: 'row__title' }, personLabel(person)),
          h('span', { class: 'row__sub' }, personSub(group, person)))))),
      h('div', { class: 'empty' },
        h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
        h('h2', { class: 'empty__title' }, t('depenses.aucuneDepense'))));
  };
  const idle = drawWhenIdle(content, draw);
  onLeave(onDataChange(idle.request));
  onLeave(idle.stop);
  draw();
  refreshData({ quiet: true });

  if (pc) {
    return h('div', { class: 'screen' },
      h('header', { class: 'pc-head' },
        iconButton('chev-l', t(backLabelNow()), goParent),
        h('div', { class: 'pc-head__main' }, title, sub),
        h('div', { class: 'pc-head__tools' }, menuButton)),
      offlineBanner(),
      content);
  }
  return h('div', { class: 'screen' },
    h('header', { class: 'topbar' },
      iconButton('chev-l', t(backLabelNow()), goParent),
      h('div', { class: 'topbar__main' }, title, sub),
      menuButton),
    content);
}
