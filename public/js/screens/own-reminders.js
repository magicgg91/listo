// Feuille « Mes rappels » (rappels propres à chacun, 14 décembre 2026,
// maquettes design/rappels-perso, écrans B, C et J ; ordinateur : petite
// fenêtre au centre, écran N ; kit 16.88).
//
// Trois choix (.radio-row) : « Comme tout le monde », « Mes propres
// rappels » (le champ commun des rappels apparaît dessous, avec
// « Personnalisé… »), « Aucun rappel pour moi ». Rien ne change avant
// « OK » ; « OK » envoie mon choix par la file d'attente (hors ligne
// compris, actions.setOwnReminders). Pour moi seulement : personne
// d'autre ne voit ce choix. Aucun curseur mis tout seul.

import { h, icon, replace, openPickerOnClick } from '../dom.js';
import { t } from '../i18n.js';
import { openSheet, toast } from '../ui.js';
import { setOwnReminders } from '../actions.js';
import { sortReminders, withoutTimeRules, cleanReminders } from '../reminders.js';
import { ownMode, sameChoiceSub, startRules, ownChoice, sharedShort } from '../own-reminders.js';
import { remindersField, customReminderPanel } from './reminders-field.js';

// type : 'item', 'card' ou 'appointment' ; id : la chose ; sub : sous le
// titre (« Dentiste · mercredi 25 novembre, 14:30 ») ; shared : les
// rappels communs ; own : mon choix (null, [] ou mes règles) ; hasTime,
// time, date : l'échéance (ou le début du rendez-vous) ; dayOnly : un
// rendez-vous « Toute la journée » ; repeats : la chose se répète ;
// onDone : après l'enregistrement (la fiche redessine sa ligne)
// Sous-titre de « Aucun rappel pour moi », selon ce qui est ouvert (noms
// écrits en entier : jamais de nom de texte calculé)
const NONE_SUB = {
  item: () => t('rappels.miens.aucun.sous.item'),
  card: () => t('rappels.miens.aucun.sous.card'),
  appointment: () => t('rappels.miens.aucun.sous.appointment'),
};

export function openOwnReminders({ type, id, sub, shared = [], own = null, hasTime = false, time = null, date = null, dayOnly = false, repeats = false, returnTo = null, onDone = null }) {
  let mode = ownMode(own);
  let rules = startRules(shared, own, { hasTime });

  const field = remindersField({
    onChange: (next) => {
      rules = next;
      paint();
    },
    // « Personnalisé… » : une petite feuille par-dessus celle-ci
    onCustom: ({ index, rule, other }) => {
      const custom = openSheet({
        title: t('rappels.perso.titre'),
        content: customReminderPanel({
          kind: type === 'appointment' ? 'appointment' : 'task', date, time: hasTime ? time : null, rule, other, repeats,
          onCancel: () => custom.close(),
          onOk: (value) => {
            custom.close();
            const next = [...rules];
            next[index] = value;
            rules = next.filter(Boolean);
            paint();
          },
        }).element,
        pc: 'modal',
        size: 'sm',
      });
    },
  });

  // Les trois choix : rond plein ET texte en gras sur le choix actif
  const choice = (value, title, subText) => {
    const button = h('button', { class: 'radio-row', type: 'button', role: 'radio', 'data-mode': value, onClick: () => {
      mode = value;
      paint();
    } }, h('span', { class: 'radio' }), h('span', { class: 'grow' }, h('span', { class: 'row__title' }, title), h('span', { class: 'row__sub' }, subText)));
    return button;
  };
  const choices = [
    choice('same', t('rappels.miens.commeTous'), sameChoiceSub(shared, { dayOnly })),
    choice('mine', t('rappels.miens.propres'), t('rappels.miens.propres.sous')),
    choice('none', t('rappels.miens.aucun'), NONE_SUB[type]()),
  ];
  const group = h('div', { class: 'card card--clip mine-choices', role: 'radiogroup', 'aria-label': t('rappels.miens.titre') }, choices);
  const fieldBox = h('div');

  function paint() {
    for (const button of choices) {
      const on = button.dataset.mode === mode;
      button.setAttribute('aria-checked', String(on));
      button.classList.toggle('is-on', on);
      button.firstChild.classList.toggle('is-on', on);
    }
    if (mode === 'mine') {
      field.set({ rules, hasTime, time: hasTime ? time : null, hint: '' });
      replace(fieldBox, field.element);
    } else replace(fieldBox);
  }

  let sheet = null;
  const save = () => {
    const next = ownChoice(mode, rules);
    sheet?.close();
    const sorted = next && next.length ? sortReminders(next, { time: hasTime ? time : null }) : next;
    // Rien de changé : rien d'envoyé
    if (JSON.stringify(sorted) !== JSON.stringify(own ?? null)) {
      setOwnReminders(type, id, sorted).then(() => onDone?.());
      toast(t('rappels.miens.enregistre'));
    }
  };
  const buttons = h('div', { class: 'mine-buttons' },
    h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => sheet?.close() }, t('rappels.miens.annuler')),
    h('button', { class: 'btn btn--primary', type: 'button', onClick: () => save() }, t('rappels.miens.ok')));
  const content = h('div', { class: 'stack' },
    h('p', { class: 'muted mine-hint' }, t('rappels.miens.aide')),
    group,
    fieldBox,
    buttons);
  paint();
  sheet = openSheet({ title: t('rappels.miens.titre'), sub, content, scroll: true, pc: 'modal', size: 'sm', returnTo });
  return sheet;
}

