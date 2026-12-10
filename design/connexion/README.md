# Listo : Administration › Connexion (maquettes et captures)

Maquettes validées par le propriétaire le **9 décembre 2026** (« si connexion par fournisseur pas activé, masque les champs / sinon ok »), pour la carte « OIDC configurable depuis l'interface » du projet « Dév Listo ». Décisions : le compose passe avant (un réglage écrit dans le compose est verrouillé dans l'écran) ; reconfirmation avant d'enregistrer ; `LISTO_LOCAL_LOGIN=off` reste dans le compose seulement ; la clé secrète se tape dans l'écran et n'est jamais réaffichée. **Les adresses et noms montrés sont des exemples.**

| Fichier | Rôle |
|---|---|
| `maquettes/` | 10 PNG des maquettes validées (clair `-light` et sombre `-dark`) |
| `construit/` | 8 PNG de l'application construite le 9 décembre 2026, téléphone 390 points de large, ordinateur 1 440 × 900 |

## Maquettes (`maquettes/`)

- `vide` : connexion désactivée. Après la validation, les champs y sont masqués (seuls l'interrupteur et la note sur la connexion par mot de passe restent).
- `regle`, `regle-pc` : connexion activée et réglée, téléphone et ordinateur (deux colonnes).
- `compose` : réglages écrits dans le compose, champs verrouillés (« Réglé dans le compose (…) »).
- `confirmer` : la feuille « Confirmer le changement » (mot de passe, et code de double authentification s'il est activé).

## Captures de l'application construite (`construit/`)

Écrans réels, sur une instance jetable avec un faux fournisseur d'identité :

- `1-desactive` : connexion désactivée, champs masqués.
- `2-rempli` : interrupteur activé, champs remplis, « Tester » réussi (« Activée après « Enregistrer » »).
- `3-confirmer` : la feuille de reconfirmation après « Enregistrer ».
- `4-enregistre` : réglages enregistrés : clé « Enregistrée … Jamais réaffichée. » avec « Remplacer ».
- `5-pc-light`, `5-pc-dark` : ordinateur, deux colonnes, boutons en bas à droite.
- `6-tel-light`, `6-tel-dark` : téléphone, clair et sombre.

## Premier Admin sans code de démarrage (10 décembre 2026)

Décision du propriétaire : plus de code de démarrage dans les journaux.
L'écran « Bienvenue sur Listo » ne demande plus que l'identifiant, le mot de
passe et sa confirmation, tant qu'aucun compte n'existe.

- `premier-admin-telephone-clair`, `premier-admin-telephone-sombre` ;
- `premier-admin-ordinateur-clair`, `premier-admin-ordinateur-sombre` (même
  mise en page qu'avant ce changement : colonne de gauche).

## Relier une demande à un compte existant (10 décembre 2026)

Remarque d'un utilisateur : en activant un fournisseur d'identité, un
deuxième compte avait été créé à côté du sien (identifiant différent chez le
fournisseur). Décision du propriétaire : la feuille « Accepter la demande »
propose « Nouveau compte | Compte existant ». « Compte existant » relie la
demande à un compte Listo pas encore relié, qui garde tout (rôle, mot de
passe, façon de se connecter). Compte Admin qui se connecte avec son mot de
passe : son propre compte, l'Admin tape son mot de passe ; le compte d'un
autre Admin, le lien reste « en attente » et cet Admin le confirme avec son
mot de passe à sa prochaine connexion par le fournisseur (« Relier votre
compte ») ; l'Admin peut l'annuler.

- `relier-nouveau-telephone-clair` : le choix, sur « Nouveau compte » (comme avant) ;
- `relier-existant-telephone-clair`, `relier-existant-telephone-sombre` (son propre compte : son mot de passe) ;
- `relier-existant-ordinateur-clair`, `relier-existant-ordinateur-sombre` ;
- `relier-erreur-ordinateur-sombre` : mauvais mot de passe pour son propre compte ;
- `relier-autre-admin-telephone-clair`, `relier-autre-admin-telephone-sombre`, `relier-autre-admin-ordinateur-clair`, `relier-autre-admin-ordinateur-sombre` : le compte d'un autre Admin (pas de mot de passe, il confirmera) ;
- `relier-attente-telephone-clair` : la demande « Attend la confirmation de … » avec « Annuler ».

## Ordinateur : formulaire au centre (10 décembre 2026)

Maquettes et choix (variante A, une carte au centre) : voir [`ordinateur/README.md`](ordinateur/README.md).
