// Le champ « Rappel » (jusqu'à deux rappels) et la feuille « Rappel
// personnalisé » : un seul module d'écran pour la fiche d'une tâche
// (screens/list.js), la feuille « Échéance » d'une carte
// (screens/project-card.js) et la feuille d'un rendez-vous
// (screens/appointment.js) ; décisions du propriétaire du 4 décembre 2026,
// docs/cadrage-rappels.md (planches A à G de design/rappels), kit 16.64.
//
// La liste de choix vient de public/js/reminders.js (LA liste commune) :
// aucun choix n'est écrit ici.
//
// Le champ :
// - un rappel : la liste de choix du téléphone posée, invisible, sur un
//   champ qui affiche le choix (.due-picker), puis « + Deuxième rappel »
//   (.reminders__add), un bouton qui porte lui-même la liste du deuxième
//   rappel (le toucher l'ouvre directement, sans programme qui l'ouvre) ;
// - deux rappels : « Rappels », deux lignes l'une sous l'autre, chacune
//   avec « Retirer » à droite (.time-row) ; pas de troisième ligne ;
// - dans la liste d'un rappel, le choix de l'autre est grisé (« déjà
//   choisi ») ; un rappel personnalisé déjà choisi est un choix de plus,
//   juste avant « Personnalisé… ».
// Le champ ne garde rien : l'écran garde les règles, reçoit chaque
// changement (onChange(rules)) et redessine avec set(). Les lignes ne
// bougent pas sous le doigt : l'écran trie à l'enregistrement.
//
// Aucun curseur n'est mis tout seul dans un champ (ni à l'ouverture de la
// feuille personnalisée, ni en changeant de mode) : le clavier ne s'ouvre
// que si la personne touche un nombre.

import { h, icon, replace, openPickerOnClick } from '../dom.js';
import { t, formatDate, formatTime, getLocale, intlTag } from '../i18n.js';
import {
  choicesFor, reminderLabel, parseReminder, beforeRule, dayRule, sameMoment, reminderMoments,
  BEFORE_MAX, BEFORE_STEP, DAYS_BEFORE_MAX, REMINDERS_MAX, durationText,
} from '../reminders.js';

const CUSTOM = 'custom';
const pad = (n) => String(n).padStart(2, '0');

// Sur ordinateur, un clic ouvre aussi le sélecteur d'heure (jamais une
// liste de choix : voir openPickerOnClick dans dom.js)
const openOnClick = openPickerOnClick;

// Options de la liste d'un rappel : Aucun, la liste commune (le choix de
// l'autre rappel grisé), le personnalisé en cours, un trait, Personnalisé…
function reminderOptions({ current, other, hasTime, time }) {
  const choices = choicesFor(hasTime);
  const taken = (rule) => Boolean(other) && (rule === other || sameMoment(rule, other, { time: hasTime ? time : null }));
  const option = (rule) => {
    const label = reminderLabel(rule);
    const off = rule !== current && taken(rule);
    return h('option', { value: rule, disabled: off, 'aria-label': off ? t('rappels.dejaChoisi', { label }) : null }, label);
  };
  const custom = current && !choices.includes(current) ? [option(current)] : [];
  return [
    h('option', { value: '' }, t('rappels.aucun')),
    choices.map(option),
    custom,
    h('hr'),
    h('option', { value: CUSTOM }, t('rappels.personnalise')),
  ];
}

