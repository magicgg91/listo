// Dépenses à partager : morceaux communs aux écrans des dépenses (liste des
// groupes, groupe ouvert, réglages du groupe) : noms lus des rôles et des
// devises, fenêtres « Nouveau groupe », « Nom du groupe », « Devise »,
// « Personne sans compte », suppression d'un groupe.

import { h, icon, iconButton, avatar, field, errorNote, replace } from '../dom.js';
import { navigate } from '../router.js';
import { app } from '../app.js';
import { openSheet, toast, confirmDialog } from '../ui.js';
import { announce } from '../announce.js';
import { errorMessage } from '../api.js';
import { t, getLocale, intlTag, formatDate } from '../i18n.js';
import {
  GROUP_NAME_MAX, PERSON_NAME_MAX, PEOPLE_MAX, DEFAULT_CURRENCY, COMMON_CURRENCIES, cleanGroupName, cleanPersonName, currencyCodes, nameTaken, nameKey, peopleInOrder, personOfUser,
} from '../expenses.js';
import { myExpenseRights } from '../expense-store.js';
import { balances, formatAmount } from '../expense-calc.js';
import * as expenseActions from '../expense-actions.js';
import { mayShareOwn } from '../access.js';
import { openExpenseShare } from './share-panel.js';

// Un groupe visible (hors corbeille), ou rien
export const liveGroup = (groupId) => {
  const group = app.data.expenseGroups?.get(groupId);
  return group && !group.deletedAt ? group : null;
};

// Nom lu d'un rôle (comme les projets)
export function expenseRoleLabel(role) {
  if (role === 'owner') return t('projets.role.proprietaire');
  if (role === 'editor') return t('projets.role.modifier');
  if (role === 'contributor') return t('projets.role.contributeur');
  return t('projets.role.lecture');
}

// Nom d'une devise dans la langue de l'écran (« Euro (€) », « Dollar des
// États-Unis ($US) ») ; le code seul si le navigateur ne le connaît pas
export function currencyName(code) {
  const language = intlTag(getLocale());
  let name;
  let symbol;
  try {
    name = new Intl.DisplayNames([language], { type: 'currency' }).of(code) ?? code;
    symbol = new Intl.NumberFormat(language, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0).find((part) => part.type === 'currency')?.value ?? code;
  } catch {
    return code;
  }
  const capital = name.charAt(0).toLocaleUpperCase(language) + name.slice(1);
  return symbol && symbol !== code ? `${capital} (${symbol})` : `${capital} (${code})`;
}

// Nom affiché d'une personne : « Léa (vous) » pour moi
export const personLabel = (person) => (person.userId !== null && person.userId === app.user?.id ? t('depenses.personne.vous', { name: person.name }) : person.name);

// Ce qu'on lit sous une personne : son rôle (un compte) ou « Sans compte »
export function personSub(group, person) {
  if (person.userId === null) return t('depenses.personne.sansCompte');
  const member = (group.members ?? []).find((m) => m.id === person.userId);
  return member ? expenseRoleLabel(member.role) : t('depenses.personne.plusPartage');
}

// Montant dans la devise du groupe, dans la langue de l'écran
export const groupMoney = (group) => (units) => formatAmount(units, group.currency, intlTag(getLocale()));

// Mon solde dans un groupe (en plus petites unités), ou null si je n'y
// suis pas une personne
export function myBalance(group) {
  const me = personOfUser(group, app.user?.id);
  return me ? balances(group).get(me.id) ?? 0 : null;
}

// Pastille de solde : « On vous doit 24,50 € », « Vous devez 12,00 € »,
// « À jour » (me : pour moi ; sinon « On lui doit », « Doit »)
export function balanceBadge(group, units, { me = true } = {}) {
  const money = groupMoney(group);
  if (units > 0) return h('span', { class: 'exp-balance exp-balance--plus' }, t(me ? 'depenses.solde.onVousDoit' : 'depenses.solde.onLuiDoit', { amount: money(units) }));
  if (units < 0) return h('span', { class: 'exp-balance exp-balance--minus' }, t(me ? 'depenses.solde.vousDevez' : 'depenses.solde.doit', { amount: money(-units) }));
  return h('span', { class: 'exp-balance exp-balance--zero' }, t('depenses.solde.aJour'));
}

