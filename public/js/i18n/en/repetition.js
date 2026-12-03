// Textes de public/js/repeat.js et public/js/due-time.js (répétition, heure), en anglais (traduction à l'étape 4).
// Mêmes noms que public/js/i18n/fr/repetition.js.

export default {
  // Réglage « Se répète » : Jamais, ou « Tous les [N] [unité] »
  'repetition.unite.jamais': 'Never',
  'repetition.unite.jour': { one: 'day', other: 'days' },
  'repetition.unite.semaine': { one: 'week', other: 'weeks' },
  'repetition.unite.mois': { one: 'month', other: 'months' },
  'repetition.unite.annee': { one: 'year', other: 'years' },
  // Mot devant le nombre
  'repetition.reglage.avant.jour': 'Every',
  'repetition.reglage.avant.semaine': 'Every',
  'repetition.reglage.avant.mois': 'Every',
  'repetition.reglage.avant.annee': 'Every',
  // Nom lu du nombre et de ses boutons
  'repetition.reglage.nombre.jour': 'Number of days',
  'repetition.reglage.nombre.semaine': 'Number of weeks',
  'repetition.reglage.nombre.mois': 'Number of months',
  'repetition.reglage.nombre.annee': 'Number of years',
  'repetition.reglage.moins': 'Decrease',
  'repetition.reglage.plus': 'Increase',

  // Jours de la semaine : nom court (pastilles) et nom entier
  'repetition.jour.court.lundi': 'Mon',
  'repetition.jour.court.mardi': 'Tue',
  'repetition.jour.court.mercredi': 'Wed',
  'repetition.jour.court.jeudi': 'Thu',
  'repetition.jour.court.vendredi': 'Fri',
  'repetition.jour.court.samedi': 'Sat',
  'repetition.jour.court.dimanche': 'Sun',
  'repetition.jour.lundi': 'Monday',
  'repetition.jour.mardi': 'Tuesday',
  'repetition.jour.mercredi': 'Wednesday',
  'repetition.jour.jeudi': 'Thursday',
  'repetition.jour.vendredi': 'Friday',
  'repetition.jour.samedi': 'Saturday',
  'repetition.jour.dimanche': 'Sunday',
  // Avec l'article en français ; sans article en anglais (« on Monday and Thursday »)
  'repetition.jour.le.lundi': 'Monday',
  'repetition.jour.le.mardi': 'Tuesday',
  'repetition.jour.le.mercredi': 'Wednesday',
  'repetition.jour.le.jeudi': 'Thursday',
  'repetition.jour.le.vendredi': 'Friday',
  'repetition.jour.le.samedi': 'Saturday',
  'repetition.jour.le.dimanche': 'Sunday',

  // Rang dans le mois (« le 1er lundi », « le dernier vendredi »)
  'repetition.rang.premier': '1st',
  'repetition.rang.deuxieme': '2nd',
  'repetition.rang.troisieme': '3rd',
  'repetition.rang.quatrieme': '4th',
  'repetition.rang.dernier': 'last',

  // Phrase sous le choix (fiche) ; count : N de « tous les N » (1 : chaque)
  'repetition.phrase.jour': { one: 'Every day', other: 'Every {count} days' },
  'repetition.phrase.annee': { one: 'Every year', other: 'Every {count} years' },
  'repetition.phrase.moisSemaine': 'The {rang} {jour} of every month',
  'repetition.phrase.mois': {
    '=1': 'The 1st of every month',
    '=2': 'The 2nd of every month',
    '=3': 'The 3rd of every month',
    '=21': 'The 21st of every month',
    '=22': 'The 22nd of every month',
    '=23': 'The 23rd of every month',
    '=31': 'The 31st of every month',
    other: 'The {count}th of every month',
  },
  // Du 29 au 31 (ordinal en anglais : « 29th », « 31st »)
  'repetition.phrase.moisFin': {
    '=29': 'The 29th of every month (or the last day of the month)',
    '=30': 'The 30th of every month (or the last day of the month)',
    '=31': 'The 31st of every month (or the last day of the month)',
    one: 'The {count}th of every month (or the last day of the month)',
    other: 'The {count}th of every month (or the last day of the month)',
  },
  'repetition.phrase.semaine': 'Every {jours}',
  'repetition.phrase.semaines': { one: 'Every {count} weeks, on {jours}', other: 'Every {count} weeks, on {jours}' },
  'repetition.phrase.semainesTousJours': { one: 'Every {count} weeks, every day', other: 'Every {count} weeks, every day' },
  // Tous les N mois (N de 2 à 24, dit tel quel : {n}) ; count : le jour du mois
  'repetition.phrase.moisN': {
    '=1': 'Every {n} months, on the 1st',
    '=2': 'Every {n} months, on the 2nd',
    '=3': 'Every {n} months, on the 3rd',
    '=21': 'Every {n} months, on the 21st',
    '=22': 'Every {n} months, on the 22nd',
    '=23': 'Every {n} months, on the 23rd',
    other: 'Every {n} months, on the {count}th',
  },
  'repetition.phrase.moisNFin': {
    '=29': 'Every {n} months, on the 29th (or the last day of the month)',
    '=30': 'Every {n} months, on the 30th (or the last day of the month)',
    '=31': 'Every {n} months, on the 31st (or the last day of the month)',
    one: 'Every {n} months, on the {count}th (or the last day of the month)',
    other: 'Every {n} months, on the {count}th (or the last day of the month)',
  },
  'repetition.phrase.moisNSemaine': { one: 'Every {count} months, on the {rang} {jour}', other: 'Every {count} months, on the {rang} {jour}' },

  // Pastille de la ligne
  'repetition.pastille.jour': { one: 'Every day', other: 'Every {count} days' },
  'repetition.pastille.annee': { one: 'Every year', other: 'Every {count} years' },
  'repetition.pastille.moisSemaine': '{rang} {jour}',
  'repetition.pastille.dernier': 'Last',
  'repetition.pastille.mois': {
    '=1': 'The 1st',
    '=2': 'The 2nd',
    '=3': 'The 3rd',
    '=21': 'The 21st',
    '=22': 'The 22nd',
    '=23': 'The 23rd',
    '=31': 'The 31st',
    other: 'The {count}th',
  },
  'repetition.pastille.tousJours': 'Every day',
  'repetition.pastille.semaines': { one: '{count} wks · {jours}', other: '{count} wks · {jours}' },
  'repetition.pastille.moisN': { one: '{count} mo · {jour}', other: '{count} mo · {jour}' },

  // Rappels proposés
  'repetition.rappel.aucun': 'None',
  'repetition.rappel.aLHeure': 'At the time',
  'repetition.rappel.quinzeMinutes': '15 min before',
  'repetition.rappel.trenteMinutes': '30 min before',
  'repetition.rappel.uneHeure': '1 hour before',
  'repetition.rappel.deuxHeures': '2 hours before',
  'repetition.rappel.veille': 'The day before (24 hours)',
};
