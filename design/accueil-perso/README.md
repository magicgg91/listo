# Listo : Accueil à la carte (maquettes)

Maquettes validées par le propriétaire le **1er décembre 2026** pour le cadrage [`docs/cadrage-accueil-perso.md`](../../docs/cadrage-accueil-perso.md) : chaque tuile de l'Accueil en « Moitié » ou en « Pleine largeur », et ce que montrent les tuiles Agenda, Listes, Notes et « À offrir », réglés dans Réglages › Accueil, une feuille « Tuile … » par tuile. **Les prénoms, listes, notes et rendez-vous montrés sont des exemples** (Gabriel, Léa, Zoé, Hugo ; lundi 23 novembre 2026).

| Fichier | Rôle |
|---|---|
| `planche-clair.png`, `planche-sombre.png` | Les six écrans côte à côte, un titre au-dessus de chacun |
| `captures/` | 12 PNG : 6 écrans du téléphone en clair (`-clair`) et en sombre (`-sombre`), 390 × 844 points à 2x (écrans 1, 5 et 6 en entier : ils défilent sur le téléphone) |
| `perso.css` | Les petits ajouts des maquettes, variables du kit uniquement (clair et sombre sans rien de plus) ; ils sont devenus la section 16.58 de `design/listo.css` (noms des classes changés : `.apercu` → `.home-preview`, `.perso-sec` → `.home-sheet__sec`, `.perso-task` → `.agenda-tile__task`, `.nobr` → `.home-sum__part`) |
| `perso.mjs` | Fabrique les pages statiques (balisage réel des écrans, kit de `public/css/`, sprite de `public/index.html`) et leurs captures |
| `planches.mjs` | Assemble les deux planches à partir des captures |
| `plus/` | « + » dans le titre des tuiles (maquettes validées le 2 décembre 2026, kit 16.59) : planches et captures, voir [`plus/README.md`](plus/README.md) |
| `appareils/` | Accueil du téléphone et de l'ordinateur séparés, aperçu modifiable sur ordinateur (1 à 3 colonnes, emplacement vide), tuiles « Une liste » et « Une note » (maquettes validées le 10 décembre 2026), voir [`appareils/README.md`](appareils/README.md) |
| `colonnes/` | Accueil de l'ordinateur : contenu des tuiles de 2 ou 3 colonnes rangé sur autant de colonnes, toutes les tuiles et tous leurs réglages (maquettes du 11 décembre 2026, à valider), voir [`colonnes/README.md`](colonnes/README.md) |

`perso.mjs` puis `planches.mjs` se lancent avec Node et Playwright (installé à part, ce n'est pas une dépendance de Listo) : `node perso.mjs && node planches.mjs`. Rien n'est changé dans le dépôt en dehors de ce dossier.

## Captures

1. `1-reglages-accueil` : Réglages › Accueil. « Écran d'accueil » comme avant ; « Aperçu » : le schéma de l'Accueil (Agenda ; Listes et Notes côte à côte ; À offrir ; Compte, seule sur sa ligne, étirée, avec un pointillé ; Projets) et « Seule sur sa ligne : prend toute la largeur » ; « Tuiles affichées » : une ligne à deux zones par tuile, le résumé de ses choix en couleur d'accent (« Pleine largeur · Rendez-vous et tâches · 3 prochains »), l'interrupteur à part (Compte grisé) ; « Réordonner » ; « Vaut pour tous vos appareils. »
2. `2-tuile-agenda` : feuille « Tuile Agenda » : « Largeur » (« Moitié | Pleine largeur »), « Afficher » (« Rendez-vous », « Tâches et cartes », « Au moins un des deux. »), « Les trois nombres » (interrupteur), « En dessous » (« Rien », « Les rendez-vous du jour », « Les prochains » avec « 2 | 3 | 5 »).
3. `3-tuile-listes` : feuille « Tuile Listes » : « Moitié », « Par type » ou « Des listes choisies », les listes à cocher, « 4 au plus, dans l'ordre de vos listes. »
4. `4-accueil-compact` : Agenda en moitié (les trois nombres l'un sous l'autre) à côté de Notes ; Listes en pleine largeur avec trois listes choisies ; Compte et Projets en moitié (deux cartes courtes).
5. `5-accueil-agenda-complet` : Agenda en pleine largeur, « Rendez-vous et tâches » à droite du titre, les trois nombres, puis « Les 3 prochains » (un rendez-vous avec son heure, une tâche avec un petit carré gris, le jour au début de la deuxième ligne) ; puis Listes et Notes, À offrir, Compte.
6. `6-accueil-rendez-vous` : la même tuile avec « Rendez-vous » seulement : « Aujourd'hui · Demain · Plus tard » (un rendez-vous n'est jamais en retard) et les trois prochains rendez-vous (« Jeu. 26 nov. · École Jules-Ferry »).

## Choix faits à la construction

Voir le cadrage, sections 2 et 4 : « Les prochains » triés comme l'Agenda (une tâche sans heure vient après les rendez-vous du même jour, alors que la maquette 5 la montre entre deux rendez-vous) ; ce qui est compté écrit à droite du titre seulement en pleine largeur et quand ce n'est pas le choix de départ ; « Aperçu » lu en une phrase ; « Rien » et l'interrupteur des nombres jamais désactivés ensemble.
