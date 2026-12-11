# Listo : archiver une liste (maquettes)

Maquettes du 11 décembre 2026 pour la carte « Archiver des listes » (projet « Dév Listo »), d'après les décisions du propriétaire du même jour. **Les prénoms et les listes sont des exemples** (Guillaume, Léa ; lundi 23 novembre 2026). Elles sont faites sur les vrais écrans de l'application (instance jetable), transformés dans la page : l'archivage n'existe pas encore.

| Fichier | Rôle |
|---|---|
| `planche-telephone-clair.png`, `planche-telephone-sombre.png` | Les maquettes A à I côte à côte, un titre au-dessus de chacune |
| `planche-ordinateur-clair.png`, `planche-ordinateur-sombre.png` | J et K, ordinateur 1 440 × 900 |
| `captures/` | Chaque écran seul, téléphone 390 × 844 points à 2x, ordinateur à 1x, clair et sombre |

## Décisions reprises

- Seul le propriétaire archive et désarchive ; la liste disparaît de « Listes » chez tous les membres et passe en lecture seule.
- Les listes archivées se retrouvent dans Réglages › Archives, à côté de la Corbeille.
- Une liste archivée ne compte plus nulle part : ni Agenda, ni tuiles de l'Accueil, ni pastilles, ni nouveautés, ni notifications, ni rappels.
- Lien public suspendu, revient au désarchivage s'il n'a pas expiré ; assistants IA en lecture seule.
- Le propriétaire peut mettre une liste archivée à la corbeille ; les autres membres peuvent la quitter ; ses personnes ne changent pas.

## Écrans

- **A** : menu ⋮ de la liste (propriétaire) : « Archiver » juste avant le trait et « Supprimer ».
- **B** : confirmation « Archiver la liste « Bricolage » ? », bouton bleu (rien n'est perdu).
- **C** : retour à Listes, la liste n'y est plus ; message « Liste « Bricolage » archivée » avec « Annuler ».
- **D** : Réglages, ligne « Archives » juste avant « Corbeille ».
- **E** : Réglages › Archives : une rangée par liste (type, nombre d'éléments, date et auteur de l'archivage) ; « Désarchiver » pour le propriétaire, une flèche pour les autres ; toucher une rangée ouvre la liste.
- **F** : la liste archivée ouverte (propriétaire) : bandeau « Archivée · lecture seule » avec « Désarchiver », cases non cochables, ni barre d'ajout, ni loupe, ni glisser pour supprimer.
- **G** : son menu ⋮ : « Dupliquer » (pour repartir d'une liste archivée, à la place des listes modèles abandonnées), « Personnes » (en lecture), « Désarchiver », puis « Supprimer ».
- **H**, **I** : la même chose pour un autre membre : « Archivée par Léa · lecture seule », menu « Personnes » et « Quitter ».
- **J**, **K** : ordinateur : la page Archives (une ligne par liste), la liste archivée (bouton « Personnes » au lieu de « Partager », pas de ligne d'ajout).

Nouvelle icône proposée pour le sprite : `i-archive` (une boîte, même trait que les autres).
