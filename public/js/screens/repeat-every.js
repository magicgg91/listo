// Réglage « Se répète » en un seul contrôle (décision du propriétaire du 3
// décembre 2026, « moins lourd ») : « Jamais », ou « Tous les [N]
// [jours | semaines | mois | ans] ». Utilisé par la fiche d'une tâche
// (screens/list.js) et par la feuille d'un rendez-vous
// (screens/appointment.js) ; kit 16.63.
//
// - la liste de choix du téléphone, posée, invisible, sur un champ qui
//   affiche l'unité (comme l'échéance) : « Jamais » puis les quatre unités,
//   accordées avec N (« jour », « jours ») ;
// - devant elle, quand une unité est choisie : « Tous les » (« Toutes les »
//   pour les semaines) et le nombre N, entre « − » (« Diminuer ») et « + »
//   (« Augmenter »), zones de 44 px ; le nombre peut aussi s'écrire au
//   clavier, après un toucher (jamais de curseur mis tout seul) ;
// - choisir une unité part de N = 1 ; changer d'unité ramène N dans ses
//   bornes (jours 1 à 365, semaines 1 à 52, mois 1 à 24, ans 1 à 10).
//
// Le contrôle ne garde rien : l'écran garde l'unité et N, reçoit chaque
// changement (onChange({ unit, every })) et redessine avec set().

import { h, icon, replace } from '../dom.js';
import { t } from '../i18n.js';
import { REPEAT_UNIT_CHOICES, REPEAT_UNIT_LEADS, REPEAT_UNIT_NUMBERS, REPEAT_INTERVAL_MAX, clampInterval } from '../repeat.js';

// neverLabel : le texte de « Jamais » (rendez-vous : « Ne se répète pas »)
export function repeatEveryControl({ neverLabel = t('repetition.unite.jamais'), onChange }) {
  let unit = '';
  let every = 1;

  const select = h('select', { class: 'due-picker__input' });
  // Sur ordinateur, un clic ouvre aussi la liste
  select.addEventListener('click', () => {
    try {
      select.showPicker?.();
    } catch {
      // liste indisponible : le champ reste utilisable
    }
  });
  const text = h('span', { class: 'input__value' });
  const picker = h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, text, icon('chev-d')), select);
  select.addEventListener('change', () => {
    const next = REPEAT_UNIT_CHOICES.some(([value]) => value === select.value) ? select.value : '';
    // Une unité choisie depuis « Jamais » part de 1 ; une autre unité ramène N dans ses bornes
    onChange({ unit: next, every: next ? (unit ? clampInterval(next, every) : 1) : 1 });
  });

  const lead = h('span', { class: 'repeat-every__lead' });
  const input = h('input', {
    class: 'stepper__input', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '3',
    autocomplete: 'off', enterkeyhint: 'done',
  });
  const step = (delta) => {
    const next = every + delta;
    if (!unit || next < 1 || next > REPEAT_INTERVAL_MAX[unit]) return;
    onChange({ unit, every: next });
  };
  // aria-disabled plutôt que disabled : le bouton garde le focus au bout
  const minus = h('button', { class: 'stepper__btn', type: 'button', 'aria-label': t('repetition.reglage.moins'), onClick: () => step(-1) }, icon('minus'));
  const plus = h('button', { class: 'stepper__btn', type: 'button', 'aria-label': t('repetition.reglage.plus'), onClick: () => step(1) }, icon('plus'));
  // Nombre écrit : pris dès qu'il est valable ; en sortant du champ, ramené dans les bornes
  input.addEventListener('input', () => {
    const value = Number(input.value);
    if (unit && /^\d{1,3}$/.test(input.value) && value >= 1 && value <= REPEAT_INTERVAL_MAX[unit] && value !== every) onChange({ unit, every: value });
  });
  input.addEventListener('change', () => {
    const typed = /^\d{1,3}$/.test(input.value) ? clampInterval(unit, Number(input.value)) : every;
    input.value = String(typed);
    if (unit && typed !== every) onChange({ unit, every: typed });
  });
  const stepper = h('div', { class: 'stepper', role: 'group' }, minus, input, plus);

  const element = h('div', { class: 'repeat-every' }, lead, stepper, picker);

  // Redessine : unité ('' : jamais), N, et le nom lu de la liste de choix
  // (« Se répète : Tous les 3 jours. Changer »)
  function set({ unit: nextUnit, every: nextEvery, label }) {
    unit = nextUnit || '';
    every = unit ? clampInterval(unit, nextEvery) : 1;
    replace(select, REPEAT_UNIT_CHOICES.map(([value, key]) => h('option', { value }, value ? t(key, { count: every }) : neverLabel)));
    select.value = unit;
    select.setAttribute('aria-label', label);
    if (unit) replace(text, t(REPEAT_UNIT_CHOICES.find(([value]) => value === unit)[1], { count: every }));
    else replace(text, icon('repeat', 'icon--sm'), neverLabel);
    lead.hidden = !unit;
    stepper.hidden = !unit;
    if (!unit) return;
    lead.textContent = t(REPEAT_UNIT_LEADS[unit]);
    const name = t(REPEAT_UNIT_NUMBERS[unit]);
    stepper.setAttribute('aria-label', name);
    input.setAttribute('aria-label', name);
    // Le nombre en cours de saisie n'est pas réécrit (il l'est en sortant du champ)
    if (document.activeElement !== input || Number(input.value) !== every) input.value = String(every);
    minus.setAttribute('aria-disabled', String(every <= 1));
    plus.setAttribute('aria-disabled', String(every >= REPEAT_INTERVAL_MAX[unit]));
  }

  return { element, set };
}
