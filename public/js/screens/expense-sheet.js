// Fenêtre « Nouvelle dépense » / « Modifier la dépense » : cadrage des
// dépenses à partager, maquette validée le 1er janvier 2027 (écrans E et F ;
// ordinateur, écran L). Feuille sur le téléphone, fenêtre au centre sur
// l'ordinateur.
//
// - Titre, montant (dans la devise du groupe), date (aujourd'hui au départ).
// - « Payé par » : une personne (moi au départ), ou « Plusieurs personnes »,
//   avec un montant par personne et « Reste à répartir ».
// - « Pour qui » : Parts égales (une case par personne, toutes cochées au
//   départ), Montants (un montant par personne, « Reste à répartir »), Parts
//   (un compteur de 0 à 99 par personne, 1 au départ ; 0 : pas concerné).
// - Dessous, la part de chacun, calculée en direct par expense-calc.js (le
//   même calcul que le serveur).
// - « Ajouter la dépense » / « Enregistrer » est refusé, avec la raison,
//   tant que la dépense n'est pas complète. Aucun curseur automatique.
// - Fenêtre compacte (maquette C « Mélange », 2 janvier 2027) : champs deux
//   par ligne (Titre et Montant, Date et Payé par), sans libellé au-dessus
//   (le libellé reste le nom lu du champ ; « Titre » et « Montant » écrits
//   dans le champ vide, « Payé par » devant le nom), date sans le jour de la
//   semaine. Sur le téléphone, la disquette en haut, à côté de la croix,
//   remplace le bouton du bas.

import { h, icon, iconButton, field, errorNote, replace, openPickerOnClick } from '../dom.js';
import { app } from '../app.js';
import { openSheet, toast, confirmDialog, onPc } from '../ui.js';
import { errorMessage } from '../api.js';
import { t, getLocale, intlTag } from '../i18n.js';
import { todayKey, compactDateLabel } from '../format.js';
import { peopleInOrder, personOfUser, mayEditEntry } from '../expenses.js';
import {
  EXPENSE_TITLE_MAX, PARTS_MAX, expenseShares, expenseProblem, readExpense, parseAmount, amountInputValue, formatAmount, currencySymbol,
} from '../expense-calc.js';
import * as expenseActions from '../expense-actions.js';
import { liveGroup, personLabel, historyLine } from './expense-parts.js';

const MULTI = 'multi'; // « Payé par : Plusieurs personnes »

// Une dépense que je peux modifier ou supprimer
export const mayEditExpense = (group, expense) => mayEditEntry(group.access, expense.createdBy, app.user?.id);

