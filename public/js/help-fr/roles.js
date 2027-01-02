// Guide de Listo en français : chapitre « Rôle par rôle » (voir public/js/help-content.js).
export default {
  id: 'roles',
  title: 'Rôle par rôle',
  blocks: [
    'Sur chaque liste, chacun a un rôle : propriétaire, contributeur (« Peut modifier »), lecture seule, ou visiteur du lien public. L\'Admin, lui, gère les comptes. Le tableau ci-dessous résume qui peut quoi ; les sections qui suivent le détaillent. Une note partagée a les mêmes droits, en plus simple : [[notes-partage]].',
    { who: true },
  ],
  sections: [
    {
      id: 'role-admin',
      title: 'Admin',
      blocks: [
        'Réglages, « Administration » (visible seulement pour un Admin) : trois groupes, « Foyer », « Courses » et « Serveur ». Chaque ligne de « Foyer » et de « Courses » ouvre sa page et dit combien il y en a ; « Serveur » se règle sur place.',
        { sub: 'Page « Comptes »' },
        { ul: [
          '« Ajouter un compte » ([[creer-comptes]]).',
          'Les comptes : Admin et Utilisateurs d\'abord, puis les invités sous « Invités », avec la pastille « Discret ». Sous le prénom : le rôle, puis ce qui est ouvert à un invité (par exemple « Projets », ou « Listes, Projets ») ou retiré à un utilisateur (par exemple « sans projets »), sinon l\'état de la double authentification ; et « … seulement » pour un compte qui se connecte avec le fournisseur d\'identité seulement.',
          'Bouton ⋮ d\'un compte : sa page, avec son « Rôle » et ses « Fonctions autorisées » ([[roles-comptes]]), et sa « Sécurité » : « Réinitialiser le mot de passe », « Désactiver la double authentification », « Désactiver le compte » ou « Réactiver le compte », « Supprimer le compte » s\'il n\'a jamais servi (un compte qui possède un projet, en est membre ou y a écrit a servi).',
          'Rôle : « Utilisateur », « Invité » ou « Admin ». Il reste toujours au moins un Admin actif. Un compte qui devient Admin doit activer la double authentification à sa prochaine action, s\'il se connecte avec son mot de passe ([[double-auth]]).',
          'Gestes sensibles : créer un compte, accepter ou relier une demande de compte, changer un rôle, réinitialiser un mot de passe ou une double authentification, délier un compte du fournisseur, changer sa « Connexion », supprimer un compte. Listo demande d\'abord « Confirmez que c\'est vous » : votre mot de passe (et votre code), ou, connecté avec le fournisseur d\'identité, « Confirmer avec … » chez lui. La confirmation vaut 5 minutes sur cet appareil : les gestes suivants passent sans la redemander.',
          '« Connexion » (seulement avec un fournisseur d\'identité, [[sso-serveur]]) : « Mot de passe ou … » (au départ) ou « … seulement » (… : le nom du fournisseur). Passer à « … seulement » demande confirmation et déconnecte tout de suite ses appareils connectés par mot de passe ; « Réinitialiser le mot de passe » disparaît. Pour un compte « … seulement » qui ne s\'est encore jamais connecté avec le fournisseur, la page le dit : la personne devra y utiliser le même identifiant. Le choix est pâli, avec sa raison, pour votre propre compte (un autre Admin le change), pour le dernier Admin qui se connecte avec son mot de passe (il le garde, pour entrer si le fournisseur est en panne), et quand la connexion par mot de passe est désactivée sur le serveur (`LISTO_LOCAL_LOGIN=off` : tout le monde est déjà « … seulement »).',
        ] },
        { sub: 'Pages « Magasins », « Rayons » et « Articles »' },
        { ul: [
          '« Magasins » : ajouter un magasin « Simple » ou « Multi » (qui regroupe d\'autres magasins), renommer, désactiver, supprimer. Supprimé, ses listes passent sans magasin ; un magasin qui a encore ses propres rayons ne se supprime pas. Le bouton « Numéros d\'allée » d\'un magasin « Simple » ouvre ses numéros d\'allée ([[allees]]).',
          '« Rayons » : groupés par magasin, « Tous les magasins » d\'abord. Ajouter (en choisissant son magasin), renommer, changer de magasin, désactiver, supprimer. Supprimé, ses articles passent « Sans rayon ». Deux magasins peuvent avoir chacun un rayon du même nom ; un rayon de « Tous les magasins » a un nom bien à lui. Un rayon ne va dans un magasin que si aucune liste d\'un autre magasin, ou sans magasin, ne s\'en sert.',
          '« Articles » : la mémoire des noms saisis dans les listes de courses. « Corriger » change un nom partout, « Modifier le rayon » change le rayon habituel, « Retirer » l\'enlève des suggestions.',
        ] },
        { sub: 'Page « Étiquettes des notes »' },
        { ul: [
          'Les étiquettes des notes, communes à tout le foyer ([[notes]]), chacune avec « Utilisée » (posée sur au moins une note) ou « Pas utilisée » : jamais combien de notes, ni lesquelles. Elle reste là même si vous avez désactivé les notes pour vous.',
          'Le crayon renomme l\'étiquette et change sa couleur ; un nom déjà pris par une autre étiquette (majuscules et accents ignorés) est refusé.',
          'La corbeille supprime l\'étiquette, après confirmation : elle est retirée de ses notes, sans toucher aux notes.',
          'Les étiquettes se créent depuis une note, par n\'importe quel compte.',
        ] },
        { sub: 'Bloc « Connexion par un fournisseur d\'identité »' },
        { ul: [
          'La connexion par un fournisseur d\'identité (Authelia, Authentik, Pocket ID…) : l\'activer (« Activer »), son adresse, l\'identifiant et la clé secrète du client, le nom du bouton ; désactivée, seul l\'interrupteur est montré. Pas à pas : [[sso-serveur]].',
          '« Tester » vérifie que Listo joint le fournisseur ; « Enregistrer » demande de confirmer : votre mot de passe Listo (et votre code), ou le fournisseur si vous êtes entré par lui.',
          'Un réglage écrit dans le compose y est verrouillé. La connexion par mot de passe ne se désactive que dans le compose (`LISTO_LOCAL_LOGIN=off`).',
        ] },
        { sub: 'Bloc « Suivi des prix »' },
        { ul: [
          '« Nom du navigateur » : le nom que Listo présente aux boutiques quand il lit la page d\'un souhait, pour toutes les listes d\'envies qui suivent les prix et pour tous les sites ([[suivi-prix]]). Vide, c\'est le nom par défaut de Listo, un navigateur Chrome ordinaire.',
          'Une boutique refuse la page (« Prix pas trouvé pour l\'instant ») ? Ouvrez ce bloc depuis le navigateur que vous utilisez d\'habitude, touchez « Utiliser celui de cet appareil », puis « Enregistrer » : les boutiques voient alors le nom de votre propre navigateur. Valable dès la lecture suivante, sans redémarrer.',
          '« Nom par défaut » vide le champ ; « Enregistrer » revient alors au nom de Listo. Une ligne de 8 à 200 caractères simples.',
        ] },
        { sub: 'Ligne « Abonnement du calendrier »' },
        { ul: [
          '« Abonnement du calendrier » : chaque compte qui utilise l\'« Agenda » peut créer une adresse secrète que le calendrier de son téléphone ou de son ordinateur relit tout seul ([[rendez-vous]]). Désactivé au départ ; l\'interrupteur au bout de la ligne vaut tout de suite, pour tous les comptes.',
          'Désactivé, les adresses déjà créées répondent « introuvable » et le bouton disparaît de l\'« Agenda » ; elles remarchent si vous le réactivez. Pour en arrêter une seule, la personne fait « Nouvelle adresse » ou « Retirer l\'adresse ».',
          'L\'adresse commence par `/agenda/` sur l\'adresse publique de Listo : le proxy doit la laisser passer sans demander de connexion, comme le reste de Listo (un calendrier ne sait pas se connecter). Le jeton n\'est jamais écrit en clair, ni en base ni dans le journal.',
        ] },
        { sub: 'Page « Clés d\'API »' },
        { ul: [
          'L\'API, pour les scripts et les outils, avec une clé créée par chaque compte ([[api-quoi]]). Désactivée au départ ; l\'interrupteur vaut tout de suite, pour tous les comptes. La page montre aussi les clés de chaque compte (jamais la clé elle-même) et les révoque : [[api-admin]].',
        ] },
        { sub: 'Peut / ne peut pas' },
        { ul: [
          'Peut : gérer les comptes, les magasins, les rayons, les articles et les étiquettes des notes, régler la connexion par un fournisseur d\'identité et le nom de navigateur du suivi des prix ; voir s\'il existe une nouvelle version (Réglages › « À propos »).',
          'Ne peut pas : voir le contenu, le nom ou les membres des listes des autres. Un Admin voit une liste seulement si elle est partagée avec lui, avec le droit choisi par son propriétaire. De même pour les notes ([[notes]]) et les projets ([[projets-roles]]).',
          'Connexions d\'assistants IA des autres comptes : voir [[claude-connexions]].',
          'Savoir qu\'une nouvelle version existe : [[version]].',
        ] },
      ],
    },
    {
      id: 'creer',
      title: 'Propriétaire : créer une liste',
      blocks: [
        'Sur « Listes », touchez « + » en haut à droite (sur ordinateur : « Nouvelle liste »). Sur le téléphone, « Nouvelle liste » s\'ouvre dans une feuille par-dessus l\'écran, à la hauteur de ce qu\'elle contient (elle grandit avec « Pour qui ? » ou les options des tâches, puis défile) ; « Enregistrer » reste en bas, la croix ou le retour la referment. Donnez un titre, choisissez le type de liste (« Courses », « Tâches » ou « Envies ») et une icône.',
        { ul: [
          'Liste de courses : choisissez aussi le magasin. Les articles sont classés par rayon, ou par magasin pour un magasin « Multi ».',
          'Liste de tâches : « Options des éléments » active la priorité, l\'échéance et l\'attribution.',
          '« Après l\'ajout » (toutes les listes) : « Rester sur la liste » pour enchaîner les ajouts, ou « Ouvrir la fiche » pour compléter aussitôt ce qui vient d\'être ajouté. Au départ : « Rester sur la liste » pour une liste de courses, « Ouvrir la fiche » pour les autres.',
          'Si le magasin ou le rayon manque, « Nouveau magasin… » ou « Nouveau rayon… » le crée (connexion nécessaire). Un rayon créé ainsi appartient au magasin de la liste (à « Tous les magasins » pour une liste sans magasin).',
        ] },
      ],
    },
    {
      id: 'modifier',
      title: 'Propriétaire : modifier la liste',
      blocks: [
        'Menu ⋮ de la liste, « Modifier » (sur le téléphone, une feuille par-dessus la liste ; la croix ou le retour y ramènent) : le titre, le type, le magasin, l\'icône. Pour une liste de tâches, « Options des éléments » active ou non la priorité, l\'échéance, l\'attribution et les sous-tâches ([[sous-taches]]) ; pour une liste d\'envies, « Priorité ». « Après l\'ajout » choisit entre « Rester sur la liste » et « Ouvrir la fiche ». Seul le propriétaire modifie la liste.',
        { ul: [
          'Changer le type n\'efface rien. Une liste de courses devenue liste de tâches cache ses rayons, son magasin et ses codes-barres ; une liste de tâches devenue liste de courses cache la priorité et l\'échéance. Tout revient si la liste reprend son type d\'origine. Le formulaire le rappelle avant l\'enregistrement.',
          'Changer de magasin : chaque article garde son rayon s\'il sert aussi dans le nouveau magasin, sinon il va dans le rayon du même nom ; à défaut, il passe « Sans rayon ». La fenêtre « Ranger les articles » s\'ouvre alors pour lui choisir un rayon tout de suite (ou plus tard, depuis sa fiche).',
          'La priorité (basse, normale, élevée) est désactivée au départ, pour une liste de tâches comme pour une liste d\'envies. Tout le monde la voit. L\'échéance n\'existe que pour les listes de tâches.',
          'Devenir une liste d\'envies, en revanche, est définitif ([[envies]]).',
        ] },
      ],
    },
    {
      id: 'partager',
      title: 'Propriétaire : partager et choisir les droits',
      blocks: [
        'Menu ⋮ de la liste (ou ⋯ de sa carte), « Partager » : un petit choix s\'ouvre, avec deux lignes qui disent où vous en êtes. « Avec des personnes de Listo » montre avec qui la liste est partagée (“Léa et Zoé”, ou « Seulement vous ») ; « Par un lien temporaire », l\'état des liens publics (« Aucun lien », “Lien actif · expire dans 6 jours”, “3 liens actifs · le premier expire dans 23 heures”…, [[lien-public]]).',
        '« Avec des personnes de Listo » ouvre « Partager avec des personnes » : une ligne par personne. Cochez une personne, puis choisissez son droit au bout de sa ligne ; décochez-la pour la retirer. « OK » enregistre tout d\'un coup et ramène au choix ; la croix ferme sans rien changer. Il faut du réseau.',
        { ul: [
          '« Modifier » (droit « Peut modifier ») : la personne est contributeur ([[role-contributeur]]).',
          '« Lire » (droit « Lecture seule ») : la personne peut seulement lire ([[role-lecture]]). C\'est le choix de départ.',
          'Vous pouvez changer le droit ou retirer une personne à tout moment.',
          'Les autres membres voient « Personnes » à la place de « Partager » : qui partage la liste, avec quel droit, sans rien pouvoir changer.',
        ] },
      ],
    },
    {
      id: 'envies',
      title: 'Propriétaire : liste d\'envies',
      blocks: [
        'Une liste d\'envies rassemble des idées de cadeaux pour une personne, le bénéficiaire. Ses proches peuvent réserver un souhait ([[reserver]]). La surprise est préservée : le bénéficiaire ne voit jamais qu\'un souhait est réservé, ni par qui, ni combien de personnes participent, même si c\'est lui qui a créé la liste ([[role-beneficiaire]]).',
        { ul: [
          '« Pour qui ? » se choisit à la création : « Moi », un autre compte, ou « Une personne sans compte » (un enfant, par exemple). Il ne change plus ensuite, et la liste ne change plus de type.',
          'Une liste de courses ou de tâches peut devenir une liste d\'envies : dans « Modifier la liste », choisissez « Envies », puis « Pour qui ? ». C\'est définitif, il faut du réseau, et rien n\'est effacé : les quantités et échéances sont gardées sans être affichées, les éléments cochés deviennent « Reçus », et ses liens publics sont arrêtés.',
          'Si la liste est pour un autre compte, cette personne en fait partie d\'office, avec « Peut modifier » : elle ajoute ses souhaits elle-même. Dans « Partager avec des personnes », sa ligne est cochée, « Destinataire · Peut modifier », et ne se décoche pas.',
          'Un souhait a un nom, et si l\'on veut un lien (« Ouvrir le lien »), un « Prix indicatif » (dans la monnaie réglée sur le serveur, l\'euro par défaut), une note et une photo.',
          'Dans la liste, un souhait qui a un lien porte au bout de sa ligne un petit bouton rond bleu : le toucher ouvre le site directement, sans ouvrir la fiche. Ce bouton est là pour tous ceux qui voient la liste, et aussi sur le lien public.',
          'Pour retirer le lien d\'un souhait, ouvrez sa fiche et touchez la poubelle rouge au bout d\'« Ouvrir le lien » : le champ se vide et « Annuler » le remet pendant quelques secondes. Le lien n\'est retiré qu\'en enregistrant ; fermer sans enregistrer le garde. La poubelle du haut, elle, supprime le souhait entier.',
          'Cocher un souhait le range dans « Reçus » : seuls le bénéficiaire et le propriétaire le peuvent ; les réservations n\'y sont plus affichées.',
          'Quand la liste est pour quelqu\'un d\'autre, son propriétaire voit qui participe et peut « Retirer » un participant ou « Libérer » le souhait (par exemple si quelqu\'un a quitté la liste). Sur une liste « pour moi », personne ne peut retirer un participant parti ([[faq-orphelin]]).',
          'Une liste d\'envies n\'a pas de copie (« Dupliquer » n\'est pas proposé dans son menu).',
        ] },
      ],
    },
    {
      id: 'suivi-prix',
      title: 'Propriétaire : suivre les prix',
      blocks: [
        'Dans une liste d\'envies, Listo peut relever tout seul le prix d\'un souhait sur la page de son lien, garder l\'historique et prévenir quand il baisse. C\'est une option de la liste, désactivée au départ.',
        { ul: [
          'Pour l\'activer : « Modifier la liste », dans les options des souhaits, interrupteur « Suivre les prix ». Seul le propriétaire le peut. Dessous, « Vérifier le prix » règle la fréquence : toutes les 6 à 48 heures, ou tous les 1 à 30 jours (12 heures au départ). Le prix est aussi vérifié quand vous ajoutez ou changez un lien.',
          'Premier relevé : la fiche du souhait montre « Prix trouvé sur la page », avec d\'où il vient (les informations du produit, les balises de la page…). « Utiliser ce prix » le met dans « Prix indicatif » et le suit ensuite ; « Non merci » garde votre prix, tapé à la main, mais Listo continue de relever la courbe. Vérifiez qu\'il s\'agit bien du bon article.',
          'Ensuite, la carte « Prix suivi » sous le prix montre la dernière variation (“↓ −5,00 € le 20 nov.”, la flèche et le signe, jamais la couleur seule), quand et sur quel site il a été vérifié, et une petite courbe. « Historique » ouvre la courbe en grand et la liste des changements ; seuls les changements de prix sont gardés. L\'icône aux flèches qui tournent, au bout du champ « Prix indicatif », relit la page tout de suite, quel que soit le site et à tout moment, même avant le premier prix (pour qui peut modifier la liste, avec du réseau, 20 fois par heure au plus).',
          '« Prix pas trouvé pour l\'instant » : le site n\'a pas laissé Listo lire la page, ou la page ne donne pas de prix clair dans la monnaie de Listo. Listo réessaie à la vérification suivante ; « Réessayer » le fait tout de suite. En attendant, tapez le prix vous-même. Certains grands sites (Amazon…) refusent parfois les lectures automatiques : l\'Admin peut alors présenter aux boutiques le nom de son propre navigateur (Administration, « Suivi des prix », [[role-admin]]) ; au-delà, cela dépend d\'eux, pas de Listo.',
          '« Prix à taper vous-même » : le site est protégé contre toutes les lectures automatiques (Darty, par exemple, qui demande de prouver qu\'on n\'est pas un robot). Listo ne peut pas y lire le prix et n\'essaie pas de passer cette protection : tapez le prix dans « Prix indicatif ». Listo revérifie quand même à la fréquence de la liste, au cas où le site change.',
          'Dans la liste, un souhait dont le prix a baissé depuis moins de 7 jours porte une pastille verte “↓ −5,00 €”.',
          '« Me prévenir d\'une baisse » se règle pour vous seul, sans rien changer pour les autres : pour toute la liste, dans son menu ⋮ (« Ne plus prévenir des baisses de prix » ou « Prévenir des baisses de prix ») ; pour un souhait, dans sa fiche (« Comme la liste », « Oui » ou « Non »). Au départ, chaque membre est prévenu, le bénéficiaire compris : un prix n\'est pas une réservation. Désactiver la catégorie « Baisses de prix » des notifications arrête tout ([[notif-recevoir]]).',
          'Pour lire la page, c\'est le serveur de Listo qui l\'ouvre, comme le ferait un navigateur : le site du lien voit l\'adresse de votre serveur, jamais rien de vos listes ni de vos comptes. Listo ne garde que le prix et le nom du site, jamais la page. Une liste archivée n\'est plus vérifiée. Les prix relevés ne sont pas dans l\'export de vos données ([[exporter]]).',
        ] },
      ],
    },
    {
      id: 'lien-public',
      title: 'Propriétaire : le lien public',
      blocks: [
        '« Partager » (menu ⋮), puis « Par un lien temporaire », ouvre « Partager par un lien temporaire ». Sans lien, « Créer le lien » crée une adresse que vous envoyez à une personne sans compte. Elle voit la liste en lecture seule ([[role-visiteur]]). Une note a aussi ses liens publics, avec les mêmes règles : « Partager » dans son menu ⋮ ([[notes-partage]]).',
        'Une liste (ou une note) peut avoir jusqu\'à 5 liens, un pour chaque groupe de personnes : la belle-famille, les voisins… La feuille les montre l\'un sous l\'autre, avec leur nom, leur expiration et le nombre de fois où ils ont été ouverts ; « Nouveau lien » en ajoute un. Touchez un lien pour le voir en entier, le copier ou le changer.',
        { ul: [
          'Nom du lien : facultatif, pour le reconnaître (« Belle-famille »). Vous seul le voyez, jamais les visiteurs. Sans nom, il s\'appelle « Lien du » suivi du jour de sa création. « Renommer » le change.',
          'Durée : 1 heure, 24 heures, 7 jours, 30 jours, « Personnalisée » ou « Illimitée ». « Changer la durée » la modifie.',
          '« Protéger par mot de passe » : le mot de passe n\'est affiché qu\'une fois. Notez-le.',
          '« Ouvert 12 fois » : le nombre d\'ouvertures du lien, et le moment de la dernière. Une personne qui le rouvre dans l\'heure ne compte qu\'une fois, et vos propres ouvertures ne comptent pas. Rien ne dit qui l\'a ouvert.',
          'Un lien expiré reste dans la feuille, grisé : « Changer la durée » le fait remarcher, avec la même adresse. Il compte parmi les 5, et il est effacé 30 jours après son expiration.',
          '« Arrêter ce lien » le rend inutilisable tout de suite ; les autres liens continuent.',
          'Liste d\'envies : le visiteur peut aussi réserver un souhait ou participer à un cadeau. Une réservation faite par le lien apparaît avec le prénom donné, suivi de “(lien public)” ; le propriétaire peut la retirer, comme celle d\'un proche.',
        ] },
        { note: 'Ne donnez pas le lien d\'une liste d\'envies à son bénéficiaire : s\'il l\'ouvre sans être connecté à Listo, il verra quels souhaits sont réservés (jamais par qui). Connecté, il ne voit rien des réservations.' },
      ],
    },
    {
      id: 'corbeille',
      title: 'Propriétaire : dupliquer, supprimer, restaurer',
      blocks: [
        { ul: [
          '« Dupliquer » (menu ⋮ de la liste) crée une copie à votre nom, avec ou sans ses articles (tous décochés). La copie est privée : ni les personnes avec qui la liste est partagée, ni le lien public, ni les photos ne sont copiés.',
          'Menu ⋮ de la liste, « Supprimer » : une confirmation rappelle d\'abord ce que contient la liste et avec qui elle est partagée. La liste disparaît alors pour tout le monde, et son lien public s\'arrête.',
          'Une liste supprimée reste 30 jours dans votre « Corbeille » (Réglages, onglet « Listes »), puis elle est effacée pour de bon. Seul son propriétaire l\'y voit ; chaque ligne indique son type, son nombre d\'éléments, le jour de sa suppression et le nombre de jours qui restent.',
          'La « Corbeille » a deux onglets, « Listes » et « Notes » (vos notes supprimées : [[notes]]), et un troisième, « Projets », quand vous utilisez les projets ([[projets-corbeilles]]) ; chacun avec son nombre quand il y en a. Elle s\'ouvre sur « Listes », sauf si seules des notes (ou des projets) y attendent ; l\'onglet choisi reste en revenant en arrière. Si vous avez désactivé les notes (Réglages, « Fonctions ») et que les projets le sont aussi, elle n\'a pas d\'onglets : seulement vos listes.',
          '« Restaurer » la remet telle qu\'elle était, pour toutes les personnes avec qui elle était partagée : éléments, droits de chacun, réglages, photos, réservations. Il faut du réseau. Son lien public ne revient pas : recréez-le si besoin.',
          '« Supprimer définitivement » (la poubelle rouge d\'une ligne) efface la liste tout de suite, avec ses éléments et ses photos ; « Vider la corbeille », en haut, efface toutes les listes affichées. Les deux demandent une confirmation et du réseau, et rien ne revient ensuite : la liste ne peut plus être restaurée.',
          'Le propriétaire ne quitte pas sa liste : il la supprime, ou la laisse.',
        ] },
      ],
    },
    {
      id: 'archives',
      title: 'Propriétaire : archiver une liste',
      blocks: [
        'Une liste dont on n\'a plus besoin pour l\'instant (les cadeaux d\'un Noël passé, les travaux d\'une maison finis…) peut être rangée sans la supprimer.',
        { ul: [
          'Menu ⋮ de la liste (ou « ⋯ » de sa carte dans « Listes »), « Archiver », puis « Archiver » dans la confirmation. Seul le propriétaire archive une liste.',
          'Elle disparaît de « Listes » pour tout le monde (vous et les personnes avec qui elle est partagée) et passe en lecture seule pour tous : plus personne ne coche, n\'ajoute ni ne modifie rien, vous non plus.',
          'Elle ne compte plus nulle part : ni dans l\'Agenda, ni dans les tuiles de l\'Accueil, ni dans les pastilles, les nouveautés, les notifications ou les rappels. Dans une liste d\'envies, plus personne ne réserve.',
          'Son lien public est suspendu : la page dit que le lien n\'existe pas. Il remarche tel quel au désarchivage, s\'il n\'a pas expiré entre-temps.',
          'On la retrouve dans Réglages, « Archives » (juste au-dessus de « Corbeille ») : chaque ligne donne son type, son nombre d\'éléments, le jour où elle a été archivée et par qui ; toucher la ligne ouvre la liste, en lecture seule, avec le bandeau « Archivée · lecture seule ».',
          '« Désarchiver » (dans les Archives, dans le bandeau de la liste ou dans son menu ⋮) la remet dans « Listes », pour tout le monde, telle qu\'elle était : droits de chacun, réglages, lien public. Les rappels passés pendant l\'archivage ne sont pas envoyés en retard.',
          'On peut encore « Dupliquer » une liste archivée (vous, ou une personne qui pouvait la modifier) : pratique pour repartir d\'une liste de l\'an dernier. Vous pouvez aussi la mettre à la corbeille ; les autres personnes peuvent la « Quitter ». Ses personnes ne changent pas tant qu\'elle est archivée.',
          'Un assistant IA voit une liste archivée (marquée comme telle) mais n\'y écrit rien ; il peut l\'archiver ou la désarchiver pour vous, si vous êtes son propriétaire ([[claude]]).',
        ] },
      ],
    },
    {
      id: 'role-contributeur',
      title: 'Contributeur (« Peut modifier »)',
      blocks: [
        { ul: [
          'Peut : cocher, ajouter, modifier et supprimer des articles et leur photo ([[quotidien]]) ; créer un magasin ou un rayon manquant ; « Dupliquer » la liste (la copie lui appartient) ; réserver sur une liste d\'envies (sauf s\'il en est le bénéficiaire).',
          'Ne peut pas : changer le titre, le type ou les options, partager, créer un lien public, supprimer la liste.',
        ] },
        'Quitter : menu ⋮ de la liste, « Quitter ». La liste disparaît de vos listes ; vos articles y restent. Le propriétaire pourra de nouveau la partager avec vous. Il faut du réseau.',
      ],
    },
    {
      id: 'role-lecture',
      title: 'Lecture seule',
      blocks: [
        'La carte de la liste et le haut de la liste portent la mention « Lecture seule ».',
        { ul: [
          'Peut : lire la liste, ses articles et leurs photos (toucher une ligne ouvre son détail) ; trier et rechercher ; réserver un souhait d\'une liste d\'envies ; quitter la liste (menu ⋮, « Quitter »).',
          'Ne peut pas : ajouter, cocher, modifier ou supprimer quoi que ce soit.',
        ] },
      ],
    },
    {
      id: 'role-visiteur',
      title: 'Visiteur du lien public',
      blocks: [
        'Une personne sans compte ouvre le lien qu\'on lui a envoyé, sans rien installer.',
        { ul: [
          'Peut : lire la liste ; toucher un article pour ouvrir sa fiche (quantité, note en entier, rayon ou magasin, état coché, code-barres, photo à agrandir, priorité et échéance si elles sont activées, et la répétition d\'une tâche).',
          'Liste d\'envies : voir les souhaits (nom, note, lien, prix, priorité, photo) et ceux déjà reçus ; « Réserver » un souhait libre, « Participer » à un cadeau ouvert à d\'autres, annuler sa participation. Son prénom lui est demandé une fois. Il voit seulement si un souhait est réservé, jamais par qui ni combien.',
          'Ne peut pas : modifier la liste, voir qui d\'autre a réservé.',
          'Le lien peut demander un mot de passe, et il cesse de fonctionner à son expiration ou quand le propriétaire arrête le partage ([[faq-lien]]).',
        ] },
      ],
    },
    {
      id: 'role-beneficiaire',
      title: 'Bénéficiaire d\'une liste d\'envies',
      blocks: [
        'La personne à qui la liste d\'envies est destinée ajoute ses souhaits (si elle a un compte) et les marque « Reçus ».',
        { ul: [
          'Ne voit jamais : qu\'un souhait est réservé, par qui, combien de personnes participent, ni « Ouvert à d\'autres ». Ni dans la liste, ni dans les nouveautés, ni par un assistant IA ([[claude-envies]]), ni sur la page du lien public quand elle est connectée.',
          'Ne peut pas réserver ses propres souhaits.',
          'Seule une personne qui a la main sur le serveur (fichiers de la base, sauvegardes) pourrait lire une réservation : ne donnez pas cet accès au bénéficiaire si la surprise compte.',
        ] },
      ],
    },
  ],
};
