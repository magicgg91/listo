// Textes de public/js/repeat.js et public/js/due-time.js (répétition, heure), en français.
// Chaque nom commence par « repetition. ».

export default {
  // Réglage « Se répète » : Jamais, ou « Tous les [N] [unité] » (décision
  // du 3 décembre 2026). L'unité s'accorde avec N (count).
  'repetition.unite.jamais': 'Jamais',
  'repetition.unite.jour': { one: 'jour', other: 'jours' },
  'repetition.unite.semaine': { one: 'semaine', other: 'semaines' },
  'repetition.unite.mois': { one: 'mois', other: 'mois' },
  'repetition.unite.annee': { one: 'an', other: 'ans' },
  // Mot devant le nombre
  'repetition.reglage.avant.jour': 'Tous les',
  'repetition.reglage.avant.semaine': 'Toutes les',
  'repetition.reglage.avant.mois': 'Tous les',
  'repetition.reglage.avant.annee': 'Tous les',
  // Nom lu du nombre et de ses boutons
  'repetition.reglage.nombre.jour': 'Nombre de jours',
  'repetition.reglage.nombre.semaine': 'Nombre de semaines',
  'repetition.reglage.nombre.mois': 'Nombre de mois',
  'repetition.reglage.nombre.annee': 'Nombre d\'années',
  'repetition.reglage.moins': 'Diminuer',
  'repetition.reglage.plus': 'Augmenter',

  // Jours de la semaine : nom court (pastilles) et nom entier
  'repetition.jour.court.lundi': 'Lu',
  'repetition.jour.court.mardi': 'Ma',
  'repetition.jour.court.mercredi': 'Me',
  'repetition.jour.court.jeudi': 'Je',
  'repetition.jour.court.vendredi': 'Ve',
  'repetition.jour.court.samedi': 'Sa',
  'repetition.jour.court.dimanche': 'Di',
  'repetition.jour.lundi': 'lundi',
  'repetition.jour.mardi': 'mardi',
  'repetition.jour.mercredi': 'mercredi',
  'repetition.jour.jeudi': 'jeudi',
  'repetition.jour.vendredi': 'vendredi',
  'repetition.jour.samedi': 'samedi',
  'repetition.jour.dimanche': 'dimanche',
  // Avec l'article (« Toutes les 3 semaines, le lundi et le jeudi »)
  'repetition.jour.le.lundi': 'le lundi',
  'repetition.jour.le.mardi': 'le mardi',
  'repetition.jour.le.mercredi': 'le mercredi',
  'repetition.jour.le.jeudi': 'le jeudi',
  'repetition.jour.le.vendredi': 'le vendredi',
  'repetition.jour.le.samedi': 'le samedi',
  'repetition.jour.le.dimanche': 'le dimanche',

  // Rang dans le mois (« le 1er lundi », « le dernier vendredi »)
  'repetition.rang.premier': '1er',
  'repetition.rang.deuxieme': '2e',
  'repetition.rang.troisieme': '3e',
  'repetition.rang.quatrieme': '4e',
  'repetition.rang.dernier': 'dernier',

  // Phrase sous le choix (fiche) ; count : N de « tous les N » (1 : chaque)
  'repetition.phrase.jour': { one: 'Chaque jour', other: 'Tous les {count} jours' },
  'repetition.phrase.annee': { one: 'Chaque année', other: 'Tous les {count} ans' },
  'repetition.phrase.moisSemaine': 'Le {rang} {jour} de chaque mois',
  'repetition.phrase.mois': { '=1': 'Le 1er de chaque mois', other: 'Le {count} de chaque mois' },
  // Du 29 au 31 (ordinal en anglais : « 29th », « 31st »)
  'repetition.phrase.moisFin': { one: 'Le {count} de chaque mois (ou le dernier jour du mois)', other: 'Le {count} de chaque mois (ou le dernier jour du mois)' },
  'repetition.phrase.semaine': 'Chaque {jours}',
  'repetition.phrase.semaines': { one: 'Toutes les {count} semaines, {jours}', other: 'Toutes les {count} semaines, {jours}' },
  'repetition.phrase.semainesTousJours': { one: 'Toutes les {count} semaines, tous les jours', other: 'Toutes les {count} semaines, tous les jours' },
  // Tous les N mois (N de 2 à 24, dit tel quel : {n}) ; count : le jour du mois
  'repetition.phrase.moisN': { '=1': 'Tous les {n} mois, le 1er', other: 'Tous les {n} mois, le {count}' },
  'repetition.phrase.moisNFin': { one: 'Tous les {n} mois, le {count} (ou le dernier jour du mois)', other: 'Tous les {n} mois, le {count} (ou le dernier jour du mois)' },
  'repetition.phrase.moisNSemaine': { one: 'Tous les {count} mois, le {rang} {jour}', other: 'Tous les {count} mois, le {rang} {jour}' },

  // Pastille de la ligne
  'repetition.pastille.jour': { one: 'Chaque jour', other: 'Tous les {count} jours' },
  'repetition.pastille.annee': { one: 'Chaque année', other: 'Tous les {count} ans' },
  'repetition.pastille.moisSemaine': '{rang} {jour}',
  'repetition.pastille.dernier': 'Dernier',
  'repetition.pastille.mois': { '=1': 'Le 1er', other: 'Le {count}' },
  'repetition.pastille.tousJours': 'Tous les jours',
  'repetition.pastille.semaines': { one: '{count} sem. · {jours}', other: '{count} sem. · {jours}' },
  'repetition.pastille.moisN': { one: '{count} mois · {jour}', other: '{count} mois · {jour}' },

  // Rappels proposés
  'repetition.rappel.aucun': 'Aucun',
  'repetition.rappel.aLHeure': 'À l\'heure',
  'repetition.rappel.quinzeMinutes': '15 min avant',
  'repetition.rappel.trenteMinutes': '30 min avant',
  'repetition.rappel.uneHeure': '1 h avant',
  'repetition.rappel.deuxHeures': '2 h avant',
  'repetition.rappel.veille': 'La veille (24 h avant)',
};
