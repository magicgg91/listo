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
          'Sur le téléphone, « Dépenses » est un bouton de la barre de menu, dans la barre ou dans « Plus » quand tout n\'y tient pas ([[echeances]]), et la tuile « Dépenses » de l\'Accueil y mène aussi. Sur ordinateur, le menu de gauche a une entrée « Dépenses ».',
          'L\'Accueil a une tuile « Dépenses », en bas, sur toute la largeur : vos groupes (cinq au plus), chacun avec votre solde dans sa devise, en vert précédé de « + » quand on vous doit, en rouge précédé de « − » quand vous devez. Une ligne ouvre le groupe ; le titre ouvre l\'écran « Dépenses » ; sans groupe, « Aucun groupe ». Son « + » ajoute une dépense : dans votre seul groupe, ou dans celui que vous choisissez quand vous en avez plusieurs ; sans groupe où ajouter des dépenses, il crée un groupe. Comme les autres tuiles, elle se masque, se déplace et change de largeur dans Réglages, « Accueil ».',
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
          '« + », en haut à droite (« Nouveau groupe » quand vous n\'en avez aucun) : donnez un nom (60 caractères au plus) et choisissez la devise (l\'euro au départ ; les devises courantes en tête, puis toutes les autres). « Personnes » : le nombre de personnes, vous compris (2 au départ), avec « − » et « + ». Chaque autre personne reçoit un nom (“Personne 2”, “Personne 3”…) que vous pouvez changer tout de suite ou plus tard. Le groupe s\'ouvre tout de suite ; vous en êtes la première personne.',
          'Un groupe ouvert montre, en haut, son nom, le nombre de personnes et sa devise (“4 personnes · Euro (€)”), et son menu ⋮ : « Réglages du groupe » et, pour vos groupes, « Supprimer le groupe ».',
          '« Réglages du groupe » : le nom et la devise (propriétaire ; la devise ne change plus une fois qu\'il y a des dépenses ou des remboursements), puis les personnes, chacune avec son rôle ou « Sans compte ». « Nombre de personnes » : « + » ajoute une personne sans compte (“Personne 5”…) ; « − » retire la dernière personne sans compte qui ne figure dans aucune dépense ni aucun remboursement, et reste grisé quand il n\'y en a plus. Touchez une personne sans compte pour la renommer (40 caractères au plus, un nom qui n\'est pas déjà dans le groupe, majuscules et accents ignorés) ou la retirer du groupe ; une personne qui figure dans une dépense ou un remboursement ne peut pas être retirée. « C\'est… », dans la même fenêtre, quand le groupe est partagé avec un compte qui ne figure encore dans aucune dépense : choisissez ce compte, et la personne devient ce compte, sous son prénom, avec ses dépenses. Le propriétaire et les personnes avec le rôle « Peut modifier » gèrent les personnes sans compte.',
          '« Supprimer le groupe » (propriétaire) : le groupe va dans la « Corbeille » des Réglages pour 30 jours, avec ses dépenses ; il disparaît aussi pour les personnes avec qui il est partagé. « Annuler », dans le message qui suit, le remet tout de suite. Dans l\'onglet « Dépenses » de la Corbeille : « Restaurer », « Supprimer définitivement » ou « Vider la corbeille ».',
          'Tout se fait aussi hors ligne : les changements partent dès que le réseau revient.',
        ] },
      ],
    },
    {
      id: 'depenses-ajouter',
      title: 'Ajouter une dépense',
      blocks: [
        'Dans un groupe ouvert, « + » en haut à droite (sur ordinateur, « Nouvelle dépense » ou la touche N) ouvre la fenêtre « Nouvelle dépense ». Le propriétaire, « Peut modifier » et « Contributeur » ajoutent des dépenses ; en « Lecture seule », on les voit seulement.',
        { ul: [
          '« Titre » (100 caractères au plus), « Montant » dans la devise du groupe (“184” ou “184,50”), « Date » (aujourd\'hui au départ), chacun écrit dans son champ.',
          '« Payé par » : vous au départ, ou une autre personne du groupe. « Plusieurs personnes » : un montant par personne ; « Reste à répartir » dit ce qui manque pour faire le total.',
          '« Pour qui », trois façons de partager. « Parts égales » : toutes les personnes sont cochées au départ ; décochez celles qui ne sont pas concernées. « Montants » : un montant par personne (les parts égales du moment au départ) ; « Reste à répartir » doit tomber à zéro. « Parts » : un compteur par personne, 1 au départ (“2 parts” pour qui compte double ; 0 : pas concerné).',
          'La part de chacun s\'affiche en direct à droite. Les centimes qui ne se partagent pas sont donnés un par un, dans l\'ordre des personnes du groupe : le calcul donne le même résultat partout, et la somme des parts fait toujours le total.',
          'Sur le téléphone, la disquette en haut, à côté de la croix, ajoute la dépense (sur ordinateur, « Ajouter la dépense » en bas). C\'est refusé, avec la raison, tant qu\'il manque quelque chose (un titre, un montant, des montants qui ne font pas le total).',
        ] },
        'Le groupe montre en haut le total des dépenses et votre part, puis les dépenses par jour, de la plus récente à la plus ancienne : le titre, qui a payé (“Payé par Hugo”), le montant et votre part (« sans vous » quand vous n\'êtes pas concerné). Touchez une dépense pour la modifier ou la supprimer : le propriétaire et « Peut modifier » pour toutes, « Contributeur » pour celles qu\'il a ajoutées.',
        'En bas de la fenêtre d\'une dépense : qui l\'a ajoutée et quand (“Ajoutée par Léa le 12 décembre 2026 à 20:15”), et qui l\'a modifiée en dernier ; de même pour un remboursement (“Noté par…”, “Modifié par…”). L\'export de vos données ([[exporter]]) a un fichier par groupe.',
      ],
    },
    {
      id: 'depenses-soldes',
      title: 'Soldes et remboursements',
      blocks: [
        'En haut d\'un groupe, à côté du total et de votre part, « Votre solde » : “On vous doit 24,50 €”, “Vous devez 12,00 €” ou “À jour”. Le même solde est sur la carte du groupe, dans l\'écran « Dépenses », et sur ordinateur à côté de chaque groupe, dans le menu de gauche.',
        { ul: [
          'Sur le téléphone, l\'onglet « Soldes » (sur ordinateur, la colonne de droite) montre le solde de chacun : ce qu\'il a payé et remboursé, moins sa part et ce qu\'on lui a remboursé. En vert, on lui doit de l\'argent ; en rouge, il en doit.',
          '« Pour tout régler » : les virements qui remettent tous les soldes à zéro, le moins possible (à chaque tour, la personne qui doit le plus rembourse celle à qui l\'on doit le plus).',
          '« Remboursé », à côté d\'un virement : la fenêtre « Remboursement » s\'ouvre avec de qui, à qui et combien. Changez le montant pour noter un remboursement partiel, puis « Noter le remboursement ». « Nouveau remboursement », sous les virements : un remboursement libre.',
          'Les remboursements sont mêlés aux dépenses, à leur date, avec leur propre icône (“Chloé a remboursé Hugo”). Touchez-en un pour le modifier ou le supprimer : mêmes droits que pour les dépenses.',
        ] },
      ],
    },
    {
      id: 'depenses-partager',
      title: 'Partager un groupe',
      blocks: [
        'Le propriétaire partage un groupe avec d\'autres comptes de Listo : menu ⋮ du groupe, « Partager », ou « Partager avec un compte » dans « Réglages du groupe ». Cochez les personnes, choisissez le droit de chacune, puis « OK ». Il faut être en ligne.',
        { ul: [
          'Chaque compte ajouté devient une personne du groupe, sous son prénom, et voit le groupe, ses dépenses et les soldes. Si une personne sans compte porte déjà ce prénom (“Hugo”, noté à la création du groupe), c\'est elle qui devient ce compte, avec ses dépenses.',
          'Un compte marqué « N\'utilise pas les dépenses » se coche quand même : il compte dans les dépenses et les soldes comme les autres, mais ne voit le groupe, ses nouveautés et ses notifications qu\'une fois les dépenses activées pour lui (pour un invité, ouvertes d\'abord par l\'Admin).',
          '« Peut modifier » : toutes les dépenses, les remboursements et les personnes sans compte. « Contributeur » : ajouter des dépenses et des remboursements, modifier les siens. « Lecture seule » : voir, sans rien changer.',
          'Seul le propriétaire partage, change les droits, renomme ou supprime le groupe. Un compte invité ne partage pas ses groupes : l\'Admin le fait pour lui.',
          '« Quitter le groupe » (menu ⋮ ou réglages) : le groupe disparaît de vos écrans ; vos dépenses y restent, sous votre prénom. Une personne dont le solde n\'est pas nul ne peut pas partir ni être retirée : réglez d\'abord ce qu\'elle doit ou ce qu\'on lui doit.',
        ] },
      ],
    },
    {
      id: 'depenses-notifications',
      title: 'Nouveautés et notifications des dépenses',
      blocks: [
        { ul: [
          'Nouveautés : quand quelqu\'un d\'autre a ajouté, modifié ou supprimé une dépense ou un remboursement depuis votre dernière visite, un point bleu le dit sur la tuile « Dépenses » de l\'Accueil et dans le menu de gauche sur ordinateur. Ouvrir le groupe le marque comme vu, sur tous vos appareils.',
          'Notifications (page Notifications, et le téléphone quand elles y sont activées : [[notifications]]) : les nouvelles dépenses et les nouveaux remboursements d\'un groupe, une ligne par groupe qui se met à jour, et le partage d\'un groupe. Jamais ce que vous faites vous-même, ni un montant.',
          'Menu ⋮ d\'un groupe partagé : « Couper les notifications » (page et téléphone) et « Masquer les nouveautés », indépendants l\'un de l\'autre.',
          'Dépenses désactivées (Réglages, « Fonctions ») : aucune nouveauté ni notification des dépenses, sauf quand on vous partage un groupe : la toucher ouvre Réglages, « Fonctions ».',
        ] },
      ],
    },
    {
      id: 'depenses-lien',
      title: 'Lien public d\'un groupe',
      blocks: [
        'Pour montrer un groupe à une personne sans compte (Paul, par exemple), le propriétaire crée un lien public : « Réglages du groupe », section « Lien public ». Comme pour une liste ou une note : un nom, une durée, un mot de passe facultatif, et 5 liens au plus.',
        { ul: [
          'Le lien montre le groupe en lecture seule : le total, les soldes, « Pour tout régler » (sans bouton) et les dépenses et remboursements, jour par jour. Jamais qui a ajouté quoi, ni les comptes ou leurs droits.',
          'Le lien s\'arrête seul à la fin de sa durée. Il ne mène plus à rien quand le groupe est dans la corbeille, et remarche s\'il est restauré à temps.',
          'Un compte invité ne crée pas de lien public.',
        ] },
      ],
    },
  ],
};
