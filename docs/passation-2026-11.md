<!-- Passation d'une conversation claude.ai (8 au 11 novembre 2026), ajoutée au dépôt le 10 novembre 2026 à la demande du propriétaire. Document d'historique et de contexte : il ne remplace ni CLAUDE.md, ni le cahier des charges, ni le kit de design, qui restent la source de vérité. -->

# Listo : application de listes partagées (passation vers Claude Code)

## Contexte et objectif
- Listo est une application web de listes partagées (courses, tâches, envies), mobile-first, gratuite, sans publicité et auto-hébergée. Dépôt public : `magicgg91/listo`. Guide en ligne : https://magicgg91.github.io/listo/
- Propriétaire : non développeur, francophone. Usage : sa famille (comptes) et quelques amis qui testent, surtout sur téléphone, et depuis peu sur ordinateur.
- Dans cette conversation, Claude (hors Claude Code) rédigeait les prompts en français que le propriétaire collait dans Claude Code, relisait en lecture seule la sécurité de chaque PR via `gh api` (sans pouvoir lancer les tests), et aidait au déploiement. Claude Code construisait et ouvrait les PR.
- Période couverte : 8 au 11 novembre 2026 (évolutions MCP, refonte de la documentation, interface ordinateur, notifications push, rangement des réglages).
- Les documents de référence du dépôt (CLAUDE.md, `docs/cahier-des-charges.md`, `design/README.md`, `design/listo.css`, `design/components.html`, `design/maquettes/`) restent la source de vérité. Ce document ne les remplace pas.

## Décisions prises

### MCP (Claude peut lire et modifier les listes), PR #84 à #88
- Deux niveaux d'accord seulement : « Lecture seule » (`lists:read`) et « Lecture et écriture » (`lists:write`, inclut `add_items`, `set_checked`, `update_items`). Raison : modifier est de l'écriture ; trois niveaux étaient inutiles. Les connexions en écriture existantes gagnent `update_items` : accepté par le propriétaire.
- `lists:edit` (ancien troisième niveau, migrations 21 puis 22) est traité comme l'écriture pour la compatibilité (LEGACY_EDIT) et n'est jamais stocké.
- `update_items` modifie nom, quantité, note, priorité, échéance, rayon, magasin (20 éléments au plus, 300 appels par heure et par connexion, validation tout ou rien). `add_items` : 20 au plus, 100 par heure, avec les mêmes options. `set_item_options` supprimé (#87).
- Rayons (listes de courses simples) : `read_list` renvoie `list.aisles` ; magasins (listes « multi ») : `list.stores`. Noms comparés sans accents ni majuscules. Un rayon ou un magasin inconnu refuse tout l'appel et donne les noms valides. Une liste « multi » refuse le rayon, une liste simple refuse le magasin. La réponse indique le rayon ou le magasin obtenu.
- Jamais via MCP : supprimer, créer/renommer/partager des listes, gérer personnes, lien public, corbeille. Les listes d'envies ne donnent jamais de données de réservation.
- Les clients Claude gardent la liste des outils en cache : après une mise à jour, il faut une nouvelle conversation.

### Documentation, PR #89, #92, #94
- Source unique : `public/js/help-content.js`. Les numéros de chapitre sont calculés (ne jamais en écrire à la main) et les ancres viennent de l'identifiant de section. `scripts/guide.js` génère `docs/guide.md` et `site/` ; `scripts/doc-links.js` vérifie les liens.
- Le guide remplace l'ancienne aide intégrée ; sommaire numéroté dépliable, accessible partout. Le site est publié par `.github/workflows/pages.yml` sur GitHub Pages. `docs/exploitation.md` est un document d'exploitation écrit à la main (restauration, mise à jour, journaux, dépannage serveur), hors application et hors site.
- Ordre actuel des chapitres : 1 Présentation, 2 Les possibilités, 3 Installation, 4 Les comptes, 5 Au quotidien, 6 Notifications, 7 Rôle par rôle, 8 MCP Claude, 9 Questions fréquentes et dépannage. La section « Sur ordinateur » est la 5.12.
- Installation : un reverse proxy HTTPS quelconque suffit. Nginx Proxy Manager n'est plus qu'un exemple pas à pas ; aucun exemple Caddy ou Traefik n'a été ajouté, faute d'avoir pu vérifier leur documentation officielle. Le cahier des charges garde NPM là où il décrit le déploiement du propriétaire.
- Trois boutons ronds de 48 px, icône seule, pile verticale en bas à droite au-dessus de la zone de sécurité, dans l'aide et sur le site : Sommaire, Recherche (loupe ; barre collée en haut, compteur, croix, fermeture), Retour en haut (visible après les trois quarts d'un écran). Sur ordinateur, un sommaire fixe à gauche les remplace.
- Exception à la règle du projet « aucun curseur automatique » : seulement après un geste explicite dont le but est d'écrire (loupe, touches `/` et `A`). Elle est tracée dans `test/focus.test.js`.

