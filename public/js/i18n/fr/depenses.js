// Textes de la fonction « Dépenses » (public/js/screens/expenses.js,
// expense-group.js, expense-settings.js, expense-parts.js), en français.
// Chaque nom commence par « depenses. ».

export default {
  // Écran « Dépenses » (#/depenses)
  'depenses.titre': 'Dépenses',
  'depenses.chargement': 'Chargement…',
  'depenses.vide.titre': 'Aucun groupe de dépenses',
  'depenses.vide.texte': 'Qui doit combien à qui, après un week-end, une colocation ou un repas.',
  'depenses.nouveau': 'Nouveau groupe',
  'depenses.nombreGroupes': { one: '{count} groupe', other: '{count} groupes' },
  'depenses.nombrePersonnes': { one: '{count} personne', other: '{count} personnes' },
  'depenses.nombreDepenses': { one: '{count} dépense', other: '{count} dépenses' },
  'depenses.carte.actions': 'Actions de {name}',
  'depenses.carte.nouveautes': 'Nouveautés',
  'depenses.carte.personnes': 'Personnes : {names}',
  'depenses.menu.ouvrir': 'Ouvrir',
  'depenses.menu.reglages': 'Réglages du groupe',
  'depenses.menu.supprimer': 'Supprimer le groupe',
  'depenses.annuler': 'Annuler',
  'depenses.enregistrer': 'Enregistrer',

  // Nouveau groupe, nom, devise
  'depenses.nouveau.titre': 'Nouveau groupe',
  'depenses.nouveau.nom': 'Nom du groupe',
  'depenses.nouveau.creer': 'Créer le groupe',
  'depenses.nom': 'Nom',
  'depenses.nomInvalide': 'Donnez un nom au groupe.',
  'depenses.devise': 'Devise',
  'depenses.devise.courantes': 'Courantes',
  'depenses.devise.autres': 'Toutes les devises',
  'depenses.devise.bloquee': 'La devise ne change plus une fois qu\'il y a des dépenses ou des remboursements.',

  // Un groupe ouvert
  'depenses.groupe.actions': 'Actions du groupe',
  'depenses.personnes': 'Personnes',
  'depenses.aucuneDepense': 'Aucune dépense',
  'depenses.introuvable.titre': 'Groupe introuvable',
  'depenses.introuvable.texte': 'Il a été supprimé, ou il ne vous est plus partagé.',
  'depenses.personne.vous': '{name} (vous)',
  'depenses.personne.sansCompte': 'Sans compte',
  'depenses.personne.plusPartage': 'Plus dans le groupe',

  // Réglages du groupe
  'depenses.reglages.titre': 'Réglages du groupe',
  'depenses.reglages.groupe': 'Groupe',
  'depenses.reglages.supprimer': 'Supprimer le groupe',
  'depenses.personne.ajouter': 'Ajouter une personne sans compte',
  'depenses.personne.ajouterBouton': 'Ajouter',
  'depenses.personne.nom': 'Nom',
  'depenses.personne.nomInvalide': 'Donnez un nom.',
  'depenses.personne.nomPris': 'Ce nom est déjà dans le groupe.',
  'depenses.personne.retirer': 'Retirer du groupe',
  'depenses.personne.retirer.question': 'Retirer {name} du groupe ?',
  'depenses.personne.retirer.texte': 'Son nom disparaît du groupe.',
  'depenses.personne.retirer.confirmer': 'Retirer',
  'depenses.personne.retiree': '{name} ne fait plus partie du groupe',
  'depenses.personne.utilisee': 'Impossible de retirer {name} : son nom figure dans des dépenses ou des remboursements.',

  // Supprimer un groupe
  'depenses.supprimer.question': 'Supprimer « {name} » ?',
  'depenses.supprimer.texte': {
    one: 'Le groupe et sa dépense vont dans la corbeille.',
    other: 'Le groupe et ses {count} dépenses vont dans la corbeille.',
  },
  'depenses.supprimer.partage': {
    one: 'Il disparaît aussi pour la personne avec qui il est partagé.',
    other: 'Il disparaît aussi pour les {count} personnes avec qui il est partagé.',
  },
  'depenses.supprimer.corbeille': 'Vous pourrez le restaurer depuis la corbeille pendant 30 jours.',
  'depenses.supprimer.confirmer': 'Supprimer',
  'depenses.supprime': 'Groupe supprimé',
  // Onglet « Dépenses » de la Corbeille (expense-trash.js)
  'depenses.corbeille.intro': 'Vos groupes de dépenses supprimés restent ici 30 jours, puis ils sont effacés.',
  'depenses.corbeille.nombre': { one: '{count} groupe', other: '{count} groupes' },
  'depenses.corbeille.vider.texte': { one: '{count} groupe sera effacé pour de bon.', other: '{count} groupes seront effacés pour de bon.' },
  'depenses.corbeille.definitif.texte': 'Il sera effacé pour de bon, avec ses dépenses et ses remboursements, pour vous et pour les personnes avec qui il était partagé.',
  'depenses.corbeille.restaure': '« {name} » est de retour dans les dépenses.',
  'depenses.corbeille.restaurer.label': 'Restaurer le groupe « {name} »',
  'depenses.corbeille.vide.titre': 'Aucun groupe supprimé',
  'depenses.corbeille.vide.texte': 'Un groupe supprimé reste ici 30 jours.',
};