// --- Le champ « Rappel » ---
// hint : le texte d'aide (à qui part le rappel), sous le champ, inchangé ;
// onChange(rules) : nouvelles règles (pas encore triées) ;
// onCustom({ index, rule, other }) : « Personnalisé… » touché sur la ligne
// index (rule : la règle de cette ligne ou null ; other : l'autre).
// forAll : le champ des rappels communs d'une tâche, « Rappel pour tous »
// (rappels propres à chacun, design/rappels-perso, écran H) ; own : mes
// propres rappels dans le formulaire de l'ordinateur, « Mon rappel »
// (fenêtre unique, design/fenetre-unique, écran C)
export function remindersField({ onChange, onCustom, forAll = false, own = false }) {
  let rules = [];
  let hasTime = false;
  let time = null;

  const label = h('span', { class: 'field__label', 'aria-hidden': 'true' });
  const rows = h('div', { class: 'reminders' });
  const hint = h('p', { class: 'field__hint' });
  const element = h('div', { class: 'field' }, label, rows, hint);

  const change = (next) => onChange(next.filter(Boolean));

  // Une ligne : la liste de choix (index 0 ou 1), « Retirer » s'il y en a deux
  function row(index) {
    const current = rules[index] ?? null;
    const other = rules[index === 0 ? 1 : 0] ?? null;
    const shown = current ? reminderLabel(current) : t('rappels.aucun');
    const select = openOnClick(h('select', {
      class: 'due-picker__input',
      'aria-label': t(index === 0 ? 'rappels.changer' : 'rappels.changer.deuxieme', { label: shown }),
    }, reminderOptions({ current, other, hasTime, time })));
    select.value = current ?? '';
    select.addEventListener('change', () => {
      const value = select.value;
      // Rien ne change avant « OK » de la feuille : la liste revient au choix en cours
      select.value = current ?? '';
      if (value === CUSTOM) {
        onCustom({ index, rule: current, other });
        return;
      }
      const next = [...rules];
      if (value) next[index] = value;
      else next.splice(index, 1);
      change(next);
    });
    const picker = h('div', { class: 'due-picker' },
      h('span', { class: 'input input--select', 'aria-hidden': 'true' },
        h('span', { class: 'input__value' }, icon('bell', 'icon--sm'), shown), icon('chev-d')),
      select);
    if (rules.length < REMINDERS_MAX) return h('div', { class: 'time-row' }, picker);
    const remove = h('button', {
      class: 'btn btn--secondary btn--sm', type: 'button', 'aria-label': t('rappels.retirer.lu', { label: shown }),
      onClick: () => change(rules.filter((_, i) => i !== index)),
    }, t('rappels.retirer'));
    return h('div', { class: 'time-row' }, picker, remove);
  }

  // « + Deuxième rappel » : un bouton dessiné, la liste posée, invisible,
  // dessus ; la toucher ouvre directement la liste du deuxième rappel
  function addButton() {
    const select = openOnClick(h('select', { class: 'due-picker__input', 'aria-label': t('rappels.ajouter.lu') },
      reminderOptions({ current: null, other: rules[0], hasTime, time })));
    select.value = '';
    select.addEventListener('change', () => {
      const value = select.value;
      select.value = '';
      if (value === CUSTOM) onCustom({ index: 1, rule: null, other: rules[0] });
      else if (value) change([rules[0], value]);
    });
    return h('div', { class: 'due-picker reminders__add' },
      h('span', { class: 'btn btn--secondary btn--sm', 'aria-hidden': 'true' }, icon('plus', 'icon--sm'), t('rappels.ajouter')),
      select);
  }

  // Redessine : règles, l'échéance a-t-elle une heure (et laquelle), texte d'aide
  function set({ rules: nextRules, hasTime: nextHasTime, time: nextTime = null, hint: nextHint }) {
    rules = (nextRules ?? []).slice(0, REMINDERS_MAX);
    hasTime = Boolean(nextHasTime);
    time = nextTime;
    const two = rules.length > 1;
    label.textContent = forAll ? t(two ? 'rappels.pourTous.deux' : 'rappels.pourTous.un')
      : own ? t(two ? 'rappels.miens.champ.deux' : 'rappels.miens.champ.un')
        : t(two ? 'rappels.champ.deux' : 'rappels.champ.un');
    const lines = rules.length ? rules.map((_, index) => row(index)) : [row(0)];
    replace(rows, lines, rules.length === 1 ? addButton() : null);
    if (nextHint !== undefined) hint.textContent = nextHint;
    hint.hidden = !hint.textContent;
  }

  return { element, set };
}

