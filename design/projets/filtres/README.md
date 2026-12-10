# Barre des filtres d'un projet sur une seule ligne (ordinateur)

Demande du propriétaire du 9 décembre 2026 : « soit on affiche 1 seule ligne
et on a le + pour les étiquettes, soit on affiche 2 lignes complètes, mais
pas 1 et demie ». Choix : une ligne. Puis : « ça ne va pas faire beaucoup
d'étiquettes affichées », trois maquettes pour gagner de la place.

## Maquettes (`maquettes/`, projet d'exemple à 18 étiquettes, 1 440 px)

- `0-une-ligne` : une ligne, sans autre changement (3 étiquettes, puis « + 15 »).
- `a` : **compacte, retenue** (6 étiquettes) : icônes à la place des mots
  « Personnes », « Priorité », « Étiquettes », personnes par leur pastille,
  priorités par leur flèche, boutons un peu plus petits.
- `b` : personnes et priorité en menus déroulants dans la ligne (6 étiquettes).
- `c` : menus dans la barre du titre, la ligne entière pour les étiquettes (8).

## Construit (`construit/`)

- `1440-sombre`, `1440-clair` : 6 étiquettes et « + 12 » ;
- `1920-sombre` : 11 étiquettes et « + 7 » ;
- `1100-clair` : 4 étiquettes ;
- `filtres-choisis-sombre` : « Moi », « Élevée » et une étiquette choisies,
  « Effacer les filtres » au bout de la même ligne ;
- `toutes-etiquettes-sombre` : après « + N », toutes les étiquettes.

Le nombre d'étiquettes est recalculé quand la fenêtre change de largeur.
Téléphone inchangé (feuille « Filtrer les cartes »).

## Priorités choisies (10 décembre 2026)

Retour du propriétaire : deux coches côte à côte ne disaient plus quelles
priorités étaient choisies. Une priorité choisie garde maintenant sa flèche
(ou « = »), marquée seulement par un contour de sa couleur :
`construit/priorites-choisies-clair` et `-sombre` (« Élevée » et « Basse »
choisies, « Normale » non).
