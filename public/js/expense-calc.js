// Dépenses à partager : le calcul (cadrage des dépenses à partager,
// section 4). Module « pur » : ni écran, ni réseau, ni base. Les écrans, le
// serveur (contrôle des dépenses, lien public, assistants IA) et les tests
// s'en servent, et trouvent donc le même résultat au centime près.
//
// Tous les montants sont des nombres entiers de la plus petite unité de la
// devise (les centimes pour l'euro).
//
// Une dépense :
//   { title, date: 'AAAA-MM-JJ', total, split: 'equal' | 'amounts' | 'parts',
//     paid: [{ personId, amount }], shares: [{ personId, value }] }
// shares ne contient que les personnes concernées : value vaut 1 en parts
// égales, un montant en « Montants », un nombre de parts en « Parts ».
//
// Un remboursement : { from, to, amount, date } (« from a remboursé amount à to »).

import { currencyDigits, cleanExpenseTitle } from './expenses.js';

export const EXPENSE_TITLE_MAX = 100;   // titre d'une dépense (caractères)
export const AMOUNT_MAX = 100000000000; // un montant, en plus petites unités (1 milliard d'euros)
export const PARTS_MAX = 99;            // parts d'une personne, mode « Parts »
export const SPLITS = ['equal', 'amounts', 'parts'];

const isCount = (value, max = AMOUNT_MAX) => Number.isInteger(value) && value >= 1 && value <= max;

// Date d'une dépense : AAAA-MM-JJ, une vraie date, de 2000 à 2100
export function isExpenseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 2000 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// Rang de chaque personne dans le groupe (l'ordre des arrondis)
function ranks(people) {
  const sorted = [...people].sort((a, b) => a.position - b.position || (a.id < b.id ? -1 : 1));
  return new Map(sorted.map((person, i) => [person.id, i]));
}

// Partage total au prorata des poids (des entiers positifs) ; les unités
// en trop sont données une par une, dans l'ordre des personnes. Renvoie
// Map personId -> montant, dont la somme est exactement total.
export function prorate(total, weights, people) {
  const rank = ranks(people);
  const entries = weights.filter((w) => w.value > 0)
    .sort((a, b) => (rank.get(a.personId) ?? Infinity) - (rank.get(b.personId) ?? Infinity) || (a.personId < b.personId ? -1 : 1));
  const sum = entries.reduce((s, w) => s + w.value, 0);
  const out = new Map();
  if (!sum) return out;
  let given = 0;
  // (total ≤ 10^11 et poids ≤ 10^11 en « Montants » : ce mode ne passe pas
  // par ici ; en parts, poids ≤ 99 × 50 : le produit reste exact)
  for (const w of entries) {
    const share = Math.floor((total * w.value) / sum);
    out.set(w.personId, share);
    given += share;
  }
  for (const w of entries) {
    if (given >= total) break;
    out.set(w.personId, out.get(w.personId) + 1);
    given += 1;
  }
  return out;
}

// Part de chaque personne dans une dépense : Map personId -> montant
export function expenseShares(expense, people) {
  if (expense.split === 'amounts') return new Map(expense.shares.filter((s) => s.value > 0).map((s) => [s.personId, s.value]));
  const weights = expense.split === 'equal' ? expense.shares.map((s) => ({ personId: s.personId, value: s.value > 0 ? 1 : 0 })) : expense.shares;
  return prorate(expense.total, weights, people);
}

// Champs d'une dépense reçus (opération, assistant IA), remis en forme :
// titre nettoyé ('' s'il n'est pas valable), identifiants en minuscules,
// le reste tel quel (expenseProblem juge). Seuls ces champs sont gardés.
export function readExpense(fields) {
  const source = fields && typeof fields === 'object' ? fields : {};
  const list = (value, key) => (Array.isArray(value) ? value : [])
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => ({ personId: typeof entry.personId === 'string' ? entry.personId.toLowerCase() : '', [key]: entry[key] }));
  return {
    title: cleanExpenseTitle(source.title) ?? '',
    date: source.date,
    total: source.total,
    split: source.split,
    paid: list(source.paid, 'amount'),
    shares: list(source.shares, 'value'),
  };
}

