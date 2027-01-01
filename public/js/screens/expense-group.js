// Un groupe de dépenses ouvert (#/depenses/<id>) : cadrage des dépenses à
// partager, maquette validée le 1er janvier 2027 (écrans C à E ;
// ordinateur, écran K).
//
// En haut : « ‹ Retour aux dépenses », le nom du groupe et « 4 personnes ·
// Euro (€) », le menu ⋮ du groupe (réglages, supprimer). Pas de bandeau du
// bas dans un groupe ouvert.
//
// Dessous : le résumé (total, ma part), puis les dépenses par jour, de la
// plus récente à la plus ancienne ; « + » (« Nouvelle dépense ») en haut.
// Sur l'ordinateur, deux colonnes : les dépenses à gauche, le résumé et les
// personnes à droite.

import { h, icon, iconButton, asMenuButton, avatar, replace } from '../dom.js';
import { navigate, goParent, backLabelNow } from '../router.js';
import { app, onDataChange, refreshData, isDesktop } from '../app.js';
import { drawWhenIdle, offlineBanner, openMenu } from '../ui.js';
import { t, getLocale, intlTag, formatDate } from '../i18n.js';
import { keycap } from '../shortcuts.js';
import { todayKey } from '../format.js';
import { personOfUser, peopleInOrder } from '../expenses.js';
import { expenseShares, groupTotals, formatAmount } from '../expense-calc.js';
import { myExpenseRights } from '../expense-store.js';
import { liveGroup, groupMenuItems, currencyName, groupPeople, personLabel, personSub } from './expense-parts.js';
import { openExpenseSheet, mayEditExpense } from './expense-sheet.js';

// Groupe introuvable (supprimé, plus partagé, adresse inconnue)
const gone = () => h('div', { class: 'empty' },
  h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
  h('h2', { class: 'empty__title' }, t('depenses.introuvable.titre')),
  h('p', { class: 'empty__text' }, t('depenses.introuvable.texte')),
  h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => navigate('expenses', {}, { replace: true }) }, t('navigation.retour.depenses')));

// « 4 personnes · Euro (€) »
const groupLine = (group) => `${t('depenses.nombrePersonnes', { count: group.people.length })} · ${currencyName(group.currency)}`;

// Jour d'une dépense, en titre de section : « Samedi 12 décembre » (et
// l'année si ce n'est pas l'année en cours)
function dayTitle(key) {
  const [y, m, d] = key.split('-').map(Number);
  const text = formatDate(new Date(Date.UTC(y, m - 1, d)), {
    weekday: 'long', day: 'numeric', month: 'long', ...(key.slice(0, 4) === todayKey().slice(0, 4) ? {} : { year: 'numeric' }), timeZone: 'UTC',
  });
  return text.charAt(0).toLocaleUpperCase(intlTag(getLocale())) + text.slice(1);
}

// Résumé : total du groupe et ma part (le solde vient avec les soldes)
function summary(group, money) {
  const me = personOfUser(group, app.user?.id);
  const { total, mine } = groupTotals(group, me?.id ?? null);
  const cell = (label, value) => h('div', { class: 'exp-summary__cell' },
    h('span', { class: 'exp-summary__label' }, label), h('span', { class: 'exp-summary__value' }, value));
  return h('div', { class: 'exp-summary' },
    cell(t('depenses.resume.total'), money(total)),
    me ? cell(t('depenses.resume.maPart'), money(mine)) : null);
}

// Une dépense : titre, « Payé par Hugo », le montant et ma part ; un bouton
// si je peux la modifier
function expenseRow(group, expense, money) {
  const names = new Map(group.people.map((p) => [p.id, personLabel(p)]));
  const payers = peopleInOrder(group).filter((p) => expense.paid.some((x) => x.personId === p.id)).map((p) => names.get(p.id));
  const me = personOfUser(group, app.user?.id);
  const mine = me ? expenseShares(expense, group.people).get(me.id) ?? 0 : null;
  const parts = [
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('euro')),
    h('span', { class: 'row__body' },
      h('span', { class: 'row__title' }, expense.title),
      h('span', { class: 'row__sub' }, t('depenses.ligne.payePar', { names: new Intl.ListFormat(intlTag(getLocale()), { type: 'conjunction' }).format(payers) }))),
    h('span', { class: 'exp-row__end' },
      h('span', { class: 'exp-row__amount' }, money(expense.total)),
      mine === null ? null : h('span', { class: 'exp-row__mine' }, mine ? t('depenses.ligne.maPart', { amount: money(mine) }) : t('depenses.ligne.sansMoi'))),
  ];
  return mayEditExpense(group, expense)
    ? h('button', { class: 'row exp-row', type: 'button', onClick: () => openExpenseSheet(group.id, expense.id) }, parts)
    : h('div', { class: 'row exp-row' }, parts);
}

