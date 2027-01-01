// Guide de Listo en français : chapitre « Dépenses » (voir public/js/help-content.js).
export default {
  id: 'depenses',
  title: 'Dépenses à partager',
  blocks: [
    'Un groupe de dépenses réunit les personnes d\'un week-end, d\'une colocation ou d\'un repas : chacun note ce qu\'il a payé, et Listo dit qui doit combien à qui. Les personnes d\'un groupe peuvent avoir un compte de Listo ou être un simple nom (“Paul”, sans compte).',
    'La fonction est désactivée au départ, pour chaque compte : rien ne change tant que vous ne l\'activez pas.',
  ],
  sections: [
    {
      id: 'depenses-activer',
      title: 'Activer les dépenses',
      blocks: [
        'Réglages, « Fonctions », « Dépenses » : activez l\'interrupteur. Le choix vaut pour vous seul, sur tous vos appareils. Désactivées de nouveau, les dépenses disparaissent de vos écrans sans rien effacer : vos groupes reviennent quand vous les réactivez. Pour un invité, c\'est l\'Admin qui les ouvre ([[comptes]]).',
        { ul: [
          'Sur le téléphone, la barre de menu ne change pas : on vient aux dépenses par l\'Accueil, et la flèche « Retour à l\'Accueil » de l\'écran « Dépenses » y ramène. Sur ordinateur, le menu de gauche a une entrée « Dépenses ».',
          'La « Corbeille » des Réglages a un onglet « Dépenses ».',
        ] },
      ],
    },
    {
      id: 'depenses-groupes',
      title: 'Créer un groupe, ajouter des personnes',
      blocks: [
        { ul: [
          'Écran « Dépenses » : une carte par groupe, par ordre alphabétique, avec sous son nom le nombre de personnes et de dépenses (“4 personnes · 3 dépenses”), et les pastilles des personnes.',
          '« + », en haut à droite (« Nouveau groupe » quand vous n\'en avez aucun) : donnez un nom (60 caractères au plus) et choisissez la devise (l\'euro au départ ; les devises courantes en tête, puis toutes les autres). Le groupe s\'ouvre tout de suite ; vous en êtes la première personne.',
          'Un groupe ouvert montre, en haut, son nom, le nombre de personnes et sa devise (“4 personnes · Euro (€)”), et son menu ⋮ : « Réglages du groupe » et, pour vos groupes, « Supprimer le groupe ».',
          '« Réglages du groupe » : le nom et la devise (propriétaire ; la devise ne change plus une fois qu\'il y a des dépenses ou des remboursements), puis les personnes, chacune avec son rôle ou « Sans compte ». « Ajouter une personne sans compte » : un nom (40 caractères au plus), qui ne doit pas déjà être dans le groupe (majuscules et accents ignorés). Touchez une personne sans compte pour la renommer ou la retirer du groupe ; une personne qui figure dans une dépense ou un remboursement ne peut pas être retirée. Le propriétaire et les personnes avec le rôle « Peut modifier » gèrent les personnes sans compte.',
          '« Supprimer le groupe » (propriétaire) : le groupe va dans la « Corbeille » des Réglages pour 30 jours, avec ses dépenses ; il disparaît aussi pour les personnes avec qui il est partagé. « Annuler », dans le message qui suit, le remet tout de suite. Dans l\'onglet « Dépenses » de la Corbeille : « Restaurer », « Supprimer définitivement » ou « Vider la corbeille ».',
          'Tout se fait aussi hors ligne : les changements partent dès que le réseau revient.',
        ] },
      ],
    },
  ],
};
