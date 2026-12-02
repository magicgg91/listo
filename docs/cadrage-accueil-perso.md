# Listo : Accueil à la carte (cadrage)

Document de conception rédigé le 1er décembre 2026, à partir des choix du propriétaire et de ses maquettes validées le même jour ([design/accueil-perso/](../design/accueil-perso/README.md)). Il réalise l'idée « Accueil plus personnalisable » des Évolutions envisagées du [cahier des charges](cahier-des-charges.md) (gardée pour plus tard dans le [cadrage de l'Agenda](cadrage-agenda.md), section 18). Une seule étape, construite le 1er décembre 2026 ; une fois construit, chaque point a rejoint le cahier des charges (Écrans, Modèle de données).

## 1. Décisions du propriétaire (1er décembre 2026)

1. **Largeur de chaque tuile** : « Moitié » ou « Pleine largeur », pour toutes les tuiles, Compte comprise.
   - Deux « Moitié » qui se suivent partagent une ligne ; une « Moitié » sans voisine « Moitié » prend toute la ligne (jamais de trou).
   - Valeurs de départ = l'Accueil d'avant, exactement : Agenda, À offrir et Projets en pleine largeur ; Listes, Notes et Compte en moitié (Compte, seule sur sa ligne, s'étire comme avant).
   - Ordre et tuiles masquées : inchangés (Compte jamais masquée).
2. **Réglages › Accueil** (maquette 1) :
   - « Aperçu » : un schéma de la disposition, avec un pointillé et « Seule sur sa ligne : prend toute la largeur » quand une « Moitié » est étirée ;
   - « Tuiles affichées » : chaque ligne a deux zones, comme la ligne « Projets » d'avant : le nom ouvre la feuille de la tuile, l'interrupteur reste à part (Compte grisé) ; dessous, le résumé des choix en couleur d'accent (« Pleine largeur · Rendez-vous et tâches · 3 prochains ») ;
   - « Réordonner » comme avant ; « Vaut pour tous vos appareils. »
3. **Une feuille par tuile**, appliquée tout de suite comme « Tuile Projets » ; chacune commence par « Largeur » (« Moitié | Pleine largeur »).
   - **Agenda** (maquette 2) : « Afficher » « Rendez-vous » et « Tâches et cartes » (au moins un) ; « Les trois nombres » (interrupteur) ; « En dessous » : « Rien », « Les rendez-vous du jour » (avant), « Les prochains » avec « 2 | 3 | 5 ».
     - « Rendez-vous » seulement : « Aujourd'hui · Demain · Plus tard », rendez-vous seulement (jamais en retard) ;
     - « Tâches et cartes » seulement : tâches et cartes seulement ; « Les tâches du jour » à la place des rendez-vous du jour ;
     - « Les prochains » : mêlés, par date et heure, le jour au début de la deuxième ligne (maquettes 5 et 6) ;
     - en moitié : les trois nombres l'un sous l'autre (maquette 4), lignes d'une seule ligne dessous ;
     - **le bouton du bandeau du bas, le résumé du matin et l'écran Agenda ne changent pas** : seule la tuile suit ce choix.
   - **Listes** (maquette 3) : « Par type » (avant) ou « Des listes choisies », quatre au plus, dans l'ordre de mes listes, avec leur icône et le nombre de choses qui restent. Une liste plus visible disparaît sans rien dire ; aucune : « Par type ». Le choix n'est jamais envoyé à personne d'autre.
   - **Notes** : 2, 3 ou 5 notes (au départ, comme avant) ; « Nouvelle note » et « Dicter » restent.
   - **À offrir** : 2, 3 ou 5 cadeaux (3 au départ).
   - **Projets** : ses trois choix d'avant ; en moitié, deux cartes courtes (maquette 4).
   - **Compte** : la largeur seulement.
4. **Données** : le réglage « Accueil » du compte, vérifié par `public/js/home-tiles.js` et `server/home.js`, synchronisé et mis en file d'attente hors ligne par l'opération `account.home`. Valeur inconnue ou abîmée : valeur de départ, sans rien dire. Jamais visible d'un autre compte.
5. **Fonctions et invités** : une tuile d'une fonction non utilisée reste cachée comme avant, ses choix gardés ; la tuile Agenda suit `agendaUsed` et les règles des invités (`screenFeatures`) ; les choix « Rendez-vous » ne font rien quand les rendez-vous ne sont pas utilisés.
6. **Ordinateur** : même ordre, mêmes largeurs, mêmes contenus, dans sa grille plus large ; avec les réglages de départ, identique au pixel près. *Remplacé le 1er décembre 2026 par la décision 7.*
7. **Ordinateur, une ou deux colonnes par tuile** (décision du propriétaire du 1er décembre 2026, option « A », maquette faite dans l'écran réel ; sans migration) :
   - « Moitié » = une colonne, « Pleine largeur » = deux, dans la grille de trois colonnes de l'ordinateur, à toutes les largeurs (décision du propriétaire du 1er décembre 2026 : plus de quatrième colonne à partir de 1 441 px, la zone du centre de 1 040 px au plus les rendait plus étroites qu'à 1 280 px), dans l'ordre choisi ;
   - **jamais de trou** : quand la tuile suivante ne tient pas au bout de la ligne (une tuile de deux colonnes, une seule colonne libre), la tuile d'avant sur cette ligne s'étire jusqu'au bout, et la tuile de deux colonnes commence la ligne suivante ; la dernière ligne aussi : sa dernière tuile s'étire jusqu'au bout, même une « Moitié » seule ;
   - la règle du téléphone « une Moitié suivie d'une tuile large prend toute la ligne » ne vaut pas pour les lignes du milieu de l'ordinateur : une « Moitié » y partage la ligne avec la tuile large quand elles y tiennent (précisé par le propriétaire le 1er décembre 2026, « jamais de trou ») ;
   - le contenu suit la largeur que la tuile a vraiment : deux colonnes ou plus, le contenu d'une tuile large ;
   - avec les réglages de départ, sur trois colonnes : Agenda (2) et Listes ; Notes et À offrir (2) ; Compte et Projets (2) : trois lignes pleines. L'Accueil de l'ordinateur change donc pour tout le monde, ce que le propriétaire a accepté ; le téléphone ne change pas ;
   - Réglages › Accueil sur ordinateur : l'« Aperçu » dessine la grille de l'ordinateur (trois colonnes) au lieu de celle du téléphone, et sa phrase lue suit ; celui du téléphone ne change pas.

## 2. Écrans

- **Accueil** (`public/js/screens/home.js`) : chaque tuile a sa largeur ; disposition par `tileLayout(names, fullTiles(home))` sur le téléphone, par `pcTileSpans(names, fullTiles(home), PC_COLUMNS)` sur ordinateur (décision 7 ; classes `.tile--span2`, `--span3` sous `.app--pc`, toujours trois colonnes). Le contenu suit la largeur que la tuile a vraiment (une « Moitié » étirée du téléphone, ou une tuile de deux colonnes ou plus de l'ordinateur, montre le contenu d'une tuile large).
  - Agenda : trois nombres côte à côte (pleine largeur) ou l'un sous l'autre (moitié) ; dessous, la légende (« Rendez-vous du jour », « Tâches du jour », « Les 3 prochains ») et les lignes : un rendez-vous avec son heure, une tâche ou une carte avec un petit carré gris (comme dans le Calendrier) ; à droite du titre, ce qui est compté (« Rendez-vous et tâches », « Rendez-vous », « Tâches et cartes »), en pleine largeur et seulement quand ce n'est pas le choix de départ. Rien du tout : « Aucune échéance » (« Aucun rendez-vous » avec les rendez-vous seulement).
  - Listes choisies : une ligne par liste (icône, nom, point des nouveautés, nombre de choses qui restent, lu « Courses, 11 articles restants sur 15 ») ; elle ouvre la liste.
- **Réglages › Accueil** (`public/js/screens/home-settings.js`) : « Aperçu » (`role="img"`, lu en une phrase courte : « Aperçu de l'Accueil : Agenda sur toute la largeur ; Listes et Notes côte à côte ; Compte, seule sur sa ligne, prend toute la largeur ; … » ; le dessin est caché aux lecteurs d'écran), lignes à deux zones, feuilles « Tuile … ». Sur ordinateur (décision 7), l'« Aperçu » est la grille de l'ordinateur sur trois colonnes (`.home-preview__grid--pc`, `pcRows`) : une tuile étirée a un pointillé sur ses colonnes en plus et la phrase « Étirée pour ne laisser aucun trou » ; lu « Aperçu de l'Accueil : Agenda sur 2 colonnes et Listes sur 1 colonne côte à côte ; Notes sur 1 colonne et À offrir sur 2 colonnes côte à côte ; … ».
  - Agenda : jamais ni les trois nombres ni rien dessous : « Rien » est grisé quand les nombres sont désactivés, et l'interrupteur des nombres grisé avec « Rien » (« Toujours affichés avec « Rien » en dessous. ») ; la dernière case cochée de « Afficher » est grisée (« Au moins un des deux. ») ; rendez-vous non utilisés : pas de section « Afficher ».
  - Listes : les listes à cocher dans l'ordre de l'écran Listes ; quatre cochées, les autres grisées ; une liste qui n'est plus visible n'est jamais renvoyée.
- Kit : section 16.58 de `design/listo.css` et `public/css/listo.css`.

## 3. Données

- **Migration 56** : `users.home_options`, un petit texte JSON (1 000 caractères au plus), vide au départ. Une colonne de plus plutôt que `home_tiles` : sa contrainte (200 caractères, que SQLite ne sait pas changer) est trop juste avec quatre identifiants de listes.
- On n'y garde que ce qui diffère du départ (`homeOptionsToKeep`) : `widths` (`{ tuile: 'half' | 'full' }`), `agendaTile` (`{ appointments, tasks, counts, below: 'none' | 'today' | 'next', next: 2 | 3 | 5 }`), `listsTile` (`{ mode: 'types' | 'chosen', listIds }`, quatre au plus), `notesTile` et `giftsTile` (`{ count: 2 | 3 | 5 }`).
- Opération `account.home` : `widths` tuile par tuile (fusionnées), chaque tuile entière (tous ses champs, rien d'autre). Refus 400 `ops.accueilTuileInvalide` pour une valeur inconnue ou incomplète ; listes choisies : listes utilisées (`listsRefusal`, 403) et dont la personne est membre (sinon 404 comme une liste inconnue) ; rien n'est écrit sur un refus.

## 4. Règles

- Une seule règle par chose, en fonctions pures :
  - largeurs, normalisation, refus : `public/js/home-tiles.js` (`normalizeHome`, `homeChangeProblem`, `applyHomeChange`, `fullTiles`, `tileLayout`, `layoutRows`, `notesShown`, `giftsShown`) ; ordinateur : `pcTileSpans` (colonnes de chaque tuile, tuiles étirées) et `pcRows` (lignes de l'« Aperçu ») ;
  - tuile Agenda : `public/js/agenda-tile.js` (`agendaTileView`) : les nombres viennent des entrées de la vue « Liste » de l'Agenda (`deadlineEntries`, `entryGroup`, avec « Toutes / Les miennes »), comme `deadlineCounts` ; les rendez-vous du jour de `todayAppointments` ; « Les prochains » des fois des rendez-vous (`occurrencesBetween`, `isFinished`, un an au plus) et des mêmes tâches et cartes, sans celles en retard (comptées dans « En retard »), triés par `compareEntries` (toute la journée, puis l'heure, puis sans heure) ; une répétition peut y revenir à chacune de ses fois ;
  - tuile Listes : `public/js/lists-tile.js` (`listsTileShown`, `chosenListIds`, `toggleChosenList`).
- Les pastilles du bandeau, le résumé du matin et l'écran Agenda ne lisent jamais ce réglage.
- Lu et écrit par `server/home.js` seulement ; envoyé avec `/api/me` et la synchronisation de la personne seulement ; jamais à un autre compte, à l'Admin, aux assistants IA ni au lien public ; jamais dans les journaux.

## 5. Tests

- `test/accueil-perso.test.js` : largeurs et paires (une « Moitié » seule s'étire), départ = avant ; normaliser et refuser ; tuile Agenda pour chaque combinaison (les deux, rendez-vous seulement, tâches seulement), « Les prochains » 2, 3, 5, rendez-vous du jour, tri mêlé ; listes choisies (quatre au plus, ordre, liste plus visible, retour à « Par type ») ; notes et cadeaux ; serveur (`account.home`, liste non visible 404, invité sans Listes 403, jamais dans la synchronisation d'un autre compte, colonne vide au retour au départ) ; copie locale hors ligne ; contrôles des écrans et du kit.
- Tests existants mis à jour (`home-tiles`, `accueil`, `projects-tile`, `gifts`, `notes-ui`…) ; les tests « annuaire identique avec ou sans invités » et « identique avec ou sans réservation » restent verts.
- Captures avant / après dans Chromium : avec les réglages de départ, l'Accueil et tous les autres écrans du téléphone sont identiques au pixel près, en clair et en sombre ; Réglages › Accueil change comme prévu (« Aperçu », résumés).
- Ordinateur (décision 7) : `test/accueil-pc.test.js` : `pcTileSpans` à trois colonnes, et à quatre pour vérifier la règle sur une autre grille (départ, chaque cas de trou, dernière ligne, une seule tuile, tuiles masquées et fonctions non utilisées, toutes les largeurs dans plusieurs ordres : chaque ligne pleine, la dernière comprise, ordre gardé), contrôles des écrans (le téléphone garde `tileLayout` et `tile--wide`) et du kit ; captures de l'ordinateur à 1 280 et 1 600 px (trois colonnes aux deux largeurs), en clair et en sombre, et du téléphone avant / après, identiques au pixel près.

## 6. Addendum du 2 décembre 2026 : « + » dans le titre des tuiles

Décision du propriétaire du 2 décembre 2026, maquettes validées dans [`design/accueil-perso/plus/`](../design/accueil-perso/plus/README.md) ; sans migration.

- Un petit « + » rond au bout de la ligne du titre (`.tile__top` : le titre `.tile__head`, inchangé, puis le bouton `.tile__quick`, jamais dedans ; kit 16.59) : « Nouveau rendez-vous » (Agenda), « Nouvelle liste » (Listes), « Nouvelle note » (Notes), « Nouvelle carte dans … » (Projets en « Un projet » seulement). Disque de 32 px, zone touchée de 44 × 44 px ; 28 px et info-bulle sur ordinateur ; les titres gardent leur hauteur ; en « Moitié », le nom est coupé par « … » avant le « + ».
- Une seule règle, `tileQuickAdds` (`public/js/home-tiles.js`) : rendez-vous utilisés (`appointmentsOn`, case « Agenda » d'un invité), Listes utilisées, Notes utilisées, et pour Projets un projet visible où la personne peut créer des cartes (`projectRights().createCards` : jamais « Lecture seule ») et qui a une colonne. Les règles du serveur ne changent pas.
- Tuile Notes : plus de ligne « Nouvelle note » ni « Dicter » (plus de dictée sur l'Accueil) ; trois notes au départ (`defaultNotesTile` : `{ count: 3 }`, cinq sur ordinateur). Comme `homeOptionsToKeep` ne garde que ce qui diffère du départ, un compte sans choix (ou revenu à 2, l'ancien départ) passe à 3 ; un choix 2 fait désormais est gardé.
- Tuile Listes sans liste : « Aucune liste » seulement (le « + » remplace la ligne « Nouvelle liste »).
- Projets : passage de relais à usage unique `app.openProjectAdd`, lu par `screens/project.js` à l'arrivée dans ce projet : première colonne, champ d'ajout ouvert, curseur dedans (barre d'ajout du téléphone ; champ de la colonne sur ordinateur, comme `startNewCard` et la touche N). Exception ajoutée à `test/focus.test.js`.
- Tests : `test/plus-tuiles.test.js` ; tests existants mis à jour (`accueil`, `accueil-perso`, `home-tiles`, `notes-ui`, `dictee`, `focus`).
