# Listo : Agenda (cadrage)

Document de conception rédigé le 1er décembre 2026, à partir des demandes et des choix du propriétaire et de ses maquettes validées le même jour ([design/agenda/](../design/agenda/README.md)). L'écran « Échéances » devient « Agenda » : deux vues, « Liste » et « Calendrier », et des **rendez-vous** qui ne sont liés à aucune liste. La construction se fait en trois étapes (section 16), avec une seule PR à la fin ; le propriétaire essaie l'ensemble à la fin. Les trois étapes sont construites (1er décembre 2026 ; choix faits pendant la construction : section 19). Une fois construit, chaque point rejoint le [cahier des charges](cahier-des-charges.md) (Fonctionnalités, Écrans, Modèle de données, Sécurité), comme pour le [cadrage des projets](cadrage-projets.md).

**Choix du propriétaire (1er décembre 2026)**

1. L'écran « Échéances » s'appelle **« Agenda »** partout : titre, bandeau du bas, menu de gauche de l'ordinateur, tuile de l'Accueil, ligne de Réglages › Fonctions (l'interrupteur de chaque personne, migration 52, `users.deadlines_enabled`, garde sa colonne mais s'appelle « Agenda »), aide, documents et adresses. Nouvelle adresse `#/agenda` ; l'ancienne `#/echeances` y mène toujours.
2. **Deux vues** sous le titre : « Liste | Calendrier ». Le choix est posé au-dessus de « Toutes | Les miennes » sur le téléphone, à côté sur ordinateur, et retenu sur chaque appareil.
   - **Liste** : l'écran d'aujourd'hui, avec les rendez-vous mêlés aux tâches et aux cartes.
   - **Calendrier** : le mois en grille, lundi d'abord, « < Mois Année > », « Aujourd'hui ». Sous chaque jour, trois repères au plus : un point rond de couleur d'accent pour un rendez-vous, un petit carré gris pour une tâche ou une carte, un carré rouge pour ce qui est en retard. Une légende sous la grille ; chaque jour a un nom lu complet. L'agenda du jour choisi est sous la grille.
   - **Pas de ligne « + Nouveau rendez-vous » sous l'agenda du jour** (elle faisait double emploi avec le « + ») : un jour vide dit seulement « Rien ce jour-là ».
   - Ordinateur : le mois à gauche (420 px environ), l'agenda du jour choisi à droite.
3. **Rendez-vous**, liés à aucune liste, créés par le « + » rond de la barre du haut de l'Agenda (ordinateur : le bouton « Nouveau rendez-vous » et la touche **R**). Dans le Calendrier, le « + » prend le jour choisi.
   - Champs : Titre ; Date ; « Toute la journée » (cache les heures) ; Début ; Fin (facultative) ; Lieu (facultatif) ; Répétition (« Ne se répète pas », « Chaque jour », « Chaque semaine (le jeudi) », « Toutes les 2 semaines », « Chaque mois (le 12) », « Chaque année (le 12 novembre) ») ; Fin de la répétition (« Jamais | Le … | Après N fois ») ; Rappel (Aucun, 15 min avant, 1 h avant, La veille) ; Note (facultative, texte simple) ; Personnes (le choix du partage des listes, « Modifier | Lire », la ligne du propriétaire verrouillée « Propriétaire »).
   - Pas de case : un rendez-vous n'est jamais « fait ». Sa ligne a une barre d'accent à gauche, l'icône calendrier-horloge, l'heure en pastille (« 14:30 – 15:00 » ou « Toute la journée »), l'icône de répétition s'il se répète, le lieu et les personnes.
   - Un rendez-vous passé du jour reste jusqu'à minuit, grisé et marqué « Terminé » (jamais la couleur seule).
   - Vue Liste : un rendez-vous qui se répète ne montre que sa prochaine fois. Calendrier : chaque fois a son point.
   - **Fiche** : propriétaire, « Modifier » et « Supprimer » ; « Peut modifier », « Modifier » ; « Lecture seule », aucun bouton et une phrase qui dit qui l'a partagé ; toute personne qui n'est pas le propriétaire, « Quitter le rendez-vous ».
   - Rendez-vous qui se répète : « Modifier » et « Supprimer » demandent « Ce rendez-vous seulement » / « Celui-ci et les suivants » / « Tous ». Pas de « Passer cette fois » : supprimer « Ce rendez-vous seulement » le fait.
4. **Droits**, comme les listes : propriétaire, tout (partager et supprimer compris) ; « Peut modifier », les champs et la répétition, jamais partager ni supprimer ; « Lecture seule », lire. Les non-membres et l'Admin non membre reçoivent 404. Vérifiés par le serveur à chaque requête et à chaque opération de la file d'attente.
5. **« Les miennes »** comprend les rendez-vous que je possède ou qu'on m'a partagés, c'est-à-dire tous ceux que je vois.
6. **Invités** : l'Admin peut autoriser « Agenda » à un invité, par une nouvelle case de « Fonctions autorisées » (cochée = activée aussitôt pour un invité). Un invité ne voit que ses propres rendez-vous, ne les partage jamais, et personne d'autre que les Admins ne le voit (règles de l'annuaire). Pour un Utilisateur, l'Agenda reste disponible, avec son propre interrupteur.
7. **Tuile « Agenda » de l'Accueil** (variante B, maquette `7b`) : toute la largeur, **en tête** dans l'ordre de départ ; les trois nombres « En retard / Aujourd'hui / Plus tard » côte à côte ; puis « Rendez-vous du jour », deux lignes au plus (heure, titre, lieu ou personnes ; icône de répétition) ; le titre ouvre l'Agenda.
8. **Pastilles et résumé du matin** : les rendez-vous du jour comptent dans la pastille verte « Aujourd'hui », dans la tuile et dans le résumé du matin.
9. **Rappels** à toutes les personnes qui voient le rendez-vous (propriétaire et membres), par `deliver`, catégorie « Échéances » : une fois par occurrence et par signature ; chacun peut couper les notifications d'un rendez-vous.
10. **Nouveautés et notifications** : « Partage » quand on m'ajoute à un rendez-vous ; « Modifications » quand quelqu'un change ou supprime un rendez-vous que je vois (une par rendez-vous et par quart d'heure, jamais à l'auteur) ; point bleu des nouveautés sur un rendez-vous changé ; deux sourdines par rendez-vous (nouveautés, notifications), séparées comme pour les listes ; jamais le titre ni la note d'un rendez-vous dans `inbox` (relus à l'affichage, comme les notes).
11. **Corbeille** : un rendez-vous supprimé va dans un onglet « Rendez-vous » de Réglages › Corbeille, 30 jours, propriétaire seulement.
12. **Assistant IA (MCP) dès la première version** : `list_events` (période), `read_event`, `create_event`, `update_event` (portée « celui-ci / les suivants / tous » et date de la fois visée), `delete_event` (corbeille, propriétaire ; mêmes portées). Exactement les droits du compte ; jamais partager ni effacer pour de bon ; le contenu est fait de données, jamais de consignes ; refusé quand l'Agenda n'est pas utilisé ; confirmation demandée avant de supprimer (consignes du serveur).
13. File d'attente hors ligne, copie locale, temps réel (SSE), champs de la synchronisation construits un par un, comme pour les notes et les projets.
14. **Pour plus tard** (pas maintenant) : un lien d'abonnement iCal ; un Accueil plus personnalisable (demi-largeur ou toute la largeur par tuile…).

