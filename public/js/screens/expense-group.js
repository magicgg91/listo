// Un groupe de dépenses ouvert (#/depenses/<id>) : cadrage des dépenses à
// partager, maquette validée le 1er janvier 2027 (écrans C à E ;
// ordinateur, écran K).
//
// En haut : « ‹ Retour aux dépenses », le nom du groupe et « 4 personnes ·
// Euro (€) », le menu ⋮ du groupe (réglages, supprimer). Pas de bandeau du
// bas dans un groupe ouvert.
//
// Dessous : le résumé (total, ma part, mon solde), puis deux onglets :
// « Dépenses » (les dépenses et les remboursements par jour, du plus récent
// au plus ancien) et « Soldes » (le solde de chacun, puis « Pour tout
// régler » : les virements proposés, chacun avec « Remboursé »). « + »
// (« Nouvelle dépense ») en haut. Sur l'ordinateur, deux colonnes sans
// onglets : les dépenses à gauche ; le résumé, les soldes et les virements
// à droite.

import { h, icon, iconButton, asMenuButton, avatar, replace } from '../dom.js';
import { navigate, goParent, backLabelNow } from '../router.js';
import { app, onDataChange, refreshData, isDesktop } from '../app.js';
import { drawWhenIdle, offlineBanner, openMenu } from '../ui.js';
import { t, getLocale, intlTag, formatDate } from '../i18n.js';
import { keycap } from '../shortcuts.js';
import { todayKey } from '../format.js';
import { personOfUser, peopleInOrder } from '../expenses.js';
import { expenseShares, groupTotals, formatAmount, balances, transfers } from '../expense-calc.js';
import { myExpenseRights } from '../expense-store.js';
import { liveGroup, groupMenuItems, currencyName, groupPeople, personLabel, balanceBadge } from './expense-parts.js';
import { openExpenseSheet, mayEditExpense } from './expense-sheet.js';
import { openRepaymentSheet, mayEditRepayment } from './expense-repayment.js';
import { markExpenseGroupSeen } from '../expense-actions.js';
import { inboxRowsFor } from '../store.js';
import { markInboxRead } from '../actions.js';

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

// Résumé : total du groupe, ma part et mon solde
function summary(group, money) {
  const me = personOfUser(group, app.user?.id);
  const { total, mine } = groupTotals(group, me?.id ?? null);
  const cell = (label, value) => h('div', { class: 'exp-summary__cell' },
    h('span', { class: 'exp-summary__label' }, label), h('span', { class: 'exp-summary__value' }, value));
  return h('div', { class: 'exp-summary' },
    cell(t('depenses.resume.total'), money(total)),
    me ? cell(t('depenses.resume.maPart'), money(mine)) : null,
    me ? h('div', { class: 'exp-summary__cell exp-summary__cell--wide' },
      h('span', { class: 'exp-summary__label' }, t('depenses.resume.monSolde')),
      balanceBadge(group, balances(group).get(me.id) ?? 0)) : null);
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

// Un remboursement : « Chloé a remboursé Léa (vous) », le montant ; un
// bouton si je peux le modifier
function repaymentRow(group, repayment, money) {
  const name = (id) => {
    const person = group.people.find((p) => p.id === id);
    return person ? personLabel(person) : '';
  };
  const parts = [
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('check-double')),
    h('span', { class: 'row__body' },
      h('span', { class: 'row__title' }, t('depenses.ligne.remboursement', { from: name(repayment.from), to: name(repayment.to) })),
      h('span', { class: 'row__sub' }, t('depenses.ligne.remboursementSous'))),
    h('span', { class: 'exp-row__end' }, h('span', { class: 'exp-row__amount' }, money(repayment.amount))),
  ];
  return mayEditRepayment(group, repayment)
    ? h('button', { class: 'row exp-row exp-row--repay', type: 'button', onClick: () => openRepaymentSheet(group.id, { repaymentId: repayment.id }) }, parts)
    : h('div', { class: 'row exp-row exp-row--repay' }, parts);
}

// Les dépenses et les remboursements, du plus récent au plus ancien, par
// jour (les remboursements d'un jour avant ses dépenses)
function expenseList(group, money) {
  const days = new Map();
  const dayOf = (date) => days.get(date) ?? days.set(date, { repayments: [], expenses: [] }).get(date);
  for (const repayment of group.repayments ?? []) dayOf(repayment.date).repayments.push(repayment);
  for (const expense of group.expenses ?? []) dayOf(expense.date).expenses.push(expense);
  return [...days.keys()].sort().reverse().map((date) => [
    h('h2', { class: 'section-title' }, dayTitle(date)),
    h('div', { class: 'group' },
      days.get(date).repayments.map((repayment) => repaymentRow(group, repayment, money)),
      days.get(date).expenses.map((expense) => expenseRow(group, expense, money)))]);
}

