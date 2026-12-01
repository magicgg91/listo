# Listo : Agenda (maquettes)

Maquettes validées par le propriétaire le **1er décembre 2026** pour le cadrage [`docs/cadrage-agenda.md`](../../docs/cadrage-agenda.md). L'écran « Échéances » devient « Agenda » : deux vues, « Liste » (l'écran d'avant, avec les rendez-vous mêlés aux tâches et aux cartes, rangés par heure) et « Calendrier » (le mois, des repères sous les jours, l'agenda du jour choisi dessous) ; des rendez-vous liés à aucune liste, qui ne se cochent pas ; la tuile « Agenda » de l'Accueil sur toute la largeur. **Les prénoms, listes, cartes et rendez-vous montrés sont des exemples** (Guillaume, Léa, Zoé, Hugo ; lundi 23 novembre 2026, 10:30).

**Deux changements du propriétaire après les captures** (ils comptent plus que les images) :

1. **La ligne « + Nouveau rendez-vous » sous l'agenda du jour est retirée** (elle faisait double emploi avec le « + » de la barre du haut, ou le bouton « Nouveau rendez-vous » de l'en-tête sur ordinateur). Elle est encore visible sur `3b-calendrier-jour-vide` et `pc-calendrier` : un jour vide dit seulement « Rien ce jour-là ».
2. **La tuile retenue est la variante B** (`7b-accueil-b`) : toute la largeur, en tête de l'Accueil. La variante A (`7-accueil-a`, demi-largeur) n'est pas construite.

| Fichier | Rôle |
|---|---|
| `captures/` | 31 PNG : 14 écrans du téléphone en clair (`-clair`) et en sombre (`-sombre`), 390 × 844 points à 2x ; 3 écrans de l'ordinateur en clair, 1 440 × 900 points à 1x |
| `agenda.css` | Les petits ajouts des maquettes, variables du kit uniquement (clair et sombre sans rien de plus). Ce qui sert à l'étape 1 (choix de la vue, calendrier, jour vide, ordinateur, tuile B) est devenu la section 16.56 de `design/listo.css` ; les lignes des rendez-vous, la feuille et la fiche suivront à l'étape 2 |
| `agenda.mjs` | Fabrique les captures sur l'application réelle (instance jetable, base en mémoire) en ajoutant dans la page les rendez-vous, le calendrier et les feuilles ; contient les deux icônes dessinées pour l'Agenda (`i-calendar-clock`, `i-map-pin`) |
| `planches.mjs` | Assemble les planches (téléphone clair, téléphone sombre, ordinateur) à partir des captures |

`agenda.mjs` se lance avec le banc de captures du README (`capture.mjs`, son certificat de test local et Playwright), qui n'est pas dans le dépôt : `SHOTS=agenda.mjs PROJETS=1 DEADLINES=1 TZ=Europe/Paris node capture.mjs fr <dossier>`. Rien n'est changé dans le dépôt par ces scripts.

## Captures

Téléphone :

