// Textes de l'écran « Agenda » (« Échéances » jusqu'au 1er décembre 2026 ;
// public/js/screens/deadlines.js) et de sa vue « Calendrier »
// (public/js/agenda-calendar.js), en français. Chaque nom commence par
// « agenda. ». Les textes de la vue « Liste » gardent leurs noms
// « echeances. » (public/js/i18n/fr/echeances.js).

export default {
  // Choix de la vue, sous le titre (retenu sur l'appareil)
  'agenda.vue.label': 'Vue de l\'agenda',
  'agenda.vue.liste': 'Liste',
  'agenda.vue.calendrier': 'Calendrier',

  // Calendrier : navigation dans les mois
  'agenda.mois.precedent': 'Mois précédent, {month}',
  'agenda.mois.suivant': 'Mois suivant, {month}',
  'agenda.aujourdhui': 'Aujourd\'hui',

  // Nom lu d'un jour de la grille (agenda-calendar.js, dayLabel) :
  // « lundi 23 novembre, aujourd'hui, 2 tâches, 1 en retard »
  'agenda.jour.lu.aujourdhui': 'aujourd\'hui',
  'agenda.jour.lu.rendezVous': { one: '{count} rendez-vous', other: '{count} rendez-vous' },
  'agenda.jour.lu.taches': { one: '{count} tâche', other: '{count} tâches' },
  'agenda.jour.lu.tachesCartes': { one: '{count} tâche ou carte', other: '{count} tâches ou cartes' },
  // « en retard » ne s'accorde pas ; les formes restent pour une autre langue
  'agenda.jour.lu.retard': { one: '{count} en retard', other: '{count} en retard' },
  'agenda.jour.lu.rien': 'rien de prévu',

  // Légende sous la grille (« Rendez-vous » : étape 2 du cadrage)
  'agenda.legende.rendezVous': 'Rendez-vous',
  'agenda.legende.tache': 'Tâche',
  'agenda.legende.tacheCarte': 'Tâche ou carte',
  'agenda.legende.retard': 'En retard',

  // Agenda du jour choisi, sous la grille
  'agenda.jour.titre.aujourdhui': '{day} · aujourd\'hui',
  'agenda.jour.rien': 'Rien ce jour-là',
};