// --- « Mes rappels » dans le formulaire (ordinateur) ---
// Fenêtre unique (21 décembre 2026, design/fenetre-unique, écrans C et E) :
// sur ordinateur, la fenêtre d'une tâche et celle d'un rendez-vous ont
// « Mes rappels (pour vous seulement) » parmi leurs champs, au lieu d'une
// feuille à part : une liste de choix (les trois choix de la feuille) et,
// pour « Mes propres rappels », le champ « Mon rappel » dessous. Rien
// n'est envoyé ici : le formulaire demande pending() à « Enregistrer » et
// envoie le choix avec le reste (décision du propriétaire).
// own : mon choix enregistré ; onCustom({ index, rule, other }) :
// « Personnalisé… » touché dans « Mon rappel » ; withLabel : false sous un
// titre « Mes rappels » qui le dit déjà (carte de projet sur ordinateur).
export function ownRemindersField({ own = null, onCustom, withLabel = true }) {
  let mode = ownMode(own);
  let rules = null; // mes règles, posées au premier passage à « Mes propres rappels »
  let at = { shared: [], hasTime: false, time: null, dayOnly: false, shown: false };

  const select = openPickerOnClick(h('select', { class: 'due-picker__input' }));
  const shownText = h('span', { class: 'input__value' });
  select.addEventListener('change', () => {
    mode = select.value;
    if (mode === 'mine' && !rules) rules = startRules(at.shared, own, { hasTime: at.hasTime });
    draw();
  });
  const rulesField = remindersField({
    onChange: (next) => {
      rules = next;
      draw();
    },
    onCustom: (request) => onCustom(request),
    own: true,
  });
  const choiceField = h('div', { class: 'field' },
    withLabel ? h('span', { class: 'field__label', 'aria-hidden': 'true' }, t('rappels.miens.titre'), ' ', h('span', { class: 'field__aside' }, `(${t('rappels.miens.pourVous')})`)) : null,
    h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, shownText, icon('chev-d')), select));
  const element = h('div', { class: 'stack own-inline' }, choiceField, rulesField.element);

  function draw() {
    element.hidden = !at.shown;
    if (rules && !at.hasTime) rules = withoutTimeRules(rules);
    const others = sharedShort(at.shared, { dayOnly: at.dayOnly });
    const choices = [
      ['same', others ? t('rappels.miens.commeTous.avec', { labels: others }) : t('rappels.miens.commeTous.sans')],
      ['mine', t('rappels.miens.propres')],
      ['none', t('rappels.miens.aucun')],
    ];
    select.replaceChildren(...choices.map(([value, label]) => h('option', { value }, label)));
    select.value = mode;
    const label = choices.find(([value]) => value === mode)[1];
    replace(shownText, icon('bell', 'icon--sm'), label);
    select.setAttribute('aria-label', t('rappels.miens.choix.lu', { label }));
    rulesField.element.hidden = mode !== 'mine';
    if (mode === 'mine') rulesField.set({ rules: rules ?? [], hasTime: at.hasTime, time: at.hasTime ? at.time : null, hint: '' });
  }

  return {
    element,
    // Ce que le formulaire montre en ce moment : rappels communs, heure,
    // « Toute la journée », et si la personne reçoit les rappels (shown)
    set(next) {
      at = { ...at, ...next };
      draw();
    },
    // « OK » du rappel personnalisé, sur la ligne index de « Mon rappel »
    setRule(index, value) {
      const next = [...(rules ?? [])];
      next[index] = value;
      rules = next.filter(Boolean);
      draw();
    },
    // La liste de « Mon rappel », pour y rendre le focus
    firstSelect: () => rulesField.element.querySelector('select'),
    // Pour savoir s'il reste des modifications non enregistrées
    key: () => JSON.stringify([mode, mode === 'mine' ? rules : null]),
    // À « Enregistrer » : undefined (rien à envoyer), { error } (règles
    // refusées) ou { value } (null, [] ou mes règles, rangées)
    pending() {
      if (!at.shown) return undefined;
      const choice = ownChoice(mode, rules ?? []);
      let value = choice;
      if (choice && choice.length) {
        const checked = cleanReminders(choice, { hasTime: at.hasTime, time: at.hasTime ? at.time : null });
        if (checked.error) return { error: checked.error };
        value = checked.rules; // vérifiées et rangées du plus tôt au plus tard
      }
      return JSON.stringify(value) === JSON.stringify(own ?? null) ? undefined : { value };
    },
  };
}