### Interface ordinateur, PR #93 (étape 1) et #94 (étapes 2 à 4)
- Bascule à 1 024 px (classe `app--pc`) : deux zones (menu à gauche de 240, 300 ou 320 px selon la largeur, colonne centrale de 860 px au plus). Sous 1 024 px, le téléphone ne doit jamais changer (contrôle par captures avant/après identiques au pixel près).
- Styles dans la section 16.14 de `design/listo.css` ; maquettes dans `design/maquettes/pc-A/` (exclues de l'image Docker).
- Étape 2 : fiche d'un article et partage en panneau latéral ; confirmations, « Nouvelle liste » et « Modifier la liste » en fenêtre centrée ; panneau « Partager la liste » (propriétaire : gère personnes et lien ; les autres : liste « Personnes » en lecture seule) ; focus piégé, Échap, reste de la page inactif.
- Étape 3 : 17 raccourcis (`?`, `N`, `/`, `,`, `[` `]`, `P`, `A`, flèches, Espace, Entrée, `E`, Suppr, Ctrl+Z, Ctrl+Entrée, `S`, Échap, menu de ligne) ; aucun raccourci à une touche pendant la saisie ; désactivables dans Réglages (WCAG 2.1.4, réglage par appareil) ; un raccourci n'existe que si le bouton correspondant existe pour le rôle. Ctrl+Z annule suppression, cochage et modification (20 par liste, oubliées au rechargement, hors ligne compris, rien n'est écrasé si l'article a changé entre-temps) ; ne s'annulent pas : ajout, photo, réservation, actions sur toute la liste, réglages de liste, partage.
- Écarts avec la maquette acceptés de fait (PR fusionnée) : Tab passe par chaque bouton (pas de « un seul arrêt de Tab par liste » ; pas de roving tabindex), et la Corbeille ainsi que « Mon compte » gardent la présentation téléphone dans la colonne de droite.
- Rangement des réglages (PR #98) : identique à celui du téléphone. Le thème, Connexions Claude, Sécurité et « Cet appareil » sont dans « Mon compte » ; Réglages sur ordinateur contient Compte, Clavier (« Raccourcis à une touche »), Administration, Notifications, Listes, Aide (avec en plus « Raccourcis clavier »), À propos, Se déconnecter. Sur ordinateur seulement, la section s'appelle « Cet appareil » (et « Réinitialiser les données de cet appareil »). La ligne s'appelle « Aide » partout.

### Notifications push, PR #95, #96, #97, #99 (toutes fusionnées)
- Code maison sans dépendance : `node:crypto`, RFC 8291 (chiffrement) et 8292 (VAPID), testés avec les exemples officiels des RFC. La RFC 8291 contient une coquille connue (145 octets annoncés, 144 réels), notée dans le test.
- Fonction facultative, désactivée par défaut : `LISTO_PUSH=on` (ligne en commentaire dans les exemples de compose). Désactivée : aucune clé, aucune requête sortante, routes `/api/push/…` en 404. C'est la troisième exception à « aucune donnée envoyée ailleurs que sur votre serveur » (avec le scan de codes-barres et la vérification de version) : Apple, Google, Mozilla ou Microsoft voient l'heure, la taille et l'appareil, pas le contenu.
- Clés VAPID dans `secrets/vapid.json` (droits 600, jamais dans le dépôt), à sauvegarder avec la clé secrète. Perdues : les appareils se réabonnent à la prochaine ouverture. Sujet VAPID = `LISTO_PUBLIC_URL`, jamais une adresse e-mail.
- Anti-SSRF : https seulement, ni IP, ni port, ni identifiant dans l'adresse ; hôtes autorisés `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com` (relevés dans les documentations officielles) ; aucune redirection suivie ; délai de 10 s ; réponse lue sur 4 Ko au plus ; contrôle refait à chaque envoi.
- Abonnement lié à un compte et à la session de l'appareil (suppression en cascade), 10 appareils au plus par compte. Une adresse déjà utilisée par un autre compte encore connecté est refusée (409) sans retirer ses notifications. Au démarrage, l'appli se réabonne seule si le même compte l'avait activé et que l'autorisation est donnée.
- Quatre catégories, activables séparément pour tous les appareils du compte : modifications des autres (ajout, modification, coche ; regroupées sur 60 s par personne et par liste ; ni décoche ni suppression ; rien si la liste a déjà été vue) ; envies (réservation ou participation) ; partage (ajouté à une liste, droit changé) ; échéances (résumé quotidien à 8 h, heure du serveur via `TZ`, envoi tardif au redémarrage avant midi sinon rien ; seulement les listes de tâches avec échéance activée).
- Contenu neutre par défaut ; « Afficher le détail dans la notification » (nom des éléments) est un choix personnel désactivé au départ. Plafond de 30 notifications par personne et par heure. Jamais de notification à l'auteur de l'action (une action de Claude compte pour le compte qui l'a autorisé). Aucun message silencieux (exigence d'Apple). Format Declarative Web Push (iOS 18.4 et après), même JSON lu par `sw.js` ailleurs.
- Confidentialité des envies (règle critique) : le bénéficiaire (compte destinataire, ou propriétaire pour « Moi ») ne reçoit jamais rien issu d'une réservation ou d'une participation, ni les ajouts ou modifications des autres dans sa propre liste ; il reçoit seulement la notification de partage (on l'a ajouté à la liste). `server/reservations.js` reste le seul lecteur des réservations et fournit la liste des destinataires ; `server/notify.js` ne lit jamais ces tables. Les réservations passent par une file d'envoi à part. Le test « TEST FORT » compare deux foyers identiques, avec et sans réservations.
- Regroupement Nouveautés et Notifications (PR #99) : un seul écran Réglages › Notifications, en deux parties (« Dans l'application » : Nouveautés et « Signaler les éléments cochés », déplacés depuis Mon compte ; « Sur cet appareil » : interrupteur, état, test, puis catégories et détail valables pour tous les appareils). Menu ⋮ d'une liste : deux options indépendantes, « Masquer/Afficher les nouveautés de cette liste » et « Couper/Réactiver les notifications de cette liste » (la seconde seulement si `LISTO_PUSH` est activé). En base, les deux sourdines restent séparées (`list_reads.muted` et `push_list_mutes`).

## Contraintes et préférences
- Rappel de CLAUDE.md (non recopié en entier) : interface en français uniquement ; HTML, CSS et JavaScript natifs en modules ES, sans framework ni compilation ; icônes du sprite fourni ; Node/Express, better-sqlite3 et `qrcode` seulement (toute autre dépendance : la signaler, argumenter, attendre la décision) ; `textContent` jamais `innerHTML` ; CSP stricte, aucun style ni script inline ; SQL paramétré ; droits revérifiés par le serveur sur chaque requête ; un seul conteneur Docker, derrière un reverse proxy, port publié sur le réseau local seulement.
- Flux Git : mettre `dev` à jour depuis `main` (merge commit) ; travailler et pousser sur `dev` ; PR `dev` vers `main` à la fin ; ne jamais pousser sur `main` ; le propriétaire fusionne. Une seule PR ouverte par branche : si une PR `dev` vers `main` est déjà ouverte, s'arrêter et le dire. Messages de commit en français, courts. Attribution des commits et PR comme indiqué par l'environnement.
- Façon de travailler : au début, un plan court ; à la fin, suite de tests complète, résumé en langage simple, ce qui n'a pas pu être vérifié, puis arrêt et attente de la validation. Code simple, commenté en français. En cas d'ambiguïté ou de contradiction entre cahier des charges et maquettes : poser la question.
- Version du service worker (`public/sw.js`) à incrémenter à chaque changement de fichier servi ; tout nouveau fichier JS ou CSS servi s'ajoute à `APP_FILES`.
- Le téléphone ne doit pas changer pendant le travail sur l'ordinateur : contrôle avant/après par captures, différences expliquées une à une (bruit connu : adresse du lien public tirée au hasard).
- Ne jamais affirmer un test ou une vérification qu'on n'a pas faite. Dire ce qui n'est pas vérifiable (vrais iPhone et Android, lecteurs d'écran, vrai clavier AZERTY, Firefox et Safari).
- Style du propriétaire : réponses en français, concises, en langage simple, sobres. Il ne veut pas de rappels sur des tâches en attente. Il veut un prompt seulement quand il en demande un ; un seul prompt quand il dit « 1 seul prompt ». Annonces de nouveautés pour ses proches : trois courts paragraphes en phrases simples (nouveauté principale, guide avec lien, Claude), sans lister ce qui ne change pas, sans détail technique, puis « Si vous ne voyez pas les changements, fermez complètement l'application puis rouvrez-la. »
- Claude (cette conversation) ne modifie jamais CLAUDE.md lui-même. Claude Code propose les changements au propriétaire.

## État actuel
- PR fusionnées dans cette période : #84, #86, #87, #88 (MCP), #89, #92 (documentation et site), #93 (PC étape 1), #94 (guide : proxy, ordre, boutons ; PC étapes 2 à 4), #95, #96, #97 (notifications étapes 1 à 3), #98 (rangement des réglages), #99 (regroupement Nouveautés et Notifications). Dernier relevé de Claude Code : 894 tests passent (je n'ai pas pu les lancer ; relue en lecture seule).
- Migrations jusqu'à la 23 (tables des notifications : abonnements, préférences, sourdines par liste, résumé du jour).
- Vérifications faites par le propriétaire sur appareils : notification test reçue sur iPhone ; notifications de création de liste, de partage, d'ajout et de coche (après 60 s), de réservation par un autre : reçues ; le bénéficiaire d'une liste d'envies ne reçoit rien lors d'une réservation (scénario 6 du point 44 de `docs/developpement.md`) : OK.
- Notification test non reçue sur Firefox sous macOS. Le serveur avait reçu un succès du service de Mozilla (message « envoyée », rien dans les journaux). Cause non trouvée. Pistes données : ancien service worker encore actif (fermer Firefox complètement puis rouvrir, réactiver l'interrupteur), autorisation de Firefox dans les réglages de macOS, mode Concentration, console du service worker via `about:debugging#/runtime/this-firefox`. Le propriétaire testera sur un autre PC.
- Non encore observé : le résumé des échéances de 8 h (point 45 de `docs/developpement.md`).
- Cause de la disparition du bouton « Sommaire » (signalée par le propriétaire) non trouvée. Hypothèses de Claude Code : site sans `<dialog>` (corrigé) ; ancienne version du service worker en cache sur un téléphone (Réglages › À propos montre la version).

## Reste à faire (du plus prioritaire au moins prioritaire)
1. Observer le résumé des échéances du matin (une seule fois, tâches du jour et en retard) et vérifier qu'un bénéficiaire de liste d'envies n'en reçoit aucun issu de cette liste.
2. Tester les notifications sur Android (Chrome) et sur un autre ordinateur ; trancher le cas Firefox/macOS (voir pistes ci-dessus). Les listes d'essais manuels sont aux points 42 à 45 de `docs/developpement.md`.
3. Tester sur Firefox réel l'Espace sur une case ou un bouton de ligne (raccourci Espace = cocher) : risque de double déclenchement (coche puis décoche, ou ouverture de la fiche). Le code ne bloque que le relâchement sur `.item__body`. À confirmer ; correction envisagée : bloquer le relâchement sur tous les boutons de la ligne.
4. Dependabot : PR #90 et #91 (mises à jour de dépendances) et alerte #1 : état actuel inconnu, un prompt avait été donné pour l'alerte, résultat non connu (l'alerte n'a pas pu être lue depuis cette conversation).
5. Audit de confidentialité du dépôt public : demandé puis reporté par le propriétaire (« On verra ça après »).
6. Vérifications sur de vrais appareils et navigateurs (iPhone, Android, VoiceOver, TalkBack, clavier AZERTY, Safari, Firefox) listées dans `docs/developpement.md`.
7. Petits restes sans urgence : commentaire obsolète « Signaler cette liste » dans `public/js/screens/list-actions.js` ; troncature du texte des notifications par tranches de 50 caractères pouvant couper un emoji ; groupes « modifications » de 60 s gardés en mémoire (perdus à un redémarrage) ; un visiteur du lien public peut déclencher des notifications aux membres (borné par les limites visiteurs et le plafond de 30 par heure) ; captures PNG 08a de `design/maquettes/pc-A` montrent l'ancien rangement des Réglages (note dans le README de la maquette).

## Questions ouvertes
- Fenêtre de regroupement des modifications : 60 s. Le propriétaire a trouvé le délai normal après essai ; raccourcir (par exemple 20 s) était proposé. À confirmer s'il le souhaite.
- Résumé des échéances : limite de midi pour l'envoi tardif au redémarrage ; proposée par Claude Code et passée avec la fusion. À confirmer.
- Notifier aussi la décoche et la suppression : non retenu pour l'instant ; à décider si le propriétaire le demande.
- Section « Cet appareil » de Mon compte et pages Corbeille / Mon compte sur ordinateur : tranché le 6 décembre 2026 (variante A des maquettes) : « Mon compte » en deux colonnes à partir de 1 200 px, Corbeille en tableau ; voir le cahier des charges, « Sur ordinateur ».
- Navigateurs Samsung Internet, Opera, Brave : aucune documentation officielle trouvée ; supposés passer par l'adresse de Google (déjà autorisée). À confirmer par essai.
- Pages GitHub : réglage « Settings › Pages › Source : GitHub Actions » à faire par le propriétaire ; non confirmé dans cette conversation (il diffuse pourtant le lien).
- Annonce aux proches : deux versions rédigées (voir plus bas) ; envoi non confirmé.
- Relecture de sécurité des PR en lecture seule : faite jusqu'ici par Claude dans cette conversation ; à décider si Claude Code la fait lui-même ou si le propriétaire veut une relecture séparée.

## Fichiers et livrables
- Tout le code, les documents et les maquettes produits sont dans le dépôt `magicgg91/listo` (branche `main` après fusion). Rien à récupérer ailleurs, sauf ce qui suit.
- Fichiers clés : `docs/cahier-des-charges.md`, `docs/developpement.md` (vérifications manuelles points 42 à 45), `docs/exploitation.md`, `docs/guide.md` (généré), `site/` (généré), `public/js/help-content.js` (source du guide), `server/push.js`, `server/webpush.js`, `server/notify.js`, `server/routes/push.js`, `public/js/push.js`, `public/js/shortcuts.js`, `public/js/undo.js`, `public/js/screens/notifications.js`, `public/js/screens/share-panel.js`, `design/listo.css` (section 16.14), `design/README.md`, `design/maquettes/pc-A/`, `test/` (dont `notify.test.js`, `push.test.js`, `webpush.test.js`, `compose-params.test.js`).
- Le kit de design `listo-pc-A.zip` (PROMPT.md, captures, `listo-pc-A.css`, `icons-pc.svg.html`, `shortcuts.example.js`, `reference-A.html`) a été fourni par le propriétaire à Claude Code ; sa copie utile est dans `design/maquettes/pc-A/`. À conserver côté propriétaire si le zip d'origine l'intéresse.
- Les prompts écrits dans cette conversation ont été exécutés ; leurs effets sont dans le dépôt. Les prompts Dependabot et d'audit de confidentialité datent d'avant la partie visible de cette conversation : leur texte n'est pas ici (à recréer au besoin).
- À sauvegarder avant d'archiver cette conversation : rien d'indispensable (le dépôt contient tout). Ces deux textes d'annonce, au cas où :

  Annonce 1 (retenue par le propriétaire pour l'interface et le guide) :
  Nouveautés de Listo
  Listo a une toute nouvelle interface sur pc : menu des listes à gauche, panneaux latéraux, raccourcis clavier.
  Le guide a été entièrement refait. Il est disponible dans l'application et en ligne : https://magicgg91.github.io/listo/
  Claude peut désormais consulter et modifier vos listes, y ajouter des éléments/articles, les cocher et les modifier, en les rangeant dans le bon rayon ou le bon magasin pour les courses.
  Si vous ne voyez pas les changements, fermez complètement l'application puis rouvrez-la.

  Annonce 2 (notifications, proposée, envoi non confirmé) :
  Nouveautés de Listo
  Listo peut maintenant vous envoyer des notifications : quand quelqu'un modifie une liste partagée, vous ajoute à une liste ou réserve une envie, et chaque matin avec vos tâches du jour. Elles se règlent dans Réglages › Notifications, et chacun choisit celles qu'il veut recevoir.
  Sur iPhone, ajoutez d'abord Listo à l'écran d'accueil, puis ouvrez-le depuis son icône avant de les activer. Tout est expliqué dans le guide : https://magicgg91.github.io/listo/
  Pour celles et ceux qui hébergent Listo : les notifications sont désactivées par défaut. Pour les activer, ajoutez la ligne LISTO_PUSH=on dans la section environment de votre docker-compose.yml, puis redémarrez le conteneur. Pensez aussi à régler TZ (par exemple TZ=Europe/Paris) pour que le résumé du matin parte à 8 h.
  Si vous ne voyez pas les changements, fermez complètement l'application puis rouvrez-la.

## Extrait pour CLAUDE.md
- Rangement des réglages : identique sur téléphone et ordinateur. Thème, Connexions Claude, Sécurité dans « Mon compte » ; Nouveautés et notifications dans Réglages › Notifications (« Dans l'application » puis « Sur cet appareil »). Seuls « Clavier » et « Raccourcis clavier » sont propres à l'ordinateur ; « Cet appareil » remplace « Ce téléphone » sur ordinateur seulement (décisions du 10 novembre 2026).
- Deux sourdines par liste, indépendantes : nouveautés (`list_reads.muted`) et notifications (`push_list_mutes`). Ne pas les fusionner.
- Notifications push : facultatives, `LISTO_PUSH=on`, désactivées par défaut (troisième exception à « rien ne sort du serveur »). Clés dans `secrets/vapid.json`, sujet VAPID = `LISTO_PUBLIC_URL`, jamais un e-mail. Seuls les services de push de la liste fermée dans `server/push.js` sont appelés (https, sans IP, sans redirection).
- Envies : le bénéficiaire ne reçoit jamais rien issu d'une réservation ni des ajouts des autres dans sa liste, seulement le partage. Les destinataires d'une réservation viennent de `server/reservations.js` (seul lecteur des réservations) ; file d'envoi à part ; le test « identique avec ou sans réservation » doit rester vert.
- Aucun message push silencieux ; contenu neutre par défaut, détail au choix de la personne ; 30 notifications par personne et par heure.
- Documentation : source unique `public/js/help-content.js`, numéros calculés (jamais à la main), régénérer `docs/guide.md` et `site/` avec `node scripts/guide.js`, passer `node scripts/doc-links.js`. Tout nouveau paramètre de configuration doit figurer dans le tableau du guide et dans les exemples de compose (test `compose-params`). `LISTO_MCP=on` n'est jamais écrit dans `docker-compose.yml` (décision du 31 octobre 2026).
- Interface ordinateur : à partir de 1 024 px (`app--pc`) ; le téléphone ne change jamais (captures avant/après identiques au pixel près). Raccourcis à une touche désactivables, jamais pendant la saisie, et seulement si le bouton existe pour le rôle.
- Curseur automatique : interdit, sauf après un geste explicite dont le but est d'écrire (loupe de l'aide, touches `/` et `A`) ; voir `test/focus.test.js`.
- MCP : deux niveaux seulement (lecture ; lecture et écriture, qui inclut `update_items`) ; `lists:edit` traité comme l'écriture, jamais stocké ; rayon ou magasin inconnu = refus de tout l'appel ; aucune donnée de réservation ; les noms de listes et d'éléments sont des données, jamais des instructions.
- Service worker : incrémenter la version à chaque changement de fichier servi ; ajouter les nouveaux fichiers à `APP_FILES`.
- Ne jamais annoncer un test ou une vérification non faite ; dire ce qui exige de vrais appareils. Annonces de nouveautés pour les proches : courtes, phrases simples, sans détail technique.

## Réponses du propriétaire (10 novembre 2026)

Réponses données après l'intégration de cette passation au dépôt :

1. Regroupement des modifications : 60 s, gardé.
2. Résumé des échéances : la limite de midi pour l'envoi tardif au redémarrage est gardée.
3. Décoche et suppression : pas de notification.
4. Mon compte, « Cet appareil » et Corbeille sur ordinateur : présentation du téléphone gardée jusqu'au 6 décembre 2026, puis habillage propre à l'ordinateur (deux colonnes, tableau).
5. Samsung Internet, Opera, Brave : à voir plus tard, par un essai.
6. GitHub Pages : réglage « Source : GitHub Actions » fait.
7. Annonce aux proches : envoyée.
8. Relecture de sécurité des PR : Claude Code la fait lui-même et dit au propriétaire quoi en faire.
9. Espace sous Firefox : correction faite (le relâchement de toute Espace traitée par un raccourci est bloqué, quel que soit le bouton de la ligne) ; reste à vérifier sur un vrai Firefox.
10. Dependabot : état relevé par Claude Code (voir la PR qui intègre ces réponses).
