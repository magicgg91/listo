# Listo : contenu des tuiles larges sur 2 ou 3 colonnes (Accueil de l'ordinateur, maquettes)

Maquettes du 11 décembre 2026 (version 2, après les réponses du propriétaire le même jour) pour la carte « Accueil ordinateur : contenu des tuiles larges sur 2 ou 3 colonnes » du projet « Dév Listo ». **À valider par le propriétaire.**

Demande : « avec tuile projet / liste sur 2 ou 3 colonnes, on peut aussi passer les elements/cartes/produits sur 2 ou 3 colonnes […] regarder l'espace perdu ». Réponses du propriétaire : toutes les tuiles ; ordre de lecture colonne par colonne ; on remplit les colonnes. Après la version 1 : « on ne doit pas avoir une grande ligne qui prend toute la largeur avec du vide » (« N autres » et « Tous les projets » prennent la dernière case : 1 + 1 ou 3 + 1 en 2 colonnes, 2 + 1, 5 + 1 ou 8 + 1 en 3 colonnes) ; Listes et Compte d'accord ; « Une note » ne change pas.

Balisage réel des tuiles (`public/js/screens/home.js`) et kit tel quel (`public/css/listo.css`), plus `colonnes.css`, le seul ajout. Aucun fichier de l'application n'est changé. **Les prénoms, listes, notes et projets montrés sont des exemples.** Les tuiles sont à leur largeur réelle sur un écran de 1 440 px : 655 px pour 2 colonnes, 990 px pour 3 colonnes. Pour refaire les planches : `node colonnes.mjs` (Playwright installé à part).

## Règle proposée

- Sur l'ordinateur, une tuile de 2 colonnes range ses lignes sur 2 colonnes, et une tuile de 3 colonnes sur 3. On lit la première colonne de haut en bas, puis la suivante.
- **On remplit** : le nombre choisi est arrondi pour finir la dernière rangée, et donne le nombre de cases (« 5 éléments » : 6 cases en 2 comme en 3 colonnes ; « 8 éléments » : 8 cases en 2 colonnes, 9 en 3).
- **« N autres » et « Tous les projets » prennent la dernière case**, jamais une grande ligne sur toute la largeur. Par exemple, en 2 colonnes : 3 éléments et « 11 autres » ; en 3 colonnes : 2 éléments et « 12 autres » sur une rangée, ou 5 et « 9 autres » sur deux rangées, ou 8 et « 6 autres » sur trois rangées.
- **Jamais de colonne vide** : avec peu de lignes, les colonnes remplies se partagent la largeur. Par exemple, 2 éléments dans une tuile de 3 colonnes font 2 demi-colonnes, et 4 lignes font 2 colonnes de 2. La planche 1 montre aussi l'autre choix, des colonnes de largeur fixe.
- Contenu fixe (Listes, Compte) : il n'y a rien à remplir, les lignes se partagent les colonnes (validé).
- Agenda : les trois nombres sont déjà côte à côte. Seul ce qui est dessous passe en colonnes (« Rendez-vous du jour », « Les N prochains ») ; le titre dit le nombre montré (« Les 4 prochains »).
- Un projet : les pastilles des colonnes du projet tiennent déjà sur la largeur ; seules les cartes passent en colonnes.
- **Inchangés** : « Une note » (décision du propriétaire), le téléphone, les tuiles d'une colonne, les messages « Rien à faire » et « Aucune… », et l'aperçu de Réglages › Accueil.

## Planches

Une planche claire et une planche sombre par sorte de tuile. Chaque rangée montre un réglage, en 2 colonnes à gauche et en 3 colonnes à droite. La rangée marquée « Aujourd'hui » montre l'écran actuel, pour comparer.

| Fichier | Tuiles et réglages |
|---|---|
| `planche-1-une-liste-clair.png`, `-sombre` | Une liste : 3, 5 et 8 éléments avec « N autres », peu à faire (2 et 4 éléments, avec la variante en colonnes de largeur fixe), rien à faire |
| `planche-2-agenda-clair.png`, `-sombre` | Agenda : rendez-vous du jour, les 2, 3 et 5 prochains, rendez-vous et tâches, sans les nombres, les nombres seulement |
| `planche-3-projets-clair.png`, `-sombre` | Projets : Mes cartes, Mes projets (5 projets, 3 projets), Un projet (3 ou 6 colonnes du projet) |
| `planche-4-notes-a-offrir-clair.png`, `-sombre` | Notes (réglages 2, 3, 5) et À offrir (2, 3, 5) |
| `planche-5-listes-compte-clair.png`, `-sombre` | Listes par type, listes choisies (3, 4), Compte (et Admin avec des demandes de compte) |

## Points à trancher

1. Avec peu de lignes : faut-il que les colonnes se partagent la largeur (proposé), ou qu'elles gardent leur largeur et laissent une place vide à droite (variante de la planche 1) ?
2. En colonnes, un sous-titre long (« Aujourd'hui · Tâches de la maison ») passe sur deux lignes, et toute la rangée prend cette hauteur. Faut-il plutôt le couper sur une ligne, avec « … » ?
3. « 8 éléments » en 2 colonnes donne 8 cases, donc 7 éléments et « N autres ». Faut-il garder cela, ou passer à 10 cases (9 éléments et « N autres ») pour montrer au moins les 8 éléments choisis ?
