// Guide de Listo en français : chapitre « API et clés d'API » (voir public/js/help-content.js).
export default {
  id: 'api',
  title: 'API et clés d\'API',
  sections: [
    {
      id: 'api-quoi',
      title: 'À quoi ça sert',
      blocks: [
        'L\'API permet à un script ou à un outil (un tableau de bord, une automatisation, un programme à vous) de lire et d\'écrire dans Listo, sans passer par l\'application. Elle donne accès aux mêmes choses qu\'un assistant IA ([[claude-quoi]]) : listes et éléments, notes, projets et cartes, rendez-vous de l\'Agenda, et quelques statistiques (des nombres seulement).',
        'Un outil s\'y présente avec une clé d\'API, que vous créez dans Listo. Il agit alors avec votre compte et vos droits, jamais plus : ce qu\'il ajoute apparaît à votre nom.',
        'Cet accès n\'existe que si l\'Admin l\'a activé et vous l\'a autorisé ([[api-admin]]). Sinon, la section « Clés d\'API » n\'apparaît pas dans « Mon compte ».',
      ],
    },
    {
      id: 'api-cles',
      title: 'Créer et révoquer une clé',
      blocks: [
        { ol: [
          'Réglages, « Mon compte », section « Clés d\'API », « Mes clés ».',
          'Touchez « Nouvelle clé » et donnez-lui un nom qui dit à quoi elle sert (par exemple “Tableau de bord”).',
          '« Accès » : « Lecture seule » (l\'outil ne fait que lire) ou « Lecture et écriture ».',
          '« Portée » : « Tout le compte », ou « Choisir » pour ne donner que certaines listes et certains projets. Une clé limitée n\'a accès ni aux notes ni à l\'Agenda, et ne crée ni liste ni projet.',
          '« Expiration » : « Jamais », ou une durée ; une clé expirée cesse de marcher.',
          'Touchez « Créer la clé » : la clé s\'affiche une seule fois. Touchez « Copier la clé » et collez-la dans votre outil, puis « Terminé ». Listo ne la garde pas : perdue, il faut en créer une autre.',
        ] },
        'Chaque clé montre son accès, sa portée, sa dernière utilisation et son expiration. La corbeille au bout de la ligne la révoque, après confirmation (« Révoquer ») : les outils qui s\'en servent n\'ont plus accès, tout de suite. Vous pouvez avoir jusqu\'à 20 clés.',
        { note: 'Une clé ouvre votre compte : gardez-la comme un mot de passe. Ne la mettez jamais dans une adresse, dans un message ou dans un fichier partagé. Au moindre doute, révoquez-la et créez-en une autre.' },
      ],
    },
    {
      id: 'api-appeler',
      title: 'Appeler l\'API',
      blocks: [
        'L\'adresse de l\'API est affichée en haut de la page « Clés d\'API » (bouton pour la copier) : c\'est l\'adresse de Listo suivie de `/v1`. La clé va dans l\'en-tête `Authorization`, après `Bearer` ; jamais dans l\'adresse.',
        { sub: 'Les opérations' },
        'Chaque opération s\'appelle par `POST /v1/` suivi de son nom (par exemple `POST /v1/list_lists`), avec un corps JSON qui contient ses arguments (`{}` s\'il n\'y en a pas). La réponse est un objet JSON. `GET /v1` donne la liste complète des opérations, avec leur description, leurs arguments et si elles écrivent (`write`).',
        { code: 'curl -H "Authorization: Bearer lk_…" https://listo.exemple.fr/v1' },
        { code: 'curl -X POST -H "Authorization: Bearer lk_…" -H "Content-Type: application/json" -d \'{}\' https://listo.exemple.fr/v1/list_lists' },
        { code: 'curl -X POST -H "Authorization: Bearer lk_…" -H "Content-Type: application/json" -d \'{"list_id":"…","items":[{"name":"Lait"}]}\' https://listo.exemple.fr/v1/add_items' },
        { table: {
          head: ['Domaine', 'Lire', 'Écrire (clé « Lecture et écriture »)'],
          rows: [
            ['Listes', '`list_lists`, `read_list`, `read_item_photo`', '`add_items`, `set_checked`, `update_items`, `delete_items`, `remove_checked`, `uncheck_all`, `create_list`, `update_list`, `duplicate_list`, `archive_list`, `trash_list`, `hide_frequent_item`, `set_aisle_numbers`, `check_price`, `answer_found_price`, `reserve_item`, `cancel_reservation`, `add_item_photo`, `remove_item_photo`'],
            ['Notes', '`list_notes`, `read_note`, `read_note_photo`', '`create_note`, `append_to_note`, `replace_note_text`, `check_note_task`, `set_note_labels`, `create_label`, `delete_note`, `add_note_photo`, `remove_note_photo`'],
            ['Projets', '`list_projects`, `read_project`, `read_card`, `read_card_photo`', '`create_project`, `update_project`, `duplicate_project`, `trash_project`, colonnes, étiquettes, `create_cards`, `update_cards`, `move_cards`, `duplicate_card`, `check_card_task`, `add_comments`, `update_comment`, `delete_comment`, `delete_cards`, `set_relations`, `add_card_photo`, `remove_card_photo`'],
            ['Agenda', '`list_events`, `read_event`', '`create_event`, `update_event`, `delete_event`, `import_calendar`'],
            ['Dépenses', '`list_expense_groups`, `read_expense_group`', '`add_expense`, `update_expense`, `delete_expense`, `add_repayment`, `update_repayment`, `delete_repayment`, `create_expense_group`, `update_expense_group`, `trash_expense_group`, `manage_expense_person`'],
            ['Rappels', '', '`set_my_reminders`'],
            ['Commun', '`list_trash`', '`restore_from_trash`, `leave_shared`, `set_my_settings`'],
            ['Compte', '`read_inbox`, `read_my_account`', '`mark_inbox_read`, `delete_inbox`, `update_my_account`'],
          ],
        } },
        'Les règles sont celles des assistants IA ([[claude-jamais]]) : jamais effacer pour de bon, vider la corbeille, partager, gérer un lien public ni toucher à la sécurité du compte. Mettre à la corbeille et restaurer sont possibles ; une réservation n\'est jamais lue, seulement faite ou retirée (`reserve_item`, `cancel_reservation`). Une photo s\'envoie en JPEG, en base64, dans le corps (2 Mo au plus) et se lit de même (champ `image`).',
      ],
    },
    {
      id: 'api-stats',
      title: 'Statistiques',
      blocks: [
        '`GET /v1/stats` donne des nombres seulement, pour ce que la clé atteint :',
        { ul: [
          '`lists` : les éléments restant à faire en tout (`items_remaining`) et pour chaque liste (listes archivées exclues) ;',
          '`tasks` : les tâches et cartes datées en retard (`late`), pour aujourd\'hui (`today`) et à venir (`upcoming`), comme la tuile « Agenda » de l\'Accueil ;',
          '`appointments` : les rendez-vous d\'aujourd\'hui (`today`) et des 7 prochains jours, aujourd\'hui compris (`next_7_days`) ;',
          '`projects` : le nombre de cartes de chaque colonne de chaque projet ;',
          '`notes` : le nombre de notes (`count`), corbeille exclue.',
        ] },
        'Une partie que la clé n\'atteint pas vaut `null` : fonction que vous n\'utilisez pas, ou clé limitée à certaines listes et certains projets (notes et Agenda).',
      ],
    },
    {
      id: 'api-erreurs',
      title: 'Réponses et erreurs',
      blocks: [
        'Une erreur répond `{"error": "…"}`, avec un texte en français.',
        { table: {
          head: ['Code', 'Sens'],
          rows: [
            ['200', 'Réussi.'],
            ['400', 'Arguments invalides, ou JSON illisible.'],
            ['401', 'Clé absente, inconnue, expirée ou révoquée.'],
            ['403', 'Opération d\'écriture avec une clé « Lecture seule ».'],
            ['404', 'Opération inconnue ; ou l\'API est désactivée.'],
            ['413', 'Corps trop gros (20 Ko, ou 7 Mo pour l\'ajout d\'une photo).'],
            ['422', 'Opération refusée : liste introuvable, liste archivée, droit insuffisant… Le texte dit pourquoi ; rien n\'a été écrit.'],
            ['429', 'Trop d\'appels : 600 par heure et par clé. L\'en-tête `Retry-After` dit combien de secondes attendre.'],
          ],
        } },
      ],
    },
    {
      id: 'api-admin',
      title: 'Activer l\'API',
      server: true,
      blocks: [
        'L\'API est désactivée au départ. L\'Admin l\'active dans Réglages, « Administration », groupe « Serveur », ligne « Clés d\'API » : l\'interrupteur vaut tout de suite, pour tous les comptes. Désactivée, l\'adresse `/v1` répond « introuvable » (404) et la section disparaît de « Mon compte » ; les clés déjà créées remarchent si on la réactive.',
        'Chaque compte a aussi sa case « Clés d\'API » ([[roles-comptes]]) : cochée au départ pour un utilisateur, décochée pour un invité. Décochée, ses clés cessent de marcher (sans être effacées).',
        'La même page montre les clés de tous les comptes : nom, accès, portée (un nombre de listes ou de projets, jamais leurs noms), dernière utilisation, expiration ; la corbeille révoque une clé. L\'Admin ne voit jamais la clé elle-même : Listo n\'en garde que l\'empreinte.',
        'Proxy : l\'adresse `/v1` passe par le même hôte que Listo et ne doit pas demander de connexion (un script ne sait pas se connecter) ; la clé suffit.',
        'Journal de sécurité (jamais la clé ni un contenu) : `api_key_created`, `api_key_revoked`, `admin_api_keys_changed`, `admin_api_key_revoked`, `api_key_refused` (clé refusée, une ligne par minute et par adresse au plus), `api_key_limited` (limite atteinte), `api_call` (une ligne par appel, avec le nombre de résultats).',
      ],
    },
  ],
};
