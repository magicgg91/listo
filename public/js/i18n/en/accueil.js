// Textes de public/js/screens/home.js (écran « Accueil »), en anglais.
// Mêmes noms que public/js/i18n/fr/accueil.js.

export default {
  // “Listo has been updated” banner (“What's new”, 10 December 2026)
  'accueil.miseAJour.titre': 'Listo has been updated',
  'accueil.miseAJour.voir': 'See the changelog',
  'accueil.miseAJour.fermer': 'Dismiss this message',
  // En-tête : « Bonjour Gabriel », puis la date du jour (format.js)
  'accueil.bonjour': 'Hello {name}',
  // Toutes les tuiles masquées (barre de menu sur l'Accueil)
  'accueil.aucuneTuile': 'No tiles shown',
  'accueil.choisirTuiles': 'Choose tiles',
  'accueil.chargement': 'Loading…',

  // Tuile « Échéances »
  'accueil.echeances': 'Agenda',
  'accueil.echeances.retard': 'Overdue',
  'accueil.echeances.aujourdhui': 'Today',
  'accueil.echeances.plusTard': 'Later',
  'accueil.echeances.retard.lu': { one: 'Overdue, {count} task', other: 'Overdue, {count} tasks' },
  'accueil.echeances.aujourdhui.lu': { one: 'Today, {count} task', other: 'Today, {count} tasks' },
  'accueil.echeances.plusTard.lu': { one: 'Later, {count} task', other: 'Later, {count} tasks' },
  'accueil.echeances.aucune': 'No due tasks',
  'accueil.agenda.rendezVous': 'Today\'s appointments',
  // Avec des cartes des projets montrés dans Échéances (étape 4 des projets)
  'accueil.echeances.retard.lu.cartes': { one: 'Overdue, {count} task or card', other: 'Overdue, {count} tasks or cards' },
  'accueil.echeances.aujourdhui.lu.cartes': { one: 'Today, {count} task or card', other: 'Today, {count} tasks or cards' },
  'accueil.echeances.plusTard.lu.cartes': { one: 'Later, {count} task or card', other: 'Later, {count} tasks or cards' },

  // Tuile « Listes »
  'accueil.listes': 'Lists',
  'accueil.listes.aucune': 'No lists',

  // Tuile « Notes »
  'accueil.notes': 'Notes',
  'accueil.notes.lu': { one: 'Notes, {count} note', other: 'Notes, {count} notes' },
  'accueil.notes.aucune': 'No notes',

  // « + » dans le titre des tuiles (2 décembre 2026)
  'accueil.plus.agenda': 'New appointment',
  'accueil.plus.listes': 'New list',
  'accueil.plus.notes': 'New note',
  'accueil.plus.carte': 'New card in {name}',

  // Tuile « Compte »
  'accueil.compte': 'Account',
  'accueil.compte.monCompte': 'My account',
  'accueil.compte.notifications': 'Notifications',
  'accueil.compte.reglages': 'Settings',
  'accueil.compte.demandes': 'Account requests',
  'accueil.compte.demandes.lu': {
    one: 'Account requests, {count} pending',
    other: 'Account requests, {count} pending',
  },
  // “Projects” tile
  'accueil.depenses': 'Expenses',
  'accueil.depenses.aucun': 'No groups',
  'accueil.depenses.nombre': { one: 'Expenses, {count} group', other: 'Expenses, {count} groups' },
  'accueil.depenses.lu.plus': '{name}, you are owed {amount}',
  'accueil.depenses.lu.moins': '{name}, you owe {amount}',
  'accueil.depenses.lu.zero': '{name}, settled up',
  'accueil.depenses.choisir': 'Which group?',
  'accueil.plus.depenses': 'New expense',
  'accueil.projets': 'Projects',
  'accueil.projets.aucun': 'No projects',
  'accueil.projets.nouveau': 'New project',
  // Welcome card (no feature in use: a guest, docs/cadrage-comptes.md 4.4)
  'accueil.bienvenue.titre': 'Welcome, {name}',
  'accueil.bienvenue.projets': 'Your account is ready. Enable projects in Settings › Features to see the ones shared with you.',
  'accueil.bienvenue.notes': 'Your account is ready. Enable notes in Settings › Features to see the ones shared with you.',
  'accueil.bienvenue.listes': 'Your account is ready. Enable lists in Settings › Features to see the ones shared with you.',
  'accueil.bienvenue.plusieurs': 'Your account is ready. Enable a feature in Settings › Features to get started.',
  'accueil.bienvenue.aucune': 'Your account is ready. The Admin hasn\'t opened any feature for you yet: they take care of it.',
  'accueil.bienvenue.bouton': 'Open Settings › Features',
  'accueil.projets.aucuneCarte': 'No cards for you',
  'accueil.projets.retard': 'Overdue',
  'accueil.projets.cartes.lu': { one: 'Projects, {count} card for you', other: 'Projects, {count} cards for you' },
  'accueil.projets.cartes.lu.nouveautes': { one: 'Projects, {count} card for you, new activity', other: 'Projects, {count} cards for you, new activity' },
  'accueil.projets.lu.nouveautes': 'Projects, new activity',
  // “Projects” tile, chosen by each person (Settings › Home): “My
  // projects” (one row per project) and “One project”
  'accueil.projets.ligne.cartes': { one: '{count} card', other: '{count} cards' },
  'accueil.projets.ligne.pourVous': '{count} for you',
  'accueil.projets.ligne.lectureSeule': 'read only',
  'accueil.projets.tous': 'All projects',
  'accueil.projets.projet.lu': { one: '{name}, {count} card for you', other: '{name}, {count} cards for you' },
  'accueil.projets.projet.lu.nouveautes': { one: '{name}, {count} card for you, new activity', other: '{name}, {count} cards for you, new activity' },
  'accueil.projets.projet.nouveautes': '{name}, new activity',
  // Column chips of “One project” (buttons, 2 December 2026)
  'accueil.projets.colonnes.autres': { one: 'Open {name} ({count} more column)', other: 'Open {name} ({count} more columns)' },
  'accueil.projets.colonne.ouvrir': { one: 'Open the {column} column of {name} ({count} card)', other: 'Open the {column} column of {name} ({count} cards)' },

  // "Agenda" tile with appointments (step 2 of docs/cadrage-agenda.md):
  // spoken counts, "Today's appointments" rows
  'accueil.agenda.retard.lu': 'Late: {count}',
  'accueil.agenda.aujourdhui.lu': 'Today: {count}',
  'accueil.agenda.plusTard.lu': 'Later: {count}',
  'accueil.agenda.journee': 'All day',
  'accueil.agenda.avec': 'with {names}',
  'accueil.agenda.lieuAvec': '{place} · {people}',
  'accueil.agenda.lu': '{when}, {title}, {details}',
  'accueil.agenda.lu.heure': 'at {start}',
  'accueil.agenda.lu.heures': 'from {start} to {end}',
  'accueil.agenda.lu.journee': 'all day',
  'accueil.agenda.lu.rien': 'appointment',

  // Home à la carte (1 December 2026): the Agenda tile as each person chose
  'accueil.agenda.compte.tout': 'Appointments and tasks',
  'accueil.agenda.compte.rendezVous': 'Appointments',
  'accueil.agenda.compte.taches': 'Tasks and cards',
  'accueil.agenda.demain': 'Tomorrow',
  'accueil.agenda.rdv.aujourdhui.lu': { one: 'Today, {count} appointment', other: 'Today, {count} appointments' },
  'accueil.agenda.rdv.demain.lu': { one: 'Tomorrow, {count} appointment', other: 'Tomorrow, {count} appointments' },
  'accueil.agenda.rdv.plusTard.lu': { one: 'Later, {count} appointment', other: 'Later, {count} appointments' },
  'accueil.agenda.aucunRendezVous': 'No appointments',
  'accueil.agenda.tachesDuJour': 'Today\'s tasks',
  'accueil.agenda.prochains': { one: 'Next', other: 'Next {count}' },
  'accueil.agenda.lu.jour': '{day}, {when}',
  'accueil.agenda.tache.lu': '{title}, {when}, {place}',
  // Lists tile, “Chosen lists”: name and how many are left
  'accueil.listes.liste.lu': '{name}, {progress}',
  'accueil.listes.liste.lu.nouveautes': '{name}, {progress}, new updates',
  // "A list" tile (10 December 2026): first items to do, to tick
  'accueil.liste.plus': 'Add to {name}',
  'accueil.liste.cocher': 'Tick {name}',
  'accueil.liste.autres': { one: '{count} more', other: '{count} more' },
  'accueil.liste.toutAchete': 'Everything is in the cart',
  'accueil.liste.toutFait': 'All done',
  'accueil.liste.lu': { one: '{name}, {count} left', other: '{name}, {count} left' },
  // "A note" tile: the start of its text
  'accueil.note.ouvrir': 'Open the note {name}',
  'accueil.note.vide': 'Empty note',
};