// --- « Rappel personnalisé » dans la fenêtre (ordinateur) ---
// Fenêtre unique (21 décembre 2026, design/fenetre-unique, écran D) : sur
// ordinateur, « Personnalisé… » ne s'ouvre plus par-dessus la fenêtre
// d'une tâche ou d'un rendez-vous, mais sous le champ des rappels, encadré,
// avec son titre, « Annuler » et « OK » (le panneau de customReminderPanel).
// Le focus va sur son titre (tabindex="-1"), jamais dans un champ ; en le
// refermant, il revient au champ des rappels (back()).
export function inlineCustomBox() {
  const heading = h('h3', { class: 'reminder-inline__title', tabindex: '-1' }, t('rappels.perso.titre'));
  const body = h('div');
  const element = h('div', { class: 'reminder-inline stack', hidden: true }, heading, body);
  let back = null;
  return {
    element,
    // panel : l'élément de customReminderPanel ; returnTo() : où rendre le
    // focus en refermant (la liste du rappel touché)
    open(panel, returnTo = null) {
      replace(body, panel);
      element.hidden = false;
      back = returnTo;
      element.scrollIntoView?.({ block: 'nearest' });
      heading.focus();
    },
    // Referme (vrai si le panneau était ouvert)
    close() {
      if (element.hidden) return false;
      element.hidden = true;
      replace(body);
      const target = back?.();
      back = null;
      if (target?.isConnected && !target.closest('[hidden]')) target.focus();
      return true;
    },
  };
}

// --- La feuille « Rappel personnalisé » ---

// Un compteur « − N + » du kit 16.63 (repeat-every.js) : bornes, pas, nom lu
function stepper({ name, min, max, step, onChange }) {
  let value = min;
  const input = h('input', {
    class: 'stepper__input', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '3',
    autocomplete: 'off', enterkeyhint: 'done', 'aria-label': name,
  });
  const clamp = (n) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  const minus = h('button', { class: 'stepper__btn', type: 'button', 'aria-label': t('rappels.perso.moins'), onClick: () => move(-step) }, icon('minus'));
  const plus = h('button', { class: 'stepper__btn', type: 'button', 'aria-label': t('rappels.perso.plus'), onClick: () => move(step) }, icon('plus'));
  function move(delta) {
    const next = value + delta;
    if (next < min || next > max) return;
    onChange(next);
  }
  // Nombre écrit : pris dès qu'il est valable ; en sortant du champ, ramené dans les bornes
  input.addEventListener('input', () => {
    const typed = Number(input.value);
    if (/^\d{1,3}$/.test(input.value) && typed >= min && typed <= max && typed % step === 0 && typed !== value) onChange(typed);
  });
  input.addEventListener('change', () => {
    const typed = /^\d{1,3}$/.test(input.value) ? clamp(Number(input.value)) : value;
    input.value = String(typed);
    if (typed !== value) onChange(typed);
  });
  const element = h('div', { class: 'stepper', role: 'group', 'aria-label': name }, minus, input, plus);
  function set(next) {
    value = next;
    // Le nombre en cours de saisie n'est pas réécrit (il l'est en sortant du champ)
    if (document.activeElement !== input || Number(input.value) !== value) input.value = String(value);
    minus.setAttribute('aria-disabled', String(value <= min));
    plus.setAttribute('aria-disabled', String(value >= max));
  }
  return { element, set };
}

const capitalize = (text) => (text ? text.charAt(0).toLocaleUpperCase(intlTag(getLocale())) + text.slice(1) : text);

