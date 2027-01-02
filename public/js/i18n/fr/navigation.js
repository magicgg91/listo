// Textes de public/js/tabbar.js et public/js/screens/pc-side.js, en français.
// Chaque nom commence par « navigation. ».

export default {
  // Barre de menu (téléphone) et menu de gauche (ordinateur)
  'navigation.accueil': 'Accueil',
  'navigation.listes': 'Listes',
  'navigation.echeances': 'Agenda',
  'navigation.reglages': 'Réglages',
  // Nom lu du bouton « Réglages » quand une nouvelle version existe (Admin, update-dot.js)
  'navigation.reglages.maj': 'Réglages, mise à jour disponible',
  'navigation.notes': 'Notes',
  // Nom lu de « Agenda » (« Échéances » jusqu'au 1er décembre 2026) avec ses pastilles (deadlines.js,
  // deadlinesLabel) : seulement les nombres non nuls. « en retard » et
  // « aujourd'hui » ne s'accordent pas, mais les formes du pluriel restent
  // là pour une autre langue.
  'navigation.echeances.pastille.retard': { one: 'Agenda, {count} en retard', other: 'Agenda, {count} en retard' },
  'navigation.echeances.pastille.aujourdhui': { one: 'Agenda, {count} aujourd\'hui', other: 'Agenda, {count} aujourd\'hui' },
  'navigation.echeances.pastilles': 'Agenda, {late} en retard, {today} aujourd\'hui',
  'navigation.libelle': 'Navigation',

  // Flèche « < » d'un écran : nom lu, d'après l'écran parent où elle mène
  // (public/js/parents.js, 3 décembre 2026)
  'navigation.retour.accueil': 'Retour à l\'Accueil',
  'navigation.retour.agenda': 'Retour à l\'Agenda',
  'navigation.retour.listes': 'Retour aux listes',
  'navigation.retour.notes': 'Retour aux notes',
  'navigation.retour.projets': 'Retour aux projets',
  'navigation.retour.projet': 'Retour au projet',
  'navigation.retour.depenses': 'Retour aux dépenses',
  'navigation.retour.groupe': 'Retour au groupe',
  'navigation.retour.reglages': 'Retour aux réglages',
  'navigation.retour.compte': 'Retour à Mon compte',
  'navigation.retour.assistants': 'Retour aux assistants IA',
  'navigation.retour.comptes': 'Retour aux comptes',
  'navigation.retour.administration': 'Retour à l\'Administration',
  'navigation.retour.aPropos': 'Retour à « À propos »',

  // Menu de gauche : recherche
  'navigation.recherche.placeholder': 'Rechercher',
  'navigation.recherche.libelle': 'Rechercher une liste',
  'navigation.recherche.effacer': 'Effacer la saisie',
  'navigation.recherche.resultats': 'Listes trouvées',

  // Menu de gauche : entrée fixe « Listes » (lue « Listes, 5 listes »),
  // types de listes (écrans des listes)
  'navigation.listes.nombre': { one: 'Listes, {count} liste', other: 'Listes, {count} listes' },
  'navigation.notes.nombre': { one: 'Notes, {count} note', other: 'Notes, {count} notes' },
  'navigation.types': 'Types',
  'navigation.types.libelle': 'Types de listes',
  'navigation.chargement': 'Chargement…',
  'navigation.recherche.aucune': 'Aucune liste trouvée.',
  'navigation.listes.aucune': 'Aucune liste pour le moment.',

  // Menu de gauche : marque, raccourcis, pied
  'navigation.marque.accueil': ': Accueil',
  // Marque quand l'Accueil est désactivé : le premier écran choisi
  'navigation.marque.ecran': ': {name}',
  'navigation.raccourcis': 'Raccourcis clavier',
  'navigation.raccourcis.infobulle': 'Raccourcis clavier · ?',
  'navigation.nouvelleListe': 'Nouvelle liste',
  'navigation.nouvelleNote': 'Nouvelle note',
  'navigation.role.admin': 'Admin',
  'navigation.role.invite': 'Invité',
  // Projets (docs/cadrage-projets.md, 3.2 et 3.4)
  'navigation.projets': 'Projets',
  // Barre de menu (2 janvier 2027) : « Plus » (les écrans qui n'ont pas de
  // place dans la barre) ; nom lu de « Plus » quand un écran rangé dedans a
  // une pastille
  'navigation.plus': 'Plus',
  'navigation.plus.point': 'Plus, avec du nouveau',
  'navigation.depenses': 'Dépenses',
  'navigation.depenses.nombre': { one: 'Dépenses, {count} groupe', other: 'Dépenses, {count} groupes' },
  'navigation.depenses.nombre.nouveautes': { one: 'Dépenses, {count} groupe, nouveautés', other: 'Dépenses, {count} groupes, nouveautés' },
  'navigation.depenses.groupe.nouveautes': '{name}, nouveautés',
  'navigation.depenses.libelle': 'Mes groupes de dépenses',
  'navigation.depenses.aucun': 'Aucun groupe',
  'navigation.projets.nombre': { one: 'Projets, {count} projet', other: 'Projets, {count} projets' },
  'navigation.projets.nombre.nouveautes': { one: 'Projets, {count} projet, nouveautés', other: 'Projets, {count} projets, nouveautés' },
  'navigation.projets.libelle': 'Mes projets',
  'navigation.projets.aucun': 'Aucun projet',
  'navigation.projet.lu': { one: '{name}, {count} carte', other: '{name}, {count} cartes' },
  'navigation.projet.lu.nouveautes': { one: '{name}, {count} carte, nouveautés', other: '{name}, {count} cartes, nouveautés' },
  'navigation.nouveauProjet': 'Nouveau projet',
};
