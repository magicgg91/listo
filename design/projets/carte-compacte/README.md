# Carte ouverte plus compacte : « Pièces jointes »

Demande du propriétaire du 9 décembre 2026 ; maquette B choisie parmi trois
(A : bande de vignettes et liens sur une ligne ; B : une seule section
« Pièces jointes » ; C : photos et liens dans les champs du téléphone et dans
la colonne de droite de l'ordinateur), avec une précision : sur ordinateur,
photos et liens restent dans la partie gauche de la fenêtre.

- Une seule section « Pièces jointes » sous la description, avec le nombre
  total de photos et de liens : vignettes carrées à la suite (72 px, 88 px sur
  ordinateur), puis les liens en pastilles (le titre ouvre le lien, ⋮ :
  « Modifier le lien », « Copier l'adresse », « Retirer »).
- Un seul « + Ajouter » à côté du titre : un menu « Photo » et « Lien »,
  seulement pour qui peut modifier la carte, chacun tant que sa limite n'est
  pas atteinte (10 photos, 20 liens).
- Téléphone : chaque champ sur une ligne, le nom à gauche, la valeur à droite.

Kit : sections 16.71 (vignettes) et 16.72 (`.kc__sectionbar`, `.kchips`,
`.kchip`) ; écran `public/js/screens/card-photos.js`.

| Fichier | Contenu |
| --- | --- |
| `telephone-clair.png`, `telephone-sombre.png` | Téléphone, 390 points de large à 2x (toute la carte) |
| `telephone-ajouter.png` | Téléphone, menu de « + Ajouter » |
| `ordinateur-clair.png`, `ordinateur-sombre.png` | Ordinateur, 1 440 × 900 points à 2x |

Captures de l'application construite (exemples inventés : projet « Salle de
bain », carte « Choisir le carrelage » ; compte de Léa).