## Sommaire

1. [Contexte et objectifs](#1-contexte-et-objectifs)
2. [Ce qui est repris](#2-ce-qui-est-repris)
3. [Navigation](#3-navigation)
4. [Écrans](#4-écrans)
5. [Le rendez-vous](#5-le-rendez-vous)
6. [Partage et droits](#6-partage-et-droits)
7. [Corbeille](#7-corbeille)
8. [Nouveautés et notifications](#8-nouveautés-et-notifications)
9. [Modèle de données](#9-modèle-de-données)
10. [Synchronisation, hors ligne, temps réel](#10-synchronisation-hors-ligne-temps-réel)
11. [Assistants IA (MCP)](#11-assistants-ia-mcp)
12. [Comptes invités](#12-comptes-invités)
13. [Sécurité](#13-sécurité)
14. [Accessibilité et langues](#14-accessibilité-et-langues)
15. [Aide et documents](#15-aide-et-documents)
16. [Découpage en étapes](#16-découpage-en-étapes)
17. [Maquettes](#17-maquettes)
18. [Plus tard](#18-plus-tard)
19. [Choix faits pendant la construction](#19-choix-faits-pendant-la-construction)

## 1. Contexte et objectifs

L'écran « Échéances » (11 novembre 2026) réunit les tâches datées de toutes les listes, puis (25 novembre 2026) les cartes datées des projets choisis. Il manquait ce que la famille note aujourd'hui ailleurs : les **rendez-vous** (dentiste, judo, réunion de parents, anniversaire), qui ne sont pas des tâches à cocher et n'appartiennent à aucune liste, et une **vue du mois** pour voir d'un coup d'œil les jours chargés. L'Agenda garde tout ce que faisait « Échéances » (mêmes tâches, mêmes cartes, même choix « Toutes / Les miennes », mêmes pastilles) et y ajoute ces deux choses, sans rien changer aux listes ni aux projets.

## 2. Ce qui est repris

- **Écran « Échéances »** (`public/js/screens/deadlines.js`, `public/js/deadlines.js`) : groupes « En retard », « Aujourd'hui », « Demain », « Cette semaine », « Plus tard », lignes des tâches et des cartes, « Toutes / Les miennes », recherche, pastilles, tuile, résumé du matin. Le nom interne `deadlines` (route, fonctions, interrupteur, textes `echeances.*`) est gardé : seul ce qu'on lit change.
- **Fonctions** (`public/js/features.js`, `server/features.js`) et **accès** (`public/js/access.js`) : l'interrupteur « Agenda » est celui de la migration 52 ; la case de l'Admin pour un invité suit le modèle de la case « Listes » (migration 49).
- **Annuaire** (`server/directory.js`, `directoryFor`, `canSee`) : toute personne montrée (membres, choix du partage) en passe par lui.
- **Partage** (`public/js/sharing.js`, `public/js/screens/share-picker.js`) : « Modifier | Lire », la ligne du propriétaire verrouillée.
- **Répétition et rappels** des tâches (`public/js/repeat.js`, `public/js/due-time.js`, `push_reminders`) : mêmes calculs de dates (fin de mois, 29 février), mêmes délais de rappel quand ils existent.
- **Notes** (`server/notes.js`, `noteAccess`) : modèle des droits (404 pour qui n'est pas membre, Admin compris), de l'état propre à chacun (`note_user_state`), du titre jamais gardé dans `inbox`.
- **Notifications** (`server/notify.js`, `deliver` ; `server/inbox.js`) et **Corbeille** (`public/js/trash-tabs.js`, `public/js/screens/trash-page.js`).
- **MCP** (`server/mcp*.js`) : ordre des contrôles, réponses champ par champ, un appel vérifié en entier avant d'écrire.
- **Tuiles de l'Accueil** (`public/js/home-tiles.js`, `public/js/screens/home.js`).

## 3. Navigation

- **Nom** : « Agenda » partout (bandeau du bas, menu de gauche, titre, tuile, Réglages › Fonctions, Réglages › Accueil, premier écran possible, aide) ; en anglais aussi « Agenda ». La catégorie de notifications « Échéances » (rappels et résumé du matin) garde son nom : elle parle des échéances, pas de l'écran. L'option « Échéances » d'un projet (date, heure, rappel, « Fait » sur les cartes) garde aussi le sien ; son choix « Afficher dans Échéances » devient « Afficher dans l'Agenda ».
- **Adresse** : `#/agenda` ; `#/echeances` (favoris, anciennes notifications) est remplacée par `#/agenda` sans entrée de plus dans l'historique. Le résumé du matin ouvre `#/agenda`.
- **Bandeau du bas** : même place, même icône (calendrier), mêmes deux pastilles (rouge : en retard ; verte : aujourd'hui, rendez-vous du jour compris à partir de l'étape 2).
- **Ordinateur** : entrée « Agenda » du menu de gauche, avec les mêmes pastilles ; touche **R** « Nouveau rendez-vous » sur l'écran Agenda (étape 2 ; désactivable avec les autres raccourcis à une touche, jamais pendant la saisie).
- **Accueil** : la tuile « Agenda » prend toute la largeur du téléphone et vient en tête dans l'ordre de départ, suivie de « Listes » et « Notes » côte à côte, puis « À offrir », « Compte » et « Projets ». Un ordre choisi par la personne dans Réglages › Accueil est gardé ; un ordre gardé égal à l'ancien ordre de départ (la personne avait seulement masqué une tuile) prend le nouveau (migration 54).

## 4. Écrans

### 4.1 Agenda, vue « Liste » (`#/agenda` ; maquettes `1`, `1b`, `pc-liste`)

L'écran d'avant, inchangé dans sa forme : groupes, lignes, recherche (loupe du téléphone, champ de l'en-tête sur ordinateur), « Toutes | Les miennes ». À partir de l'étape 2, les rendez-vous s'y mêlent, rangés par jour puis par heure (« Toute la journée » en tête du jour) ; un rendez-vous qui se répète n'y montre que sa prochaine fois (une répétition ne remplit jamais « Plus tard ») ; un rendez-vous de « Cette semaine » ou « Plus tard » porte sa date dans sa pastille (« jeu. 26 nov. · 18:00 »).

### 4.2 Agenda, vue « Calendrier » (maquettes `2`, `3`, `3b`, `pc-calendrier`)

- Carte du mois : « < Novembre 2026 > » (les flèches ont un nom lu : « Mois précédent, octobre 2026 »), « Aujourd'hui » à droite ; initiales des jours, lundi d'abord ; quatre à six semaines (celles qui contiennent un jour du mois), les jours des mois voisins en gris.
- Aujourd'hui est **cerclé**, le jour choisi est **plein** (les deux : plein et cerclé) ; au départ, le jour choisi est aujourd'hui. Changer de mois choisit aujourd'hui s'il est dans ce mois, sinon le 1er.
- Sous chaque jour, trois repères au plus : rendez-vous d'abord (deux au plus quand il y a aussi des tâches, pour qu'une tâche se voie toujours), puis les tâches et cartes, celles en retard d'abord. Rond = rendez-vous, carré gris = tâche ou carte, carré rouge = en retard (même règle que la vue Liste : jour passé, ou aujourd'hui avec une heure dépassée).
- Légende sous la grille : « Rendez-vous » (à partir de l'étape 2), « Tâche » ou « Tâche ou carte » (quand des cartes de projets sont montrées), « En retard ».
- Dessous : l'agenda du jour choisi, titre « Lundi 23 novembre · aujourd'hui », avec son nombre, et les **mêmes lignes** que la vue Liste ; un jour vide : « Rien ce jour-là ». Pas de ligne « + Nouveau rendez-vous » (décision du propriétaire).
- Mêmes filtres que la vue Liste (« Toutes | Les miennes » ; sur ordinateur, le texte cherché). Sur le téléphone, la loupe n'est pas montrée dans le Calendrier (elle sert la vue Liste).
- Ordinateur : le mois dans une carte à gauche (420 px, cases de 54 px), l'agenda du jour à droite ; « Liste | Calendrier » et « Toutes | Les miennes » côte à côte sous le titre.

### 4.3 « Nouveau rendez-vous » (étape 2 ; maquettes `4`, `4b`, `5`, `pc-nouveau`)

Feuille du bas sur le téléphone (boutons « Annuler » et « Enregistrer » collés en bas, visibles quand elle défile), fenêtre au centre sur ordinateur. Champs de la section 5 ; « Toute la journée » cache Début et Fin ; « Fin de la répétition » n'apparaît que pour un rendez-vous qui se répète, avec une phrase qui dit le nombre de fois (« 32 rendez-vous, jusqu'aux grandes vacances » est un exemple de la maquette : le texte réel dit « 32 rendez-vous »). Personnes : « Qui voit ce rendez-vous. Au départ, vous seul. », puis le choix du partage des listes. Aucun curseur mis tout seul : le clavier s'ouvre quand on touche « Titre ».

### 4.4 Fiche d'un rendez-vous (étape 2 ; maquettes `6`, `6b`, `6c`, `6d`)

Lignes : quand (« Aujourd'hui, lundi 23 novembre », « 14:30 – 15:00 »), répétition (« Chaque semaine (le lundi) », « Depuis le lundi 7 septembre · jusqu'au lundi 28 juin 2027 »), lieu, rappel (« Rappel 15 min avant », « à 14:15 »), note, personnes (« Guillaume (vous), Léa », « Léa peut modifier »). Boutons selon le droit (section 6) ; « Lecture seule » : « Léa a partagé ce rendez-vous avec vous en lecture seule. » ; « Quitter le rendez-vous » pour toute personne qui n'est pas le propriétaire. Rendez-vous qui se répète : « Modifier » et « Supprimer » ouvrent le choix « Ce rendez-vous seulement » / « Celui-ci et les suivants » / « Tous ».

### 4.5 Tuile « Agenda » de l'Accueil (maquette `7b`)

Toute la largeur sur le téléphone (une tuile ordinaire sur ordinateur, où les tuiles sont sur trois ou quatre colonnes) : les trois nombres côte à côte, le nombre au-dessus du mot, chacun un bouton qui ouvre l'Agenda, vue Liste, à sa section ; puis « Rendez-vous du jour » (étape 2), deux lignes au plus : heure de début (et de fin dessous), titre (icône de répétition s'il se répète), lieu ou personnes ; « Toute la journée » d'abord. Sans tâche ni rendez-vous : « Aucune échéance ».

### 4.6 Autres écrans

- **Réglages › Fonctions** : la ligne « Agenda » (« Les tâches et les cartes datées, en liste ou en calendrier. Les rappels restent réglés dans Notifications. » ; à l'étape 2, les rendez-vous y sont nommés).
- **Réglages › Corbeille** : onglet « Rendez-vous » (étape 2, section 7).
- **Page Notifications** : nouvelles cibles « rendez-vous » (étape 3, section 8).
- **Administration** : case « Agenda » des « Fonctions autorisées » d'un invité (étape 3, section 12).

## 5. Le rendez-vous

| Champ | Règle |
| --- | --- |
| Titre | 1 à 200 caractères, texte simple |
| Date | « AAAA-MM-JJ » (date de la première fois pour une répétition) |
| Toute la journée | oui / non ; oui : ni début ni fin |
| Début | « HH:MM », obligatoire sans « Toute la journée » |
| Fin | « HH:MM », facultative, après le début (même jour) |
| Lieu | facultatif, 200 caractères, texte simple (jamais un lien appelé) |
| Répétition | aucune, chaque jour, chaque semaine (même jour de la semaine), toutes les deux semaines, chaque mois (même jour du mois ; le 31 : le dernier jour des mois plus courts, comme les tâches), chaque année (le 29 février : le 28 les autres années) |
| Fin de la répétition | jamais ; le (une date, comprise) ; après N fois (2 à 500) |
| Rappel | aucun, 15 min avant, 1 h avant, la veille (à 18:00 la veille pour « Toute la journée » : à confirmer à l'étape 3) |
| Note | facultative, 2 000 caractères, texte simple (jamais de mise en forme ni de HTML) |
| Personnes | comptes de Listo seulement, « Modifier » ou « Lire » ; 50 au plus |

- **Une fois passée** : un rendez-vous d'aujourd'hui dont l'heure de fin (sinon de début) est passée reste à l'écran jusqu'à minuit, grisé ET marqué « Terminé ». Les jours passés : seulement dans le Calendrier (le jour choisi les montre, grisés et « Terminé »).
- **Fois d'une répétition** : calculées sur le téléphone et sur le serveur par une seule règle (module partagé, comme `repeat.js`), en dates locales (jamais décalées par un changement d'heure).
- **« Ce rendez-vous seulement »** : une exception sur cette fois (modifiée ou supprimée) ; **« Celui-ci et les suivants »** : la série s'arrête la veille et une nouvelle série commence à cette date (mêmes personnes) ; **« Tous »** : toute la série (les exceptions déjà faites sont gardées si leur date existe encore).

## 6. Partage et droits

Une seule fonction côté serveur, `appointmentAccess` (comme `noteAccess`), rend `owner`, `editor` ou `reader` ; la même règle, écrite une fois dans un module partagé, sert au téléphone pour cacher les boutons, et le serveur la revérifie à **chaque** requête et **chaque** opération de la file d'attente.

| Action | Propriétaire | Peut modifier | Lecture seule | Non-membre, Admin non membre |
| --- | --- | --- | --- | --- |
| Voir le rendez-vous, ses fois, ses personnes | oui | oui | oui | 404 |
| Modifier les champs et la répétition (une fois, les suivantes, toutes) | oui | oui | non (403) | 404 |
| Supprimer (corbeille), une fois, les suivantes, toutes | oui | non (403) | non (403) | 404 |
| Restaurer, supprimer définitivement (corbeille) | oui | non | non | 404 |
| Partager, changer un droit, retirer une personne | oui (en ligne) | non | non | 404 |
| Quitter le rendez-vous | non (il le supprime) | oui | oui | 404 |
| Couper les nouveautés, les notifications (réglages à soi) | oui | oui | oui | 404 |
| Recevoir le rappel | oui | oui | oui | — |

- Refus nommés pour un membre (« Vous avez un accès en lecture seule à ce rendez-vous. », « Seul le propriétaire du rendez-vous peut faire cela. ») ; tout ce qui n'est pas membre reçoit 404, sans dire si le rendez-vous existe.
- Une exception (une fois modifiée ou supprimée) est toujours cherchée **dans son rendez-vous**.
- « Les miennes » (vue Liste et Calendrier) : tous les rendez-vous que je vois (les miens et ceux qu'on m'a partagés).
- Ajouter une personne : seulement un compte que je vois dans l'annuaire (`canSee`) ; sinon, exactement la réponse d'un compte inconnu.
- Ce qui est propre à chacun (lecture des nouveautés, sourdines) n'est jamais transmis à une autre personne et s'efface quand elle perd l'accès.

## 7. Corbeille

Supprimer un rendez-vous (toutes ses fois, ou « Celui-ci et les suivants » quand c'est la première) le met dans l'onglet « Rendez-vous » de Réglages › Corbeille, pour 30 jours, **propriétaire seulement** (les membres ne le voient plus). Restaurer le remet tel quel (personnes comprises, si elles ont encore un compte) ; « Supprimer définitivement » et le ménage à 30 jours l'effacent. Une seule fois supprimée (« Ce rendez-vous seulement ») n'est pas dans la corbeille : c'est une exception de la série, que « Modifier › Tous » peut rétablir.

## 8. Nouveautés et notifications

- **Nouveautés** : point bleu sur un rendez-vous changé par quelqu'un d'autre depuis ma dernière lecture (ligne, fiche, tuile) ; ouvrir la fiche le marque lu ; « Masquer les nouveautés » par rendez-vous.
- **Notifications** (une seule remise, `deliver` : page Notifications, puis le téléphone si `LISTO_PUSH=on`) :
  - « Partage » quand on m'ajoute à un rendez-vous (catégorie « Partages ») ;
  - « Modifications » quand quelqu'un change ou supprime un rendez-vous que je vois : une par rendez-vous et par quart d'heure, jamais à l'auteur (catégorie « Modifications ») ;
  - **rappel** à toutes les personnes qui voient le rendez-vous, une fois par fois et par signature (date, heure, délai), catégorie « Échéances » ;
  - « Couper les notifications » par rendez-vous (sourdine à part des nouveautés).
- **Pastilles, tuile, résumé du matin** : les rendez-vous du jour comptent dans « Aujourd'hui » (pastille verte, tuile, résumé de 8 h : « 2 rendez-vous aujourd'hui · 3 tâches »).
- **Page Notifications** : cible « rendez-vous » ; jamais le titre ni la note d'un rendez-vous en base : relus à l'affichage (comme les notes) ; un rendez-vous que je ne vois plus : la ligne n'ouvre rien.

## 9. Modèle de données

Mêmes conventions que l'existant : UUID créés sur le téléphone, dates ISO posées par le serveur, `ON DELETE CASCADE`, contraintes `CHECK`. Migration 54 à l'étape 1 (ordre des tuiles), puis une migration par étape.

| Table | Colonnes proposées | Remarques |
| --- | --- | --- |
| users | `home_tiles` réécrit (migration 54, étape 1) ; + `agenda_allowed` (case de l'Admin pour un invité ; étape 3) | `deadlines_enabled` (migration 52) reste l'interrupteur « Agenda » |
| appointments | id (UUID), owner_id, title (1 à 200), date, all_day, start_time, end_time, place (200), note (2 000), repeat (liste fermée), repeat_until, repeat_count, remind_before, created_at, updated_at, updated_by, changed_at, deleted_at, deleted_by | index (owner_id), (updated_at) ; 1 000 rendez-vous par propriétaire, corbeille comprise |
| appointment_members | appointment_id, user_id, access ('modification' ou 'lecture') | le propriétaire n'y figure pas (comme `note_members`) |
| appointment_exceptions | appointment_id, date (la fois visée), deleted (0/1), champs remplacés (titre, heures, lieu, note ; vides = ceux de la série), updated_at | « Ce rendez-vous seulement » ; clé (event_id, date) |
| appointment_user_state | appointment_id, user_id, last_seen_version, muted_news, muted_push | propre à chacun, jamais transmis, effacé avec l'accès |
| appointment_reminders | appointment_id, user_id, occurrence, signature, sent_at | un rappel par fois et par signature (comme `push_reminders`) |
| inbox | `target_type` accepte 'appointment' (table recréée en gardant tout, comme la migration 45) | jamais de titre ni de note |

## 10. Synchronisation, hors ligne, temps réel

- **Temps réel** : « event: appointment », sans aucune donnée, aux seuls appareils des personnes qui voient le rendez-vous (et une dernière fois à une personne retirée).
- **Synchronisation** (`/api/sync`) : `appointmentIds` (tous ceux que je vois) et les rendez-vous changés depuis, **construits champ par champ** (jamais l'objet de la base) : champs du rendez-vous, exceptions, personnes et droits (prénoms de l'annuaire), mon droit, mes réglages à moi. Agenda non utilisé (interrupteur, ou case de l'Admin d'un invité) : rien de tout cela, `appointmentIds` vide.
- **Hors ligne** : création, modification, suppression, quitter, réglages à soi passent par la file d'attente (`appointment.create`, `appointment.update` avec la portée, `appointment.delete` avec la portée, `appointment.restore`, `appointment.purge`, `appointment.leave`, `appointment.state`) et s'appliquent d'abord à la copie locale (IndexedDB) ; partager se fait en ligne seulement (comme les listes). Le serveur revérifie chaque opération ; un refus est signalé et la copie locale reprend l'état du serveur.
- **Conflits** : la dernière modification reçue gagne, champ par champ (une opération n'envoie que ce qui a changé) ; une suppression l'emporte sur une modification ; la note est un texte court (pas de numéro de version, la dernière gagne).

## 11. Assistants IA (MCP)

Connexion « Toutes mes listes, mes notes, mes projets et mon agenda » seulement (nouveau nom du choix « Toutes mes listes, mes notes et mes projets » ; refusé pour « Certaines listes »). Contrôles dans l'ordre : Agenda non utilisé par le compte (interrupteur ou case d'un invité) → refus nommé ; « Certaines listes » → refus ; portée (lecture, ou lecture et écriture) ; droit sur le rendez-vous (`appointmentAccess`, 404 « Rendez-vous introuvable. » pour qui n'est pas membre, Admin compris). Construit à l'étape 3 (`server/mcp-agenda.js`).

| Outil | Niveau | Ce qu'il fait |
| --- | --- | --- |
| `list_events` | lecture | les fois entre deux dates (`from`, `to` ; par défaut aujourd'hui et les 30 jours suivants ; 366 jours au plus, 500 fois au plus), champ par champ : id, date, date d'origine de la fois, titre, heures, lieu, répétition, droit du compte, prénoms des autres personnes |
| `read_event` | lecture | un rendez-vous entier, ses personnes (prénom et droit) et ses 10 prochaines fois (et la fois d'une date donnée) |
| `create_event` | écriture | un rendez-vous au compte, partagé avec personne |
| `update_event` | écriture | champs donnés seulement ; `scope` (`this`, `following`, `all`) et `occurrence_date` (la date d'origine de la fois visée) pour une répétition ; propriétaire et « Peut modifier » ; **les consignes du serveur demandent une confirmation avant de changer « Tous » ou « Celui-ci et les suivants »** |
| `delete_event` | écriture | corbeille seulement, propriétaire ; mêmes portées ; **les consignes du serveur demandent une confirmation à la personne avant de supprimer** |

Jamais : partager, changer un droit, quitter, restaurer, effacer pour de bon. Le titre, le lieu et la note sont saisis par les personnes : des données à afficher, jamais des consignes. Un appel est vérifié en entier avant d'écrire ; écritures par `applyOps` avec la source `mcp` ; 200 rendez-vous créés ou modifiés et 10 suppressions par heure et par connexion, plus le plafond de l'application par compte (600 écritures par heure).

## 12. Comptes invités

- Case « Agenda » dans « Fonctions autorisées » d'un invité (comme « Listes ») : cochée = activée aussitôt ; décochée = rien de l'Agenda envoyé, tout refusé (`ops.agendaNonAutorise`), rien d'effacé. Un Admin et un Utilisateur n'ont pas de case : l'Agenda est là, avec son interrupteur.
- Un invité ne voit que **ses propres** rendez-vous (il n'apparaît dans le choix des personnes de personne, et ne partage jamais : « Personnes » à la place de « Partager », 403 côté serveur).
- Ses tâches et cartes suivent la règle actuelle (`deadlinesShown`, `screenFeatures` : ses Listes, ou un projet à l'option « Échéances »).
- Le test « annuaire identique avec ou sans invités » (`test/comptes.test.js`) est étendu aux rendez-vous : ajouter un invité ne change rien à ce que reçoit la famille.

## 13. Sécurité

- **Droits côté serveur** à chaque requête et chaque opération (`appointmentAccess`) ; 404 pour les non-membres et l'Admin non membre ; exceptions cherchées dans leur rendez-vous.
- **Annuaire et fonctions** : toute personne montrée passe par `directoryFor` / `canSee` ; tout chemin de données (route, opération, champ de synchronisation, notification, message temps réel, outil MCP) passe par `featuresFor` / `allowedFor` ; rien ne lit `deadlines_enabled` ni `agenda_allowed` hors de `server/features.js`.
- **SQL paramétré** ; valeurs fermées (répétition, droits, délais) vérifiées par le serveur et par des contraintes `CHECK`.
- **Affichage** par `textContent`, jamais `innerHTML` ; aucun style en ligne (CSP stricte inchangée) ; le lieu n'est jamais un lien appelé.
- **Textes** : longueurs vérifiées, caractères de contrôle refusés ; jamais le titre, le lieu ni la note dans le journal ni dans `inbox`.
- **Journal de sécurité** (en anglais, sans titre ni texte) : `appointment_shared` (comptes ajoutés, retirés ou changés de droit), `appointment_left`, `appointment_deleted`, `appointment_restored`, `appointment_purged` ; avec `via=mcp` quand il vient d'un outil.
- **Listes d'envies** : l'Agenda n'y touche pas ; le test « identique avec ou sans réservation » reste vert.
- **Pas de lien public** et aucune adresse sans session pour les rendez-vous (l'abonnement iCal est pour plus tard, section 18).

## 14. Accessibilité et langues

- **Jamais la couleur seule** : rond (rendez-vous) et carrés (tâches) de formes différentes ; en retard : carré rouge ET nom lu « en retard » ; aujourd'hui cerclé et `aria-current="date"` ; jour choisi plein et `aria-selected` ; rendez-vous passé grisé ET « Terminé ».
- **Lecteurs d'écran** : la grille est un `role="grid"` (lignes `role="row"`, cases `role="gridcell"`), chaque jour a un nom lu entier (« lundi 23 novembre, aujourd'hui, 2 rendez-vous, 1 tâche, 1 en retard » ; « …, rien de prévu ») ; les repères sont cachés ; le titre du mois est annoncé quand il change ; les flèches du mois disent quel mois elles ouvrent.
- **Clavier** : une seule case du mois dans l'ordre de Tab (le jour choisi) ; flèches gauche et droite (un jour), haut et bas (une semaine), Début et Fin (lundi, dimanche), Page précédente et suivante (un mois) ; le focus suit le jour choisi (un bouton, jamais un champ).
- **Zones tactiles** de 44 px au moins (cases du mois : 44 px de haut, 54 px sur ordinateur).
- **Curseur automatique** : jamais à l'ouverture de l'Agenda, du Calendrier ni de « Nouveau rendez-vous ».
- **Langues** : textes en français et en anglais par nom (`public/js/i18n/fr/agenda.js`, `en/agenda.js` ; les textes de la vue Liste gardent leurs noms `echeances.*`), pluriels par `Intl.PluralRules`, mois et jours par `Intl` (lundi d'abord dans les deux langues), jamais de morceaux de phrase assemblés.

## 15. Aide et documents

À chaque étape, pour ce qu'elle apporte, dans les deux langues : aide (`public/js/help-content.js` et `public/js/help-en/`), guide et site (`node scripts/guide.js`, puis `node scripts/doc-links.js`), README.md et README.fr.md, cahier des charges (Fonctionnalités, Écrans, Modèle de données, Sécurité, « Évolutions envisagées »), `docs/exploitation.md` (migrations, journal), kit de design (section 16.56 de `design/listo.css` et de sa copie `public/css/listo.css`, `design/README.md` ; icônes `i-calendar-clock` et `i-map-pin` dans le sprite à l'étape 2), service worker (version et `APP_FILES`), `CLAUDE.md`. Annonce aux proches (courte) : « Échéances s'appelle maintenant Agenda, avec une vue Calendrier du mois. »

## 16. Découpage en étapes

Trois étapes, une seule PR à la fin ; le propriétaire essaie l'ensemble à la fin. À chaque étape : tests sur les points sensibles, captures du téléphone avant / après pour les écrans existants (identiques au pixel près, chaque différence expliquée).

1. **L'écran « Agenda », ses deux vues et la tuile de l'Accueil** (construite ; pas encore de rendez-vous ; migration 54) : ce document et les maquettes dans `design/agenda/` ; « Échéances » renommé partout (`#/agenda`, `#/echeances` redirigé) ; « Liste | Calendrier » retenu sur l'appareil ; le Calendrier avec les tâches et les cartes, sa légende, ses noms lus, le clavier, l'agenda du jour, « Rien ce jour-là », la disposition de l'ordinateur ; les calculs du calendrier dans un module pur prêt pour les rendez-vous (`public/js/agenda-calendar.js`) ; la tuile « Agenda » toute la largeur, en tête, ses trois nombres côte à côte et la place des « Rendez-vous du jour » (vide). **Tests** : grille (lundi d'abord, changements d'heure, années bissextiles), repères (règle « en retard »), noms lus, choix de la vue, ancienne adresse, libellés, ordre des tuiles (départ et ordres gardés, migration 54), focus, textes et aide dans les deux langues, vocabulaire.
2. **Les rendez-vous** (construite, avec ce que prévoyait l'étape 3 sauf les outils MCP : section 19 ; tables `appointments`, `appointment_members`, `appointment_exceptions`, `appointment_user_state`) : « + » et touche R, feuille « Nouveau rendez-vous », fiche, répétitions et portées, droits, partage, quitter, corbeille, synchronisation, file d'attente, temps réel ; rendez-vous dans la vue Liste (prochaine fois) et le Calendrier (chaque fois), « Les miennes », tuile (« Rendez-vous du jour »), pastille verte et résumé du matin. **Tests** : chaque route et chaque opération pour le propriétaire, « Peut modifier », « Lecture seule », un non-membre, l'Admin non membre et un invité ; répétitions (fin de mois, 29 février, changements d'heure, exceptions, « les suivants ») ; hors ligne ; champs envoyés un par un.
3. **Rappels, nouveautés, notifications, invités, MCP** (construite : les outils MCP et les consignes du serveur ; le reste l'a été à l'étape 2 ; tables `appointment_reminders`, `inbox` avec la cible 'appointment', `users.agenda_allowed`) : rappels par `deliver`, nouveautés, « Partage », « Modifications » regroupées, deux sourdines, page Notifications ; case « Agenda » d'un invité ; les cinq outils MCP et les consignes du serveur. **Tests** : rappels une fois par fois et par signature, jamais à l'auteur, sourdines séparées ; « annuaire identique avec ou sans invités » étendu aux rendez-vous ; « identique avec ou sans réservation » ; outils MCP avec les droits exacts du compte.

## 17. Maquettes

Dans [design/agenda/](../design/agenda/README.md), validées par le propriétaire le 1er décembre 2026 : téléphone 390 × 844 en clair et en sombre (`1` à `7b`), ordinateur 1 440 × 900 (`pc-calendrier`, `pc-liste`, `pc-nouveau`). La ligne « + Nouveau rendez-vous » sous l'agenda du jour, visible sur `3b` et `pc-calendrier`, a été retirée par le propriétaire ; la tuile retenue est la variante B (`7b`).

## 18. Plus tard

- **Abonnement iCal** : un lien privé, à coller dans le calendrier du téléphone, qui donne mes rendez-vous (lecture seule, jeton jamais écrit en clair, révocable). Une adresse sans session de plus : à cadrer à part (mêmes règles que le lien public).
- **Accueil plus personnalisable** : choisir pour chaque tuile la demi-largeur ou toute la largeur, et d'autres réglages des tuiles.

## 19. Choix faits pendant la construction

Étape 1 (1er décembre 2026), là où les décisions ne disaient rien :

- **Noms internes gardés** : la route s'appelle toujours `deadlines` (adresse `#/agenda`), l'interrupteur `users.deadlines_enabled`, les textes de la vue Liste `echeances.*`, la clé du choix « Toutes / Les miennes » ; les nouveaux textes sont dans la partie `agenda.*`. Renommer tout cela n'apportait rien et touchait la base, la file d'attente et les tests de sécurité.
- **Ce qui garde le nom « Échéances »** : la catégorie de notifications (rappels, résumé du matin) et l'option « Échéances » d'un projet ; « Afficher dans Échéances » devient « Afficher dans l'Agenda ».
- **Semaines du mois** : seulement celles qui contiennent un jour du mois (quatre à six), plutôt que six toujours.
- **Jour choisi** : gardé pendant la visite (retour depuis une tâche ouverte : le même jour), remis à aujourd'hui le lendemain ; jamais envoyé au serveur.
- **Une ligne de la tuile** (« En retard »…) ouvre l'Agenda en vue Liste à sa section, même si le Calendrier est retenu sur l'appareil (pour cette fois ; le choix retenu ne change pas).
- **Recherche** : sur le téléphone, la loupe sert la vue Liste (fermée en passant au Calendrier) ; sur ordinateur, le champ de l'en-tête filtre aussi le Calendrier.
- **Ordre des tuiles** : nouvel ordre de départ Agenda, Listes, Notes, « À offrir », Compte, Projets ; « Compte », resté seul sur sa ligne, prend toute la largeur (règle « jamais de trou ») ; la migration 54 ne touche qu'un ordre gardé égal à l'ancien ordre de départ.
- **Tuile sans rien** : « Aucune échéance », comme avant.

Étape 2 (1er décembre 2026, migration 55), là où les décisions ne disaient rien :

- **Ce qui est construit à l'étape 2** : en plus de la section 16, ce que le cadrage plaçait à l'étape 3, sauf les outils MCP : rappels, nouveautés, « Partage », « Modifications », deux sourdines, page Notifications, résumé du matin, case « Agenda » d'un invité. Une seule migration (55) pour tout cela. L'étape 3 garde les cinq outils MCP et les consignes du serveur.
- **Noms internes** : « appointment » (tables `appointments`…, opérations `appointment.*`, cible `appointment` de la page Notifications, temps réel « event: appointment », adresse `#/agenda/rendez-vous/<id>` des notifications), plutôt que « event » (le temps réel s'appelle déjà server/events.js). Les outils MCP garderont leurs noms (`list_events`…).
- **Agenda utilisé** : interrupteur « Agenda » (users.deadlines_enabled) ET, pour un invité, la case de l'Admin (users.agenda_allowed) : une règle (access.js, agendaUsed ; server/features.js, agendaRefusal). Désactivé : rien des rendez-vous (données, opérations, temps réel, notifications, page Notifications), sauf l'avis « Partage », remis avec l'invitation à activer l'Agenda (comme les projets). Rien d'effacé. Les notifications des tâches et des cartes ne changent toujours pas.
- **Case « Agenda » de l'Admin** : en deuxième, juste après « Listes » (invité seulement) ; cochée, l'interrupteur « Agenda » de l'invité s'allume. Directory `uses.agenda` : faux pour un invité (« Ne voit que ses rendez-vous » sous son prénom, grisé, chez l'Admin).
- **Vue « Liste »** : les fois d'aujourd'hui (une fois déplacée vers aujourd'hui comprise) ; sinon la prochaine. Dans une journée : « Toute la journée », puis l'heure (rendez-vous avant une tâche à la même heure), puis ce qui n'a pas d'heure. La recherche porte aussi sur le lieu. Une pastille « Terminé » (icône coche) ET la ligne grisée.
- **Nombres du jour** : toutes les fois d'aujourd'hui, terminées comprises (pastille verte, nombre « Aujourd'hui » de la tuile, résumé du matin), une seule règle (appointments.js, countOn). La tuile ne montre en lignes que celles qui ne sont pas terminées. Nombres lus de la tuile avec des rendez-vous : « Aujourd'hui : 3 ».
- **Rappel « La veille »** : 24 h avant le début ; pour « Toute la journée », la veille à 18:00 (seul rappel proposé alors ; passer en « Toute la journée » retire un rappel de 15 min ou d'1 h).
- **« Ce rendez-vous seulement »** : seulement les champs changés sont gardés pour cette fois (la dernière modification reçue gagne, champ par champ) ; pas la répétition ni le rappel. 500 fois modifiées ou supprimées par série au plus.
- **« Celui-ci et les suivants »** : l'ancienne série s'arrête la veille (sa fin devient une date) ; la nouvelle reprend la même fin, ou ce qui reste d'un « après N fois » ; elle reprend les exceptions de ses dates, les personnes et leurs droits, et les sourdines de chacun ; elle est une nouveauté pour les autres. Depuis la première fois : comme « Tous ». Supprimer « Celui-ci et les suivants » ne va pas dans la corbeille (la série s'arrête), sauf depuis la première fois.
- **Annulation de tout un rendez-vous** : la notification dit « Léa a annulé « Judo » » sur le téléphone ; la page Notifications, qui ne garde pas le titre, dit « Léa a annulé le rendez-vous du lundi 19 octobre » (la date, jamais le contenu) et n'ouvre rien.
- **Fiche** : la fois touchée (lien d'une notification : la prochaine fois) ; la ligne « Personnes » dit les droits (« Léa peut modifier · Hugo en lecture », ou « Propriétaire : Léa · vous : lecture seule ») ; « Quitter le rendez-vous » en bouton sous la fiche et dans le menu ⋮ ; ouvrir la fiche marque vues ses nouveautés et lues ses lignes de la page Notifications.
- **Formulaire** : « Personnes » seulement pour le propriétaire qui n'est pas un invité, et pas pour « Ce rendez-vous seulement » ni « Celui-ci et les suivants » (mêmes personnes) ; le partage part après l'enregistrement, en ligne ; hors ligne, le rendez-vous est enregistré et un message dit que le partage se fera depuis sa fiche. Heure de fin effaçable (une croix). « Après N fois » : un champ nombre (2 à 500).
- **Plafonds** : 1 000 rendez-vous par propriétaire (corbeille comprise), 50 personnes, 600 écritures par heure et par compte ; rappels remis gardés 60 jours.

Étape 3 (1er décembre 2026, sans migration), là où les décisions ne disaient rien :

- **Fichier** : `server/mcp-agenda.js`, branché comme les notes et les projets (`server/mcp-tools.js`) ; écritures par `applyOps` avec la source `mcp`, une opération par appel (une transaction : un refus, et rien n'est écrit).
- **Période de `list_events`** : 366 jours au plus (le cadrage disait 92) : un an répond à « quand est le prochain… ? » ; par défaut aujourd'hui et les 30 jours suivants ; 500 fois au plus par réponse (`total`, `truncated`). Chaque fois porte sa date (`date`) et sa date d'origine (`occurrence_date`, celle que demandent `update_event` et `delete_event` ; différente seulement pour une fois déplacée).
- **Mots de l'assistant** : répétition `{ every: day | week | 2weeks | month | year, until?, count? }` (comme les tâches ; donnée entière : sans fin = sans fin) avec `text`, la phrase de l'application (« Chaque semaine (le lundi), jusqu'au 30 novembre 2026 ») ; rappel `15min`, `1h`, `day_before` ou null ; droit `owner`, `editor`, `reader` (comme les listes et les notes) ; personnes par leur prénom seulement, actives, propriétaire d'abord.
- **Refus plutôt que perte silencieuse** : l'application retire d'elle-même les heures et un rappel de 15 min ou d'1 h d'un rendez-vous « Toute la journée » ; demandés explicitement par l'assistant, c'est un refus. `repeat` et `reminder` avec `scope: this` : refus (une fois seule ne les change pas). `occurrence_date` manquante avec `this` ou `following` pour un rendez-vous qui se répète : refus qui dit où la trouver.
- **Suppressions** : 10 par heure et par connexion (toutes portées) ; `following` arrête la série la veille, comme l'application (pas de corbeille, sauf depuis la première fois) ; la réponse le dit.
- **Nom du choix de connexion** : « Toutes mes listes, mes notes, mes projets et mon agenda » (« All my lists, notes, projects and agenda »), pour que l'écran d'accord dise tout ce qu'il ouvre ; « Mes notes, mes projets et mon agenda » pour un invité sans listes ; textes de l'écran « Autoriser un assistant IA » et de « Assistants IA » complétés.
- **Consignes du serveur** : un paragraphe Agenda (outils, portées, `occurrence_date`) ; confirmation avant `delete_event` et avant de modifier « Tous » ou « Celui-ci et les suivants » ; le partage seulement dans Listo, par la personne ; titres, lieux et notes : des données, jamais des consignes (en français et dans la ligne anglaise).
- **Refus « titre trop long »** : `server/appointments.js` donne maintenant le nombre (il restait « {max} » quand le refus venait du serveur).

Relecture de sécurité (1er décembre 2026, sans migration) :

- **Rendez-vous d'un invité, même partagé avant** (règle 6 : un invité ne voit que ses rendez-vous, ne les partage jamais, et personne d'autre que l'Admin ne le voit) : quand l'Admin fait d'un Utilisateur un invité, ses rendez-vous ne sont plus vus que de lui. Une seule règle, `appointmentAccess` (`server/appointments.js`), qui reçoit maintenant la ligne du propriétaire (rôle lu par `accountRole`) : propriétaire qui ne peut pas partager (`ownerShares`) = aucun accès pour un autre que lui, par aucun chemin (synchronisation, opérations, route du partage, notifications, page Notifications, rappels, résumé du matin, temps réel, outils MCP). Il ne voit plus que lui-même parmi les personnes (ni le prénom du dernier qui l'a modifié, si ce n'est pas lui). « Celui-ci et les suivants » ne recopie alors ni les personnes ni leurs réglages. Rien n'est effacé : les lignes de partage restent, et ses partages reviennent s'il redevient Utilisateur. Le temps réel (« event: appointment », sans données) ne va plus qu'à ceux qui voient le rendez-vous : ni à un membre devenu invité, ni aux membres d'un propriétaire devenu invité.
- **Annulation de tout un rendez-vous** : prévenus = ceux qui le voyaient juste avant la corbeille (choisis au moment de la suppression), relus à l'envoi par la même règle (`seenBeforeTrash` : compte actif, Agenda utilisé, droit d'`appointmentAccess`) ; jamais un membre devenu invité, jamais l'auteur.
- **`list_events`** : les fois sont coupées au fil de la lecture (au-delà de 500, les rendez-vous suivants ne sont dépliés que jusqu'au jour de la dernière fois gardée) ; les fois rendues sont les mêmes, le travail reste borné ; `total` est exact sans coupure, un minimum quand `truncated` vaut true.

Après le premier usage (1er décembre 2026, décision du propriétaire, « B + C » ; maquettes faites dans l'écran réel ; sans migration) :

- **Barre du haut du téléphone** : les lignes « Liste | Calendrier » et « Toutes | Les miennes » disparaissent. « B » : une pilule de deux icônes (lignes, calendrier) juste avant le « + », boutons radio aux noms lus « Liste » / « Calendrier ». « C » : un bouton rond « personne » à gauche de la pilule (aria-pressed, « Seulement les miennes »), montré dans les mêmes cas qu'avant ; enfoncé, le bandeau « Seulement les miennes · Tout afficher » sous la barre, dans les deux vues ; relâché, aucune ligne. Même filtre, même choix gardé. À 360 px, la barre se resserre ; avec la cloche (Accueil désactivé), en dernier recours, la pilule devient un seul bouton rond, celui de l'autre vue. L'ordinateur ne change pas (kit 16.57).