// Ce qui ne va pas dans une dépense, ou null. people : les personnes du
// groupe (id, position). Renvoie le nom du texte de refus (ops.*).
export function expenseProblem(expense, people) {
  const ids = new Set(people.map((p) => p.id));
  if (!expense || typeof expense !== 'object') return 'ops.depenseInvalide';
  if (typeof expense.title !== 'string' || !expense.title || [...expense.title].length > EXPENSE_TITLE_MAX) return 'ops.titreDepenseInvalide';
  if (!isExpenseDate(expense.date)) return 'ops.dateDepenseInvalide';
  if (!isCount(expense.total)) return 'ops.montantInvalide';
  if (!SPLITS.includes(expense.split)) return 'ops.repartitionInvalide';
  const paid = Array.isArray(expense.paid) ? expense.paid : [];
  const shares = Array.isArray(expense.shares) ? expense.shares : [];
  // Qui a payé : au moins une personne du groupe, chacune une fois, des
  // montants qui font le total
  if (!paid.length || paid.length > ids.size) return 'ops.payeurInvalide';
  if (new Set(paid.map((p) => p.personId)).size !== paid.length) return 'ops.payeurInvalide';
  if (paid.some((p) => !ids.has(p.personId) || !isCount(p.amount))) return 'ops.payeurInvalide';
  if (paid.reduce((s, p) => s + p.amount, 0) !== expense.total) return 'ops.payeSomme';
  // Pour qui : au moins une personne du groupe, chacune une fois
  if (!shares.length || shares.length > ids.size) return 'ops.pourQuiInvalide';
  if (new Set(shares.map((s) => s.personId)).size !== shares.length) return 'ops.pourQuiInvalide';
  if (shares.some((s) => !ids.has(s.personId))) return 'ops.pourQuiInvalide';
  if (expense.split === 'equal' && shares.some((s) => s.value !== 1)) return 'ops.pourQuiInvalide';
  if (expense.split === 'parts' && shares.some((s) => !isCount(s.value, PARTS_MAX))) return 'ops.pourQuiInvalide';
  if (expense.split === 'amounts') {
    if (shares.some((s) => !isCount(s.value))) return 'ops.pourQuiInvalide';
    if (shares.reduce((s, x) => s + x.value, 0) !== expense.total) return 'ops.partsSomme';
  }
  return null;
}

// Remboursement reçu (« from a remboursé amount à to ») : remis en forme,
// seuls ces champs gardés
export function readRepayment(fields) {
  const source = fields && typeof fields === 'object' ? fields : {};
  const id = (value) => (typeof value === 'string' ? value.toLowerCase() : '');
  return { from: id(source.from), to: id(source.to), amount: source.amount, date: source.date };
}
// Ce qui ne va pas dans un remboursement, ou null (nom du texte de refus)
export function repaymentProblem(repayment, people) {
  const ids = new Set(people.map((p) => p.id));
  if (!ids.has(repayment.from) || !ids.has(repayment.to)) return 'ops.remboursementPersonne';
  if (repayment.from === repayment.to) return 'ops.remboursementMemePersonne';
  if (!isCount(repayment.amount)) return 'ops.montantInvalide';
  if (!isExpenseDate(repayment.date)) return 'ops.dateDepenseInvalide';
  return null;
}

// Solde de chaque personne du groupe : ce qu'elle a payé et remboursé,
// moins sa part et ce qu'on lui a remboursé. Positif : on lui doit ;
// négatif : elle doit. Map personId -> montant (toutes les personnes).
export function balances(group) {
  const people = group.people ?? [];
  const out = new Map(people.map((p) => [p.id, 0]));
  const add = (id, amount) => out.set(id, (out.get(id) ?? 0) + amount);
  for (const expense of group.expenses ?? []) {
    for (const p of expense.paid ?? []) add(p.personId, p.amount);
    for (const [id, share] of expenseShares(expense, people)) add(id, -share);
  }
  for (const r of group.repayments ?? []) {
    add(r.from, r.amount);
    add(r.to, -r.amount);
  }
  return out;
}