// Contenu de la feuille (sans son titre : la fiche d'une tâche met sa
// sous-page « < Rappel personnalisé », une carte et un rendez-vous ouvrent
// une feuille par-dessus la leur).
// - kind : 'task', 'card' ou 'appointment' (nom du mode « Avant l'échéance »
//   ou « Avant le début ») ;
// - date, time : l'échéance (ou la fois en cours d'un rendez-vous) ;
//   time null : sans heure, seul « Heure précise » existe ;
// - rule : la règle à modifier (null : nouvelle) ; other : l'autre rappel ;
// - repeats : ce qui se répète (phrase d'aide « à chaque fois ») ;
//   comesBackBefore(ms) : la tâche revient-elle avant ce moment ? (aperçu
//   « Cette tâche revient avant : ce rappel ne partira pas ») ;
// - onCancel(), onOk(rule) : rien n'est changé avant « OK ».
export function customReminderPanel({ kind, date, time = null, rule = null, other = null, repeats = false, comesBackBefore = null, onCancel, onOk }) {
  const hasTime = Boolean(time);
  const parsed = parseReminder(rule);
  // Valeurs de départ : la règle en cours, sinon 1 h avant (avec une
  // heure) ou la veille à 9:00
  let mode = hasTime && (!parsed || parsed.kind === 'before') ? 'before' : 'day';
  let minutes = parsed?.kind === 'before' && parsed.minutes ? parsed.minutes : 60;
  let days = parsed?.kind === 'day' ? parsed.days : 1;
  let at = parsed?.kind === 'day' ? parsed.time : '09:00';

  // Les deux modes (avec une heure seulement), sur une ligne
  const modeButton = (value, key) => h('button', {
    class: 'segmented__opt', type: 'button', role: 'radio', 'data-mode': value,
    onClick: () => {
      mode = value;
      draw();
    },
  }, t(key));
  const modeButtons = [
    modeButton('before', kind === 'appointment' ? 'rappels.perso.avantDebut' : 'rappels.perso.avantEcheance'),
    modeButton('day', 'rappels.perso.heurePrecise'),
  ];
  const modes = hasTime
    ? h('div', { class: 'segmented reminder-modes', role: 'radiogroup', 'aria-label': t('rappels.perso.modes') }, modeButtons)
    : null;

  // Avant l'échéance : heures (0 à 168) puis minutes (0 à 55, de 5 en 5)
  const hours = stepper({ name: t('rappels.perso.heures'), min: 0, max: BEFORE_MAX / 60, step: 1, onChange: (n) => {
    minutes = n * 60 + (minutes % 60);
    draw();
  } });
  const mins = stepper({ name: t('rappels.perso.minutes'), min: 0, max: 60 - BEFORE_STEP, step: BEFORE_STEP, onChange: (n) => {
    minutes = Math.floor(minutes / 60) * 60 + n;
    draw();
  } });
  const durationId = `rp-${Math.random().toString(36).slice(2, 8)}`;
  const beforePart = h('div', { class: 'field' },
    h('span', { class: 'field__label', id: durationId }, t('rappels.perso.combien')),
    h('div', { class: 'reminder-duration', role: 'group', 'aria-labelledby': durationId },
      hours.element, h('span', { class: 'reminder-duration__unit', 'aria-hidden': 'true' }, t('rappels.perso.h')),
      mins.element, h('span', { class: 'reminder-duration__unit', 'aria-hidden': 'true' }, t('rappels.perso.min'))),
    h('p', { class: 'field__hint' }, t('rappels.perso.aideDuree')));

  // Heure précise : quel jour (le jour même … 7 jours avant), à quelle heure
  const dayLabel = (n) => (n === 0 ? t('rappels.perso.jour.0') : n === 1 ? t('rappels.perso.jour.1') : t('rappels.perso.jour.n', { count: n }));
  const daySelect = openOnClick(h('select', { class: 'due-picker__input' },
    Array.from({ length: DAYS_BEFORE_MAX + 1 }, (_, n) => h('option', { value: String(n) }, dayLabel(n)))));
  daySelect.addEventListener('change', () => {
    days = Number(daySelect.value);
    draw();
  });
  const dayText = h('span', { class: 'input__value' });
  const timeInput = openOnClick(h('input', { class: 'due-picker__input', type: 'time', step: '60' }));
  timeInput.addEventListener('change', () => {
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(timeInput.value)) at = timeInput.value;
    draw();
  });
  const timeText = h('span', { class: 'input__value' });
  const dayPart = h('div', { class: 'stack' },
    h('div', { class: 'field' },
      h('span', { class: 'field__label', 'aria-hidden': 'true' }, t('rappels.perso.quelJour')),
      h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, dayText, icon('chev-d')), daySelect)),
    h('div', { class: 'field' },
      h('span', { class: 'field__label', 'aria-hidden': 'true' }, t('rappels.perso.aQuelleHeure')),
      h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, timeText, icon('chev-d')), timeInput),
      h('p', { class: 'field__hint' }, t(repeats ? 'rappels.perso.aideHeure.repete' : 'rappels.perso.aideHeure'))));

  // Aperçu : le moment calculé (une ligne avec la cloche), lu quand il change
  const previewTitle = h('span', { class: 'reminder-preview__title' });
  const previewSub = h('span', { class: 'reminder-preview__sub' });
  const preview = h('div', { class: 'reminder-preview', role: 'status' },
    h('span', { class: 'reminder-preview__icon', 'aria-hidden': 'true' }, icon('bell')),
    h('span', { class: 'reminder-preview__body' }, previewTitle, previewSub));

  const ok = h('button', { class: 'btn btn--primary', type: 'button', onClick: () => {
    const value = current();
    if (value) onOk(value);
  } }, t('rappels.perso.ok'));
  const actions = h('div', { class: 'dialog__actions' },
    h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => onCancel() }, t('rappels.perso.annuler')),
    ok);

  // La règle choisie, ou null si elle n'est pas permise (hors des bornes)
  function current() {
    if (mode === 'before') return minutes >= BEFORE_STEP && minutes <= BEFORE_MAX ? beforeRule(minutes) : null;
    return dayRule(days, at);
  }

  function draw() {
    for (const button of modeButtons) {
      const on = button.dataset.mode === mode;
      button.setAttribute('aria-checked', String(on));
      button.querySelector('.icon')?.remove();
      if (on) button.prepend(icon('check', 'icon--sm icon--check'));
    }
    beforePart.hidden = mode !== 'before';
    dayPart.hidden = mode !== 'day';
    hours.set(Math.floor(minutes / 60));
    mins.set(minutes % 60);
    daySelect.value = String(days);
    replace(dayText, icon('calendar', 'icon--sm'), dayLabel(days));
    daySelect.setAttribute('aria-label', t('rappels.perso.jour.lu', { value: dayLabel(days) }));
    timeInput.value = at;
    replace(timeText, icon('clock', 'icon--sm'), formatTime(at));
    timeInput.setAttribute('aria-label', t('rappels.perso.heure.lu', { value: formatTime(at) }));

    const value = current();
    const twin = value && other && (value === other || sameMoment(value, other, { time }));
    ok.disabled = !value || Boolean(twin);
    preview.classList.toggle('is-warning', !value || Boolean(twin));
    if (!value) {
      previewTitle.textContent = t('rappels.perso.apercu.trop');
      previewSub.textContent = '';
      return;
    }
    const [at0] = reminderMoments([value], date, time);
    if (at0 === undefined) {
      previewTitle.textContent = reminderLabel(value);
      previewSub.textContent = '';
      return;
    }
    const moment = new Date(at0);
    const day = capitalize(formatDate(moment, { weekday: 'long', day: 'numeric', month: 'long' }));
    previewTitle.textContent = t('rappels.perso.apercu', { date: day, time: formatTime(`${pad(moment.getHours())}:${pad(moment.getMinutes())}`) });
    if (twin) previewSub.textContent = t('rappels.perso.apercu.identique');
    else if (comesBackBefore?.(at0)) previewSub.textContent = t('rappels.perso.apercu.revient');
    else if (mode === 'before') previewSub.textContent = t(kind === 'appointment' ? 'rappels.perso.apercu.debut' : 'rappels.perso.apercu.echeance', { duration: durationText(minutes), time: formatTime(time) });
    else previewSub.textContent = reminderLabel(value);
  }
  draw();

  const element = h('div', { class: 'stack reminder-custom' }, modes, beforePart, dayPart, preview, actions);
  return { element };
}
