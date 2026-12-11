# Listo : contenu des tuiles larges sur 2 ou 3 colonnes (Accueil de l'ordinateur, maquettes)

Maquettes du 11 décembre 2026 (version 3, règle retenue après les réponses du propriétaire le même jour) pour la carte « Accueil ordinateur : contenu des tuiles larges sur 2 ou 3 colonnes » du projet « Dév Listo ». **Validées et construites** (`public/js/tile-columns.js`, kit 16.79).

Demande : « avec tuile projet / liste sur 2 ou 3 colonnes, on peut aussi passer les elements/cartes/produits sur 2 ou 3 colonnes […] regarder l'espace perdu ». Réponses du propriétaire : toutes les tuiles ; ordre de lecture colonne par colonne ; on remplit les colonnes. Après la version 1 : « on ne doit pas avoir une grande ligne qui prend toute la largeur avec du vide » (« N autres » et « Tous les projets » prennent la dernière case : 1 + 1 ou 3 + 1 en 2 colonnes, 2 + 1, 5 + 1 ou 8 + 1 en 3 colonnes) ; Listes et Compte d'accord ; « Une note » ne change pas.

Balisage réel des tuiles (`public/js/screens/home.js`) et kit tel quel (`public/css/listo.css`), plus `colonnes.css`, le seul ajout. Les planches ne changent aucun fichier de l'application. **Les prénoms, listes, notes et projets montrés sont des exemples.** Les tuiles sont à leur largeur réelle sur un écran de 1 440 px : 655 px pour 2 colonnes, 990 px pour 3 colonnes. Pour refaire les planches : `node colonnes.mjs` (Playwright installé à part).

## Règle retenue

- Sur l'ordinateur, une tuile de 2 colonnes range ses lignes sur 2 colonnes, et une tuile de 3 colonnes sur 3. On lit la première colonne de haut en bas, puis la suivante.
- **On remplit** : la tuile montre au moins le nombre choisi, puis finit la dernière rangée. Pour « Une liste », avec « N autres » : « 3 éléments » donne 3 éléments et « N autres » en 2 colonnes, 5 et « N autres » en 3 ; « 5 éléments », 5 et « N autres » ; « 8 éléments », 9 et « N autres » en 2 colonnes, 8 et « N autres » en 3. Sans rien de plus, les éléments à faire remplissent les cases.
- **« N autres » et « Tous les projets » prennent la dernière case**, jamais une grande ligne sur toute la largeur. Par exemple, en 3 colonnes : 5 éléments et « 9 autres » sur deux rangées, ou 8 et « 6 autres » sur trois rangées.
- **Jamais de colonne vide** : avec peu de lignes, les colonnes remplies se partagent la largeur. Par exemple, 2 éléments dans une tuile de 3 colonnes font 2 demi-colonnes, et 4 lignes font 2 colonnes de 2.
- Contenu fixe (Listes, Compte) : il n'y a rien à remplir, les lignes se partagent les colonnes (validé).
- Agenda : les trois nombres sont déjà côte à côte. Seul ce qui est dessous passe en colonnes (« Rendez-vous du jour », « Les N prochains ») ; le titre dit le nombre montré (« Les 4 prochains »).
- Un projet : les pastilles des colonnes du projet tiennent déjà sur la largeur ; seules les cartes passent en colonnes.
- **Inchangés** : « Une note » (décision du propriétaire), le téléphone, les tuiles d'une colonne, les messages « Rien à faire » et « Aucune… », et l'aperçu de Réglages › Accueil.

## Planches

Une planche claire et une planche sombre par sorte de tuile. Chaque rangée montre un réglage, en 2 colonnes à gauche et en 3 colonnes à droite. La rangée marquée « Aujourd'hui » montre l'écran actuel, pour comparer.

| Fichier | Tuiles et réglages |
|---|---|
| `planche-1-une-liste-clair.png`, `-sombre` | Une liste : 3, 5 et 8 éléments avec « N autres », peu à faire (2 et 4 éléments), rien à faire |
| `planche-2-agenda-clair.png`, `-sombre` | Agenda : rendez-vous du jour, les 2, 3 et 5 prochains, rendez-vous et tâches, sans les nombres, les nombres seulement |
| `planche-3-projets-clair.png`, `-sombre` | Projets : Mes cartes, Mes projets (5 projets, 3 projets), Un projet (3 ou 6 colonnes du projet) |
| `planche-4-notes-a-offrir-clair.png`, `-sombre` | Notes (réglages 2, 3, 5) et À offrir (2, 3, 5) |
| `planche-5-listes-compte-clair.png`, `-sombre` | Listes par type, listes choisies (3, 4), Compte (et Admin avec des demandes de compte) |

## Réponses du propriétaire (11 décembre 2026)

1. Avec peu de lignes, les colonnes se partagent la largeur (proposé ; la variante en colonnes de largeur fixe est retirée des planches).
2. Un sous-titre long passe sur deux lignes : c'est bon ainsi.
3. « 8 éléments » : on voit au moins les 8 éléments choisis, puis « N autres » (9 et « N autres » en 2 colonnes).