// Les dépenses, de la plus récente à la plus ancienne, par jour
function expenseList(group, money) {
  const days = [];
  for (const expense of group.expenses ?? []) {
    const last = days[days.length - 1];
    if (last?.date === expense.date) last.list.push(expense);
    else days.push({ date: expense.date, list: [expense] });
  }
  return days.map((day) => [
    h('h2', { class: 'section-title' }, dayTitle(day.date)),
    h('div', { class: 'group' }, day.list.map((expense) => expenseRow(group, expense, money)))]);
}

// Les personnes du groupe (ordinateur, colonne de droite ; les soldes
// viennent avec la partie 4)
const peopleSection = (group) => [
  h('h2', { class: 'section-title' }, t('depenses.personnes')),
  h('div', { class: 'group' }, groupPeople(group).map((person, i) => h('div', { class: 'row exp-person' },
    avatar(person.name, { second: i % 2 === 1 }),
    h('span', { class: 'row__body' },
      h('span', { class: 'row__title' }, personLabel(person)),
      h('span', { class: 'row__sub' }, personSub(group, person))))))];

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
  // « Nouvelle dépense » : « + » en haut du téléphone ; bouton (touche N)
  // en haut de l'ordinateur ; seulement si mon rôle permet d'ajouter
  const add = () => openExpenseSheet(groupId);
  const addButton = pc
    ? h('button', { class: 'btn btn--primary', type: 'button', 'data-shortcut': 'n', 'aria-keyshortcuts': 'N', onClick: add }, icon('plus', 'icon--sm'), t('depenses.depense.nouvelle'), keycap('N'))
    : iconButton('plus', t('depenses.depense.nouvelle'), add);
  if (!pc) addButton.classList.add('icon-btn--accent');

  const draw = () => {
    if (!app.data.loaded) {
      replace(content, h('p', { class: 'empty muted', role: 'status' }, t('depenses.chargement')));
      return;
    }
    const group = liveGroup(groupId);
    menuButton.hidden = !group;
    const canAdd = Boolean(group && myExpenseRights(group).addEntries);
    addButton.hidden = !canAdd;
    if (!group) {
      title.textContent = t('depenses.titre');
      sub.textContent = '';
      replace(content, gone());
      return;
    }
    title.textContent = group.name;
    sub.textContent = groupLine(group);
    document.title = `${group.name} · Listo`;
    const locale = intlTag(getLocale());
    const money = (units) => formatAmount(units, group.currency, locale);
    const list = (group.expenses ?? []).length
      ? expenseList(group, money)
      : h('div', { class: 'empty' },
        h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
        h('h2', { class: 'empty__title' }, t('depenses.aucuneDepense')),
        canAdd ? h('button', { class: 'btn btn--primary', type: 'button', onClick: add }, icon('plus', 'icon--sm'), t('depenses.depense.nouvelle')) : null);
    if (pc) {
      replace(content, h('div', { class: 'exp-pc' },
        h('div', {}, list),
        h('div', {}, h('h2', { class: 'section-title' }, t('depenses.resume')), summary(group, money), peopleSection(group))));
    } else {
      replace(content, summary(group, money), list);
    }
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
        h('div', { class: 'pc-head__tools' }, menuButton, addButton)),
      offlineBanner(),
      content);
  }
  return h('div', { class: 'screen' },
    h('header', { class: 'topbar' },
      iconButton('chev-l', t(backLabelNow()), goParent),
      h('div', { class: 'topbar__main' }, title, sub),
      menuButton, addButton),
    content);
}
