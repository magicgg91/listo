// Textes de public/js/screens/home.js (écran « Accueil »), en français.
// Chaque nom commence par « accueil. ».

export default {
  // Bandeau « Listo a été mis à jour » (« Quoi de neuf », 10 décembre 2026)
  'accueil.miseAJour.titre': 'Listo a été mis à jour',
  'accueil.miseAJour.voir': 'Voir ce qui change',
  'accueil.miseAJour.fermer': 'Fermer ce message',
  // En-tête : « Bonjour Gabriel », puis la date du jour (format.js)
  'accueil.bonjour': 'Bonjour {name}',
  // Toutes les tuiles masquées (barre de menu sur l'Accueil)
  'accueil.aucuneTuile': 'Aucune tuile affichée',
  'accueil.choisirTuiles': 'Choisir les tuiles',
  'accueil.chargement': 'Chargement…',

  // Tuile « Agenda » (« Échéances » jusqu'au 1er décembre 2026) : mêmes
  // tâches et même choix « Toutes / Les miennes » que l'écran Agenda
  'accueil.echeances': 'Agenda',
  'accueil.echeances.retard': 'En retard',
  'accueil.echeances.aujourdhui': 'Aujourd\'hui',
  'accueil.echeances.plusTard': 'Plus tard',
  'accueil.echeances.retard.lu': { one: 'En retard, {count} tâche', other: 'En retard, {count} tâches' },
  'accueil.echeances.aujourdhui.lu': { one: 'Aujourd\'hui, {count} tâche', other: 'Aujourd\'hui, {count} tâches' },
  'accueil.echeances.plusTard.lu': { one: 'Plus tard, {count} tâche', other: 'Plus tard, {count} tâches' },
  'accueil.echeances.aucune': 'Aucune échéance',
  // « Rendez-vous du jour » sous les trois nombres (étape 2 de l'Agenda)
  'accueil.agenda.rendezVous': 'Rendez-vous du jour',
  // Avec des cartes des projets montrés dans Échéances (étape 4 des projets)
  'accueil.echeances.retard.lu.cartes': { one: 'En retard, {count} tâche ou carte', other: 'En retard, {count} tâches ou cartes' },
  'accueil.echeances.aujourdhui.lu.cartes': { one: 'Aujourd\'hui, {count} tâche ou carte', other: 'Aujourd\'hui, {count} tâches ou cartes' },
  'accueil.echeances.plusTard.lu.cartes': { one: 'Plus tard, {count} tâche ou carte', other: 'Plus tard, {count} tâches ou cartes' },

  // Tuile « Listes » : une ligne par type (lue « Courses, 3 listes »,
  // textes listes.type.lu)
  'accueil.listes': 'Listes',
  'accueil.listes.aucune': 'Aucune liste',

  // Tuile « Notes » : nombre de notes, les dernières modifiées
  'accueil.notes': 'Notes',
  'accueil.notes.lu': { one: 'Notes, {count} note', other: 'Notes, {count} notes' },
  'accueil.notes.aucune': 'Aucune note',

  // « + » dans le titre des tuiles (2 décembre 2026) : noms lus (et
  // info-bulle de l'ordinateur)
  'accueil.plus.agenda': 'Nouveau rendez-vous',
  'accueil.plus.listes': 'Nouvelle liste',
  'accueil.plus.notes': 'Nouvelle note',
  'accueil.plus.carte': 'Nouvelle carte dans {name}',

  // Tuile « Compte »
  'accueil.compte': 'Compte',
  'accueil.compte.monCompte': 'Mon compte',
  'accueil.compte.notifications': 'Notifications',
  'accueil.compte.reglages': 'Réglages',
  'accueil.compte.demandes': 'Demandes de compte',
  'accueil.compte.demandes.lu': {
    one: 'Demandes de compte, {count} en attente',
    other: 'Demandes de compte, {count} en attente',
  },
  // Tuile « Projets » (fonction activée ; docs/cadrage-projets.md, 3.3)
  'accueil.depenses': 'Dépenses',
  'accueil.depenses.aucun': 'Aucun groupe',
  'accueil.depenses.nombre': { one: 'Dépenses, {count} groupe', other: 'Dépenses, {count} groupes' },
  'accueil.depenses.lu.plus': '{name}, on vous doit {amount}',
  'accueil.depenses.lu.moins': '{name}, vous devez {amount}',
  'accueil.depenses.lu.zero': '{name}, à jour',
  'accueil.depenses.choisir': 'Dans quel groupe ?',
  'accueil.plus.depenses': 'Nouvelle dépense',
  'accueil.projets': 'Projets',
  'accueil.projets.aucun': 'Aucun projet',
  'accueil.projets.nouveau': 'Nouveau projet',
  // Invitation (aucune fonction utilisée : un invité, docs/cadrage-comptes.md 4.4)
  'accueil.bienvenue.titre': 'Bienvenue, {name}',
  'accueil.bienvenue.projets': 'Votre compte est prêt. Activez les projets dans Réglages › Fonctions pour voir ceux qu\'on vous partage.',
  'accueil.bienvenue.notes': 'Votre compte est prêt. Activez les notes dans Réglages › Fonctions pour voir celles qu\'on vous partage.',
  'accueil.bienvenue.listes': 'Votre compte est prêt. Activez les listes dans Réglages › Fonctions pour voir celles qu\'on vous partage.',
  'accueil.bienvenue.plusieurs': 'Votre compte est prêt. Activez une fonction dans Réglages › Fonctions pour commencer.',
  'accueil.bienvenue.aucune': 'Votre compte est prêt. L\'Admin ne vous a encore ouvert aucune fonction : il s\'en charge.',
  'accueil.bienvenue.bouton': 'Ouvrir Réglages › Fonctions',
  'accueil.projets.aucuneCarte': 'Aucune carte pour vous',
  'accueil.projets.retard': 'En retard',
  'accueil.projets.cartes.lu': { one: 'Projets, {count} carte pour vous', other: 'Projets, {count} cartes pour vous' },
  'accueil.projets.cartes.lu.nouveautes': { one: 'Projets, {count} carte pour vous, nouveautés', other: 'Projets, {count} cartes pour vous, nouveautés' },
  'accueil.projets.lu.nouveautes': 'Projets, nouveautés',
  // Tuile « Projets » au choix (Réglages › Accueil, 25 novembre 2026) :
  // « Mes projets » (une ligne par projet) et « Un projet »
  'accueil.projets.ligne.cartes': { one: '{count} carte', other: '{count} cartes' },
  'accueil.projets.ligne.pourVous': '{count} pour vous',
  'accueil.projets.ligne.lectureSeule': 'lecture seule',
  'accueil.projets.tous': 'Tous les projets',
  'accueil.projets.projet.lu': { one: '{name}, {count} carte pour vous', other: '{name}, {count} cartes pour vous' },
  'accueil.projets.projet.lu.nouveautes': { one: '{name}, {count} carte pour vous, nouveautés', other: '{name}, {count} cartes pour vous, nouveautés' },
  'accueil.projets.projet.nouveautes': '{name}, nouveautés',
  // Pastilles des colonnes de « Un projet » (boutons, 2 décembre 2026)
  'accueil.projets.colonnes.autres': { one: 'Ouvrir {name} ({count} autre colonne)', other: 'Ouvrir {name} ({count} autres colonnes)' },
  'accueil.projets.colonne.ouvrir': { one: 'Ouvrir la colonne {column} de {name} ({count} carte)', other: 'Ouvrir la colonne {column} de {name} ({count} cartes)' },

  // Tuile « Agenda » avec des rendez-vous (étape 2 du cadrage
  // docs/cadrage-agenda.md) : nombres lus, lignes « Rendez-vous du jour »
  'accueil.agenda.retard.lu': 'En retard : {count}',
  'accueil.agenda.aujourdhui.lu': 'Aujourd\'hui : {count}',
  'accueil.agenda.plusTard.lu': 'Plus tard : {count}',
  'accueil.agenda.journee': 'Journée',
  'accueil.agenda.avec': 'avec {names}',
  'accueil.agenda.lieuAvec': '{place} · {people}',
  'accueil.agenda.lu': '{when}, {title}, {details}',
  'accueil.agenda.lu.heure': 'à {start}',
  'accueil.agenda.lu.heures': 'de {start} à {end}',
  'accueil.agenda.lu.journee': 'toute la journée',
  'accueil.agenda.lu.rien': 'rendez-vous',

  // Accueil à la carte (1er décembre 2026, docs/cadrage-accueil-perso.md) :
  // tuile « Agenda » selon le choix de la personne (agenda-tile.js)
  'accueil.agenda.compte.tout': 'Rendez-vous et tâches',
  'accueil.agenda.compte.rendezVous': 'Rendez-vous',
  'accueil.agenda.compte.taches': 'Tâches et cartes',
  'accueil.agenda.demain': 'Demain',
  'accueil.agenda.rdv.aujourdhui.lu': { one: 'Aujourd\'hui, {count} rendez-vous', other: 'Aujourd\'hui, {count} rendez-vous' },
  'accueil.agenda.rdv.demain.lu': { one: 'Demain, {count} rendez-vous', other: 'Demain, {count} rendez-vous' },
  'accueil.agenda.rdv.plusTard.lu': { one: 'Plus tard, {count} rendez-vous', other: 'Plus tard, {count} rendez-vous' },
  'accueil.agenda.aucunRendezVous': 'Aucun rendez-vous',
  'accueil.agenda.tachesDuJour': 'Tâches du jour',
  'accueil.agenda.prochains': { one: 'Le prochain', other: 'Les {count} prochains' },
  'accueil.agenda.lu.jour': '{day}, {when}',
  'accueil.agenda.tache.lu': '{title}, {when}, {place}',
  // Tuile « Listes », « Des listes choisies » : nom et nombre qui restent
  'accueil.listes.liste.lu': '{name}, {progress}',
  'accueil.listes.liste.lu.nouveautes': '{name}, {progress}, nouveautés',
  // Tuile « Une liste » (10 décembre 2026, maquettes
  // design/accueil-perso/appareils/) : premiers éléments à faire, à cocher
  'accueil.liste.plus': 'Ajouter à {name}',
  'accueil.liste.cocher': 'Cocher {name}',
  'accueil.liste.autres': { one: '{count} autre', other: '{count} autres' },
  'accueil.liste.toutAchete': 'Tout est dans le panier',
  'accueil.liste.toutFait': 'Tout est fait',
  'accueil.liste.lu': { one: '{name}, {count} à faire', other: '{name}, {count} à faire' },
  // Tuile « Une note » : le début de son texte
  'accueil.note.ouvrir': 'Ouvrir la note {name}',
  'accueil.note.vide': 'Note vide',
};
