# Listo : photos sur les cartes des projets (maquettes et captures)

Maquettes validées par le propriétaire le **8 décembre 2026** (« ok pour ta maquette »), pour la carte « Projets : pièces jointes sur les cartes (photos, fichiers) » du projet « Dév Listo ». Décisions : photos seulement, 5 Mo et 10 photos par carte, ajout possible hors ligne, section « Photos » à part (sous la description), assistants IA : voir les photos et en ajouter. **Les projets, cartes et photos montrés sont des exemples** (projet « Salle de bain », carte « Choisir le carrelage », Léa).

| Fichier | Rôle |
|---|---|
| `maquettes/` | 6 PNG des maquettes validées, téléphone 390 × 844 points à 2x, clair seulement |
| `construit/` | 16 PNG de l'application construite le 8 décembre 2026, téléphone 390 × 844 points à 2x (clair `-light` et sombre `-dark`), ordinateur 1 440 × 900 (`f-pc-…`) |

## Maquettes (`maquettes/`)

- `a-carte`, `a-carte-photos` : une carte ouverte avec trois photos : section « Photos » (nombre à droite) sous la description, trois vignettes par ligne et la vignette « Ajouter » (appareil photo) ; la deuxième, un peu plus bas dans la carte.
- `b-visionneuse` : une photo ouverte en grand, « Photo 2 sur 3 », menu ⋮ et fermeture, « Ajoutée par … · date » en bas.
- `b-menu` : le menu ⋮ de la visionneuse : enregistrer sur l'appareil, « Retirer la photo ».
- `c-hors-ligne` : une photo ajoutée hors ligne, vignette « En attente ».
- `d-dix-photos` : dix photos : plus de vignette « Ajouter », texte « 10 photos au plus par carte. ».

## Captures de l'application construite (`construit/`)

Écrans réels (photos choisies avec le sélecteur de fichiers, aucun ajout dans la page), sur une instance jetable avec les mêmes exemples :

- `a-carte`, `a-carte-photos` : la carte « Choisir le carrelage » et sa section « Photos » avec trois photos.
- `b-visionneuse`, `b-menu` : la visionneuse « Photo 2 sur 3 » et son menu ⋮ (« Enregistrer sur l'appareil », « Retirer la photo »).
- `c-hors-ligne` : photo ajoutée hors ligne, vignette « En attente » (image lue dans la copie locale par le service worker) ; `c-revenu` : après le retour du réseau, la photo est envoyée et la vignette normale.
- `e-face` : le tableau du projet : la face de la carte montre le nombre de photos (icône image et « 4 ») à côté des liens et des commentaires.
- `f-pc-carte`, `f-pc-visionneuse` : sur ordinateur, la carte dans sa fenêtre au centre (quatre photos par ligne) et la visionneuse avec ses flèches.

Comparaison avec les maquettes : même section, mêmes libellés, mêmes boutons. Différences, toutes attendues :

- **Face des cartes** : ajoutée à la construction (pas de maquette) : icône image et nombre de photos, comme les liens et les commentaires.
- **Ordinateur** : pas de maquette ; quatre vignettes par ligne au lieu de trois, visionneuse avec des flèches pour passer d'une photo à l'autre (sur le téléphone : glisser de côté).
- **Non capturée** : `d-dix-photos` (dix photos) ; la limite est vérifiée par les tests (`test/card-photos-phone.test.js`, `test/mcp-card-photos.test.js`).
- **Sombre** : `c-hors-ligne` et `c-revenu` en clair seulement.