export function openExpenseSheet(groupId, expenseId = null) {
  const group = liveGroup(groupId);
  if (!group) return null;
  const expense = expenseId ? (group.expenses ?? []).find((e) => e.id === expenseId) : null;
  if (expenseId && (!expense || !mayEditExpense(group, expense))) return null;
  const locale = intlTag(getLocale());
  const currency = group.currency;
  const people = peopleInOrder(group);
  const me = personOfUser(group, app.user?.id);
  const money = (units) => formatAmount(units, currency, locale);
  const inputValue = (units) => amountInputValue(units, currency, locale);

  // --- État de la fenêtre ---
  let date = expense?.date ?? todayKey();
  let payer = expense ? (expense.paid.length > 1 ? MULTI : expense.paid[0]?.personId) : (me?.id ?? people[0]?.id);
  let split = expense?.split ?? 'equal';
  const paidText = new Map(expense && expense.paid.length > 1 ? expense.paid.map((p) => [p.personId, inputValue(p.amount)]) : []);
  const included = new Set(expense?.split === 'equal' ? expense.shares.map((s) => s.personId) : people.map((p) => p.id));
  const amountText = new Map(expense?.split === 'amounts' ? expense.shares.map((s) => [s.personId, inputValue(s.value)]) : []);
  const parts = new Map(people.map((p) => [p.id, expense?.split === 'parts' ? (expense.shares.find((s) => s.personId === p.id)?.value ?? 0) : 1]));

  // --- Champs ---
  const titleInput = h('input', { class: 'input', type: 'text', maxlength: String(EXPENSE_TITLE_MAX), autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'next', placeholder: t('depenses.depense.titre'), value: expense?.title ?? '' });
  const title = field(t('depenses.depense.titre'), titleInput);
  const amountInput = h('input', { class: 'input', type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', placeholder: t('depenses.depense.montant'), value: expense ? inputValue(expense.total) : '' });
  const amount = field(t('depenses.depense.montant'), h('div', { class: 'exp-amount-input' }, amountInput, h('span', { class: 'exp-amount-input__unit', 'aria-hidden': 'true' }, currencySymbol(currency, locale))));

  // Date : le vrai sélecteur du téléphone, invisible, sur un bouton qui
  // affiche la date, sans le jour de la semaine (« 12 déc. »)
  const dateText = h('span');
  const dateInput = h('input', { class: 'due-picker__input', type: 'date', min: '2000-01-01', max: '2100-12-31', value: date });
  openPickerOnClick(dateInput);
  const drawDate = () => {
    const label = compactDateLabel(date);
    dateText.textContent = label;
    dateInput.setAttribute('aria-label', t('depenses.depense.dateChoisir', { label }));
  };
  dateInput.addEventListener('change', () => {
    if (dateInput.value) date = dateInput.value;
    drawDate();
  });
  drawDate();
  const dateField = field(t('depenses.depense.date'), h('div', { class: 'exp-pick due-picker' }, dateText, icon('calendar', 'icon--sm'), dateInput));

  // Payé par : une personne, ou « Plusieurs personnes » ; « Payé par » écrit
  // dans le champ, devant le nom (pour les yeux : le libellé du champ le dit
  // déjà aux lecteurs d'écran)
  const payerSelect = h('select', { class: 'exp-payer__select' },
    people.map((p) => h('option', { value: p.id, selected: p.id === payer }, personLabel(p))),
    h('option', { value: MULTI, selected: payer === MULTI }, t('depenses.depense.plusieurs')));
  const paidBox = h('div', { class: 'group' });
  const payerField = field(t('depenses.depense.payePar'), h('div', { class: 'input exp-payer' },
    h('span', { class: 'exp-payer__pre', 'aria-hidden': 'true' }, t('depenses.depense.payePar')), payerSelect));
  payerSelect.addEventListener('change', () => {
    payer = payerSelect.value;
    if (payer === MULTI && !paidText.size) {
      // Au départ, tout le montant sur la personne choisie avant
      const total = parseAmount(amountInput.value, currency);
      const first = me?.id ?? people[0]?.id;
      if (total && first) paidText.set(first, inputValue(total));
    }
    draw();
  });

  // Pour qui : Parts égales · Montants · Parts
  const SPLIT_LABELS = { equal: t('depenses.depense.repartition.equal'), amounts: t('depenses.depense.repartition.amounts'), parts: t('depenses.depense.repartition.parts') };
  const splitOptions = Object.keys(SPLIT_LABELS).map((value) => {
    const option = h('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String(value === split), onClick: () => {
      if (split === value) return;
      if (value === 'amounts' && !amountText.size) {
        // Au départ, les parts égales du moment
        const total = parseAmount(amountInput.value, currency);
        if (total) for (const [id, share] of expenseShares(draft(), people)) amountText.set(id, inputValue(share));
      }
      split = value;
      draw();
    } }, SPLIT_LABELS[value]);
    option.dataset.value = value;
    return option;
  });
  const splitField = field(t('depenses.depense.pourQui'), h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': t('depenses.depense.pourQui') }, splitOptions));
  const sharesBox = h('div', { class: 'group' });
  const error = errorNote();

  // --- La dépense telle qu'elle est saisie (champs de l'opération) ---
  function draft() {
    const total = parseAmount(amountInput.value, currency) ?? 0;
    const paid = payer === MULTI
      ? people.map((p) => ({ personId: p.id, amount: parseAmount(paidText.get(p.id) ?? '', currency) ?? 0 })).filter((p) => p.amount > 0)
      : [{ personId: payer, amount: total }];
    let shares;
    if (split === 'equal') shares = people.filter((p) => included.has(p.id)).map((p) => ({ personId: p.id, value: 1 }));
    else if (split === 'amounts') shares = people.map((p) => ({ personId: p.id, value: parseAmount(amountText.get(p.id) ?? '', currency) ?? 0 })).filter((s) => s.value > 0);
    else shares = people.map((p) => ({ personId: p.id, value: parts.get(p.id) ?? 0 })).filter((s) => s.value > 0);
    return { title: titleInput.value, date, total, split, paid, shares };
  }

  // Ligne « Reste à répartir » (montant total moins la somme saisie)
  const restRow = (rest) => h('div', { class: 'exp-rest', role: 'status' },
    h('span', {}, t('depenses.depense.reste')), h('span', {}, rest < 0 ? `−${money(-rest)}` : money(rest)));

  // Champ de montant d'une personne (« Payé par » plusieurs, « Montants »)
  const personAmount = (map, person, label) => {
    const input = h('input', { class: 'input', type: 'text', inputmode: 'decimal', autocomplete: 'off', value: map.get(person.id) ?? '', 'aria-label': label, placeholder: inputValue(0) });
    input.addEventListener('input', () => {
      map.set(person.id, input.value);
      drawTotals();
    });
    return h('span', { class: 'exp-split__paid' }, input);
  };

  // Parts de chacun et « Reste à répartir », redessinés à chaque frappe sans
  // toucher aux champs (le curseur reste où il est)
  const shareCells = new Map();
  let paidRest = null;
  let amountsRest = null;
  function drawTotals() {
    const current = draft();
    const shares = expenseShares(current, people);
    for (const [id, cell] of shareCells) cell.textContent = shares.has(id) ? money(shares.get(id)) : '—';
    if (paidRest) replace(paidRest, restRow(current.total - current.paid.reduce((s, p) => s + p.amount, 0)));
    if (amountsRest) replace(amountsRest, restRow(current.total - current.shares.reduce((s, x) => s + x.value, 0)));
    if (split !== 'amounts') {
      for (const p of people) {
        const row = sharesBox.querySelector(`[data-person="${p.id}"]`);
        row?.classList.toggle('is-off', !shares.has(p.id));
      }
    }
  }

  function draw() {
    // Payé par plusieurs : un montant par personne
    if (payer === MULTI) {
      paidRest = h('div');
      replace(paidBox, people.map((p) => h('div', { class: 'exp-split' },
        h('span', { class: 'exp-split__name' }, personLabel(p)),
        personAmount(paidText, p, t('depenses.depense.payeParPersonne', { name: p.name })))), paidRest);
      paidBox.hidden = false;
    } else {
      paidRest = null;
      replace(paidBox);
      paidBox.hidden = true;
    }
    for (const option of splitOptions) option.setAttribute('aria-checked', String(option.dataset.value === split));
    shareCells.clear();
    amountsRest = null;
    const rows = people.map((p) => {
      const name = personLabel(p);
      const share = h('span', { class: 'exp-split__share' });
      shareCells.set(p.id, share);
      if (split === 'equal') {
        const on = included.has(p.id);
        const box = h('button', { class: 'check', type: 'button', 'aria-pressed': String(on), 'aria-label': name, onClick: () => {
          if (included.has(p.id)) included.delete(p.id);
          else included.add(p.id);
          draw();
        } }, h('span', { class: 'check__box' }, on ? icon('check') : null));
        return h('div', { class: 'exp-split', 'data-person': p.id }, box, h('span', { class: 'exp-split__name' }, name), share);
      }
      if (split === 'amounts') {
        return h('div', { class: 'exp-split', 'data-person': p.id },
          h('span', { class: 'exp-split__name' }, name),
          personAmount(amountText, p, t('depenses.depense.montantDe', { name: p.name })));
      }
      // Parts : compteur de 0 à 99
      const count = parts.get(p.id) ?? 0;
      const setParts = (value) => {
        parts.set(p.id, Math.max(0, Math.min(PARTS_MAX, value)));
        draw();
      };
      const input = h('input', { class: 'stepper__input', type: 'text', inputmode: 'numeric', value: String(count), 'aria-label': t('depenses.depense.partsDe', { name: p.name }) });
      input.addEventListener('change', () => setParts(Number.parseInt(input.value, 10) || 0));
      const minus = iconButton('minus', t('depenses.depense.partMoins', { name: p.name }), () => setParts(count - 1));
      minus.className = 'stepper__btn';
      if (count <= 0) minus.setAttribute('aria-disabled', 'true');
      const plus = iconButton('plus', t('depenses.depense.partPlus', { name: p.name }), () => setParts(count + 1));
      plus.className = 'stepper__btn';
      if (count >= PARTS_MAX) plus.setAttribute('aria-disabled', 'true');
      return h('div', { class: `exp-split${count ? '' : ' is-off'}`, 'data-person': p.id },
        h('span', { class: 'exp-split__name' }, name, h('small', { class: 'visually-hidden' }, count ? t('depenses.depense.nombreParts', { count }) : t('depenses.depense.pasConcerne'))),
        h('span', { class: 'stepper', role: 'group' }, minus, input, plus),
        share);
    });
    if (split === 'amounts') amountsRest = h('div');
    replace(sharesBox, rows, amountsRest);
    drawTotals();
  }
  amountInput.addEventListener('input', drawTotals);
  draw();

  // --- Enregistrer ---
  let busy = false;
  const save = async (event) => {
    event?.preventDefault();
    if (busy) return;
    const current = liveGroup(groupId);
    if (!current) return;
    title.setError(null);
    amount.setError(null);
    error.show('');
    const fields = draft();
    const problem = expenseProblem(readExpense(fields), current.people);
    if (problem === 'ops.titreDepenseInvalide') return title.setError(t(problem));
    if (problem === 'ops.montantInvalide') return amount.setError(t(problem));
    if (problem) return error.show(t(problem));
    busy = true;
    try {
      if (expense) await expenseActions.updateExpense(groupId, expense.id, fields);
      else await expenseActions.createExpense(groupId, fields);
      sheet.close();
    } catch (err) {
      error.show(errorMessage(err));
    } finally {
      busy = false;
    }
    return undefined;
  };

  const remove = expense ? h('button', { class: 'btn btn--danger-outline btn--block', type: 'button', onClick: async () => {
    sheet.close();
    const ok = await confirmDialog({ title: t('depenses.depense.supprimerQuestion', { title: expense.title }), confirmLabel: t('depenses.depense.supprimer'), danger: true });
    if (!ok) return;
    expenseActions.deleteExpense(groupId, expense.id);
    toast(t('depenses.depense.supprimee'));
  } }, icon('trash', 'icon--sm'), t('depenses.depense.supprimer')) : null;

  // Enregistrer : disquette en haut sur le téléphone (comme la fiche d'un
  // article), bouton en bas sur l'ordinateur
  const formId = `exp-${Math.random().toString(36).slice(2, 8)}`;
  const saveLabel = expense ? t('depenses.enregistrer') : t('depenses.depense.ajouter');
  const pc = onPc();
  const form = h('form', { class: 'exp-sheet exp-sheet--compact', id: formId, novalidate: true, onSubmit: save },
    error.note,
    h('div', { class: 'exp-pair' }, title.field, amount.field),
    h('div', { class: 'exp-pair exp-pair--date' }, dateField.field, payerField.field),
    paidBox,
    splitField.field,
    sharesBox,
    pc ? h('button', { class: 'btn btn--primary btn--block', type: 'submit' }, saveLabel) : null,
    remove,
    historyLine(expense, 'expense'));
  const sheet = openSheet({
    title: expense ? t('depenses.depense.modifierTitre') : t('depenses.depense.nouvelle'),
    content: form,
    tools: pc ? null : h('button', { class: 'icon-btn icon-btn--primary', type: 'submit', form: formId, 'aria-label': saveLabel }, icon('disquette')),
    scroll: true,
    pc: 'modal',
  });
  return sheet;
}