// Virements qui remettent tous les soldes à zéro : à chaque tour, la
// personne qui doit le plus rembourse celle à qui l'on doit le plus (à
// égalité, la première dans l'ordre du groupe). [{ from, to, amount }]
export function transfers(balanceMap, people) {
  const rank = ranks(people);
  const order = (a, b) => (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity) || (a < b ? -1 : 1);
  const left = new Map(balanceMap);
  const out = [];
  for (;;) {
    const ids = [...left.keys()];
    const debtor = ids.filter((id) => left.get(id) < 0).sort((a, b) => left.get(a) - left.get(b) || order(a, b))[0];
    const creditor = ids.filter((id) => left.get(id) > 0).sort((a, b) => left.get(b) - left.get(a) || order(a, b))[0];
    if (!debtor || !creditor) return out;
    const amount = Math.min(-left.get(debtor), left.get(creditor));
    out.push({ from: debtor, to: creditor, amount });
    left.set(debtor, left.get(debtor) + amount);
    left.set(creditor, left.get(creditor) - amount);
  }
}

// Total du groupe et ma part (personId : ma personne, ou rien)
export function groupTotals(group, personId = null) {
  const people = group.people ?? [];
  let total = 0;
  let mine = 0;
  for (const expense of group.expenses ?? []) {
    total += expense.total;
    if (personId) mine += expenseShares(expense, people).get(personId) ?? 0;
  }
  return { total, mine };
}

// --- Montants écrits et affichés ---

// Montant tapé (« 184 », « 184,5 », « 1 234,56 », « 184.50 ») dans la
// devise : en plus petites unités, ou null s'il n'est pas lisible ou a trop
// de décimales. Le séparateur décimal est la virgule ou le point (le
// dernier des deux s'il y en a deux : « 1.234,56 », « 1,234.56 »).
export function parseAmount(text, currency) {
  if (typeof text !== 'string') return null;
  const digits = currencyDigits(currency);
  let value = text.replace(/[\s\u00a0\u202f']/g, '').replace(/[^\d.,-]/g, '');
  if (!value || value.includes('-')) return null;
  const last = Math.max(value.lastIndexOf(','), value.lastIndexOf('.'));
  let whole = value;
  let fraction = '';
  if (last >= 0) {
    const after = value.slice(last + 1);
    // « 1.234 » ou « 1,234 » avec trois chiffres après et une devise à moins
    // de trois décimales : un séparateur de milliers
    if (after.length === 3 && digits < 3 && /^[1-9]\d{0,2}([.,]\d{3})+$/.test(value)) {
      whole = value.replace(/[.,]/g, '');
    } else {
      whole = value.slice(0, last).replace(/[.,]/g, '');
      fraction = after;
    }
  }
  if (!/^\d*$/.test(whole) || !/^\d*$/.test(fraction) || (!whole && !fraction)) return null;
  if (fraction.length > digits) return null;
  const units = Number(whole || '0') * 10 ** digits + Number((fraction || '').padEnd(digits, '0') || '0');
  return Number.isSafeInteger(units) && units <= AMOUNT_MAX ? units : null;
}

// Montant pour un champ de saisie, sans le symbole (« 184,00 » en
// français, « 184.00 » en anglais)
export function amountInputValue(units, currency, locale) {
  const digits = currencyDigits(currency);
  return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false }).format(units / 10 ** digits);
}

// Montant affiché, avec sa devise (« 184,00 € », « £18.00 », « ¥1,200 »)
export function formatAmount(units, currency, locale) {
  const digits = currencyDigits(currency);
  return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(units / 10 ** digits);
}

// Symbole de la devise seul (« € », « £ », « CHF »)
export function currencySymbol(currency, locale) {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0).find((part) => part.type === 'currency')?.value ?? currency;
  } catch {
    return currency;
  }
}