// « 4 personnes · 3 dépenses »
export const groupCounts = (group) => `${t('depenses.nombrePersonnes', { count: (group.people ?? []).length })} · ${t('depenses.nombreDepenses', { count: (group.expenses ?? []).length })}`;

// Liste de choix des devises : les courantes, puis toutes les autres par nom
function currencySelect(value) {
  const others = currencyCodes().filter((code) => !COMMON_CURRENCIES.includes(code))
    .map((code) => ({ code, name: currencyName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, intlTag(getLocale()), { sensitivity: 'base' }));
  const option = (code, name) => h('option', { value: code, selected: code === value }, name);
  return h('select', { class: 'input' },
    h('optgroup', { label: t('depenses.devise.courantes') }, COMMON_CURRENCIES.map((code) => option(code, currencyName(code)))),
    h('optgroup', { label: t('depenses.devise.autres') }, others.map(({ code, name }) => option(code, name))));
}

// Formulaire de fenêtre : champs, erreur, « Annuler » et le bouton principal
function sheetForm({ fields, error, submitLabel, onSubmit, close }) {
  return h('form', { class: 'kform', novalidate: true, onSubmit },
    error.note,
    fields,
    h('div', { class: 'dialog__actions' },
      h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => close() }, t('depenses.annuler')),
      h('button', { class: 'btn btn--primary', type: 'submit' }, submitLabel)));
}

