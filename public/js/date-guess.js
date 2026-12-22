// Pastille « date comprise » (22 décembre 2026, maquette design/saisie-date
// du dépôt privé) : sous le titre d'un nouveau rendez-vous, au-dessus de la
// barre d'ajout d'une liste de tâches (option « Échéance ») et d'un projet
// (option « Échéances »). Le texte est lu par date-words.js ; la pastille dit
// ce qui est compris, et ✕ garde le texte tel quel (tant que ces mots-là ne
// changent pas).
//
// createDateGuess({ due, onChange }) rend :
// - element : la pastille (cachée sans date comprise) ;
// - read(texte) : relit le texte, met la pastille à jour, rend la date
//   comprise ({ name, words, date, time }) ou null ;
// - current() : la date comprise et non ignorée, ou null ;
// - reset() : après l'ajout (champ vidé) ou à la fermeture.
// due : « Échéance : … » (tâches, cartes) au lieu de la date seule (Agenda).
// onChange(found) : appelé quand la date comprise change (ou s'en va).
//
// ✕ ne prend pas le curseur au champ (le doigt posé ne le lui retire pas
// non plus) : on continue d'écrire ; « Date ignorée » est annoncé.

import { h, icon } from './dom.js';
import { t } from './i18n.js';
import { readDateWords } from './date-words.js';
import { dueDateLabel, todayKey } from './format.js';
import { timeLabel } from './due-time.js';
import { announce } from './announce.js';

export function createDateGuess({ due = false, onChange = () => {} } = {}) {
  // Tâches et cartes : une heure seule (« à 15h ») vaut pour aujourd'hui
  const withDay = (read) => (read && due && !read.date ? { ...read, date: todayKey() } : read);
  let found = null; // dernière date comprise
  let ignored = null; // mots ignorés (✕), tant qu'ils restent les mêmes
  let shown = null; // ce que la pastille montre (clé), pour onChange

  const text = h('span', {});
  const keepFocus = (event) => event.preventDefault();
  const ignore = h('button', {
    class: 'icon-btn', type: 'button', onPointerdown: keepFocus, onMousedown: keepFocus, onClick: () => {
      if (!found) return;
      ignored = found.words;
      paint();
      announce(t('ajout.date.ignoree'));
    },
  }, icon('close'));
  const element = h('div', { class: 'date-guess', hidden: true },
    h('span', { class: 'chip chip--accent', role: 'status' }, icon('calendar', 'icon--sm'), text),
    ignore);

  const current = () => (found && found.words !== ignored ? found : null);

  function paint() {
    const now = current();
    element.hidden = !now;
    if (now) {
      const day = now.date ? dueDateLabel(now.date) : '';
      const time = now.time ? timeLabel(now.time) : '';
      const when = day && time ? t('format.echeance.jourHeure', { day, time }) : day || time;
      text.textContent = due ? t('ajout.date.echeance', { date: when }) : when;
      ignore.setAttribute('aria-label', t('ajout.date.ignorer', { words: now.words }));
    }
    const key = now ? `${now.date}|${now.time}` : null;
    if (key !== shown) {
      shown = key;
      onChange(now);
    }
  }

  return {
    element,
    read(value) {
      found = withDay(readDateWords(value));
      if (ignored && found?.words !== ignored) ignored = null;
      paint();
      return current();
    },
    current,
    reset() {
      found = null;
      ignored = null;
      paint();
    },
  };
}
