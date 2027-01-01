// Fenêtre « Remboursement » : cadrage des dépenses à partager, maquette
// validée le 1er janvier 2027 (écran G). Ouverte depuis « Remboursé » d'un
// virement proposé (de qui, à qui et combien déjà remplis : le montant reste
// modifiable, pour un remboursement partiel), depuis « Nouveau
// remboursement », ou en touchant un remboursement pour le modifier ou le
// supprimer. Aucun curseur automatique.

import { h, icon, field, errorNote, openPickerOnClick } from '../dom.js';
import { app } from '../app.js';
import { openSheet, toast, confirmDialog } from '../ui.js';
import { errorMessage } from '../api.js';
import { t, getLocale, intlTag } from '../i18n.js';
import { todayKey, dueDateLabel } from '../format.js';
import { peopleInOrder, personOfUser, mayEditEntry } from '../expenses.js';
import { readRepayment, repaymentProblem, parseAmount, amountInputValue, currencySymbol } from '../expense-calc.js';
import * as expenseActions from '../expense-actions.js';
import { liveGroup, personLabel, historyLine } from './expense-parts.js';

// Un remboursement que je peux modifier ou supprimer
export const mayEditRepayment = (group, repayment) => mayEditEntry(group.access, repayment.createdBy, app.user?.id);

// preset : { from, to, amount } (un virement proposé) ; repaymentId : modifier
export function openRepaymentSheet(groupId, { preset = null, repaymentId = null } = {}) {
  const group = liveGroup(groupId);
  if (!group) return null;
  const repayment = repaymentId ? (group.repayments ?? []).find((r) => r.id === repaymentId) : null;
  if (repaymentId && (!repayment || !mayEditRepayment(group, repayment))) return null;
  const locale = intlTag(getLocale());
  const people = peopleInOrder(group);
  const me = personOfUser(group, app.user?.id);
  const start = repayment ?? preset ?? {};
  const from = start.from ?? me?.id ?? people[0]?.id;
  const to = start.to ?? people.find((p) => p.id !== from)?.id;
  let date = repayment?.date ?? todayKey();

  const select = (value) => h('select', { class: 'input' }, people.map((p) => h('option', { value: p.id, selected: p.id === value }, personLabel(p))));
  const fromSelect = select(from);
  const toSelect = select(to);
  const amountInput = h('input', { class: 'input', type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', value: start.amount ? amountInputValue(start.amount, group.currency, locale) : '' });
  const amount = field(t('depenses.depense.montant'), h('div', { class: 'exp-amount-input' }, amountInput, h('span', { class: 'exp-amount-input__unit', 'aria-hidden': 'true' }, currencySymbol(group.currency, locale))));
  const dateText = h('span');
  const dateInput = h('input', { class: 'due-picker__input', type: 'date', min: '2000-01-01', max: '2100-12-31', value: date });
  openPickerOnClick(dateInput);
  const drawDate = () => {
    const label = dueDateLabel(date);
    dateText.textContent = label;
    dateInput.setAttribute('aria-label', t('depenses.depense.dateChoisir', { label }));
  };
  dateInput.addEventListener('change', () => {
    if (dateInput.value) date = dateInput.value;
    drawDate();
  });
  drawDate();
  const error = errorNote();

  let busy = false;
  const save = async (event) => {
    event?.preventDefault();
    if (busy) return;
    const current = liveGroup(groupId);
    if (!current) return;
    amount.setError(null);
    error.show('');
    const fields = { from: fromSelect.value, to: toSelect.value, amount: parseAmount(amountInput.value, group.currency), date };
    const problem = repaymentProblem(readRepayment(fields), current.people);
    if (problem === 'ops.montantInvalide') {
      amount.setError(t(problem));
      return;
    }
    if (problem) {
      error.show(t(problem));
      return;
    }
    busy = true;
    try {
      if (repayment) await expenseActions.updateRepayment(groupId, repayment.id, fields);
      else await expenseActions.createRepayment(groupId, fields);
      sheet.close();
    } catch (err) {
      error.show(errorMessage(err));
    } finally {
      busy = false;
    }
  };

  const remove = repayment ? h('button', { class: 'btn btn--danger-outline btn--block', type: 'button', onClick: async () => {
    sheet.close();
    const ok = await confirmDialog({ title: t('depenses.remboursement.supprimerQuestion'), confirmLabel: t('depenses.remboursement.supprimer'), danger: true });
    if (!ok) return;
    expenseActions.deleteRepayment(groupId, repayment.id);
    toast(t('depenses.remboursement.supprime'));
  } }, icon('trash', 'icon--sm'), t('depenses.remboursement.supprimer')) : null;

  const form = h('form', { class: 'exp-sheet', novalidate: true, onSubmit: save },
    h('div', { class: 'exp-two' }, field(t('depenses.remboursement.de'), fromSelect).field, field(t('depenses.remboursement.a'), toSelect).field),
    amount.field,
    field(t('depenses.depense.date'), h('div', { class: 'exp-pick due-picker' }, dateText, icon('calendar', 'icon--sm'), dateInput)).field,
    error.note,
    h('button', { class: 'btn btn--primary btn--block', type: 'submit' }, repayment ? t('depenses.enregistrer') : [icon('check', 'icon--sm'), t('depenses.remboursement.noter')]),
    remove,
    historyLine(repayment, 'repayment'));
  const sheet = openSheet({
    title: repayment ? t('depenses.remboursement.modifierTitre') : t('depenses.remboursement.titre'),
    content: form,
    pc: 'modal',
    size: 'sm',
  });
  return sheet;
}
