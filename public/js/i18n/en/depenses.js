// Texts of the “Expenses” feature (public/js/screens/expenses.js,
// expense-group.js, expense-settings.js, expense-parts.js), in English.
// Every name starts with “depenses.”.

export default {
  // “Expenses” screen (#/depenses)
  'depenses.titre': 'Expenses',
  'depenses.chargement': 'Loading…',
  'depenses.vide.titre': 'No expense groups',
  'depenses.vide.texte': 'Who owes how much to whom, after a weekend, a flat share or a dinner.',
  'depenses.nouveau': 'New group',
  'depenses.nombreGroupes': { one: '{count} group', other: '{count} groups' },
  'depenses.nombrePersonnes': { one: '{count} person', other: '{count} people' },
  'depenses.nombreDepenses': { one: '{count} expense', other: '{count} expenses' },
  'depenses.carte.actions': 'Actions for {name}',
  'depenses.carte.nouveautes': 'News',
  'depenses.carte.personnes': 'People: {names}',
  'depenses.menu.ouvrir': 'Open',
  'depenses.menu.reglages': 'Group settings',
  'depenses.menu.supprimer': 'Delete group',
  'depenses.annuler': 'Cancel',
  'depenses.enregistrer': 'Save',

  // New group, name, currency
  'depenses.nouveau.titre': 'New group',
  'depenses.nouveau.nom': 'Group name',
  'depenses.nouveau.creer': 'Create group',
  'depenses.nom': 'Name',
  'depenses.nomInvalide': 'Give the group a name.',
  'depenses.devise': 'Currency',
  'depenses.devise.courantes': 'Common',
  'depenses.devise.autres': 'All currencies',
  'depenses.devise.bloquee': 'The currency can\'t change once there are expenses or repayments.',

  // An open group
  'depenses.groupe.actions': 'Group actions',
  'depenses.personnes': 'People',
  'depenses.aucuneDepense': 'No expenses',
  'depenses.introuvable.titre': 'Group not found',
  'depenses.introuvable.texte': 'It was deleted, or it\'s no longer shared with you.',
  'depenses.personne.vous': '{name} (you)',
  'depenses.personne.sansCompte': 'No account',
  'depenses.personne.plusPartage': 'No longer in the group',

  // Group settings
  'depenses.reglages.titre': 'Group settings',
  'depenses.reglages.groupe': 'Group',
  'depenses.reglages.supprimer': 'Delete group',
  'depenses.personne.ajouter': 'Add a person without an account',
  'depenses.personne.ajouterBouton': 'Add',
  'depenses.personne.nom': 'Name',
  'depenses.personne.nomInvalide': 'Give a name.',
  'depenses.personne.nomPris': 'This name is already in the group.',
  'depenses.personne.retirer': 'Remove from the group',
  'depenses.personne.retirer.question': 'Remove {name} from the group?',
  'depenses.personne.retirer.texte': 'Their name disappears from the group.',
  'depenses.personne.retirer.confirmer': 'Remove',
  'depenses.personne.retiree': '{name} is no longer in the group',
  'depenses.personne.utilisee': '{name} can\'t be removed: their name appears in expenses or repayments.',

  // Delete a group
  'depenses.supprimer.question': 'Delete “{name}”?',
  'depenses.supprimer.texte': {
    one: 'The group and its expense go to the trash.',
    other: 'The group and its {count} expenses go to the trash.',
  },
  'depenses.supprimer.partage': {
    one: 'It also disappears for the person it\'s shared with.',
    other: 'It also disappears for the {count} people it\'s shared with.',
  },
  'depenses.supprimer.corbeille': 'You can restore it from the trash for 30 days.',
  'depenses.supprimer.confirmer': 'Delete',
  'depenses.supprime': 'Group deleted',
  // “Expenses” tab of the Trash (expense-trash.js)
  'depenses.corbeille.intro': 'Your deleted expense groups stay here for 30 days, then they are erased.',
  'depenses.corbeille.nombre': { one: '{count} group', other: '{count} groups' },
  'depenses.corbeille.vider.texte': { one: '{count} group will be erased for good.', other: '{count} groups will be erased for good.' },
  'depenses.corbeille.definitif.texte': 'It will be erased for good, with its expenses and repayments, for you and for the people it was shared with.',
  'depenses.corbeille.restaure': '“{name}” is back in expenses.',
  'depenses.corbeille.restaurer.label': 'Restore the group “{name}”',
  'depenses.corbeille.vide.titre': 'No deleted groups',
  'depenses.corbeille.vide.texte': 'A deleted group stays here for 30 days.',
};
