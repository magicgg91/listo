// Réglages d'un groupe de dépenses (#/depenses/<id>/reglages) : cadrage
// des dépenses à partager, maquette validée le 1er janvier 2027, écran H.
//
// « Groupe » : Nom (crayon) et Devise (propriétaire ; la devise ne change
// plus une fois qu'il y a des dépenses ou des remboursements). « Personnes » :
// chacune avec son rôle ou « Sans compte » ; une personne sans compte
// s'ouvre pour être renommée ou retirée (propriétaire, « Peut modifier »),
// « Ajouter une personne sans compte ». « Supprimer le groupe »
// (propriétaire). Devise d'un groupe qui a déjà des dépenses : un message
// court quand on la touche. « Partager avec un compte » (propriétaire, jamais
// un invité) ouvre la feuille des personnes (share-panel.js) ; « Lien
// public » ouvre celle des liens (share.js) ; « Quitter le groupe » pour les
// autres membres.

import { h, icon, iconButton, avatar, replace } from '../dom.js';
import { navigate, goParent, backLabelNow } from '../router.js';
import { app, onDataChange, isDesktop } from '../app.js';
import { drawWhenIdle, offlineBanner } from '../ui.js';
import { t } from '../i18n.js';
import { PEOPLE_MAX } from '../expenses.js';
import { myExpenseRights } from '../expense-store.js';
import {
  liveGroup, currencyName, currencyLocked, groupPeople, personLabel, personSub, openGroupName, openGroupCurrency, openPersonSheet, askDeleteGroup,
  mayShareGroup, askLeaveGroup, countStepper, freePeople, nextPersonName,
} from './expense-parts.js';
import * as expenseActions from '../expense-actions.js';
import { announce } from '../announce.js';
import { topbar } from './settings.js';
import { openExpenseShare, openExpenseLinks, expenseLinkSummary } from './share-panel.js';

// Ligne « Nom » ou « Devise » : le libellé au-dessus de la valeur
function valueRow(label, value, { iconName, onClick }) {
  const body = h('span', { class: 'row__body' },
    h('span', { class: 'row__sub' }, label),
    h('span', { class: 'row__title' }, value));
  if (!onClick) return h('div', { class: 'row' }, body);
  return h('button', { class: 'row', type: 'button', onClick }, body, icon(iconName));
}

// « Nombre de personnes » (carte du 2 janvier 2027) : « + » ajoute
// « Personne N » ; « − » retire les dernières personnes sans compte qui ne
// figurent dans aucune dépense ni aucun remboursement, et s'arrête là
async function setPeopleCount(groupId, count) {
  let group = liveGroup(groupId);
  if (!group) return;
  while (group && group.people.length < Math.min(count, PEOPLE_MAX)) {
    await expenseActions.addExpensePerson(groupId, nextPersonName(group));
    group = liveGroup(groupId);
  }
  let free = group ? freePeople(group) : [];
  while (group && group.people.length > count && free.length) {
    await expenseActions.removeExpensePerson(groupId, free[free.length - 1].id);
    group = liveGroup(groupId);
    free = group ? freePeople(group) : [];
  }
  if (group) announce(t('depenses.nombrePersonnes', { count: group.people.length }));
}
function countRow(group) {
  const count = group.people.length;
  const stepper = countStepper({
    count, min: count - freePeople(group).length, max: PEOPLE_MAX, label: t('depenses.personnes.nombre'),
    onChange: (value) => setPeopleCount(group.id, value),
  });
  return h('div', { class: 'row exp-count' },
    h('span', { class: 'row__body' }, h('span', { class: 'row__title', 'aria-hidden': 'true' }, t('depenses.personnes.nombre'))),
    stepper.el);
}