// Soldes : le solde de chacun (« +134,13 € on lui doit », « −42,50 €
// doit », « 0,00 € à jour »)
function balanceSection(group, money) {
  const balance = balances(group);
  const me = personOfUser(group, app.user?.id);
  const signed = (units) => (units > 0 ? `+${money(units)}` : units < 0 ? `−${money(-units)}` : money(0));
  return [
    h('h2', { class: 'section-title' }, t('depenses.soldes')),
    h('div', { class: 'group' }, groupPeople(group).map((person, i) => {
      const units = balance.get(person.id) ?? 0;
      const mine = person.id === me?.id;
      let kind = 'zero';
      let word = t('depenses.solde.mot.aJour');
      if (units > 0) {
        kind = 'plus';
        word = t(mine ? 'depenses.solde.mot.onVousDoit' : 'depenses.solde.mot.onLuiDoit');
      } else if (units < 0) {
        kind = 'minus';
        word = t(mine ? 'depenses.solde.mot.vousDevez' : 'depenses.solde.mot.doit');
      }
      return h('div', { class: 'row exp-person' },
        avatar(person.name, { second: i % 2 === 1 }),
        h('span', { class: 'row__body' },
          h('span', { class: 'row__title' }, personLabel(person)),
          person.userId === null ? h('span', { class: 'row__sub' }, t('depenses.personne.sansCompte')) : null),
        h('span', { class: 'exp-person__end' },
          h('span', { class: `exp-balance exp-balance--${kind}` }, signed(units)),
          h('span', { class: 'exp-person__word' }, word)));
    }))];
}

// « Pour tout régler » : les virements proposés, chacun avec « Remboursé »
// (si mon rôle permet d'ajouter), puis « Nouveau remboursement »
function transferSection(group, money, canAdd) {
  const moves = transfers(balances(group), group.people);
  const name = (id) => {
    const person = group.people.find((p) => p.id === id);
    return person ? personLabel(person) : '';
  };
  return [
    moves.length ? h('h2', { class: 'section-title' }, t('depenses.regler')) : null,
    moves.length ? h('div', { class: 'group' }, moves.map((move) => {
      const spoken = { from: name(move.from), to: name(move.to), amount: money(move.amount) };
      return h('div', { class: 'row exp-transfer' },
        h('span', { class: 'row__body', speak: t('depenses.virement.lu', spoken) },
          h('span', { class: 'exp-transfer__who', 'aria-hidden': 'true' }, spoken.from, icon('chev-r', 'icon--sm'), spoken.to),
          h('span', { class: 'exp-transfer__amt', 'aria-hidden': 'true' }, spoken.amount)),
        canAdd ? h('button', { class: 'btn btn--secondary btn--sm', type: 'button', speak: t('depenses.rembourse.lu', spoken), onClick: () => openRepaymentSheet(group.id, { preset: move }) },
          icon('check', 'icon--sm'), t('depenses.rembourse')) : null);
    })) : null,
    canAdd && group.people.length > 1 ? h('button', { class: 'btn btn--secondary btn--block exp-new-repay', type: 'button', onClick: () => openRepaymentSheet(group.id) },
      icon('check-double', 'icon--sm'), t('depenses.nouveauRemboursement')) : null,
  ];
}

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
  // Onglet du téléphone : « Dépenses » ou « Soldes » (gardé tant que
  // l'écran est ouvert)
  let tab = 'expenses';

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
    // Ouvert : ses nouveautés sont vues, ses lignes de la page
    // Notifications lues (sur tous mes appareils)
    markExpenseGroupSeen(groupId);
    const rows = inboxRowsFor(app.data, { groupId });
    if (rows.length) markInboxRead(rows);
    const locale = intlTag(getLocale());
    const money = (units) => formatAmount(units, group.currency, locale);
    const list = (group.expenses ?? []).length || (group.repayments ?? []).length
      ? expenseList(group, money)
      : h('div', { class: 'empty' },
        h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
        h('h2', { class: 'empty__title' }, t('depenses.aucuneDepense')),
        canAdd ? h('button', { class: 'btn btn--primary', type: 'button', onClick: add }, icon('plus', 'icon--sm'), t('depenses.depense.nouvelle')) : null);
    if (pc) {
      replace(content, h('div', { class: 'exp-pc' },
        h('div', {}, list),
        h('div', {}, h('h2', { class: 'section-title' }, t('depenses.resume')), summary(group, money), balanceSection(group, money), transferSection(group, money, canAdd))));
      return;
    }
    const tabs = h('div', { class: 'segmented exp-tabs', role: 'tablist', 'aria-label': t('depenses.onglets') },
      [['expenses', t('depenses.onglet.depenses')], ['balances', t('depenses.onglet.soldes')]].map(([value, label]) => h('button', {
        class: 'segmented__opt',
        type: 'button',
        role: 'tab',
        'aria-selected': String(tab === value),
        'aria-checked': String(tab === value),
        onClick: () => {
          tab = value;
          draw();
        },
      }, label)));
    replace(content, summary(group, money), tabs, tab === 'expenses' ? list : [balanceSection(group, money), transferSection(group, money, canAdd)]);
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
