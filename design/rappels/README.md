# Listo : deux rappels, une seule liste de choix, rappel personnalisé (maquettes)

Maquettes validées par le propriétaire le **4 décembre 2026** pour le cadrage [`docs/cadrage-rappels.md`](../../docs/cadrage-rappels.md) (réponses en section 10). **Les prénoms, listes et rendez-vous montrés sont des exemples** (Guillaume ; lundi 23 novembre 2026). Les planches disent encore « Avant l'heure » ; le nom retenu est « Avant l'échéance » (tâches et cartes) ou « Avant le début » (rendez-vous), voir `avant-echeance.png`.

| Fichier | Rôle |
|---|---|
| `planche-clair.png`, `planche-sombre.png` | Les maquettes A à G côte à côte, un titre au-dessus de chacune |
| `avant-echeance.png` | La feuille « Rappel personnalisé » avec les libellés retenus (clair, puis sombre) |
| `captures/` | Les PNG des maquettes, téléphone 390 × 844 points à 2x, clair (`-light`) et sombre (`-dark`), et `pc-deux-rappels.png` (ordinateur, 1 440 × 900) |
| `construit/` | 16 PNG de l'application construite le 4 décembre 2026, téléphone 390 × 844 points à 2x, clair et sombre, mêmes noms que les maquettes |

## Maquettes (`captures/`)

- `a-un-rappel` : une tâche avec un rappel et le bouton « + Deuxième rappel ».
- `b-deux-rappels` : deux rappels, chacun avec « Retirer ».
- `c-liste` : la liste commune ouverte (avec une heure).
- `d-perso-avant`, `d-perso-heure` : la feuille « Rappel personnalisé », durée avant l'échéance ou heure précise.
- `e-rdv-deux` : un rendez-vous à heure avec deux rappels.
- `f-journee-deux`, `f-journee-liste` : un rendez-vous « Toute la journée » : deux rappels, puis la liste « sans heure ».
- `g-fiche-tache`, `g-fiche-rdv` : où les rappels se lisent (résumé de la ligne « Échéance », fiche du rendez-vous).

## Captures de l'application construite (`construit/`)

Écrans réels (aucun ajout dans la page, seulement des touchers et des choix), sur une instance jetable avec les mêmes exemples, le 4 décembre 2026 :

- `a-un-rappel` : la sous-page « Échéance » de la tâche « Dentiste » (mercredi 25, 18:00), un rappel « La veille (24 h avant) » et « + Deuxième rappel ».
- `b-deux-rappels` : « À l'heure » choisi dans la liste du deuxième rappel : « Rappels », deux lignes, chacune avec « Retirer ».
- `g-fiche-tache` : retour à la fiche : « mer. 25 nov. · 18:00 · rappels la veille et à l'heure ».
- `d-perso-avant`, `d-perso-heure` : « Personnalisé… » choisi sur le premier rappel : le panneau « Rappel personnalisé » de la sous-page, « Avant l'échéance » (24 h 0 min, aperçu « Mardi 24 novembre à 18:00 »), puis « Heure précise » (« La veille », 9:00).
- `g-fiche-rdv`, `e-rdv-deux` : le rendez-vous « Contrôle technique » (14:30 – 15:30), fiche « Rappels 1 h avant et à l'heure · à 13:30 et à 14:30 », puis sa feuille « Modifier ».
- `f-journee-deux` : le rendez-vous « Toute la journée » « Anniversaire de Mamie » avec « La veille à 18:00 » et « Le jour même à 8:00 ».

Comparaison avec les maquettes : mêmes champs, mêmes libellés, même ordre et mêmes boutons. Différences, toutes attendues :

- **Libellés retenus** : « Avant l'échéance » (et « Avant le début » pour un rendez-vous) au lieu de « Avant l'heure » (section 10, point 10 du cadrage).
- **Apostrophe droite** (« À l'heure », « jusqu'à ») comme dans tous les textes de l'application ; les maquettes avaient l'apostrophe typographique.
- **Texte d'aide de « Heure précise »** : la phrase « Pour ce qui se répète : à chaque fois. » n'apparaît que pour ce qui se répète (« Dentiste » ne se répète pas).
- **Position de défilement** : le champ des rappels est centré dans la feuille, quelques points plus haut ou plus bas que sur les maquettes ; la sous-page « Échéance » est 8 points plus haute (hauteur du contenu).
- **Non capturées** : `c-liste` et `f-journee-liste` (la liste de choix ouverte) : c'est la liste native du téléphone (`<select>`), dessinée par le système et absente d'une capture d'écran du navigateur sans affichage ; ses choix (avec ou sans heure) sont vérifiés par `test/reminders.test.js` (`choicesFor`). Ni l'ordinateur (`pc-deux-rappels`) : le champ est le même module (`screens/reminders-field.js`).