export function renderExpenseSettings(groupId, onLeave) {
  const pc = isDesktop();
  const scroll = h('div', { class: 'scroll' });

  let drawn = '';
  const draw = () => {
    if (!app.data.loaded) return;
    const group = liveGroup(groupId);
    if (!group) {
      navigate('expenses', {}, { replace: true });
      return;
    }
    const rights = myExpenseRights(group);
    const key = JSON.stringify([group.name, group.currency, group.access, group.people, group.members, group.publicLink ?? null, currencyLocked(group)]);
    if (key === drawn) return;
    drawn = key;
    // Après « − » ou « + », le focus reste sur le bouton touché (un bouton,
    // jamais un champ)
    const kept = document.activeElement?.closest?.('.exp-count .stepper__btn') ? document.activeElement.getAttribute('aria-label') : null;
    replace(scroll,
      h('h2', { class: 'section-title' }, t('depenses.reglages.groupe')),
      h('div', { class: 'group' },
        valueRow(t('depenses.nom'), group.name, { iconName: 'pencil', onClick: rights.rename ? () => openGroupName(groupId) : null }),
        valueRow(t('depenses.devise'), currencyName(group.currency), { iconName: 'chev-r', onClick: rights.rename ? () => openGroupCurrency(groupId) : null })),
      h('h2', { class: 'section-title' }, t('depenses.personnes')),
      h('div', { class: 'group' }, rights.people ? countRow(group) : null, groupPeople(group).map((person, i) => {
        const inner = [
          avatar(person.name, { second: i % 2 === 1 }),
          h('span', { class: 'row__body' },
            h('span', { class: 'row__title' }, personLabel(person)),
            h('span', { class: 'row__sub' }, personSub(group, person))),
        ];
        return rights.people && person.userId === null
          ? h('button', { class: 'row exp-person', type: 'button', onClick: () => openPersonSheet(groupId, person.id) }, inner, icon('chev-r'))
          : h('div', { class: 'row exp-person' }, inner);
      })),
      mayShareGroup(group) ? h('div', { class: 'kset__danger' },
        h('button', { class: 'btn btn--secondary btn--block', type: 'button', 'aria-haspopup': 'dialog', onClick: () => openExpenseShare(groupId) },
          icon('users', 'icon--sm'), t('depenses.partager'))) : null,
      mayShareGroup(group) ? [
        h('h2', { class: 'section-title' }, t('depenses.lien.titre')),
        h('div', { class: 'group' },
          h('button', { class: 'row exp-link', type: 'button', 'aria-haspopup': 'dialog', onClick: () => openExpenseLinks(groupId) },
            h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('link')),
            h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, t('depenses.lien')), h('span', { class: 'row__sub' }, expenseLinkSummary(group))),
            icon('chev-r'))),
      ] : null,
      rights.leave ? h('div', { class: 'kset__danger' },
        h('button', { class: 'btn btn--danger btn--block', type: 'button', onClick: () => askLeaveGroup(group, () => navigate('expenses', {}, { replace: true })) },
          icon('logout', 'icon--sm'), t('depenses.quitter'))) : null,
      rights.trash ? h('div', { class: 'kset__danger' },
        h('button', { class: 'btn btn--danger btn--block', type: 'button', onClick: () => askDeleteGroup(group, () => navigate('expenses', {}, { replace: true })) },
          icon('trash', 'icon--sm'), t('depenses.reglages.supprimer'))) : null);
    if (kept) {
      const target = [...scroll.querySelectorAll('.exp-count .stepper__btn')].find((button) => button.getAttribute('aria-label') === kept);
      target?.focus();
    }
  };
  const idle = drawWhenIdle(scroll, draw);
  onLeave(onDataChange(idle.request));
  onLeave(idle.stop);
  draw();

  if (pc) {
    return h('div', { class: 'screen' },
      h('header', { class: 'pc-head' },
        iconButton('chev-l', t(backLabelNow()), goParent),
        h('div', { class: 'pc-head__main' }, h('h1', { class: 'pc-head__title' }, t('depenses.reglages.titre')))),
      offlineBanner(),
      scroll);
  }
  return h('div', { class: 'screen' }, topbar(t('depenses.reglages.titre'), goParent), scroll);
}