// --- Nombre de personnes (carte du 2 janvier 2027) ---
// Prénom de départ d'une personne ajoutée par le nombre : « Personne 3 »…
export const numberedName = (n) => t('depenses.personne.numero', { n });
// Prénom de la personne suivante d'un groupe : « Personne N », N le rang
// qu'elle aura, ou le suivant libre si ce nom est déjà pris
export function nextPersonName(group) {
  let n = (group.people ?? []).length + 1;
  while (nameTaken(group, numberedName(n))) n += 1;
  return numberedName(n);
}
// Personnes que « − » peut retirer : sans compte, dans aucune dépense ni
// aucun remboursement ; la dernière d'abord
export const freePeople = (group) => peopleInOrder(group).filter((p) => p.userId === null && !personUsed(group, p.id));
// « − » et « + » (kit : .stepper) ; le nombre s'écrit aussi au clavier.
// Renvoie { el, set } : set(count) met le compteur à jour sur place (le
// focus reste où il est)
export function countStepper({ count, min, max, label, onChange }) {
  let current = count;
  const input = h('input', { class: 'stepper__input', type: 'text', inputmode: 'numeric', 'aria-label': label });
  input.addEventListener('change', () => {
    const value = Number.parseInt(input.value, 10);
    if (Number.isInteger(value) && value !== current) onChange(Math.max(min, Math.min(max, value)));
    else input.value = String(current);
  });
  const minus = iconButton('minus', t('depenses.personnes.moins'), () => {
    if (current > min) onChange(current - 1);
  });
  const plus = iconButton('plus', t('depenses.personnes.plus'), () => {
    if (current < max) onChange(current + 1);
  });
  minus.className = 'stepper__btn';
  plus.className = 'stepper__btn';
  const set = (value) => {
    current = value;
    input.value = String(value);
    for (const [button, off] of [[minus, value <= min], [plus, value >= max]]) {
      if (off) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
  };
  set(count);
  return { el: h('span', { class: 'stepper', role: 'group', 'aria-label': label }, minus, input, plus), set };
}

// --- Nouveau groupe : nom, devise (l'euro au départ), personnes (vous
// compris, 2 au départ : un prénom par personne, déjà rempli, modifiable) ---
export function openNewGroup() {
  const input = h('input', { class: 'input', type: 'text', maxlength: String(GROUP_NAME_MAX), autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done' });
  const name = field(t('depenses.nouveau.nom'), input);
  const select = currencySelect(DEFAULT_CURRENCY);
  const currency = field(t('depenses.devise'), select);
  const me = app.user?.displayName ?? '';
  // Les autres personnes (leur prénom, tel qu'écrit)
  const others = [numberedName(2)];
  const namesBox = h('div', { class: 'exp-people__names' });
  const setCount = (count) => {
    while (others.length + 1 < count) others.push(numberedName(others.length + 2));
    others.length = Math.max(0, count - 1);
    stepper.set(count);
    drawPeople();
    announce(t('depenses.nombrePersonnes', { count }));
  };
  const stepper = countStepper({ count: others.length + 1, min: 1, max: PEOPLE_MAX, label: t('depenses.personnes'), onChange: setCount });
  const drawPeople = () => {
    replace(namesBox,
      h('div', { class: 'exp-people__name' }, avatar(me), h('span', { class: 'exp-people__me' }, t('depenses.personne.vous', { name: me }))),
      others.map((value, i) => {
        const line = h('input', { class: 'input', type: 'text', maxlength: String(PERSON_NAME_MAX), autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', value, 'aria-label': t('depenses.personne.prenomDe', { n: i + 2 }) });
        let face = avatar(value || '?', { second: i % 2 === 0 });
        line.addEventListener('input', () => {
          others[i] = line.value;
          const next = avatar(line.value || '?', { second: i % 2 === 0 });
          face.replaceWith(next);
          face = next;
        });
        return h('div', { class: 'exp-people__name' }, face, line);
      }));
  };
  drawPeople();
  const people = h('div', { class: 'field exp-people' },
    h('div', { class: 'exp-people__head' }, h('span', { class: 'field__label', 'aria-hidden': 'true' }, t('depenses.personnes')), stepper.el),
    namesBox);
  const error = errorNote();
  let busy = false;
  const create = async (event) => {
    event?.preventDefault();
    if (busy) return;
    const value = cleanGroupName(input.value);
    if (!value) {
      name.setError(t('depenses.nomInvalide'));
      return;
    }
    // Prénoms : chacun valable, aucun en double (vous compris)
    const names = others.map((other) => cleanPersonName(other));
    if (names.some((other) => !other)) {
      error.show(t('depenses.personne.nomInvalide'));
      return;
    }
    const keys = [me, ...names].map(nameKey);
    if (new Set(keys).size !== keys.length) {
      error.show(t('depenses.personne.nomPris'));
      return;
    }
    busy = true;
    try {
      const groupId = await expenseActions.createExpenseGroup({ name: value, currency: select.value, people: names });
      sheet.close();
      navigate('expenseGroup', { id: groupId });
    } catch (err) {
      error.show(errorMessage(err));
    } finally {
      busy = false;
    }
  };
  const sheet = openSheet({
    title: t('depenses.nouveau.titre'),
    content: sheetForm({ fields: [name.field, currency.field, people], error, submitLabel: t('depenses.nouveau.creer'), onSubmit: create, close: () => sheet.close() }),
    pc: 'modal',
    size: 'sm',
  });
  return sheet;
}

// --- Renommer le groupe (propriétaire) ---
export function openGroupName(groupId) {
  const group = liveGroup(groupId);
  if (!group || !myExpenseRights(group).rename) return null;
  const input = h('input', { class: 'input', type: 'text', maxlength: String(GROUP_NAME_MAX), autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', value: group.name });
  const name = field(t('depenses.nom'), input);
  const error = errorNote();
  const save = (event) => {
    event?.preventDefault();
    const value = cleanGroupName(input.value);
    if (!value) {
      name.setError(t('depenses.nomInvalide'));
      return;
    }
    if (value !== group.name) expenseActions.updateExpenseGroup(groupId, { name: value });
    sheet.close();
  };
  const sheet = openSheet({
    title: t('depenses.nom'),
    content: sheetForm({ fields: name.field, error, submitLabel: t('depenses.enregistrer'), onSubmit: save, close: () => sheet.close() }),
    pc: 'modal',
    size: 'sm',
  });
  return sheet;
}

// --- Devise (propriétaire), tant que le groupe n'a ni dépense ni
// remboursement ---
export const currencyLocked = (group) => (group.expenses ?? []).length > 0 || (group.repayments ?? []).length > 0;
export function openGroupCurrency(groupId) {
  const group = liveGroup(groupId);
  if (!group || !myExpenseRights(group).rename) return null;
  if (currencyLocked(group)) {
    toast(t('depenses.devise.bloquee'));
    return null;
  }
  const select = currencySelect(group.currency);
  const currency = field(t('depenses.devise'), select);
  const error = errorNote();
  const save = (event) => {
    event?.preventDefault();
    if (select.value !== group.currency) expenseActions.updateExpenseGroup(groupId, { currency: select.value });
    sheet.close();
  };
  const sheet = openSheet({
    title: t('depenses.devise'),
    content: sheetForm({ fields: currency.field, error, submitLabel: t('depenses.enregistrer'), onSubmit: save, close: () => sheet.close() }),
    pc: 'modal',
    size: 'sm',
  });
  return sheet;
}

// --- Personne sans compte : ajouter (personId absent), renommer ou
// retirer (propriétaire, « Peut modifier ») ---
export function openPersonSheet(groupId, personId = null) {
  const group = liveGroup(groupId);
  if (!group || !myExpenseRights(group).people) return null;
  const person = personId ? group.people.find((p) => p.id === personId && p.userId === null) : null;
  if (personId && !person) return null;
  const input = h('input', { class: 'input', type: 'text', maxlength: String(PERSON_NAME_MAX), autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', value: person?.name ?? '' });
  const name = field(t('depenses.personne.nom'), input);
  const error = errorNote();
  // « C'est… » (carte « nombre de personnes ») : une personne sans compte
  // peut devenir un compte avec qui le groupe est partagé et qui n'a encore
  // servi nulle part ; seulement s'il y en a un
  const accounts = person ? linkableAccounts(group) : [];
  let linkTo = null;
  const chooseId = `cest-${person?.id ?? 'new'}`;
  const rows = [{ id: null, name: t('depenses.personne.sansCompteChoix') }, ...accounts.map((a) => ({ id: a.userId, name: a.name }))].map((choice, i) => {
    const row = h('button', { class: 'row radio-row', type: 'button', role: 'radio', 'aria-checked': 'false' },
      h('span', { class: 'radio' }), choice.id === null ? null : avatar(choice.name, { second: i % 2 === 0 }), choice.name);
    row.dataset.id = String(choice.id);
    row.addEventListener('click', () => {
      linkTo = choice.id;
      paint();
    });
    return row;
  });
  const typed = { value: person?.name ?? '' };
  const paint = () => {
    for (const row of rows) {
      const on = row.dataset.id === String(linkTo);
      row.classList.toggle('is-on', on);
      row.setAttribute('aria-checked', String(on));
      row.querySelector('.radio').classList.toggle('is-on', on);
      row.querySelector('.icon-end')?.remove();
      if (on) row.append(icon('check', 'icon-end'));
    }
    // Un compte choisi : le prénom est le sien
    const account = accounts.find((a) => a.userId === linkTo);
    if (account && !input.disabled) typed.value = input.value;
    input.value = account ? account.name : typed.value;
    input.disabled = Boolean(account);
  };
  const choose = accounts.length ? h('div', { class: 'field' },
    h('span', { class: 'field__label', id: chooseId }, t('depenses.personne.cest')),
    h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': chooseId }, rows)) : null;
  if (choose) paint();
  const save = async (event) => {
    event?.preventDefault();
    const current = liveGroup(groupId);
    if (!current) return;
    if (linkTo !== null) {
      await expenseActions.linkExpensePerson(groupId, person.id, linkTo);
      sheet.close();
      return;
    }
    const value = cleanPersonName(input.value);
    if (!value) {
      name.setError(t('depenses.personne.nomInvalide'));
      return;
    }
    if (nameTaken(current, value, person?.id ?? null)) {
      name.setError(t('depenses.personne.nomPris'));
      return;
    }
    if (!person) await expenseActions.addExpensePerson(groupId, value);
    else if (value !== person.name) await expenseActions.renameExpensePerson(groupId, person.id, value);
    sheet.close();
  };
  const remove = person ? h('button', { class: 'btn btn--danger-outline btn--block', type: 'button', onClick: () => {
    sheet.close();
    askRemovePerson(groupId, person.id);
  } }, icon('trash', 'icon--sm'), t('depenses.personne.retirer')) : null;
  const sheet = openSheet({
    title: person ? person.name : t('depenses.personne.ajouter'),
    content: [sheetForm({ fields: [name.field, choose], error, submitLabel: person ? t('depenses.enregistrer') : t('depenses.personne.ajouterBouton'), onSubmit: save, close: () => sheet.close() }), remove],
    pc: 'modal',
    size: 'sm',
  });
  return sheet;
}

// Comptes que « C'est… » propose : ceux avec qui le groupe est partagé
// (jamais le propriétaire) et dont la personne n'a encore servi nulle part
export function linkableAccounts(group) {
  const owner = (group.members ?? []).find((m) => m.role === 'owner')?.id ?? null;
  return peopleInOrder(group).filter((p) => p.userId !== null && p.userId !== owner && !personUsed(group, p.id));
}

// Une personne figure-t-elle dans une dépense ou un remboursement ?
export function personUsed(group, personId) {
  return (group.expenses ?? []).some((e) => (e.paid ?? []).some((p) => p.personId === personId) || (e.shares ?? []).some((s) => s.personId === personId))
    || (group.repayments ?? []).some((r) => r.from === personId || r.to === personId);
}

async function askRemovePerson(groupId, personId) {
  const group = liveGroup(groupId);
  const person = group?.people.find((p) => p.id === personId);
  if (!person) return;
  if (personUsed(group, person.id)) {
    toast(t('depenses.personne.utilisee', { name: person.name }));
    return;
  }
  const ok = await confirmDialog({
    title: t('depenses.personne.retirer.question', { name: person.name }),
    text: t('depenses.personne.retirer.texte'),
    confirmLabel: t('depenses.personne.retirer.confirmer'),
  });
  if (!ok) return;
  expenseActions.removeExpensePerson(groupId, person.id);
  toast(t('depenses.personne.retiree', { name: person.name }), { low: true });
}

// --- Supprimer le groupe (propriétaire) : corbeille, 30 jours ---
export async function askDeleteGroup(group, onDeleted = () => {}) {
  const expenses = (group.expenses ?? []).length;
  const others = (group.members ?? []).filter((m) => m.id !== app.user?.id).length;
  const ok = await confirmDialog({
    title: t('depenses.supprimer.question', { name: group.name }),
    text: [
      expenses ? t('depenses.supprimer.texte', { count: expenses }) : null,
      others ? t('depenses.supprimer.partage', { count: others }) : null,
      t('depenses.supprimer.corbeille'),
    ].filter(Boolean),
    confirmLabel: t('depenses.supprimer.confirmer'),
    focusCancel: true,
  });
  if (!ok) return;
  await expenseActions.deleteExpenseGroup(group.id);
  onDeleted();
  toast(t('depenses.supprime'), { action: t('depenses.annuler'), onAction: () => expenseActions.restoreExpenseGroup(group.id) });
}

// Menu ⋮ d'un groupe : ouvrir (depuis la liste), réglages, supprimer
// Partager le groupe : le propriétaire, jamais un invité (l'Admin partage avec lui)
export const mayShareGroup = (group) => myExpenseRights(group).share && mayShareOwn(app.user?.role);

// Quitter un groupe qu'on m'a partagé (en ligne) : question, puis départ ;
// un solde non nul est refusé par le serveur, avec la raison
export async function askLeaveGroup(group, onGone = () => {}) {
  const ok = await confirmDialog({ title: t('depenses.quitter.question', { name: group.name }), text: t('depenses.quitter.texte'), confirmLabel: t('depenses.quitter'), danger: true });
  if (!ok) return;
  try {
    await expenseActions.leaveExpenseGroup(group.id);
    onGone();
    toast(t('depenses.quitter.fait'));
  } catch (err) {
    toast(errorMessage(err));
  }
}

// Groupe partagé (au moins une autre personne avec un compte) : les deux
// sourdines à moi, « Masquer les nouveautés » et « Couper les
// notifications », comme un projet
const sharedGroup = (group) => (group.people ?? []).some((person) => person.userId !== null && person.userId !== app.user?.id);

// Historique d'une dépense ou d'un remboursement (partie 10) : qui l'a
// ajouté, qui l'a modifié en dernier, et quand ; kind : 'expense' ou
// 'repayment' (accords du français). null pour une entrée pas encore
// enregistrée.
export function historyLine(entry, kind) {
  if (!entry?.createdAt) return null;
  const when = (iso) => formatDate(iso, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const who = (name) => name || t('alertes.quelquun');
  const expense = kind === 'expense';
  const lines = [t(expense ? 'depenses.historique.ajoutee' : 'depenses.historique.note', { name: who(entry.createdByName), date: when(entry.createdAt) })];
  if (entry.updatedAt && entry.updatedAt !== entry.createdAt) {
    lines.push(t(expense ? 'depenses.historique.modifiee' : 'depenses.historique.modifie', { name: who(entry.updatedByName), date: when(entry.updatedAt) }));
  }
  return h('p', { class: 'exp-history muted' }, ...lines.flatMap((line, i) => (i ? [h('br'), line] : [line])));
}

export function groupMenuItems(group, { inside = false, onGone = () => {} } = {}) {
  const rights = myExpenseRights(group);
  const mine = app.data.expenseMine?.[group.id] ?? {};
  const shared = sharedGroup(group);
  return [
    inside ? null : { icon: 'euro', label: t('depenses.menu.ouvrir'), onSelect: () => navigate('expenseGroup', { id: group.id }) },
    { icon: 'sliders', label: t('depenses.menu.reglages'), onSelect: () => navigate('expenseSettings', { id: group.id }) },
    mayShareGroup(group) ? { icon: 'users', label: t('depenses.menu.partager'), onSelect: () => openExpenseShare(group.id) } : null,
    shared ? {
      icon: 'bell',
      label: t(mine.mutedPush ? 'depenses.menu.notifications.reactiver' : 'depenses.menu.notifications.couper'),
      onSelect: () => {
        expenseActions.setExpenseGroupState(group.id, { mutedPush: !mine.mutedPush });
        toast(t(mine.mutedPush ? 'depenses.notifications.reactivees' : 'depenses.notifications.coupees'), { low: true });
      },
    } : null,
    shared ? {
      icon: mine.mutedNews ? 'eye' : 'eye-off',
      label: t(mine.mutedNews ? 'depenses.menu.nouveautes.afficher' : 'depenses.menu.nouveautes.masquer'),
      onSelect: () => {
        expenseActions.setExpenseGroupState(group.id, { mutedNews: !mine.mutedNews });
        toast(t(mine.mutedNews ? 'depenses.nouveautes.affichees' : 'depenses.nouveautes.masquees'), { low: true });
      },
    } : null,
    rights.leave ? { icon: 'logout', label: t('depenses.menu.quitter'), danger: true, separated: true, onSelect: () => askLeaveGroup(group, onGone) } : null,
    rights.trash ? { icon: 'trash', label: t('depenses.menu.supprimer'), danger: true, separated: true, onSelect: () => askDeleteGroup(group, onGone) } : null,
  ].filter(Boolean);
}

// Personnes d'un groupe, dans leur ordre
export const groupPeople = (group) => peopleInOrder(group);