- `1-liste` : Agenda, vue Liste : « Liste | Calendrier » sous le titre, au-dessus de « Toutes | Les miennes » ; le « + » rond en haut à droite ; « En retard », puis « Aujourd'hui » avec deux rendez-vous (barre d'accent, icône calendrier-horloge à la place de la case, heure en pastille, lieu, personnes) mêlés aux tâches et aux cartes, par heure.
- `1b-liste-semaine` : vue Liste, « Cette semaine » : un rendez-vous avec sa date dans la pastille (« jeu. 26 nov. · 18:00 »), un anniversaire « Toute la journée » (deux pastilles).
- `2-calendrier-aujourdhui` : vue Calendrier, aujourd'hui choisi (cerclé et plein) : « < Novembre 2026 > », « Aujourd'hui », lundi d'abord, trois repères au plus sous chaque jour (rond = rendez-vous, carré gris = tâche ou carte, carré rouge = en retard), la légende, puis l'agenda du jour.
- `3-calendrier-jeudi` : le jeudi 26 choisi (plein ; aujourd'hui reste cerclé) : un rendez-vous et une tâche.
- `3b-calendrier-jour-vide` : un jour sans rien : « Rien ce jour-là » (la ligne « + Nouveau rendez-vous » dessous est **retirée**, voir plus haut).
- `4-nouveau`, `4b-nouveau-suite` : « Nouveau rendez-vous » (qui se répète) : Titre, Date, « Toute la journée », Début et Fin, Lieu, Répétition, Fin de la répétition (« Jamais | Le … | Après N fois »), Rappel, Note, Personnes (le choix du partage des listes, « Modifier | Lire », le propriétaire verrouillé) ; « Annuler » et « Enregistrer » restent en bas quand la feuille défile.
- `5-toute-la-journee` : « Toute la journée » activé : pas d'heures.
- `6-fiche` : la fiche d'un rendez-vous (propriétaire) : quand, lieu, rappel, note, personnes ; « Modifier » et « Supprimer ».
- `6b-fiche-lecture-seule` : en « Lecture seule » : aucun bouton, « Léa a partagé ce rendez-vous avec vous en lecture seule. ».
- `6c-fiche-repetition` : un rendez-vous qui se répète (« Chaque semaine (le lundi) », depuis… jusqu'au…).
- `6d-repetition-choix` : « Modifier » sur un rendez-vous qui se répète : « Ce rendez-vous seulement », « Celui-ci et les suivants », « Tous ».
- `7-accueil-a` : tuile « Agenda », variante A (demi-largeur, **non retenue**).
- `7b-accueil-b` : tuile « Agenda », **variante B, retenue** : toute la largeur, en tête ; « En retard / Aujourd'hui / Plus tard » côte à côte, puis « Rendez-vous du jour » (deux lignes : heure, titre, lieu ou personnes, icône de répétition).

Ordinateur :

- `pc-calendrier` : vue Calendrier : le mois dans une carte à gauche (420 px, cases de 54 px), l'agenda du jour choisi à droite ; « Liste | Calendrier » et « Toutes | Les miennes » côte à côte sous le titre ; « Nouveau rendez-vous » dans l'en-tête (la ligne « Nouveau rendez-vous » sous l'agenda du jour est **retirée**).
- `pc-liste` : vue Liste sur ordinateur.
- `pc-nouveau` : « Nouveau rendez-vous » en fenêtre au centre.

## Nouveaux composants

Étape 1 (dans `design/listo.css`, section 16.56) : `.rdv-view` (choix de la vue), `.cal` et ses parties (`.cal__nav`, `.cal__month`, `.cal__head`, `.cal__grid`, `.cal__week`, `.cal__day`, `.cal__num`, `.cal__dots`, `.cal__dot`, `--task`, `--late`, `.cal__legend`), `.rdv-none` (jour vide), `.rdv-pc` (ordinateur), tuile B (`.rdv-tile__stats`, `.rdv-tile__stat`, `.rdv-tile__caption`, `.rdv-tile__when`, `.rdv-tile__strong`).

Étape 2 (construite, section 16.56 (suite) de `design/listo.css`) : ligne d'un rendez-vous (`.item--rdv`, `.rdv-mark`, `.is-past` et `.rdv-done` « Terminé »), feuille (`.rdv-form`, `.rdv-end`, `.rdv-sub`, `.rdv-count`, `.rdv-end-time`, `.rdv-actions`), fiche (`.rdv-detail`, `.rdv-ro`, `.rdv-hint`, `.rdv-leave`), choix de la portée (`.rdv-choice`), « + » de la barre du haut (`.rdv-plus`) et de l'en-tête (`.rdv-new-pc`) ; icônes `i-calendar-clock` (calendrier ouvert en bas à droite, une horloge dedans) et `i-map-pin` (repère de lieu), dessinées dans le style du sprite (24 × 24, trait, couleur héritée), dans `icons-sprite.html`, `components.html` et `public/index.html`.

Après le premier usage (1er décembre 2026, « B + C », section 16.57 de `design/listo.css`) : sur le téléphone, « Liste | Calendrier » devient la pilule de deux icônes `.rdv-views` / `.rdv-views__opt` dans la barre du haut, « Les miennes » le bouton rond « personne » `.rdv-mine` (aria-pressed) avec le bandeau `.rdv-mine-banner` (« Seulement les miennes · Tout afficher ») ; place gardée jusqu'à 360 px par `.rdv-bar--tight` puis `.rdv-bar--narrow` ; ordinateur inchangé.
