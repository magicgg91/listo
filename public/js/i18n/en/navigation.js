// Textes de public/js/tabbar.js et public/js/screens/pc-side.js, en anglais (traduction à l'étape 4).
// Mêmes noms que public/js/i18n/fr/navigation.js.

export default {
  // Barre de menu (téléphone) et menu de gauche (ordinateur)
  'navigation.accueil': 'Home',
  'navigation.listes': 'Lists',
  'navigation.echeances': 'Agenda',
  'navigation.reglages': 'Settings',
  // Nom lu du bouton « Réglages » quand une nouvelle version existe (Admin, update-dot.js)
  'navigation.reglages.maj': 'Settings, update available',
  'navigation.notes': 'Notes',
  // Nom lu de « Échéances » avec ses pastilles (deadlines.js, deadlinesLabel)
  'navigation.echeances.pastille.retard': { one: 'Agenda, {count} overdue', other: 'Agenda, {count} overdue' },
  'navigation.echeances.pastille.aujourdhui': { one: 'Agenda, {count} today', other: 'Agenda, {count} today' },
  'navigation.echeances.pastilles': 'Agenda, {late} overdue, {today} today',
  'navigation.libelle': 'Navigation',

  // Back arrow of a screen: spoken name, after the parent screen it leads to
  'navigation.retour.accueil': 'Back to Home',
  'navigation.retour.agenda': 'Back to the Agenda',
  'navigation.retour.listes': 'Back to lists',
  'navigation.retour.notes': 'Back to notes',
  'navigation.retour.projets': 'Back to projects',
  'navigation.retour.depenses': 'Back to expenses',
  'navigation.retour.groupe': 'Back to the group',
  'navigation.retour.projet': 'Back to the project',
  'navigation.retour.reglages': 'Back to settings',
  'navigation.retour.compte': 'Back to My account',
  'navigation.retour.assistants': 'Back to AI assistants',
  'navigation.retour.comptes': 'Back to accounts',
  'navigation.retour.administration': 'Back to Administration',
  'navigation.retour.aPropos': 'Back to About',

  // Menu de gauche : recherche
  'navigation.recherche.placeholder': 'Search',
  'navigation.recherche.libelle': 'Search lists',
  'navigation.recherche.effacer': 'Clear search',
  'navigation.recherche.resultats': 'Lists found',

  // Menu de gauche : entrée fixe « Listes », types de listes
  'navigation.listes.nombre': { one: 'Lists, {count} list', other: 'Lists, {count} lists' },
  'navigation.notes.nombre': { one: 'Notes, {count} note', other: 'Notes, {count} notes' },
  'navigation.types': 'Types',
  'navigation.types.libelle': 'List types',
  'navigation.chargement': 'Loading…',
  'navigation.recherche.aucune': 'No lists found.',
  'navigation.listes.aucune': 'No lists yet.',

  // Menu de gauche : marque, raccourcis, pied
  'navigation.marque.accueil': ': Home',
  // Marque quand l'Accueil est coupé : le premier écran choisi
  'navigation.marque.ecran': ': {name}',
  'navigation.raccourcis': 'Keyboard shortcuts',
  'navigation.raccourcis.infobulle': 'Keyboard shortcuts · ?',
  'navigation.nouvelleListe': 'New list',
  'navigation.nouvelleNote': 'New note',
  'navigation.role.admin': 'Admin',
  'navigation.role.invite': 'Guest',
  // Projects
  'navigation.projets': 'Projects',
  // Menu bar (2 January 2027): “More” (the screens that do not fit in the
  // bar); spoken name of “More” when a screen inside has a badge
  'navigation.plus': 'More',
  'navigation.plus.point': 'More, something new inside',
  'navigation.depenses': 'Expenses',
  'navigation.depenses.nombre': { one: 'Expenses, {count} group', other: 'Expenses, {count} groups' },
  'navigation.depenses.nombre.nouveautes': { one: 'Expenses, {count} group, new activity', other: 'Expenses, {count} groups, new activity' },
  'navigation.depenses.groupe.nouveautes': '{name}, new activity',
  'navigation.depenses.libelle': 'My expense groups',
  'navigation.depenses.aucun': 'No groups',
  'navigation.projets.nombre': { one: 'Projects, {count} project', other: 'Projects, {count} projects' },
  'navigation.projets.nombre.nouveautes': { one: 'Projects, {count} project, new activity', other: 'Projects, {count} projects, new activity' },
  'navigation.projets.libelle': 'My projects',
  'navigation.projets.aucun': 'No projects',
  'navigation.projet.lu': { one: '{name}, {count} card', other: '{name}, {count} cards' },
  'navigation.projet.lu.nouveautes': { one: '{name}, {count} card, new activity', other: '{name}, {count} cards, new activity' },
  'navigation.nouveauProjet': 'New project',
};
