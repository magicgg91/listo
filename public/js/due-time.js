// Heure d'échéance d'une tâche (décisions du 11 novembre 2026).
// Module partagé par le téléphone et le serveur (server/lists.js,
// server/notify.js) : les mêmes règles partout.
//
// - L'heure est facultative, « HH:MM » sur 24 h (heure locale : celle du
//   téléphone pour l'affichage, celle du serveur, variable TZ, pour les
//   rappels ; la famille vit sur le même fuseau). Elle demande une date.
// - Une tâche avec une heure passe « En retard » dès que l'heure est
//   dépassée (et plus seulement le lendemain).
// - Les rappels (jusqu'à deux, depuis le 4 décembre 2026) ne sont plus
//   ici : la liste commune des tâches, des cartes et des rendez-vous est
//   dans public/js/reminders.js.
//
// Textes : public/js/i18n/fr/repetition.js.

import { getLocale, formatTime } from './i18n.js';

export const DUE_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isDueTime = (value) => typeof value === 'string' && DUE_TIME_RE.test(value);

const two = (n) => String(n).padStart(2, '0');

// Heure actuelle « HH:MM » (heure locale de l'appareil ou du serveur)
export const nowTime = (date = new Date()) => `${two(date.getHours())}:${two(date.getMinutes())}`;

// Heure lisible, dans la langue « locale » (sans elle : celle des écrans ;
// le serveur donne celle du destinataire) : « 9:05 », « 18:30 » en
// français, « 9:05 AM », « 6:30 PM » en anglais
export const timeLabel = (time, { locale = getLocale() } = {}) => (isDueTime(time) ? formatTime(time, { locale }) : '');

// En retard ? Date passée, ou date du jour et heure dépassée
export function isLate(dueDate, dueTime, today, now) {
  if (!dueDate) return false;
  if (dueDate < today) return true;
  return dueDate === today && isDueTime(dueTime) && isDueTime(now) && dueTime < now;
}

// Comparaison de deux échéances (date, puis heure ; à date égale, une
// tâche avec heure passe avant une tâche sans heure)
export function compareDue(aDate, aTime, bDate, bTime) {
  const byDate = String(aDate ?? '').localeCompare(String(bDate ?? ''));
  if (byDate) return byDate;
  const a = isDueTime(aTime) ? aTime : '99:99';
  const b = isDueTime(bTime) ? bTime : '99:99';
  return a.localeCompare(b);
}
