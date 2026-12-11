# Listo : contenu des tuiles larges sur 2 ou 3 colonnes (Accueil de l'ordinateur, maquettes)

Maquettes du 11 décembre 2026 pour la carte « Accueil ordinateur : contenu des tuiles larges sur 2 ou 3 colonnes » du projet « Dév Listo ». **À valider par le propriétaire.**

Demande : « avec tuile projet / liste sur 2 ou 3 colonnes, on peut aussi passer les elements/cartes/produits sur 2 ou 3 colonnes […] regarder l'espace perdu ». Réponses du propriétaire : toutes les tuiles ; ordre de lecture colonne par colonne ; on remplit les colonnes.

Balisage réel des tuiles (`public/js/screens/home.js`) et kit tel quel (`public/css/listo.css`), plus `colonnes.css`, le seul ajout. Aucun fichier de l'application n'est changé. **Les prénoms, listes, notes et projets montrés sont des exemples.** Les tuiles sont à leur largeur réelle sur un écran de 1 440 px : 655 px pour 2 colonnes, 990 px pour 3 colonnes. Pour refaire les planches : `node colonnes.mjs` (Playwright installé à part).

## Règle proposée

- Sur l'ordinateur, une tuile de 2 colonnes range ses lignes sur 2 colonnes, et une tuile de 3 colonnes sur 3. On lit la première colonne de haut en bas, puis la suivante.
- **On remplit** : le nombre choisi est arrondi pour finir la dernière rangée. Par exemple, « 5 éléments » donne 6 éléments, en 2 comme en 3 colonnes ; « 8 éléments » donne 8 éléments en 2 colonnes et 9 en 3 colonnes. Les Notes ont déjà deux lignes de plus sur l'ordinateur ; l'arrondi se fait après.
- **Jamais de colonne vide** : avec peu de lignes, les colonnes remplies se partagent la largeur. Par exemple, 2 éléments dans une tuile de 3 colonnes font 2 demi-colonnes, et 4 lignes font 2 colonnes de 2.
- « N autres » (Une liste) et « Tous les projets » (Mes projets) restent **sous les colonnes**, sur toute la largeur, jamais à la place d'un élément.
- Contenu fixe (Listes, Compte) : il n'y a rien à remplir, les lignes se partagent les colonnes.
- Agenda : les trois nombres sont déjà côte à côte. Seul ce qui est dessous passe en colonnes (« Rendez-vous du jour », « Les N prochains ») ; le titre dit le nombre montré (« Les 4 prochains »).
- Un projet : les pastilles des colonnes du projet tiennent déjà sur la largeur ; seules les cartes passent en colonnes.
- Une note : le texte continue de colonne en colonne, cinq lignes chacune, comme dans un journal.
- **Inchangés** : le téléphone, les tuiles d'une colonne, les messages « Rien à faire » et « Aucune… », et l'aperçu de Réglages › Accueil.

## Planches

Une planche claire et une planche sombre par sorte de tuile. Chaque rangée montre un réglage, en 2 colonnes à gauche et en 3 colonnes à droite. La rangée marquée « Aujourd'hui » montre l'écran actuel, pour comparer.

| Fichier | Tuiles et réglages |
|---|---|
| `planche-1-une-liste-clair.png`, `-sombre` | Une liste : 3, 5 et 8 éléments, « N autres », peu à faire, rien à faire |
| `planche-2-agenda-clair.png`, `-sombre` | Agenda : rendez-vous du jour, les 2, 3 et 5 prochains, rendez-vous et tâches, sans les nombres, les nombres seulement |
| `planche-3-projets-clair.png`, `-sombre` | Projets : Mes cartes, Mes projets (5 projets, 3 projets), Un projet (3 ou 6 colonnes du projet) |
| `planche-4-notes-a-offrir-clair.png`, `-sombre` | Notes (réglages 2, 3, 5) et À offrir (2, 3, 5) |
| `planche-5-listes-compte-note-clair.png`, `-sombre` | Listes par type, listes choisies (3, 4), Compte (et Admin avec des demandes de compte), Une note |

## Points à trancher

1. Avec peu de lignes, faut-il que les colonnes se partagent la largeur (ce qui est proposé), ou que les colonnes gardent leur largeur et laissent une place vide à droite ?
2. « Une note » en colonnes de journal : est-ce lisible, ou vaut-il mieux garder une seule colonne de texte, plus large et plus haute ?
3. En colonnes, un sous-titre long (« Aujourd'hui · Tâches de la maison ») passe sur deux lignes, et toute la rangée prend cette hauteur. Faut-il plutôt le couper sur une ligne, avec « … » ?
