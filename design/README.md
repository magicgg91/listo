# Listo — kit de design (HTML/CSS natifs)

Maquettes complètes : dans le canevas Design « Listo — maquettes ». Ce dossier contient ce qu'il faut pour les reprendre en code, sans framework ni bibliothèque d'icônes.

| Fichier | Rôle |
|---|---|
| `listo.css` | Variables de thème (clair, sombre, auto) et tous les composants. Les sections 1 à 16 (dont 16.5, zone des articles cochés) sont à reprendre telles quelles ; la section 17 (« Présentation des maquettes ») ne sert qu'aux planches et peut être supprimée. |
| `icons-sprite.html` | Sprite SVG de 74 icônes à coller une fois au début du `<body>`. Utilisation : `<svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>`. |
| `maquettes/` | Captures PNG de tous les écrans et variantes, en clair et en sombre (`liste-1-clair.png`, `reglages-3-sombre.png`, etc.). Référence visuelle à comparer au rendu. |
| `recherche/` | Maquettes de la recherche : `PROMPT.md` et `README.md` (écrans, états, comportements), `captures/` (20 PNG, clair et sombre), balisage de référence et règles d'origine. Gardé hors de l'image Docker, comme `maquettes/`. |
| `components.html` | Référence : chaque composant en HTML, en thème clair puis sombre. Le balisage est celui des écrans. |
| `icones/icon.svg`, `icones/icon-maskable.svg` | Icône 512 × 512, fond plein cadre, logo entièrement dans la zone de sécurité de 80 %. |
| `icones/icon-512.png`, `icones/icon-192.png` | Exports PNG pour le manifeste PWA. |
| `icones/i-disquette.svg` | L'icône « Enregistrer » de la fiche d'un article (disquette), en fichier SVG séparé, identique à celle du sprite. |
| `icones/listes/` | Les 31 icônes ajoutées pour l'icône d'une liste, une par fichier SVG (24 × 24, trait de 2, `currentColor`), identiques à celles du sprite. |

## Thèmes

- `<html data-theme="light">`, `"dark"` ou `"auto"` (suit `prefers-color-scheme`). Sans attribut, c'est le thème clair.
- Choix de l'utilisateur : le réglage « Clair / Sombre / Auto » écrit simplement la valeur de `data-theme` sur `<html>`.
- Palette de départ respectée, avec 8 valeurs affinées pour le contraste AA (marquées dans la planche « Variables de thème ») : texte sur accent en sombre `#08101D`, danger clair `#C73A3A`, textes d'accent, de succès et de danger, bordure des champs.

## Variables principales

Couleurs : `--color-bg`, `--color-surface`, `--color-text`, `--color-text-2`, `--color-border`, `--color-control`, `--color-accent`, `--color-accent-soft`, `--color-accent-ink`, `--color-on-accent`, `--color-success(-ink)`, `--color-danger(-ink|-soft)`, `--color-inverse-*`.
Texte : `--text-sm` 14, `--text-base` 16, `--text-item` 17, `--text-lg` 18, `--text-sheet` 20, `--text-title` 22, `--text-display` 28.
Espacement : `--space-0` à `--space-6` (4, 8, 16, 24, 32, 40, 48). Rayons : `--radius-sm` 12, `--radius-md` 16, `--radius-lg` 24, `--radius-pill`.
Zones tactiles : `--tap-min` 44, `--tap` 48. Mouvement : `--dur-fast` 160 ms (neutralisé par `prefers-reduced-motion`). Contenu ordinateur : `--content-max` 720 px.

## Composants et classes

- Page : `.app` (conteneur racine), `.topbar`, `.statusbar`, `.scroll`, `.body`, `.footer`.
- Synchro : `.sync` + `.sync--ok | --busy | --off` (icône + texte, toujours visible sous la barre de titre).
- Boutons : `.btn` + `--primary | --secondary | --danger | --danger-outline | --ghost`, `--sm`, `--block`, `--icon` ; `.icon-btn` ; `.fab`.
- Listes : `.list-card` (+ `.is-selected`), `.avatars` / `.avatar`, `.chip`.
- Articles : `.aisle` (en-tête `position: sticky`, `.is-stuck` = ombre quand collé), `.item` (+ `.is-done`), `.check` avec `aria-pressed` (son `aria-label` est le nom de l'article seul, l'état n'est dit que par `aria-pressed` : décision du 14 novembre 2026), `.item__body`, `.item__name`, `.item__note`, `.item__qty`.
- Ajout : `.addbar`, `.addbar__field`, `.addbar__input`, `.suggest` / `.suggest__item` (+ `--new`).
- Surcouches : `.scrim` + `.sheet` (feuille du bas), `.dialog` (confirmation), `.menu`, `.toast`.
- Formulaires : `.field`, `.field__label | __hint | __error`, `.input` (+ `--select | --area | --code | --mono`, `aria-invalid="true"`), `.tick-row`, `.radio-row`, `.choice`, `.segmented` (interrupteur de thème), `.switch` (`role="switch"`), `.tabs` / `.tab` (`role="tab"` sur les planches ; dans l'application, l'Administration en fait une navigation : `<nav>` et `aria-current="page"`, même aspect par une règle de `public/css/app.css`, décision du 15 novembre 2026).
- Réglages et administration : `.group`, `.row`, `.section-title`, `.manage` (+ `.is-off`), `.add-inline`, `.note`, `.codes`, `.qr`.
- Vides : `.empty`.
- Ordinateur : `.shell`, `.shell__side`, `.shell__main`, `.shell__col`. À partir de 1024 px, la colonne des listes apparaît à gauche et le contenu est plafonné à `--content-max`.

## Accessibilité (déjà dans le CSS et le balisage)

- Contraste du texte AA dans les deux thèmes (rapports calculés dans la planche « Variables de thème »).
- Zones tactiles d'au moins 44 px ; la case ronde mesure 30 px mais sa zone cliquable fait 52 × 56 px.
- Un article coché est barré, atténué et porte une coche : jamais la couleur seule.
- Boutons-icônes : `aria-label` obligatoire. Indicateur de synchro : un vrai `<button>` (un appui relance la synchronisation) avec `aria-live="polite"` et un nom qui dit l'état et l'action (`aria-label="À jour, synchroniser maintenant"`) ; un simple texte `role="status"` seulement s'il n'est pas cliquable.
- Pas de survol. Les actions secondaires passent par le menu ⋮ (le même bouton sur la liste ouverte et sur chaque carte de « Mes listes »). Un seul geste : glisser une ligne vers la gauche révèle « Supprimer » ; c'est un raccourci, jamais le seul chemin : la poubelle de la fiche de l'article reste la voie complète (lecteurs d'écran, clavier, souris).

## Manifeste PWA (extrait)

```json
{
  "name": "Listo",
  "short_name": "Listo",
  "lang": "fr",
  "display": "standalone",
  "background_color": "#F4F7FB",
  "theme_color": "#2F6FED",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icon-maskable.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "maskable" }
  ]
}
```

Pour une version maskable en PNG, réutilisez `icones/icon-512.png` : le logo est déjà dans la zone de sécurité et le fond est plein cadre.

## Ajout : photo d'un article, magasin « multi », lien public

Tout est dans la section 16 de `listo.css` (mêmes variables, aucune couleur en dur) et dans la dernière partie de `components.html`. Rien d'existant n'a changé. Aucun style en ligne ni script en ligne dans le balisage fourni.

Nouvelles icônes (sprite) : `i-camera`, `i-image`, `i-link`, `i-link-off`, `i-clock`, `i-layers` (magasin multi), `i-eye-off`. Réutilisées : `i-copy`, `i-lock`, `i-store`, `i-eye`.

Photos de démonstration : `photos/*.svg` (4:3), uniquement pour les maquettes.

### Composants nouveaux

- Photo : `.item__photo` (miniature 48 px dans `.item`, bouton avec `aria-label="Agrandir la photo de …"`), `.photo` (image qui remplit son cadre), `.photo-actions` (rangée de deux boutons, gardée dans le kit ; l'application ne s'en sert plus depuis le bouton unique) ; sans photo, un seul `.btn.btn--secondary.btn--block` « Ajouter une photo » (`#i-camera`), qui ouvre le sélecteur d'images du téléphone, `.photo-block` + `__thumb` + `__actions` (aperçu, « Changer la photo », Retirer), `.lightbox` + `__bar | __title | __stage | __img | __cap | __foot` (photo plein écran, fond sombre dans les deux thèmes), `.sheet--scroll`.
- Multi : `.aisle__name` (icône + nom dans `.aisle`), `.badge-multi`, `.input__value`, `.add-block` (+ `__row`) avec `.segmented` Simple / Multi, `.manage-detail` (+ `__title | __note`) avec `.tick-row` pour les magasins regroupés, `.icon-btn[aria-expanded]`.
- Lien : `.duration` + `__opt` (choix unique, coche quand actif, `disabled` hors ligne), `.duration-custom`, `.link-box` (+ `__url`), `.expiry` (+ `__title | __sub`), `.secret` (+ `__label | __row | __value | __value--masked`).
- Page publique : `.readonly-banner`, `.public-head` (+ `__main | __title | __sub`), `.public-foot`, `.check--static` (case non interactive, `.is-on` quand cochée), `.gate` + `.gate__head` (mot de passe).
- Utilitaires : `.stack--lg`, `.text-sm`, `.body--flush`, `.input[disabled]`.

### Réutilisés tels quels

`.sheet`, `.scrim`, `.dialog`, `.btn` (toutes variantes), `.icon-btn`, `.item`, `.check`, `.aisle` (en-tête collé = magasin), `.field`, `.input`, `.input--select`, `.input--mono`, `.input-wrap`, `.segmented`, `.switch`, `.card`, `.row` (+ `__icon | __body | __title | __sub`), `.radio-row`, `.tick-row`, `.tabs`, `.manage`, `.group`, `.note` (+ `--danger`), `.sync`, `.statusbar`, `.topbar`, `.empty`, `.avatar`, `.list-card`.

### Correspondance des maquettes (`maquettes/`)

| Écran | Fichiers |
|---|---|
| A · Liste avec photos | `liste-photos-1` |
| B · Feuille article (sans photo, avec photo, multi, choix du magasin) | `article-photo-1` à `4` |
| C · Photo plein écran | `photo-plein-ecran-1` |
| D · Liste multi (haut, bas de liste) | `liste-multi-1`, `2` |
| E · Administration, Magasins (ajout, magasin ouvert) | `administration-magasins-1`, `2` |
| F · Liste avec magasin multi (formulaire, choix) | `formulaire-liste-multi-1`, `2` |
| G · Partager par lien (aucun lien, personnalisée, mot de passe affiché, masqué, sans mot de passe, confirmation, hors ligne) | `partage-lien-1` à `7` |
| H · Page publique (rayons, multi par magasin) | `page-publique-1`, `2` |
| I · Mot de passe (saisie, incorrect, trop d'essais) | `page-publique-mot-de-passe-1` à `3` |
| J · Lien expiré ou inexistant | `page-publique-expiree-1` |

Chaque fichier existe en `-clair` et `-sombre`.

### Comportement à respecter

- Lien public : lecture seule, sans compte ; la page n'affiche ni menu ni navigation de l'application. Réponse neutre « Lien expiré ou inexistant » pour un lien expiré, arrêté ou inconnu (même message, sans bouton de connexion).
- Mot de passe du lien : 16 caractères générés par l'application, montrés une seule fois à la création (`.secret`), puis masqués ; « Nouveau mot de passe » remplace l'ancien. Après trop d'essais : « Trop d'essais, réessayez plus tard ».
- Magasin multi : le magasin joue le rôle du rayon (en-têtes `.aisle` collés, « Sans magasin » en dernier, pas de rayons) ; chaque article choisit son magasin parmi ceux regroupés.
- Hors ligne : la gestion du lien est désactivée avec le message « Indisponible hors ligne ».
- Un article avec photo : une seule photo, ouverte en plein écran depuis la miniature (liste et page publique).

## Ajout : zone des articles cochés (« Dans le panier » / « Terminés »)

Choix validés : 1A (courses, zone ouverte), 4A (tâches), 5a (aucun coché : la zone n'existe pas). Styles : section 16.5 de `listo.css` (variables existantes uniquement). Balisage : dernière partie de `components.html`. Aucune nouvelle icône.

Ce qui change par rapport à la liste d'origine :

- « Vider les barrés » disparaît de la barre d'état et du menu de la liste. La barre d'état ne garde que l'indicateur de synchro.
- Les articles cochés quittent leur rayon et forment une zone en bas de la liste, sous le dernier rayon. Aucun coché : pas de zone (ni en-tête, ni ligne grisée).

Composants nouveaux :

- `.cart` : `<section class="cart">` placée directement dans `.scroll`. Sa `<ul>` reprend le style carte existant ; les lignes sont des `.item.is-done` avec `.check[aria-pressed="true"]`.
- `.cart__head` > `.cart__bar` > `.cart__toggle` : bouton de repli pleine largeur (48 px) avec `aria-expanded`, `aria-controls` (id de la `<ul>`) et `aria-label` du type « Dans le panier, 12 articles ». Le chevron (`#i-chev-d`) pivote à −90° quand c'est replié. Le nombre est dans `.cart__count`.
- `.cart__actions` > `.cart__action` (+ `.cart__action--danger`) : deux actions texte sur une ligne, 44 px de haut, absentes quand la zone est repliée. Chaque bouton a un `aria-label` avec le nombre (« Tout remettre à acheter, 12 articles »).
- `.scroll--flat` : à ajouter sur `.scroll` quand la liste n'a pas d'en-tête de rayon (tâches).

Réutilisés tels quels : `.item`, `.is-done`, `.check`, `.sheet`, `.sheet__head`, `.sheet__title`, `.sheet__sub`, `.dialog__actions`, `.btn--secondary`, `.btn--primary`, `.btn--danger`, `.note.note--danger`, `.scrim`, `.scroll`, `.statusbar`, `.sync`.

| | Courses | Tâches et autres listes |
|---|---|---|
| Titre de la zone | Dans le panier · 12 | Terminés · 4 |
| Action non destructive | Tout remettre à acheter | Tout rouvrir |
| Action destructive | Retirer du panier | Retirer les terminés |
| Unité (lecteurs d'écran) | articles | éléments |

Comportement : zone ouverte par défaut, état ouvert/replié mémorisé par liste sur l'appareil ; du plus récemment coché au plus ancien ; chaque action est confirmée par une feuille du bas (« Remettre 12 articles à acheter ? » ; « Retirer 12 articles de la liste ? » avec la mention « C'est définitif : impossible de les récupérer. » et un bouton `.btn--danger`) ; aucun champ ne prend le focus tout seul.

Maquettes (`maquettes/`, chacune en `-clair` et `-sombre`) :

| Écran | Fichiers |
|---|---|
| 1A · Courses, zone ouverte (bas de liste) | `liste-panier-a-1` |
| 2 · Zone repliée | `liste-panier-replie-1` |
| 3 · Confirmer « Tout remettre à acheter » | `liste-panier-remettre-1` |
| 3 · Confirmer « Retirer du panier » | `liste-panier-retirer-1` |
| 4A · Tâches | `liste-taches-panier-a-1` |
| 5a · Aucun coché, zone absente | `liste-panier-vide-absente-1` |

## Ajout : bloc « À propos » (Réglages)

Une carte `.group` en deux zones `.row` séparées par un trait fin. Styles : section 16.6 de `listo.css` (variables existantes uniquement). Balisage : dernière partie de `components.html`. Aucune nouvelle icône. Aucune commande de serveur dans l'interface (elle reste dans le guide, `docs/guide.md`).

- `.row.about` (zone 1), ligne du haut : à gauche, `.row__title.about__version` « Version : » + lien `.about__link` sur les 7 caractères du commit (zone tactile de 44 px par marges négatives, sans agrandir la ligne). À droite, pour l'Admin, `.about__actions` : un état éventuel dans `.about__state` (`role="status"`, masqué s'il est vide), puis `.about__checked`, qui garde ensemble (`nowrap`) le texte `.row__sub` (`role="status"`) et le bouton-icône `.icon-btn.about__check` (`#i-sync`, `aria-label="Vérifier maintenant"`, 44 px ; pendant la vérification : `disabled` et `.is-busy`, l'icône tourne sauf mouvement réduit). Le texte est « Vérifié il y a 15 min », ou, à jour, « À jour · il y a 15 min » (`.about__ok`, vert ET écrit : une pastille de plus ne tient pas sur la ligne d'un téléphone de 375 px). Trop étroit (360 px, texte agrandi) : le groupe passe sous la version, aligné à droite.
- Nouvelle version : `.about__update`, ligne à part sous la ligne du haut (`flex: 1 0 100%`), avec la seule pastille `.chip--accent` « Nouvelle version : 7025130 » (`#i-alert`), toute la pastille est un lien `.about__chip-link` vers le commit (`aria-label="Nouvelle version disponible : 7025130, ouvrir sur GitHub"`, zone tactile étendue à 44 px), sans bouton à côté. Sans nouvelle version, cette ligne n'existe pas. `.chip--neutral` « Vérification impossible » ou « Hors ligne » : dans `.about__state`, ligne du haut.
- Autre compte, vérification désactivée (`LISTO_UPDATE_CHECK=off`) : « Version : aee6d6f » seule. Développement : « Version : non précisée », sans lien.
- `.row.about-links` (zone 2) : deux liens égaux `.about-links__link` (44 px, `target="_blank"`, `rel="noopener noreferrer"`) séparés par `.about-links__sep` : « magicgg91 » (`#i-pencil`, `aria-label="Développeur : magicgg91 sur GitHub"`) et « Projet GitHub » (`#i-link`, `aria-label="Projet Listo sur GitHub"`).

Réutilisés tels quels : `.group`, `.row`, `.row__body`, `.row__title`, `.row__sub`, `.chip`, `.icon-btn`, `@keyframes spin`.

## Ajout : carte du compte et écran « Mon compte »

Réglages devient court : carte du compte, Administration (Admin), À propos, Se déconnecter (déplacé le 11 novembre 2026 tout en bas de « Mon compte », bouton `.btn--secondary.btn--block` dans `.account__logout`, défile avec le reste). Sécurité, Apparence et Ce téléphone passent dans un écran « Mon compte » (même gabarit que les autres : barre de titre avec retour, zone qui défile). Styles : section 16.7 de `listo.css`. Balisage : dernière partie de `components.html`. Aucune nouvelle icône.

- `.card.account.account--link` : `<button>` sur toute la surface de la carte du compte (avatar `.avatar--lg`, nom, sous-titre « Mon compte », pastille du rôle, chevron `#i-chev-r`), `aria-label="Mon compte : Gabriel"`, fond `--color-neutral-soft` au toucher. Ouvre « Mon compte ».
- Écran « Mon compte » : `.card.account` (identité : avatar, nom, « Identifiant : … », pastille du rôle), puis `.section-title` + `.group` de `.row` : Sécurité (Mot de passe, Double authentification avec la pastille « Activée »), Apparence (`.segmented` Clair / Sombre / Auto), Ce téléphone (Réinitialiser les données de ce téléphone).

Réutilisés tels quels : `.card`, `.avatar`, `.chip`, `.row`, `.group`, `.group--pad`, `.section-title`, `.segmented`, `.topbar`.

## Ajout : tri de « Mes listes »

Un seul bouton-icône `.icon-btn` dans la barre du haut de « Mes listes », à gauche des Réglages (et dans la colonne de gauche sur ordinateur). Chaque appui bascule entre « Plus récentes d'abord » (par défaut) et « Ordre alphabétique ». Balisage : dernière partie de `components.html`. Aucun style nouveau.

- L'icône montre le tri actif : `#i-clock` (plus récentes) ou `#i-az` (ordre alphabétique, **nouvelle icône** du sprite : A au-dessus de Z et flèche vers le bas, même trait que les autres).
- `aria-label` qui dit le tri actuel et l'effet d'un appui (« Tri : ordre alphabétique. Appuyer pour trier par plus récentes ») ; après un appui, annonce dans une zone `role="status"` masquée (`.visually-hidden`) et toast de 2 secondes « Tri : … », au-dessus du bouton « Nouvelle liste ».
- Bouton masqué s'il y a moins de deux listes. À l'intérieur d'une liste : rien ne change.

## Ajout : priorité et échéance des éléments (listes autres que les courses)

Styles : section 16.8 de `listo.css`. Balisage : dernière partie de `components.html`. **Nouvelles icônes** du sprite : `i-calendar` (échéance), `i-arrow-up` (priorité élevée), `i-arrow-down` (priorité basse). Les listes de courses ne sont pas concernées.

- `.item__meta` : une ligne de pastilles `.chip` (24 px de haut) sous le nom. « ↑ Élevée » (`.chip--accent`), « ↓ Basse » (`.chip` neutre), normale : rien. Échéance : `#i-calendar` + date (« ven. 24 oct. »), « Aujourd'hui » (`.chip--accent`), « Demain » ; en retard : `.chip--late` (couleur danger) + `#i-alert` + « En retard · ven. 16 oct. ». Élément coché (`.item.is-done`) : pastilles en gris, jamais « En retard ». Toujours une icône ET un texte. Le libellé du bouton de la ligne reprend priorité et échéance pour les lecteurs d'écran.
- Feuille de l'élément : « Priorité » en `.segmented` (Basse / Normale / Élevée, `role="radio"`, choix actif avec `.icon--check` ET texte) ; « Échéance » : `.due-picker` (bouton `.input--select` avec `#i-calendar` et la date, et par-dessus le vrai `<input type="date">` invisible `.due-picker__input`, date seule) ; raccourcis `.due-shortcuts` (Aujourd'hui, Demain, Dans 1 semaine, Effacer, `.btn--secondary.btn--sm`, 44 px).

## Ajout : tri d'une liste (listes autres que les courses)

Balisage : dernière partie de `components.html` ; style : section 16.9 de `listo.css`. Aucune nouvelle icône (`i-az`, `i-arrow-up`, `i-calendar`).

- Bouton-icône `.icon-btn` « Trier la liste » (`aria-haspopup="menu"`) dans la barre du haut, entre le titre et le menu ⋮ ; son icône montre le tri actif. Absent des listes de courses.
- Choix dans le `.menu` existant : options `role="menuitemradio"` avec `aria-checked` ; l'option active a une coche `.icon--check` ET son texte. Choisir ferme le menu, trie et affiche un toast bref « Tri : par priorité ».
- Tri par priorité : en-têtes `.aisle` « Priorité élevée », « Priorité normale », « Priorité basse » (groupe vide : pas d'en-tête). Par échéance : une seule liste, sans en-tête.

## Ajout : pastille d'état dans la barre du haut de « Mes listes »

Styles : section 16.10 de `listo.css`. Balisage : dernière partie de `components.html`. Aucune nouvelle icône.

- `.topbar.topbar--plain.topbar--status` : sur une ligne, le titre (`.topbar__main`, sa largeur naturelle), puis `.topbar__status` (prend la place restante) qui contient la pastille `.sync`, puis le bouton de tri et les Réglages. La ligne `.statusbar` disparaît de l'accueil (gardée sur l'écran d'une liste).
- `.sync--compact` : quand le texte ne tient pas, il est masqué visuellement (toujours lu par les lecteurs d'écran) et seule l'icône reste, suivie de `.sync__count` (nombre en attente, masqué aux lecteurs d'écran qui lisent déjà « Hors ligne · 3 en attente »). Le choix est refait à chaque changement de largeur ou d'état.
- La pastille reste un bouton (« À jour, synchroniser maintenant » pour les lecteurs d'écran) avec une zone tactile de 44 px de haut.

## Ajout : mode scan des listes de courses

Balisage : dernière partie de `components.html`. Aucun style nouveau : composants existants. **Nouvelle icône** du sprite : `i-barcode` (code-barres dans un cadre de visée, même trait que les autres), soit 40 icônes.

- Bouton « Scanner » : `.btn.btn--secondary.btn--icon` (52 px), `aria-label="Scanner un produit"`, entre le champ d'ajout et le bouton `+` de `.addbar`, dans les listes de courses seulement. Il ouvre directement le sélecteur d'images du téléphone (champ fichier caché `accept="image/*"`, sans `capture`) : aucune feuille de choix propre à Listo. Exception, sur Android seulement : voir « Ajout : choix de la source sur Android ».
- Feuille « Scanner un produit » (`.sheet`, qui défile si besoin) :
  - lecture et recherche : pastille `.sync.sync--busy` (« Lecture du code-barres… », « Recherche du produit… ») ;
  - produit trouvé : `.note` avec `#i-check`, champs `.field` « Nom » (modifiable) et « Note (facultative) » (« marque · format »), `.note` « Déjà dans la liste » (bouton « Ajouter quand même »), `.field__hint` « Données : Open Food Facts », `.sheet__actions` « Ajouter à la liste » / « Annuler » ;
  - code non lu, lecteur indisponible : `.note.note--danger`, « Réessayer » (`#i-camera`, le même sélecteur d'images), « Saisir le code à la main » qui fait apparaître un champ `inputmode="numeric"` ;
  - nom introuvable : `.note`, « Taper le nom » ;
  - produit connu (déjà dans une de mes listes) : `.note` « Produit connu : <nom>. Vous pouvez corriger le nom avant de l'ajouter. » (`#i-check`), mêmes champs et boutons, sans la mention Open Food Facts ;
  - scan pour cocher : `.note` « Déjà dans la liste : <nom> » (`#i-alert`) puis `.sheet__actions` « Cocher (je l'ai pris) » (`.btn--primary`, `#i-check`), « Ajouter quand même », « Annuler » ; article coché : `.note` « Déjà coché : <nom> » (`#i-check`) et « Le remettre dans la liste » ;
  - après un ajout : la feuille se ferme, toast « Ajouté : … » ; l'article ajouté est brièvement mis en évidence dans la liste (`.item--added`, fond `--color-accent-soft` qui s'efface, dans `public/css/app.css`).

## Ajout : code-barres des articles (listes de courses)

Balisage : dernière partie de `components.html`. Aucun style nouveau, aucune nouvelle icône (`i-barcode` existe).

- Feuille de l'article, sous la note : `.field` « Code-barres » ; titre `.field__label` « Code-barres » suivi de l'aide `.field__aside` « (8, 12 ou 13 chiffres) » (plus petite, grisée, pas en gras, dans le `<label>`). Dessous, une ligne `.field__row` (`app.css`) : `.input-wrap` du kit (le champ `inputmode="numeric"` prend la largeur restante, avec à droite, dedans, la croix `.icon-btn` `#i-close` « Effacer le code-barres », visible seulement si le champ n'est pas vide), puis le bouton `.btn.btn--secondary.btn--icon` (`#i-barcode`, 52 px, `aria-label="Scanner un code-barres"`, sans texte ; ouvre directement le sélecteur d'images du téléphone, comme le mode scan). Même principe pour « Quantité (par exemple 2 ou 500 g) » : aide courte à côté du titre, plus de ligne d'aide sous le champ. Code invalide : `.field__error` « Code invalide : vérifiez les chiffres ». Un autre article de la liste porte le même code : `.note` d'avertissement (on prévient, on n'interdit pas).
- Mode scan : « Déjà dans la liste : « Lait demi-écrémé » a ce code-barres. » (même `.note`, bouton « Ajouter quand même »).
- La ligne de la liste ne change pas : le code n'y est pas affiché.

## Ajout : groupes repliables (toutes les listes)

Styles : section 16.11 de `listo.css`. Balisage : dernière partie de `components.html`. Aucune nouvelle icône (`i-chev-d`).

- Chaque en-tête de groupe (rayon, magasin d'une liste « multi », priorité) devient `.aisle.aisle--fold` et contient un vrai bouton `.aisle__toggle` pleine largeur (48 px) : `aria-expanded`, `aria-controls` (id de la `<ul>` du groupe), `aria-label` du type « Fruits et légumes, 2 articles restants sur 3 » ; chevron `#i-chev-d`, `.aisle__name`, `.aisle__count` à droite.
- Replié : le chevron pivote à −90°, la `<ul>` est masquée (`hidden`), et `.aisle__count` laisse place à `.aisle__rest` « · 2 à acheter » (« · 3 à faire » hors courses) juste après le nom : l'état ne repose jamais sur la couleur seule. **Remplacé** par le compteur « X/Y », voir « Ajout : compteur X/Y » (`.aisle__rest` n'est plus utilisé).
- La zone des cochés (`.cart__toggle`, section 16.5) se replie déjà de la même façon.
- `.fold-all` « Tout replier » / « Tout déplier » : bouton-icône, le chevron seul (44 × 44 px, `#i-chev-d` tourné vers le haut tant qu'un groupe est ouvert : `.fold-all--open`), son nom dans `aria-label` et `title` (décision du 24 novembre 2026), à droite de la `.statusbar` de l'écran d'une liste, seulement s'il y a au moins deux groupes (zone des cochés comprise).
- Liste sans groupe (liste de tâches en ordre alphabétique ou par échéance) : aucun en-tête, aucun bouton. La page publique du lien n'est pas concernée (en-têtes simples, en lecture seule).

## Ajout : fiche d'un article, boutons dans l'en-tête

Styles : `public/css/app.css` (ajouts minimes, aucune nouvelle classe dans `listo.css`). Balisage : « Feuille du bas (fiche d'un article) » dans `components.html`. Aucune nouvelle icône (`i-trash`, `i-check`, `i-close`).

- `.sheet__head.sheet__head--tools` : le titre dans `.sheet__heading` (une ligne, tronqué par `text-overflow: ellipsis`), puis `.sheet__tools` : `.icon-btn.icon-btn--danger.sheet__delete` (`#i-trash`, rouge `--color-danger-ink`, `aria-label="Supprimer l'article"`), un espace (`margin-right: var(--space-2)`), `.icon-btn.icon-btn--primary` (`#i-disquette` sur fond `--color-accent`, la coche `#i-check` jusqu'au 19 octobre 2026, `type="submit"` relié au formulaire par `form`, `aria-label="Enregistrer"`), puis la croix `.icon-btn` « Fermer ». Tous de 44 px. L'en-tête reste collé en haut quand la feuille défile.
- Plus de `.sheet__actions` « Enregistrer » / « Supprimer » en bas de la fiche.

## Ajout : glissement d'une ligne vers la gauche (« Supprimer »)

Styles : `public/css/app.css`. Balisage : « Ligne glissée vers la gauche » dans `components.html`. Aucune nouvelle icône (`i-trash`). Gestes : `public/js/swipe.js` (événements tactiles natifs, aucune bibliothèque).

- `li.item.swipe` (`touch-action: pan-y` : le défilement vertical reste au navigateur) : le contenu de la ligne est dans `.swipe__slide` (fond hérité de la ligne), qui suit le doigt (`transform`) ; derrière, `button.swipe__delete` (fond `--color-danger`, `#i-trash` ET « Supprimer », 104 px de large, `aria-label="Supprimer <nom>"`), visible seulement pendant le glissement (`.is-swiping`) ou ligne ouverte (`.is-open`).
- Animation de retour coupée avec `prefers-reduced-motion`. Pas de glissement à la souris. La page publique n'a ni glissement ni suppression.

## Ajout : menu ⋮ des cartes de « Mes listes »

Styles : `public/css/app.css`. Balisage : « Carte avec menu ⋮ » dans `components.html`. Aucune nouvelle icône (`i-more`, `i-trash`).

- `.list-card-wrap` (position relative) : le lien `a.card.list-card` (inchangé), puis le bouton `.icon-btn.list-card__menu` (`#i-more`, 44 px, `aria-label="Actions de la liste <nom>"`, `aria-haspopup="menu"`, `aria-expanded`) posé dans le coin haut droit, hors du lien ; `.list-card__head` laisse sa place. Pas de bouton quand aucune action n'est possible (depuis le 19 octobre 2026, tout membre en a au moins une : voir « Dupliquer la liste » et « Quitter la liste » plus bas).
- Menu : le `.menu` existant, placé juste sous le bouton (jamais hors de l'écran). Propriétaire : « Modifier » (`#i-pencil`), « Dupliquer » (`#i-copy`), « Partager par lien » (`#i-link`), un trait `.menu__sep` (`role="separator"`), « Supprimer » (`.menu__item--danger`, `#i-trash`). Contributeur et invité : voir « Dupliquer la liste » et « Quitter la liste » plus bas.
- Menu ⋮ de la liste ouverte : exactement le même (plus d'« Actualiser » : la pastille d'état fait la même chose). Pas de bouton ⋮ quand aucune action n'est possible. Menu complet par profil (dont « Dupliquer » et « Quitter ») : voir plus bas. Libellés courts depuis le 24 novembre 2026 : le `.menu` porte le nom de la liste (`aria-label="Actions de la liste <nom>"`, carte comme liste ouverte), inutile de le répéter dans chaque ligne.
- Confirmation : le `.dialog` existant, « Supprimer la liste « <nom> » ? », la même pour les trois chemins.

## Ajout : droit par personne et liste en lecture seule

Styles : `public/css/app.css` (ajouts minimes) et composants existants. Balisage : « Partage : droit par personne » et « Liste en lecture seule » dans `components.html`. Aucune nouvelle icône (`i-check`, `i-eye`).

- **Mise à jour (partage dans une fenêtre)** : dans le formulaire, le partage tient sur une ligne de résumé, un bouton « Partager avec » (`.input.input--select.share__summary`, `aria-haspopup="dialog"`, nommé par le libellé et le résumé) : `.avatars` (4 pastilles au plus, sinon 3 puis « +N »), les prénoms sur une ligne (`.share__summary-text` : « Marie, Paul (+2) », ou « Personne »), puis `#i-chev-r`. Il ouvre une feuille du bas « Partager avec » (`.sheet.sheet--scroll`, comme le choix de l'icône) avec « OK » (`.btn.btn--primary.btn--sm`, 44 px) dans l'en-tête, à côté de la croix ; l'en-tête reste visible quand la liste défile. Une ligne par personne (`.share__person` en ligne) : `.tick-row` (case, pastille, prénom `.share__name` qui passe à la ligne plutôt que d'être coupé), puis au bout le droit `.segmented.share__access` « Modifier » / « Lire » (`role="radiogroup"`, `role="radio"` + `aria-checked`, 44 px, choix actif en relief du kit : bord, fond, ombre) ; pour une personne non cochée, `.share__access.is-off` (`visibility: hidden` : place gardée, rien ne saute). Moi : ligne verrouillée, sous-titre « Propriétaire » ; destinataire d'une liste d'envies : sous-titre « Destinataire · Peut modifier », sans choix. Toutes les fermetures (« OK », croix, Échap, toucher à côté, Retour) gardent les choix ; focus sur la première case à l'ouverture, rendu au bouton du résumé à la fermeture. Hors ligne : bouton inactif et `.field__hint`. Ajouts dans `public/css/app.css` : `.share__person` en ligne, `.share__name`, `.share__access` (et `.is-off`), `.share__summary-text`.
- **Mise à jour (« Après l'ajout » compact)** : une `.toggle-row.toggle-row--stack` avec le titre, un `.segmented` sur une ligne aux libellés courts « Rester » / « Ouvrir » (`aria-label` « Rester sur la liste » / « Ouvrir la fiche », coche ET texte sur le choix actif), puis une ligne `.row__sub` (`#add-mode-help`, reliée par `aria-describedby`) qui explique le choix actif. Aucune classe nouvelle.
- (Avant ces mises à jour) Formulaire « Nouvelle liste » / « Modifier la liste », carte `.card.share` : chaque personne est un `.share__person` (la `.tick-row` habituelle, puis, si elle est cochée, `.share__access`). `.share__access` contient un `.segmented` (`role="radiogroup"`, `aria-label="Droit de <nom> sur la liste"`) avec deux `.segmented__opt` (`role="radio"`, 44 px) : « Peut modifier » et « Lecture seule » ; le choix actif porte `.icon--check` ET son texte (jamais la couleur seule). Une personne cochée commence sur « Lecture seule ». Le propriétaire (« (vous) ») n'a pas de choix : `.share__hint` « Tous les droits ».
- Liste en lecture seule : `.readonly-banner` (le bandeau de la page publique, `#i-eye` + « Lecture seule ») juste sous la `.topbar` ; pas de `.addbar`, pas de bouton « Scanner », pas de `.swipe`, pas de `.cart__actions` ; cases `.check.check--static` (`role="img"`, `aria-label` « Coché » / « Non coché » ; cochée : `.is-on`, et la ligne `.is-done` reste barrée) ; la ligne reste un bouton `.item__body` (« Voir <nom> ») qui ouvre la fiche à consulter.
- Fiche à consulter : `.sheet` « Détail de l'article » (« de l'élément » hors courses), sans outils dans l'en-tête (seulement la croix) ; un `.note` (`#i-eye`) rappelle la lecture seule ; chaque valeur est un `.field` avec `.field__label` et `.field__value` (texte, pas de champ) ; la photo est un `.photo-block__thumb` qui s'agrandit.
- Carte de « Mes listes » : `.chip.chip--readonly` (`#i-eye` + « Lecture seule », 22 px de haut) dans `.list-card__meta`.

## Ajout : priorité et échéance activées ou non, liste par liste

Styles : `public/css/app.css` (ajouts minimes) et composants existants. Balisage : « Nouvelle liste : options désactivées » et « Modifier la liste : le même composant » dans `components.html`. Aucune nouvelle icône.

- Formulaire « Nouvelle liste » / « Modifier la liste », après le magasin : `.field` « Options des éléments » avec une `.card.list-options` de deux `.toggle-row` séparées par un trait. Chacune : `.row__title` (« Priorité », « Échéance »), `.row__sub` avec la description seule, fixe (« Basse, normale ou élevée. », « Une date limite ; retards signalés. ») et un `.switch` (`role="switch"`, `aria-checked`, nom = le titre par `aria-labelledby`, description par `aria-describedby`, 44 px). L'état se voit à la position du bouton, sans texte d'état (retouche du 30 octobre 2026). Masqué pour une liste de courses.
- Réglage désactivé : aucune trace dans la liste (pas de pastille de priorité ni d'échéance, pas de « En retard »), ni dans la fiche (champ absent), ni dans la fiche à consulter, ni sur la page publique ; le menu « Trier la liste » ne propose que les tris disponibles, et le bouton disparaît s'il ne reste que l'ordre alphabétique.

## Ajout : « Dupliquer la liste » et « Quitter la liste »

Styles : `public/css/app.css` (`.list-card--fresh`) et composants existants. Balisage : « Menu d'une liste, par profil », « Feuille « Dupliquer la liste » » et « Confirmation « Quitter la liste » » dans `components.html`. Aucune nouvelle icône (`i-copy`, `i-logout`, déjà dans le sprite).

- Menu ⋮ d'une carte et menu ⋮ de la liste (le même `.menu`, mêmes actions dans le même ordre) :
  - propriétaire : « Modifier » (`#i-pencil`), « Dupliquer » (`#i-copy`), « Partager par lien » (`#i-link`), un trait, « Supprimer » (`.menu__item--danger`, `#i-trash`) ;
  - contributeur : « Dupliquer », un trait, « Quitter » (`.menu__item--danger`, `#i-logout`) ;
  - invité en lecture seule : « Quitter » seulement (sans trait).
  Le bouton ⋮ d'une carte apparaît donc pour tout membre ; il n'apparaît jamais sans action.
- Feuille « Dupliquer la liste » (`.sheet`) : `.field` « Titre de la liste » (`.input`, « <nom> (copie) », aucun curseur posé d'office), une `.card.list-options` avec une `.toggle-row` « Copier les articles » / « Copier les éléments » (`.switch`, `role="switch"`, état écrit « Activé · … » / « Désactivé · liste vide »), une aide (`.field__hint`) sur ce qui n'est pas copié, puis `.sheet__actions` : « Dupliquer » (`.btn--primary.btn--block`) et « Annuler » (`.btn--secondary.btn--block`).
- Après : message (`.toast`) « Liste « <nom> » créée » avec « Ouvrir » (`.toast__action`) ; sur « Mes listes », la nouvelle carte porte `.list-card--fresh` (brève mise en évidence, coupée avec `prefers-reduced-motion`).
- Confirmation « Quitter la liste « <nom> » ? » : le `.dialog` existant, texte « Vous ne la verrez plus. Le propriétaire pourra de nouveau la partager avec vous. », boutons « Annuler » (`.btn--secondary`) et « Quitter » (`.btn--danger`).

## Ajout : « Nouveau magasin… » / « Nouveau rayon… »

Styles : `public/css/app.css` (`.picker__new`) et composants existants. Balisage : « Choix du rayon avec « Nouveau rayon… » » et « Feuille « Nouveau rayon » / « Nouveau magasin » » dans `components.html`. Icône existante (`i-plus`).

- Dernière ligne d'un choix de rayon ou de magasin : un `.radio-row.picker__new` (bouton, `#i-plus` + « Nouveau rayon… » / « Nouveau magasin… », texte en couleur d'accent, trait au-dessus), hors du `role="radiogroup"` des choix, 44 px.
- Feuille de création, la même pour les deux (`public/js/create-reference.js`) : `.sheet` « Nouveau rayon » / « Nouveau magasin », un `.field` « Libellé du rayon » / « Libellé du magasin » (`.input`, attributs `LABEL_INPUT`, jamais « Nom », aucun curseur posé d'office), une `.note` d'erreur au besoin (doublon) avec un bouton `.btn--secondary.btn--block` « Choisir « … » », puis « Créer » (`.btn--primary.btn--block`).
- Une fenêtre ouverte par-dessus une autre passe au-dessus de son fond grisé (`.scrim`) : la fenêtre du dessous est grisée.

## Ajout : icône d'une liste

Styles : `public/css/app.css` (`.icon-grid`, `.icon-grid__opt`, `.icon-grid__check`, `.topbar__head`, `.topbar__icon`, `.list-card__icon`). Balisage : « Formulaire de liste : « Icône » » et « En-tête d'une liste avec son icône » dans `components.html`. Liste blanche et noms : `public/js/list-icons.js`.

- Grille sous « Type de liste » : boutons de 44 px au moins (`role="radio"`, `aria-label` et `title` en français) dans un `role="radiogroup"` relié au titre « Icône ». Sur un téléphone de 390 px : sept colonnes, cinq lignes.
- Choix : bord de 2 px d'accent, fond d'accent doux, couleur d'accent, ET une petite coche ronde dans le coin (`.icon-grid__check`) : jamais la couleur seule.
- Au départ, la case cochée est l'icône du type de la liste (`i-cart` pour les courses, `i-tasks` pour les tâches, `i-gift` pour les envies, prévues plus tard).
- **Mise à jour (formulaire allégé)** : le formulaire ne montre plus la grille, seulement l'icône affichée dans un bouton de 44 px (`.icon-grid__opt`, `aria-label="Choisir une icône"`, `aria-haspopup="dialog"`, icône actuelle lue par un `.visually-hidden` relié par `aria-describedby`). Il ouvre une feuille du bas « Choisir une icône » (`.sheet.sheet--scroll`, même fenêtre que les autres choix) avec la grille. Première case, sur toute la largeur : « Par défaut » (`.icon-grid__opt.icon-grid__opt--default`, l'icône du type et son texte), qui revient à l'icône du type (valeur vide). Toucher une case la choisit et ferme la feuille ; la croix, Échap, toucher à côté ou Retour la ferment sans rien changer. Focus sur la case choisie à l'ouverture, rendu au bouton à la fermeture (`openSheet({ returnTo })`). Ajout dans `public/css/app.css` : `.icon-grid__opt--default` seulement.
- **Mise à jour (bouton sur la ligne du titre)** : plus de rubrique « Icône ». Le bouton est à gauche du champ « Titre de la liste », sur la même ligne (`.field__row`, celle du champ « Code-barres »), le champ prenant toute la largeur restante ; le libellé reste au-dessus et désigne le champ (`for`). Le bouton garde `aria-label="Choisir une icône"`, `aria-haspopup="dialog"` et sa description « Icône actuelle : … ». CSS : la règle existante `.field__row .input-wrap` vaut aussi pour `.field__row > .input`.
- Carte de « Mes listes » : l'icône (20 px, couleur d'accent) devant le titre. En-tête de la liste : la même, en couleur secondaire, juste avant le titre.
- **Nouvelles icônes** du sprite (même trait que les autres, couleur héritée), soit 71 icônes : `i-balloon`, `i-bag`, `i-basket`, `i-bike`, `i-book`, `i-briefcase`, `i-bulb`, `i-cake`, `i-car`, `i-cup`, `i-dumbbell`, `i-euro`, `i-gamepad`, `i-gift`, `i-hammer`, `i-health`, `i-heart`, `i-home`, `i-meal`, `i-music`, `i-paw`, `i-plane`, `i-plant`, `i-school`, `i-shirt`, `i-spray`, `i-star`, `i-stroller`, `i-suitcase`, `i-tv`, `i-wrench`. Réutilisées : `i-cart`, `i-store`, `i-tasks`, `i-calendar`.

## Ajout : carte compacte de « Mes listes »

Styles : `public/css/app.css` (`.list-card__left`, `.list-card__people`, `.list-card__link`, règles de `.list-card__head`). Balisage : « Carte compacte de « Mes listes » » dans `components.html` ; il remplace, pour la carte, la ligne `.list-card__meta` (catégorie, magasin, lien) des exemples plus anciens.

- Ligne 1 (`.list-card__head`) : `.list-card__icon`, `.list-card__name` (deux lignes au plus, puis « … »), `.list-card__time` ; le bouton ⋮ (`.list-card__menu`, 44 px) est posé à côté, hors du lien.
- Ligne 2 (`.list-card__foot`) : à gauche `.list-card__left` (compteur `.list-card__count`, `.chip--readonly` ; plus de `.badge-multi` sur la carte depuis le 19 octobre 2026 : il reste dans l'en-tête de la liste) ; à droite `.list-card__people` : le symbole du lien public (`.list-card__link`, `role="img"`, `aria-label="Lien public actif"`) juste avant `.avatars`, seulement si un lien est en cours.
- Ni catégorie ni magasin sur la carte. Aucune nouvelle icône.

## Ajout : compteur X/Y

Styles : `public/css/app.css` (`.list-card__count--progress`) et composants existants (`.aisle__count`, déjà en chiffres alignés). Balisage : « Carte compacte de « Mes listes » » et « En-têtes de groupe avec « X/Y » » dans `components.html`.

- Carte : `.list-card__count.list-card__count--progress` (`role="img"`, `aria-label` et `title` « 3 articles restants sur 8 ») contient « 3/8 » (`aria-hidden`). Tout coché : `+ .list-card__count--done`, « 0/8 » puis `#i-check` (vert ET coche). Liste vide : « Liste vide ».
- En-tête de groupe : `.aisle__count` « X/Y » à droite, ouvert comme replié ; le bouton `.aisle__toggle` a pour nom « Crèmerie, 1 article restant sur 2 » et la même infobulle (sans le nom). `.aisle__rest` n'est plus utilisé.
- Textes : `progressText` et `progressLabel` de `public/js/words.js`. Aucune nouvelle icône.

## Ajout : disquette « Enregistrer » de la fiche d'un article

Le bouton plein « Enregistrer » de l'en-tête de la fiche (ajout ou modification d'un article ou d'un élément) porte une disquette (`#i-disquette`) au lieu de la coche : la coche reste réservée à « coché » (articles, choix). Même bouton `.icon-btn.icon-btn--primary`, `aria-label="Enregistrer"`, 44 px ; la poubelle et la croix ne changent pas, les grands boutons « Enregistrer » des formulaires non plus. Balisage : « Feuille article » dans `components.html` (clair et sombre). **Nouvelle icône** du sprite, soit 72 icônes : `i-disquette` (même trait que les autres, couleur héritée ; aucune icône équivalente n'existait), aussi dans `icones/i-disquette.svg`.

## Ajout : choix de la source sur Android (photo et scan)

Sur Android seulement, les boutons photo et scan (photo d'un article, scan du champ Code-barres, « Scanner », « Réessayer ») ouvrent d'abord une petite feuille `.sheet` (même composant que les autres, par-dessus la fiche, fond grisé). Balisage : « Feuille « Prendre une photo / Choisir dans la galerie » (Android) » dans `components.html`. Aucun style nouveau.

- Titre : « Photo de l'article » (« de l'élément »), « Scanner un code-barres » ou « Scanner un produit ».
- `.stack.stack--sm` : `.btn.btn--secondary.btn--block` « Prendre une photo » (`#i-camera`), `.btn.btn--secondary.btn--block` « Choisir dans la galerie » (`#i-image`), `.btn.btn--ghost.btn--block` « Annuler ». 48 px de haut chacun, `aria-label` sur les deux choix.
- Aucun champ de saisie, aucun focus posé dans un champ. Ailleurs qu'Android : pas de feuille, un seul geste.

## Ajout : Administration, onglet « Articles » et « Modifier le rayon »

L'onglet « Noms » s'appelle « Articles ». Balisage : « Onglet « Articles » : ligne d'un article » et « Feuille « Rayon de … » » dans `components.html`. Aucune nouvelle icône (`i-store`).

- Ligne `.manage` : `.manage__name`, `.manage__sub` (rayon habituel s'il y en a un · utilisations · articles en liste), puis trois `.icon-btn` de 44 px : `#i-pencil` « Corriger … », `#i-store` « Modifier le rayon de … », `#i-trash` « Retirer … des suggestions ».
- Feuille : titre « Rayon de « … » », `.card.picker` avec un `role="radiogroup"` de `.radio-row` (rayons actifs, puis « Aucun rayon »), l'actuel avec `.radio.is-on` et `#i-check` (`.icon-end`), puis `.btn.btn--primary.btn--block` « Enregistrer ». Aucun champ de saisie.
- Barre `.tabs` de l'Administration : elle défile de côté quand l'écran est trop étroit (`public/css/app.css`), sans barre de défilement visible ; l'onglet actif est ramené en vue.

## Ajout : Administration en trois onglets (Comptes, Catégories, Courses)

Styles : `public/css/app.css` (`.tabs--sub`). Balisage : « Administration : onglet « Courses » » dans `components.html`. Aucune nouvelle icône.

- Onglets principaux `.tabs` / `.tab` : « Comptes », « Catégories », « Courses ». **Depuis le 1er novembre 2026** : « Comptes » et « Courses » seulement (les catégories sont remplacées par les types de liste).
- Sous « Courses », une seconde barre `.tabs.tabs--sub` (`<nav>`, `aria-label="Courses"`, depuis le 15 novembre 2026 ; avant : `role="tablist"`) : `.tab` « Magasins », « Rayons », « Articles », en plus petit (`--text-sm`), 44 px de haut ; choix actif `aria-current="page"` (avant : `aria-selected="true"`) : souligné de 3 px ET texte plus foncé. Le contenu de chaque choix est celui des anciens onglets, inchangé.

## Ajout : page « Aide » (le guide numéroté)

Styles : `public/css/app.css` (`.help`, `.help-who__*`, `.help__*`, `.help-table__*`, `.help-toc__*`). Contenu : `public/js/help-content.js`, la même source que `docs/guide.md`. Aucune nouvelle icône : `i-book` pour la ligne des Réglages, `i-layers` pour « Sommaire », `i-search` pour la loupe, `i-arrow-up` pour « Haut de page » et « Retour en haut », `i-chev-r` pour la section en cours, `i-wrench` pour « Pour la personne qui gère le serveur », `i-check` / `i-close` dans les pastilles, `i-alert` dans les encadrés.

- Réglages : une `.row` « Aide » (`#i-book`, sous-titre « Mode d'emploi de Listo »), sous un `.section-title` « Aide ».
- Chapitres numérotés : `section.help__part` > `h2.aisle.aisle--fold` (en-tête collé en haut pendant le défilement) > `button.aisle__toggle` (`aria-expanded`, `aria-controls`, chevron qui tourne), puis `.help__section` (masqué replié). Seul le premier est déplié au départ.
- Sections numérotées : `.card.help__topic` > `h3.help__title` (ancre `guide-<identifiant>`, focusable pour les sauts ; s'arrête sous l'en-tête collé), puis les blocs : `p.help__text`, `ul.help__list`, `ol.help__list--steps`, `pre.help__code` (commandes, retour à la ligne), `code.help__code-inline`, `.note.help__note-box` (encadré), `h4.help__sub`, `a.help__ref` (renvoi vers une autre section).
- Tableaux : `.help-table` en blocs empilés, lisibles à 320 px (première colonne en titre, les autres en « Titre : valeur »).
- « Qui peut quoi » (chapitre « Rôle par rôle ») : un `.group` de `.help-who__row` (l'action en gras, puis `ul.help-who__roles` de `.chip.help-who__role`, cinq rôles). Oui : fond d'accent doux, `#i-check` ; non : fond transparent, bord pointillé, `#i-close`, texte secondaire. Le « oui » / « non » est aussi écrit pour les lecteurs d'écran (`.visually-hidden`).
- **Trois boutons flottants** (`.help-fabs` > `button.help-fab`, application et site) : ronds de 48 px, même taille, icône seule (aucun texte visible), en pile en bas à droite au-dessus de la zone de sécurité, 12 px entre deux ; de bas en haut : « Sommaire du guide » (`i-layers`), « Rechercher dans le guide » (`i-search`), « Retour en haut de la page » (`i-arrow-up`, seulement après trois quarts d'écran de défilement). Nom dans `aria-label`, info-bulle (`data-tip`, `::after`) au survol et au focus clavier avec une souris (`hover: hover`, `pointer: fine`) ; `aria-expanded` sur la loupe et sur « Sommaire » ; état ouvert : fond `--color-accent-ink`. Le bas de la page garde la place de la pile. Sur le site, la pile est cachée sans JavaScript.
- **Recherche** : la loupe ouvre `.help-search.help-search--bar`, collée sous la barre du haut (application) ou en haut de la fenêtre (site) : `.help-search__row` (`label.searchfield` du kit avec la croix « Effacer la recherche », puis l'icône « Fermer la recherche »), puis `p.help-search__status` (`role="status"`, « N résultats »). Le texte trouvé est dans `mark.hit` (section 16.12 du kit) ; rien trouvé : `.empty.help-search__empty`.
- « Sommaire » : le bouton rond `.help-fab.help__toc-btn`, `aria-haspopup="dialog"`, `aria-expanded`. Il ouvre la feuille du kit (`.sheet--scroll`, en-tête collé `.sheet__head--tools`) : « Haut de page », puis les chapitres seulement, chacun un `button.help-toc__chapter` (`aria-expanded`, `aria-controls`, chevron qui tourne) qui déplie ses sections (un seul à la fois) : « Aller au chapitre », puis les sections. Entrées de 44 px ; la section en cours a `aria-current="location"`, une flèche et un texte en gras (pas seulement une couleur). Échap ou la croix ferment et rendent le focus au bouton.
- Page publique (`site/`) : les mêmes classes ; en haut de page, le sommaire est fait de `<details class="site__toc-chapter" name="sommaire-page">` natifs (marche sans JavaScript, un seul ouvert à la fois).

## Ajout : tri d'une liste de courses

Styles : aucun nouveau (bouton « Trier la liste », `.menu`, `.aisle.aisle--fold` existants). Balisage : « Tri d'une liste de courses » et « Liste de courses en ordre alphabétique » dans `components.html`. Aucune nouvelle icône (`i-layers`, `i-store`, `i-az`).

- Le bouton « Trier la liste » apparaît aussi sur les listes de courses : « Par rayon » (`#i-layers`, par défaut ; « Par magasin », `#i-store`, pour une liste « multi ») et « Ordre alphabétique » (`#i-az`) ; option active : coche ET texte (`menuitemradio`).
- « Ordre alphabétique » : un seul en-tête repliable « À acheter » (même `.aisle__toggle`, compteur « X/Y »), les articles à plat, puis la zone « Dans le panier ». Le rayon de chaque article est gardé.
- Choix propre à chaque téléphone ; la page publique reste par rayon.

## Ajout : recherche (dans une liste et sur « Mes listes »)

Maquettes : `recherche/` (`captures/recherche-liste-*` et `recherche-accueil-*`, en `-clair` et `-sombre`). Styles : section 16.12 « Recherche » de `listo.css` (16.6 était déjà prise), comportement dans `public/css/app.css`. Balisage : « Recherche dans une liste » et « Recherche sur « Mes listes » » dans `components.html`. **Nouvelles icônes** du sprite, soit 74 icônes : `i-search` (loupe décorative du champ, état « Aucun résultat ») et `i-x-circle` (croix « Effacer la saisie »).

- Champ `.searchfield` (48 px de haut, cadre `--color-control`, anneau `--color-accent` quand il a le curseur) : `#i-search` décorative, `input.searchfield__input` (`type="search"`, `enterkeyhint="search"`, `aria-label` et texte d'exemple « Rechercher dans la liste » ou « Rechercher une liste »), puis, s'il y a du texte, `button.icon-btn` « Effacer la saisie » (`#i-x-circle`, 44 px).
- (Remplacé le 11 novembre 2026, voir « Navigation du bas et verre ») ~~`.searchrow` révélé en tirant la liste vers le bas~~ : sur le téléphone, le champ s'ouvre avec la loupe ronde en bas à droite, dans `.searchbar` sous le titre. Toujours **aucune loupe dans la barre du haut** (ni `.topbar--search`, ni « Recherches récentes »).
- Résultats : texte trouvé dans `<mark class="hit">` (fond `--color-accent-soft`, gras ET souligné `--color-accent` : jamais la couleur seule), y compris sur un article coché (barré) ; nombre `.search-meta` (`role="status"`) : à droite de la pastille dans une liste (« 4 résultats », « 1 résultat », « 0 résultat »), sous le champ sur « Mes listes » (« 2 listes »).
- Pendant la recherche dans une liste : en-têtes de groupe sans bouton de repli (`h2.aisle` > nom + `.aisle__count` avec le nombre de résultats), zone des cochés ouverte sans ses actions, « Tout replier » et barre d'ajout masqués (la barre seulement tant que le champ a le curseur).
- Aucun résultat : `.empty` avec `.empty__icon` (`#i-search`), « Aucun résultat », « Aucun article ne correspond à « … ». » (« Aucune liste ne correspond… »), et `.btn.btn--secondary` « Effacer la recherche ».

## Ajout : nouveautés (pastille et halo)

Ce que les autres ont ajouté ou modifié depuis ma dernière visite. Pas de maquette : composé avec les variables du kit, **aucune couleur ni variable nouvelle**. Styles : section 16.13 « Nouveautés » de `listo.css`. Balisage : « Nouveautés sur « Mes listes » » et « Nouveautés dans une liste » dans `components.html` (clair et sombre).

- Pastille `.news-badge` (`role="img"`, `aria-label` « 3 nouveautés », « plus de 30 nouveautés ») : posée sur le coin haut gauche de `.list-card__icon` (qui devient `position: relative`), forme `--radius-pill`, fond `--color-accent`, chiffres `--color-on-accent` en gras, entourée de `--color-surface` pour se détacher de l'icône. Texte « 3 », ou « 30+ » quand la dernière visite est plus ancienne que le journal gardé. La carte ne grandit pas ; compteur X/Y, symbole du lien public et pastilles des personnes restent visibles.
- Halo `.item--news` sur la ligne `.item` : fond `--color-accent-soft`, statique (aucune animation), plus le repère texte `.item__news` sous le nom (`--text-sm`, gras, `--color-accent-ink`) : « Ajouté par Marie », « Modifié par Marie », « Coché par Marie », « Décoché par Marie » (jamais la couleur seule ; le repère est aussi lu avec le nom). Zones tactiles inchangées. Un article coché garde son nom barré.
- Liste en sourdine ou « Nouveautés » désactivé : ni pastille, ni halo.
- Réglages (10 novembre 2026) : écran Réglages › « Notifications », partie « Dans l'application » (auparavant dans « Mon compte »), avant la partie « Sur cet appareil » des notifications ; mêmes `.toggle-row` et `.switch`. Menu ⋮ : « Masquer les nouveautés » / « Afficher les nouveautés » (`i-eye-off`, `i-eye`), distinct de « Couper / Réactiver les notifications » (`i-bell`) (« … de cette liste » jusqu'au 24 novembre 2026).

## Ajout : écran « Autoriser un assistant IA » (« Autoriser Claude » jusqu'au 21 novembre 2026)

Écran de l'application (`#/autoriser/<id>`) où une personne accepte, ou refuse, qu'un assistant IA (Claude, par exemple) accède à ses listes (autorisation OAuth, `docs/mcp-cadrage.md`). Pas de maquette : composé avec le kit seul, **aucune couleur ni variable nouvelle**. Balisage : « Autoriser Claude (claude.ai) » et « Autoriser Claude : Claude Code (retour local) » dans `components.html` (clair et sombre).

- Barre du haut sans bouton Retour (on sort par « Autoriser » ou « Refuser ») ; pas de panneau latéral sur ordinateur.
- Avertissement permanent `.note` (`#i-alert`) : « Ne continuez que si vous venez de lancer la connexion depuis votre assistant IA. »
- Carte de trois `.row` : l'application (hôte ; un nom déclaré par l'application elle-même est suivi de « (nom donné par l'application, non vérifié) », celui du document d'identification publié sur claude.ai de « (nom fourni par l'application) »), **l'hôte de retour** (« claude.ai », ou « une application sur cet ordinateur (localhost) »), le compte connecté. Sous la carte, toujours un `.note--danger` : retour local (« La réponse ira à une application installée sur cet ordinateur… »), ou site (« Vérifiez que <site> est bien le site de votre assistant IA. Si vous n'avez pas lancé cette connexion vous-même, refusez : quelqu'un essaie peut-être d'accéder à vos listes. »).
- Choix exclusifs « Lecture seule » / « Lecture et écriture » et « Toutes mes listes » / « Certaines listes » : `.radio-row` dans une `.card` (rond plein ET texte en gras sur le choix actif ; une ligne par choix, lisible sur un téléphone de 320 px, là où `.segmented` coupait « Toutes mes listes » en deux). « Lecture seule » et « Toutes mes listes » sont présélectionnés. Sous « Accès », `.field__hint` dit ce que l'assistant IA pourra faire.
- « Certaines listes » : listes à cocher en `.tick-row` (icône de la liste, nom), comme le partage d'une liste.
- Mot de passe (`passwordInput`, avec l'œil) et, si la 2FA est activée, le champ « Code » ; erreurs en `.form-error`.
- `.footer` : la phrase « Vous venez de lancer cette connexion depuis votre assistant IA ? Si ce n'est pas le cas, refusez. » (texte simple, sans icône), puis `.btn--primary` « Autoriser » et `.btn--secondary` « Refuser » (44 px et plus).
- Seul ajout dans `public/css/app.css` : `.card--clip { overflow: hidden; }`, pour que le fond du choix actif ne dépasse pas des coins arrondis de la carte.

## Ajout : écran « Assistants IA » (« Connexions Claude » jusqu'au 21 novembre 2026)

Écran de Mon compte (`#/reglages/assistants`) où chaque personne voit et déconnecte ses connexions d'assistants IA. Pas de maquette : composé avec le kit seul, **aucune couleur ni variable nouvelle**.

- Texte d'introduction, puis section « Adresse à saisir dans votre assistant IA » : une `.group` avec l'adresse sur sa propre ligne (elle peut passer à la ligne) et `.btn--secondary.btn--block` « Copier l'adresse », puis une `.row` vers l'aide « Utiliser Listo avec un assistant IA ».
- Section « Connexions (N) » : une `.row` par connexion (`#i-shield`) ; dans `.row__body` : l'hôte de l'application, le nom (« nom donné par l'application, non vérifié » ou « nom fourni par l'application »), « Réponse envoyée à : … », le droit en `.chip` (`.chip--accent` pour « Lecture et écriture »), les listes, la date de connexion, la dernière utilisation (« jamais »), puis `.btn--danger-outline.btn--sm` « Déconnecter » (44 px, `aria-label` « Déconnecter <hôte> »).
- En bas, `.btn--danger.btn--block` « Tout déconnecter ». Confirmations : la fenêtre `.dialog` habituelle (`confirmDialog`). Aucune connexion, hors ligne : `.empty`.
- Ajouts dans `public/css/app.css`, mise en place seulement : `.claude-connections__intro`, `.claude-connections__address`, `.claude-connections__url`, `.claude-connections__chips`, `.claude-connections__button`, `.claude-connections__all`, et `.claude-connections .row { align-items: flex-start; }`.

## Ajout : « Type de liste » dans le formulaire de liste

Aucune nouvelle classe, aucune nouvelle icône, aucune couleur nouvelle (1er novembre 2026). Le champ « Catégorie » du formulaire devient « Type de liste », avec le même composant de choix en cartes (`.choice.choice--wrap`, `.choice__opt`, `role="radio"`, coche `.icon-end` ET bord d'accent : jamais la couleur seule), et deux cartes seulement : « Courses » (`i-cart`) et « Tâches » (`i-tasks`). L'icône des envies (`i-gift`, déjà dans le sprite) servira à l'étape suivante.

- **Mise à jour** : le titre du champ est « Type » ; les trois cartes (« Courses », « Tâches », « Envies » avec `i-gift`) tiennent sur une seule ligne, de même largeur, même à 320 px : `.choice.choice--row` (remplace `.choice--wrap`), icône au-dessus et libellé centré dessous (`public/css/app.css`, trois règles).
- Pour une liste existante, quand le choix diffère du type enregistré, une ligne de texte d'aide du kit (`.field__hint`, `id="type-warning"`, `aria-live="polite"`, reliée au groupe par `aria-describedby`) s'affiche juste sous les cartes, avant l'enregistrement : « Les rayons, magasins et codes-barres ne s'affichent plus pour ce type ; ils sont conservés si vous revenez à Courses. » ou « La priorité et l'échéance ne s'affichent plus pour ce type ; elles sont conservées si vous revenez à Tâches. ».
- Sous-titre d'une liste sans magasin, et page du lien public : le nom du type (« Courses », « Tâches ») à la place du nom de la catégorie.
- Le balisage de référence reste celui de « Choix en cartes » dans `components.html` (l'exemple y garde son ancien libellé « Catégorie »).

## Ajout : listes d'envies

Aucune nouvelle classe, aucune nouvelle couleur, aucune nouvelle icône (2 novembre 2026) : `i-gift` (déjà dans le sprite) est l'icône par défaut d'une liste d'envies et celle de la pastille de réservation et du bouton « Réserver » ; `i-euro` celle du prix ; `i-link` celle de « Ouvrir le lien ».

- Formulaire : « Envies » est la troisième carte de « Type de liste » (`.choice__opt`) ; « Pour qui ? » est une carte de lignes à choix unique (`.card` + `.radio-row`, comme le choix du magasin), puis un champ « Prénom » (`.field`) pour « Une personne sans compte ». Dans « Partager avec », le destinataire est une ligne cochée et inactive (`.tick-row`, `aria-disabled`) avec `.share__hint` « Destinataire · Peut modifier ». Liste d'envies existante : une seule carte, inactive, et un `.field__hint`.
- Ligne d'un souhait : pastilles `.chip` de la priorité (celles des tâches), du prix et de la réservation (« Réservé par vous » ou « Réservé par vous et Marie » en `.chip--accent`, « Réservé par Marie, Paul et Léa » en `.chip`, puis « Ouvert à d'autres » en `.chip`), texte ET icône, jamais la couleur seule ; elles s'ajoutent au libellé lu par les lecteurs d'écran. Le bénéficiaire ne reçoit jamais ces données : la ligne est celle d'une liste de tâches sans option.
- Fiche d'un souhait : champs « Lien (facultatif) » et « Prix indicatif (facultatif) » (`.field`), bouton-lien « Ouvrir le lien » (`a.btn.btn--secondary.btn--sm`, `target="_blank"`, `rel="noopener noreferrer"`), bloc « Réservation » : `.field__value` (« Pas encore réservé » ou les participants), interrupteur « Ouvert à d'autres » dans une `.card` (`.toggle-row` + `.switch`, `role="switch"`, comme les options de liste), puis `.btn.btn--block` : `btn--primary` « Réserver » ou « Participer », `btn--secondary` « Quitter », `btn--danger-outline` « Libérer » ; pour le gestionnaire, une `.card.list-options` avec une ligne par participant et un `btn--danger-outline btn--sm` « Retirer » (`aria-label` « Retirer Marie ») ; 44 px au moins, avec `.field__hint` hors ligne et pour le rappel « Les réservations ne sont jamais montrées à … ».
- Zone du bas : « Reçus » (même composant que « Terminés »).
- **Conversion** (« Modifier la liste » d'une liste de courses ou de tâches) : aucune nouvelle classe. « Envies » devient choisissable (`.choice__opt`) ; « Pour qui ? » apparaît comme à la création ; la phrase d'avertissement est le `.field__hint` `#type-warning` habituel ; hors ligne, un `.field__hint` `#convert-offline` s'affiche dans le `.footer`, au-dessus d'« Enregistrer » inactif (relié par `aria-describedby`). Une liste d'envies n'affiche pas de quantité (`.item__qty`), même venue d'une liste convertie.


## Ajout : interface ordinateur (disposition A, deux zones)

Maquettes : `maquettes/pc-A/` (`PROMPT.md`, `captures/pc-A-NN-*-clair|sombre.png`, `reference-A.html`). Styles : section 16.14 « Interface ordinateur » de `listo.css` (16.8 était déjà prise). Ni `mockup-only.css`, ni les classes des planches (`.desk`, `.shot`, `.schema…`, `.cmp…`, `.rz…`, `.pc--wide`, `.pc--narrow`, `.is-hover`, `.is-focus`, `.is-selected`) ne vont en production. Les classes de l'aide longue sont renommées `.pc-help`, `.pc-toc`, `.pc-prose` (l'écran d'aide du téléphone garde `.help`). **Onze icônes nouvelles** (soit 85 dans le sprite) : `i-help`, `i-users`, `i-user`, `i-flag`, `i-ext-link`, `i-plug`, `i-keyboard`, `i-bookmark`, `i-tag`, `i-menu-lines`, `i-undo` (`i-calendar` et `i-book` existaient déjà). **Notifications push** (10 novembre 2026) : `i-bell` (cloche) ajoutée au sprite, dans le style du kit (traits sur une grille de 24, sans couleur), soit 86 icônes ; écran Réglages › Notifications fait des composants existants (`.group`, `.toggle-row`, `.switch`, `.note`, `.btn`), sans maquette.

- **Bascule** : classe `.app--pc` posée sur `.app` à partir de 1 024 px de large (fenêtre redimensionnée, tablette tournée : le même écran est redessiné, fenêtres fermées). En dessous, rien ne change : chaque règle de 16.14 sur une classe qui existe déjà commence par `.app--pc` (vérifié par `test/pc-layout.test.js`).
- **Largeurs** : menu de 240 px (1 024–1 279 px), 300 px (1 280–1 919 px), 320 px (1 920 px et plus) ; colonne `.pc-col` de 1 040 px au plus (`--pc-col`), centrée, la même pour tous les écrans (24 novembre 2026 ; avant : 860 px, `.pc-col--wide` à 1 040 px pour l'Accueil et l'aide, `.pc-col--full` pour les notes)  ; grande fenêtre `.pc-window` de 940 px (fiche d'un élément, comme la carte d'un projet ; avant le 16 décembre 2026, tiroir `.pc-drawer` de 400 px puis 520 px).
- **Densité** : `--tap` 40 px, `--tap-min` 36 px, ligne d'article 44 px au pointeur fin ; écran tactile (`pointer: coarse`) : tailles du téléphone (48 / 44 px, ligne 56 px).
- **Menu de gauche** `aside.pc-side` : `.pc-brand` (logo et « Listo » : lien vers « Mes listes », `aria-current="page"` sur cet écran ; bouton « ? » : aide), `label.searchfield` « Rechercher une liste » (filtre le menu), `nav.pc-nav` (titres `.pc-nav__group` Courses, Tâches, Envies ; lien `.pc-nav__item` par liste : icône, nom, pastille `.news-badge` des nouveautés posée à plat, compteur `.pc-nav__count` « 5/8 » lu « 5 articles restants sur 8 » ; liste ouverte : `aria-current="page"`, fond `--color-accent-soft` ET gras), `.pc-side__foot` (« Nouvelle liste », `.pc-user` : avatar, nom, « Admin » pour un compte Admin seulement, bouton « Réglages »).
- **En-tête** `header.pc-head` : titre `.pc-head__title`, sous-titre `.pc-head__sub` (magasin · type), « Partager » avec les pastilles des personnes (propriétaire ; les autres voient les pastilles seules), champ de recherche toujours visible (220 px, 180 px sous 1 280 px ; Échap le vide puis le quitte), menu ⋮. Depuis le 24 novembre 2026, sur tous les écrans : titre, pastille d'état, autres boutons, recherche, ⋮ ; un long titre passe sur deux lignes (puis …) ; si la place manque, la fin de la ligne passe dessous, à droite (`flex-wrap`, titre de 120 px au moins). Puis `.pc-tools` (compteur, nombre de résultats, filtres, tri, « Tout replier ») et `.pc-add` (champ d'ajout **en haut**, bouton écrit « Ajouter », suggestions sous le champ).
- **Lignes** : `.item__actions` (crayon au-dessus de la corbeille, 21 px à la souris pour tenir dans une ligne de 44 px ; côte à côte en 44 px au toucher) au survol ET au focus clavier (`:focus-within`), toujours visibles sur écran tactile ; place toujours réservée (`visibility`, jamais `display: none`) pour que le texte ne change pas de ligne ; crayon bleu et corbeille rouge au survol ; corbeille = même suppression annulable que le glissement. Souhait libre vu par une personne qui offre : `.btn--secondary.btn--sm.item__act` « Réserver ». Un article coché reste barré.
- **« Mes listes »** : cartes du kit en grille `.pc-cards` (300 px minimum), groupées par type sous `.pc-section-title` ; filtre `.segmented` (Toutes, Courses, Tâches, Envies, `role="radiogroup"`).
- **Liste d'envies** : bandeau `.note.pc-banner` : « Vous ne voyez jamais les réservations : la surprise reste entière. » (`i-eye-off`) pour le bénéficiaire ; « Réservations visibles. Marie, à qui la liste est destinée, ne les voit pas. » (`i-eye`) pour les autres.
- **Message** (toast) : en bas à droite de la colonne, 460 px au plus.
- Contrastes AA vérifiés (clair et sombre) : `.chip--late`, `.chip--high`, `.chip--accent`, `.hit`, liste ouverte du menu, compteurs, sous-titres.
- **Panneaux** (étape 2, `ui.js`) : sur ordinateur, `openSheet` construit `.pc-panel` : `.pc-panel__head` (`.pc-panel__heading` avec `h2.pc-panel__title` relié par `aria-labelledby` et `.pc-panel__sub`, puis la croix « Fermer »), `.pc-panel__body` (défile), `.pc-panel__foot` facultatif (`.grow` pour séparer). Grande fenêtre `.pc-window` (fiche d'un article, d'une tâche ou d'un souhait, à modifier ou à consulter, et « Historique du prix » : 940 px en haut à 56 px, deux colonnes égales `.pc-cols`, `__main` et `__side` sur fond gris, kit 16.94 ; avant le 16 décembre 2026, tiroir `.pc-drawer` à droite) ou fenêtre centrée `.pc-modal` (`--sm` 560 px pour les confirmations, `--lg` 760 px pour « Nouvelle liste », « Modifier la liste » et les raccourcis). Posés sur `.app` ; le reste (`.pc`) reçoit `inert`. Confirmation : `.pc-modal--sm` `role="alertdialog"`, pied aligné à droite (`.pc-panel__foot--end`). Un formulaire d'écran dans une fenêtre perd sa barre du haut (`.pc-panel__body > .screen > form > .topbar`).
- **Fenêtre unique** (16.96, 21 décembre 2026, maquettes `design/fenetre-unique/`) : sur ordinateur, la fenêtre d'une tâche et le formulaire d'un rendez-vous n'ouvrent plus de sous-page ni de fenêtre par-dessus. « Rappel personnalisé » s'ouvre sous le champ des rappels, encadré (`.reminder-inline`, titre `.reminder-inline__title` qui reçoit le focus) ; « Mes rappels (pour vous seulement) » est un champ du formulaire (`.own-inline` : la liste de choix, puis « Mon rappel »), enregistré par « Enregistrer ». Aucune nouvelle couleur ni variable.
- **Carte de projet sur place** (16.97, 21 décembre 2026) : sur ordinateur, dans la colonne de droite d'une carte, « Échéance » et « Mes rappels » s'ouvrent à la place de leur valeur, encadrés (`.kside-edit`, qui reçoit le focus) ; « Annuler » et « Enregistrer » (ou « OK ») côte à côte (`.kside-edit__actions`), « Retirer l'échéance » dessous ; « Rappel personnalisé » s'ouvre dedans (`.reminder-inline`) ; pendant ce temps, la colonne passe de 296 à 384 px (`.kdialog--editing`). Échap referme d'abord « Rappel personnalisé », puis le formulaire. Aucune nouvelle couleur ni variable.
- **Relations entre cartes** (16.98, 21 décembre 2026) : sur le tableau, « Bloquée » (`.kblocked` : cadenas, fond danger ET mot écrit) et le nombre de sous-cartes faites (`.kcount` avec l'icône `layers`) ; dans la carte ouverte, section « Relations » (`.krel`) après « Pièces jointes » : un groupe par type (`.krel__group`, titre `.krel__type`), une ligne par carte (`.krel__row`, 48 px au moins : repère « faite » `.krel__mark` ET titre barré, colonne en `.chip.krel__col`, ⋮ `.krel__more`) ; « Ajouter une relation » sur place sur ordinateur (`.reminder-inline.krel__add`) ou en feuille sur téléphone (`.krel__sheet`), cartes trouvées dans `.krel__results` (ligne `.krel__row--pick`, « + » `.krel__plus`) ; « + Nouvelle sous-carte » (`.kadd.krel__newbtn`, puis `.krel__newform` > `.krel__newrow`). Aucune nouvelle couleur ni variable.
- **Écran allumé** (16.99, 21 décembre 2026) : dans une liste de courses, le soleil de la barre du haut (`.icon-btn.icon-btn--awake`, couleur d'accent) n'est montré que tant que l'écran reste allumé ; le toucher coupe. Aucune nouvelle couleur ni variable.
- **Agenda en abonnement** (17.00, 21 décembre 2026, activé par l'Admin dans Administration › Agenda) : ligne « S'abonner depuis un calendrier » en bas de la vue « Liste » de l'Agenda (`.agenda-feed`, grisée hors ligne), bouton « S'abonner » de l'ordinateur (`.agenda-feed-pc`), feuille « Abonnement du calendrier » (`.agenda-feed-sheet`) avec l'adresse en lecture seule (`.agenda-feed__url`), sa date et ses lectures (`.agenda-feed__meta`) et les boutons du bas (`.agenda-feed__more`). Aucune nouvelle couleur ni variable. Réglé dans l'accueil de l'Administration (17.01).
- **Administration sans onglets** (17.01, 22 décembre 2026, maquette `design/admin-refonte` du dépôt privé) : accueil de l'Administration en lignes (`.admin-home`, trois groupes : Foyer, Courses, Serveur ; 720 px sur ordinateur), une page par rubrique (Comptes, Étiquettes des notes, Magasins, Rayons, Articles), blocs repliables du groupe « Serveur » (`.admin-fold__head`, vrai bouton avec `aria-expanded` ; chevron retourné ET fond marqué quand il est ouvert ; contenu `.admin-fold__body`, boutons `.admin-fold__save`, interrupteur « Activer » `.admin-fold__switch`). Les barres d'onglets `.tabs--sub` et les barres du bas de « Connexion » et « Suivi des prix » ont disparu. Aucune nouvelle couleur ni variable.
- **Date comprise dans le texte** (17.02, 22 décembre 2026, maquette `design/saisie-date` du dépôt privé) : pastille `.chip--accent` dans `.date-guess` (« jeu. 24 déc. · 15:00 », « Échéance : … »), sous le titre d'un nouveau rendez-vous, au-dessus de la barre d'ajout d'une liste de tâches et d'un projet ; bouton ✕ (`.icon-btn`, 44 px) qui garde le texte tel quel. Aucune nouvelle couleur ni variable.
- **Clés d'API** (17.03, 22 décembre 2026, maquette `design/cles-api` du dépôt privé) : adresse et clé en chasse fixe (`.key-secret`) ; ligne de clé `.key-row` (icône `plug`, deux `.row__sub`, `.key-row__expired` barrée pour une clé expirée, `.icon-btn` corbeille « Révoquer ») ; feuilles « Nouvelle clé » et « Clé créée » (`.keys-sheet` : `.segmented` Accès, Portée, Expiration ; `.toggle-row` des listes et projets choisis ; `.note` « Copiez-la maintenant »). Aucune nouvelle couleur ni variable.
- **Fichiers joints aux cartes** (17.04, 29 décembre 2026, maquette `design/fichiers-cartes` du dépôt privé) : dans « Pièces jointes », entre les photos et les liens, une boîte `.kfiles` d'une ligne `.kfile` par fichier (`.kfile__open` : `.kfile__icon` avec l'icône `file` et `.kfile__ext`, `.kfile__name`, `.kfile__sub` ; `.icon-btn` ⋮ « Voir », « Télécharger », « Retirer le fichier ») ; envoi en cours `.kfile.is-sending` avec `.kfile__bar` ; aperçu d'un texte `.kfile-text` (chasse fixe, texte brut) dans une feuille ; choix de menu grisé `.menu__item:disabled` avec `.menu__hint` (« Hors ligne »). Nouvelle icône `file`. Aucune nouvelle couleur ni variable.
- **Tri par allée** (17.05, 31 décembre 2026, maquette `design/allees` du dépôt privé) : pastille `.aisle__lane` (« Allée 3 ») devant le nom d'un rayon dans son en-tête ; fenêtre « Numéros d'allée » (`.lanes-sheet`, `.lanes` : une ligne `.lane` par rayon, avec `.lane__name`, `.lane__sub` « Propre à ce magasin », `.lane__label` et un `.input` de 72 px). Interrupteur « Tri par allée » dans `.list-options`, ligne « Numéros d'allée › » (`.row--btn`), entrée du menu ⋮ et bouton de l'Administration avec l'icône `layers`. Aucune nouvelle couleur ni variable.
- **Dépenses à partager** (17.06, 1er janvier 2027, maquette `design/depenses` du dépôt privé) : solde `.exp-balance` en couleur ET en mots (`--plus` « On vous doit », `--minus` « Vous devez », `--zero` « À jour ») ; carte d'un groupe `.exp-card` (icône `euro`, « N personnes · N dépenses », avatars `.exp-card__people`, solde) ; résumé `.exp-summary` (cases `__cell`, `--wide`) ; lignes `.exp-row` (dépense, `--repay` remboursement), `.exp-person` (personne et solde), `.exp-transfer` (« X › Y », montant, bouton « Remboursé ») ; fenêtre d'une dépense `.exp-sheet` (montant `.exp-amount-input`, choix `.exp-pick`, répartition `.exp-split` avec `.stepper`, reste `.exp-rest`) ; deux colonnes sur ordinateur `.exp-pc` ; page du lien public `.exp-public`. Aucune nouvelle couleur ni variable.
- **Fiche (tiroir)** : `form.pc-form` sur deux colonnes, champs sur toute la largeur sauf `.pc-half` (quantité et rayon, ou magasin) ; `p.pc-meta` « Modifications non enregistrées » ; pied « Supprimer » (`.btn--danger-outline`), « Annuler », « Enregistrer » (`.keycap` Ctrl ↵).
- **Partager la liste** (`share-panel.js`) : `h3.pc-share__title` « Personnes », `ul.pc-share__people` de `li.share-row` (avatar, nom, puis `.chip` « Propriétaire » / « Destinataire · Peut modifier », ou `select.input.select--sm` du droit et la croix « Retirer », ou le droit en texte `.pc-meta` pour qui n'est pas propriétaire) ; `.share-row--add` (compte, droit, « Ajouter ») ; puis « Lien public » (même contenu que la feuille du téléphone).
- **Clavier** (étape 3) : `kbd.keycap` (décoratif, `aria-hidden`, avec `aria-keyshortcuts` sur le bouton ; caché quand `.app` a `.app--no-keys`) ; info-bulle `data-pc-tip` (`::after`, après 400 ms, au survol et au focus clavier, souris seulement) ; fenêtre « Raccourcis clavier » : `.keys` sur deux colonnes, `h3.keys__title`, `dl.keys__list` de `.keys__row` (`dt.keys__label`, `dd.keys__keys`) ; menu de la ligne au clic droit : `.menu.menu--pc` posé sous le pointeur, touches à droite (`.menu__item .keycap`).
- **Réglages** (étape 4) : `.pc-settings` (sections `h2.pc-settings__title`, aide `.pc-settings__hint`, cartes `.group`) ; carte « Clavier » avec l'interrupteur « Raccourcis à une touche » (`i-keyboard`). Même rangement que sur le téléphone (décision du 10 novembre 2026) : le thème (`.segmented`) et « Connexions Claude » sont dans « Mon compte », pas dans les Réglages ; `reference-A.html` est corrigé en ce sens, les captures `pc-A-08a-reglages-*.png` montrent encore l'ancien rangement.
- **Aide** (étape 4) : `.pc-help` (grille : sommaire 232 px et texte), `nav.pc-toc` collé en haut (`h2.pc-toc__title` « Sommaire » avec la touche S, `a.pc-toc__link` : `.pc-toc__num` et le titre ; chapitre en cours : `aria-current="true"`, fond accent-soft ET gras), texte dans `.pc-prose` (68 caractères au plus) ; recherche `.help-search.help-search--pc` dans l'en-tête ; pas de boutons flottants.
- **États** : bandeau `p.note.note--danger.pc-banner` « Hors ligne » sous l'en-tête (en plus de la pastille `.sync--off`) ; message d'erreur avec « Réessayer » (`.toast` en bas à droite) ; liste vide : astuce « appuyez sur `A` ».

## Ajout : navigation du bas et verre (téléphone, 11 novembre 2026)

Décisions du propriétaire du 11 novembre 2026, à partir d'aperçus faits sur le vrai écran (bandeau simple ou « verre » ; recherche en bas ou en haut). Captures de référence : `maquettes/navigation-bas/` (clair et sombre). Styles : section 16.15 « Navigation du bas et verre » de `listo.css`, **aucune couleur ni variable nouvelle**. Balisage : « Navigation du bas (téléphone) » dans `components.html`. Aucune nouvelle icône (`#i-tasks`, `#i-calendar`, `#i-sliders`, `#i-search`, `#i-plus`, `#i-close`). Sur ordinateur (`.app--pc`), rien de cela : « Échéances » s'ajoute au menu de gauche.

- `.glass` : surface « verre » (fond `--color-surface` à 66 %, flou de ce qui passe dessous, liseré `--color-border`, ombre `--shadow-pop`). Navigateur sans flou, ou téléphone réglé sur « moins de transparence » : surface opaque.
- `.tabdock` en bas de l'écran (16 px des bords, 12 px du bas, zone de sécurité en plus) : `nav.tabbar.glass` (`aria-label="Navigation"`, 66 px) avec trois `button.tabbar__tab` de 54 px (« Mes listes » `#i-tasks`, « Échéances » `#i-calendar`, « Réglages » `#i-sliders` : icône ET texte) et `.tabbar__pill` (fond `--color-accent-soft`) qui glisse sous le bouton de l'écran affiché (`aria-current="page"`, texte `--color-accent-ink` en gras), avec un petit rebond ; et `button.loupe.glass` ronde de 56 px qui flotte 12 px au-dessus, à droite (décision du 11 novembre 2026, après essai sur iPhone). Seulement sur ces trois écrans ; le bandeau prend toute la largeur, le même partout (les boutons ne bougent jamais) ; sur « Réglages », `.loupe--off` (pas de loupe).
- `.tabbar__badge` sur « Échéances » : deux pastilles depuis le 24 novembre 2026 (section 16.31), `.tabbar__badge--late` rouge en haut à gauche de l'icône (tâches en retard) et `.tabbar__badge--today` verte en haut à droite (tâches du jour), chacune seulement si son nombre n'est pas nul (même forme que `.news-badge`, « 99+ » au-delà de 99, `aria-hidden` ; les nombres sont dans le nom du bouton : « Échéances, 2 en retard, 1 aujourd'hui »). Sur ordinateur, au bout de l'entrée « Échéances » du menu de gauche : `.count--danger` puis `.count--success`, à la taille des pastilles du menu.
- `.loupe[aria-expanded="true"]` (`aria-controls` vers la rangée) : recherche ouverte, loupe en `--color-accent-soft`.
- `.searchbar` sous le titre : `.searchfield.searchfield--glass.glass` (52 px, arrondi complet) et sa croix `.searchfield__close` « Fermer la recherche » (`#i-close`, 44 px, fond `--color-neutral-soft`). Le champ ne bouge pas quand le clavier s'ouvre. Le curseur y va après l'appui sur la loupe (geste dont le but est d'écrire).
- « Mes listes » : `.icon-btn--accent` « + » (« Nouvelle liste ») en haut à droite, à la place de Réglages ; plus de `.fab`. `.typebar` : `.segmented.glass` arrondi complet, Toutes / Courses / Tâches / Envies (`role="radiogroup"`, choix actif : fond `--color-accent-soft` ET texte `--color-accent-ink`). La recherche ouverte prend sa place.
- Liste : `.addbar.addbar--glass.glass` (pilule flottante toute la largeur : champ sans cadre, scan, « + » ronds ; anneau `--color-accent` intérieur quand le champ a le curseur ; suggestions `.suggest` sur toute sa largeur) et `.list-dock.list-dock--high` (la loupe) qui flotte au-dessus, à droite (en bas, sans `--high`, en lecture seule), caché pendant qu'on écrit dans le champ d'ajout ; `.scroll--under-dock` garde la place en bas. La recherche ouverte prend la place de `.statusbar` ; la barre d'ajout se cache.
- « Échéances » : groupes `h2.aisle` (« En retard », « Aujourd'hui », « Demain », « Cette semaine », « Plus tard », avec leur nombre) et lignes `.item` du kit : `.check` (ou `.check--static` en lecture seule), nom, pastilles `.chip--list` (icône et nom de la liste), priorité, échéance (`.chip--late` / `.chip--accent`, icône ET texte). Ordinateur : `a.pc-nav__item.pc-side__deadlines` dans le menu de gauche, avec `.news-badge` à plat.

## Ajout : choix du type en pilule (11 novembre 2026)

Décision du propriétaire : dans « Nouvelle liste » / « Modifier la liste », le choix Courses / Tâches / Envies prend l'allure de la barre de menu. Styles : section 16.17 de `listo.css`. `.choice.choice--row.choice--pill` (`role="radiogroup"`, `data-count`, `data-current`) : pilule en surface (liseré, ombre légère, pas de verre dans une fenêtre) ; `.choice__pill` (fond `--color-accent-soft`) glisse sous le type choisi avec un petit rebond ; chaque `.choice__opt` (`role="radio"`, `aria-checked`) : icône au-dessus du nom ; le type choisi en `--color-accent-ink` gras sur le fond bleu clair ; la coche `.icon-end` n'est plus affichée.

## Ajout : boutons arrondis (11 novembre 2026)

Décision du propriétaire, pour accorder les fenêtres et les formulaires à la barre de menu. Styles : section 16.16 de `listo.css`, aucune variable ni couleur nouvelle ; téléphone et ordinateur.

- En pilule (`--radius-pill`) : `.btn` (toutes les variantes), `.btn--icon`, `.icon-btn` (dont la disquette `.icon-btn--primary`, et les actions de ligne de l'ordinateur), `.segmented` et `.segmented__opt`, `.duration__opt`, `.cart__action`, `.fold-all`.
- Inchangés : champs de saisie (`.input`, `.searchfield` hors loupe, `.addbar__field` hors verre), cartes, cases de choix `.choice__opt` (« Courses / Tâches / Envies ») et `.icon-grid__opt` : on distingue ce qu'on touche de ce qu'on écrit.
- Pas d'effet verre dans les fenêtres : il reste à ce qui flotte au-dessus des listes (16.15).

## Ajout : tâche qui se répète (11 novembre 2026)

Décisions du propriétaire (cahier des charges, « Tâches qui se répètent »). Styles : section 16.18 de `listo.css`, aucune couleur ni variable nouvelle. Balisage : « Tâche qui se répète » dans `components.html`. **Nouvelle icône** `i-repeat` (deux flèches en boucle, même trait que les autres), soit 87 icônes dans le sprite.

- Fiche, sous l'échéance (liste de tâches, échéance activée) : « Se répète » en `.due-picker` (champ `.input--select` avec `#i-repeat` et le choix ; par-dessus, le vrai `<select>` invisible `.due-picker__input`, comme pour la date) ; pour « Chaque semaine » et « Toutes les 2 semaines », `.weekdays` (`role="group"`, sept colonnes égales) de `.weekdays__opt` (« Lu » … « Di », `aria-pressed`, nom entier en `aria-label` ; jour choisi : liseré bleu de 2 px, fond bleu clair, texte en gras, jamais la couleur seule ; 44 px de haut, au moins 44 px de large dès 360 px d'écran) ; pour « Chaque mois », un second `.due-picker` (« Le 5 de chaque mois ») ; la phrase en `.field__hint` ; « Passer cette fois » en `.btn--secondary.btn--sm`.
- Ligne : dans `.item__meta`, après l'échéance, `.chip` avec `#i-repeat` ET le texte court (« Lu, Me », « 2 sem. · Lu », « Le 5 », « Chaque jour », « Chaque année »).

## Ajout : attribuer une tâche (11 novembre 2026)

Décisions du propriétaire (cahier des charges, « Attribuer une tâche »). Aucune classe ni icône nouvelle dans le kit : composants existants.

- Fiche : « Pour » en `.due-picker` (champ `.input--select` avec `#i-user` et le choix ; par-dessus, le vrai `<select>` invisible), sous « Se répète » : « Personne », « Moi », puis les prénoms.
- Ligne : dans `.item__meta`, après l'échéance, `.chip` avec `#i-user` ET « Moi » (`.chip--accent`) ou le prénom (`.chip`).
- Tri « Par personne » (icône `#i-users`) : en-têtes repliables de la section 16.11 (« Moi », prénoms, « Personne »).
- « Échéances » (« Agenda ») : `.segmented` « Toutes / Les miennes » (choix actif : coche ET texte) dans `.pc-tools` (ordinateur) ; sur le téléphone, sous la barre du haut jusqu'au 1er décembre 2026, puis le bouton « personne » `.rdv-mine` et son bandeau (16.57) ; style d'espacement dans `public/css/app.css` (`.deadlines-scope`).
- Formulaire de la liste : troisième interrupteur « Attribution » dans « Options des éléments » (`.toggle-row`, `.switch`).

## Ajout : heure et rappel d'une tâche (11 novembre 2026)

Décisions du propriétaire (cahier des charges, « Heure et rappel »). Aucune classe ni icône nouvelle dans le kit : composants existants.

- Fiche : « Heure (facultative) » sous l'échéance, en `.due-picker` (champ `.input--select` avec `#i-clock` et l'heure ; par-dessus, le vrai `<input type="time">` invisible) suivi d'un bouton « Effacer » (`.btn`), sur une ligne `.time-row` (style dans `public/css/app.css`).
- « Rappel » : `.due-picker` avec `#i-bell` et le choix, et une phrase `.field__hint` qui dit à qui part la notification.
- Ligne : la pastille d'échéance existante porte l'heure (« Aujourd'hui · 18:30 ») ; « En retard · 14:00 » (`.chip--late` et `#i-alert`, icône ET texte) dès l'heure passée.

## Ajout : « Souvent ajoutés » (11 novembre 2026)

Décisions du propriétaire (cahier des charges, « Souvent ajoutés »). Même encart que les suggestions (`.suggest`, `.suggest__item`, `.suggest__aisle`), avec en tête `.suggest__head` : le titre `.suggest__title` (« Souvent ajoutés », petit, gras, couleur secondaire) et la croix `.icon-btn` (`#i-close`, `aria-label="Fermer"`) ; style dans `public/css/app.css`, aucune couleur ni variable nouvelle. Ordinateur : sous le champ d'ajout, comme les suggestions.

Retirer un article : chaque ligne est un `.suggest__row`. Téléphone : `.suggest__row.swipe`, la ligne (`.suggest__item.swipe__slide`) glisse vers la gauche et révèle `.swipe__delete` (`#i-eye-off` ET « Retirer »), comme une ligne de liste. Ordinateur : `.suggest__actions` au bout de la ligne, un `.icon-btn` `#i-eye-off` (« Retirer … de « Souvent ajoutés » »), visible au survol et au clavier.

## Ajout : plusieurs personnes, chacun son tour (11 novembre 2026)

Décisions du propriétaire (cahier des charges, « Attribuer une tâche »). « Pour » garde son `.due-picker` (`#i-users` pour plusieurs, `#i-repeat` pour chacun son tour) ; dessous, les prénoms en pastilles `.weekdays__opt` (`aria-pressed`, choisi : liseré ET fond accent, jamais la couleur seule) dans `.people-picker` (retour à la ligne ; style dans `public/css/app.css`), numérotées pour un tour (« 1 · Léa »), et une phrase `.field__hint`. Ligne : `.chip` avec `#i-users` (« Moi, Léa », « Léa +2 », ou la personne de cette fois). Aucune couleur ni icône nouvelle.

## Ajout : fiche d'une tâche en sous-pages (11 novembre 2026)

Décisions du propriétaire (cahier des charges, « Fiche d'une tâche en sous-pages »). Lignes résumées : `.group.sheet-rows` de `.row` (comme les Réglages : `.row__icon`, `.row__title`, `.row__sub` pour le résumé, chevron `#i-chev-r`). Sous-page : `.subpage` (visible avec `.is-current` ; la fiche prend `.is-sub` et cache le reste), barre `.subpage__bar` (bouton-icône `#i-chev-l` « Retour à la fiche » et titre `.subpage__title`). Raccourcis de date sur une ligne : `.due-shortcuts--row` (trois colonnes égales). Styles dans `public/css/app.css` ; aucune couleur, variable ni icône nouvelle.

## Ajout : Réglages allégés (11 novembre 2026)

Décision du propriétaire. Aucune classe du kit nouvelle : carte du compte (`.card.account.account--link`), puis deux `.section-title` (« Général », « Informations ») et leurs `.group` de `.row` sans `.row__sub`. La ligne « À propos » porte à droite `.row__end` (valeur `.row__value` « Version 536d95c », ou `.chip.chip--accent` « Mise à jour » pour l'Admin, puis le chevron) ; style dans `public/css/app.css` (le titre ne passe jamais sur deux lignes, la valeur se réduit). Elle ouvre la page « À propos » (même bloc qu'avant).


## Ajout : Accueil et navigation (23 novembre 2026)

Étape 1 du cadrage `docs/cadrage-accueil-notes-notifications.md` ; maquettes `accueil-notes/` (`accueil-1`, `accueil-2`, `pc-accueil-1`, `pc-listes-1`). Styles repris de `accueil-notes/listo-accueil-notes.css`, seulement ce qui sert à cette étape : sections 16.19 à 16.21 de `listo.css` (les numéros des maquettes, 16.19 à 16.27, seront redonnés aux étapes suivantes). Aucune couleur ni variable nouvelle, aucune icône nouvelle (`#i-home`, `#i-user` existaient).

- **Accueil** (16.19) : `.home-head` (bonjour, date, pastille `.sync`) ; `.tiles` de `.card.tile` (`.tile__head`, `.tile__rows`, `.tile__row` avec `.count`, `.count--danger`, `.count--success`, `.tile__dot`, `.tile__row--add`, `.tile__empty`). Un nombre nul reste gris. La cloche (`.icon-btn--badge`) et la tuile Notes viendront aux étapes 2 et 4.
- **Bandeau du bas** (16.20) : `.tabbar--4` (Accueil, Échéances, Listes, Réglages) ; `data-current` va de 0 à 3. Pas de bandeau sur l'Accueil.
- **Ordinateur** (16.21) : `.pc-side__main` (entrées fixes Accueil, Échéances, Listes ; remplace `.pc-side__deadlines`) ; « Types » dans `.pc-nav` sur les écrans des listes, avec `.news-badge--dot` ; type de la liste ouverte en `aria-current="true"`, même aspect que le type choisi ; `.pc-head__hello` et `.pc-head__tools` pour l'en-tête de l'Accueil ; tuiles sur trois colonnes (quatre au-delà de 1 440 px jusqu'au 1er décembre 2026 ; depuis, trois à toutes les largeurs, 16.58). Plus de filtre `.segmented` sur « Listes » à l'ordinateur.

## Ajout : Notes, socle (23 novembre 2026)

Étape 2 du cadrage `docs/cadrage-accueil-notes-notifications.md` ; maquettes `accueil-notes/` (`notes-1`, `notes-3`, `note-1`, `note-2`, `accueil-3`, `pc-notes-1`), **sans les catégories** (abandonnées le 23 novembre 2026 : pastilles, écran « Catégories », bouton de catégorie et menu des catégories ne sont pas repris). Styles repris de `accueil-notes/listo-accueil-notes.css`, sections 16.22 à 16.28 de `listo.css`. Aucune couleur ni variable nouvelle. Icônes ajoutées au sprite : `#i-note`, `#i-pin`, `#i-pin-off`.

- **Pastille sur un bouton-icône** (16.22) : `.icon-btn--badge`, `.icon-btn__badge` (`--neutral` en gris : corbeille des notes) ; `.count--accent`.
- **Bandeau du bas** (16.23) : `.tabbar--5` (Accueil, Échéances, Listes, Notes, Réglages) ; `data-current` va de 0 à 4.
- **Saisie rapide** (16.24) : `.quick-note`, `.quick-note__text`, `.quick-note__actions` (« Annuler », « Enregistrer » côte à côte ; `.sheet__actions` de `app.css` reste en colonne pour les autres feuilles) ; nombre de notes de la tuile Notes : pastille `.count` grise au bout du titre (`.tile__head`), aucune sans note.
- **Écran Notes** (16.25) : `.notes-section`, `.note-card-wrap`, `.note-card` (`__head`, `__icon`, `__title`, `__time`, `__menu`, `__excerpt`, `__foot`, `__check`).
- **Une note** (16.26) : `.note-status` (`--ok`, `--check`), `.note-edit` (`__title`, `__body`, `__body--input`, `__placeholder`), `.note-link`, `.note-date` (date de modification sous le titre ; sur ordinateur dans `.pc-note__bar` ; `.note-foot` en bas jusqu'au 16 décembre 2026), `.note-banner`, `.conflict`. Le texte est affiché avec ses liens hors saisie ; le toucher passe en saisie (champ de texte simple). Photos jointes (16 décembre 2026, kit 16.95) : bande `.note-photos` en bas de la note, `__label` « Photos (5/10) », `__strip` (vignettes `.kphoto` qui défilent de côté), `__add` (case « + » en pointillés) ; cachée sans photo et pendant la saisie sur le téléphone.
- **Corbeilles des listes et des notes** (16.27, même écran depuis le 23 novembre 2026) : `.page-intro`, `.page-tools`, `.trash-row` (grille : titre et actions `.trash-row__actions` sur la première ligne, poubelle rouge `.trash-row__purge`, puis les lignes `.trash-row__meta`).
- **Ordinateur** (16.28) : `.pc-notes__cards` (les cartes seules, dans la colonne `.pc-col` de 1 040 px commune à tous les écrans) ; `.pc-note` : la note ouverte, seule dans la colonne à la place des cartes, comme une liste ouverte (décision du 24 novembre 2026 ; plus de zone de droite ni de croix « Fermer »), avec sa barre `.pc-note__bar` (« Retour aux notes » `.pc-note__back` à gauche, puis la mention, « Partager » ou « Personnes », l'épingle et le menu ⋮), le titre et le texte alignés après le bouton de retour, le texte en `--text-lg` sur 70 caractères au plus (`max-width: 70ch`), « Modifiée par … » en bas sous un trait.

## Ajout : Notes, partage (23 novembre 2026)

Étape 3 du cadrage `docs/cadrage-accueil-notes-notifications.md` ; maquette `accueil-notes/` `notes-2` (le reste composé avec le kit). Quelques lignes ajoutées à la section 16.26 de `listo.css`, aucune couleur ni variable nouvelle, aucune icône nouvelle (`#i-users`, `#i-eye`, `#i-link` existaient). Le panneau « Partager la note » et la feuille du lien public reprennent ceux d'une liste.

- **Carte d'une note partagée** : point des nouveautés sur l'icône (`.news-badge--dot`), « Modifiée par Léa » sous le titre (`.note-card__news`, texte d'accent) ; en bas, `.chip--readonly` (« Lecture seule ») à gauche, l'icône du lien public et les pastilles des personnes à droite (`.note-card__chips`, `.note-card__people`).
- **Barre d'une note** : bouton « Partager » (propriétaire) ou « Personnes » (`.note-people` : `#i-users` et pastilles ; sur le téléphone, le mot est dans le nom lu).
- **Page publique d'une note** : `.note-edit__body--read` (texte sans hauteur minimale ni curseur de saisie).

## Ajout : Page Notifications (23 novembre 2026)

Étape 4 du cadrage `docs/cadrage-accueil-notes-notifications.md` ; maquettes `accueil-notes/` (`notifications-1`, `notifications-2`, cloche de `accueil-1` et `pc-accueil-1`). Styles repris de `accueil-notes/listo-accueil-notes.css` (16.26 des maquettes), section 16.29 de `listo.css`. Aucune couleur ni variable nouvelle. Icône ajoutée au sprite : `#i-check-double` (« Tout marquer comme lu »).

- **Page Notifications** (16.29) : `.inbox-day`, `.inbox-row` (`.is-unread` : texte en gras, icône bleue ; `__body`, `__text`, `__sub`, `__end`, `__time`, `__dot`), `.inbox-foot` (`__hint`). Jours en `.section-title`, lignes dans un `.group`, « N non lues » et « Tout marquer comme lu » dans `.page-tools`, page vide en `.empty`.
- **Cloche** de l'Accueil : `.icon-btn--badge` et `.icon-btn__badge` (16.22), à droite de la pastille d'état, sur téléphone et sur ordinateur.
- Dans `app.css` (application seulement) : `.inbox-item` (ligne glissable, même mécanisme que `.item.swipe`) et `.inbox-row__more`, le bouton ⋮ de chaque ligne pour le clavier et les lecteurs d'écran, visible au focus (et au survol sur ordinateur) : le téléphone garde la ligne de la maquette.

## Ajout : Étiquettes des notes (24 novembre 2026)

Décisions du propriétaire du 24 novembre 2026 ; maquettes l1 à l4 (téléphone), p1 et p2 (ordinateur), avec sa correction : sur une carte, les étiquettes sont sur la même ligne que les pastilles des personnes (étiquettes à gauche, personnes à droite). Section 16.32 de `listo.css`. Aucune icône nouvelle (`#i-tag`, `#i-plus`, `#i-check` existaient).

- **Couleurs** (sections 2 et 3, et le thème automatique) : huit couleurs fixes, `gris`, `rouge`, `orange`, `jaune`, `vert`, `bleu`, `violet`, `rose`, chacune en deux variables, `--label-<couleur>-bg` (fond doux) et `--label-<couleur>-ink` (texte et point), une valeur claire et une sombre. Contraste du texte sur son fond : 4,6:1 au moins en clair, 7,4:1 au moins en sombre.
- **Étiquette** (16.32) : `.label` (point `::before` à la couleur du texte, puis le nom `.label__name`) et `.label--<couleur>` ; `.labels`, une rangée qui passe à la ligne. Le nom est toujours écrit : la couleur n'est jamais seule.
- **Carte d'une note** : les étiquettes dans `.note-card__chips`, à gauche de `.note-card__foot`, les pastilles des personnes à droite (`.note-card__people`), sur la même ligne.
- **Écran d'une note** : `.note-labels` sous le titre (étiquettes puis `.note-labels__add`, « + Étiquette » en pointillés, zone tactile de 44 px par `::after`) ; caché quand la note n'a aucune étiquette.
- **Filtre de l'écran Notes** : `.label-filter` (`role="group"`), boutons `.label-filter__opt` (44 px, `aria-pressed`) qui portent une étiquette, ou `.label--all` pour « Toutes » ; le choix : coche `#i-check` ET contour de la couleur du texte. Téléphone : sous la barre du haut, défile de côté ; ordinateur (`.app--pc`) : dans la ligne `.pc-tools`, passe à la ligne.
- **Feuille « Étiquettes »** : `.label-sheet` (champ, phrase `.label-sheet__hint`, titres `.label-sheet__title`, lignes `.tick-row` avec `.tick` et l'étiquette) ; palette `.label-palette` (`role="radiogroup"`), ronds `.label-swatch` de 44 px (`role="radio"`, nom de la couleur dans `aria-label`, `.label-swatch__dot` ; choisi : anneau de la couleur du texte) ; aperçu `.label-preview`.
- **Administration › Étiquettes** : lignes `.label-row` (étiquette, nombre de notes `.label-row__count`, crayon, corbeille `.label-row__delete`).

## Ajout : Mise en forme du texte des notes (24 novembre 2026)

Décisions du propriétaire du 24 novembre 2026 ; maquettes « barre au-dessus du clavier » (choisie), « lecture mise en forme », « Insérer un lien » et « ordinateur ». Section 16.33 de `listo.css`. Aucune icône nouvelle (`#i-check`, `#i-link` existaient).

- **Texte mis en forme** (hors saisie, dans `.note-edit__body`) : une ligne de texte `.nf-line` (rien de plus qu'avant : une note sans marque ne change pas) ; titres `.nf-h1` (h2) et `.nf-h2` (h3) ; `strong`, `em`, `u` et `mark.nf-highlight` (fond `--label-jaune-bg`, texte normal, lisible en clair et en sombre) ; listes `.nf-list--bullet`, `--number` (numéros tels qu'écrits, attribut `value`) et `--task`.
- **Case** : `.nf-task` avec `.tick.nf-task__box` (22 px, zone tactile de 44 px par `::after` ; un `button` pour qui peut modifier, un `span` sinon) et `.nf-task__text` ; cochée : `.is-done`, texte barré ET grisé.
- **Barre** `.note-tools` (`role="toolbar"`) : dix boutons `.note-tool` carrés arrondis de 40 px (44 px de zone tactile), défilement de côté ; `aria-pressed="true"` : fond et contour d'accent. `.note-tools--dock` (téléphone, en bas, marge de sécurité du bas dessous, retirée clavier ouvert dans `app.css`) ; `.note-tools--top` (ordinateur, en haut du texte, collée en haut quand le texte défile). Faces : `.note-tool__italic` (italique à empattements), `.note-tool__mark` (« ab » surligné), `.note-tool__box` (case avec `#i-check`).
- **Feuille « Insérer un lien »** : `.note-link-sheet`, deux champs `.field` (« Texte affiché », « Adresse » avec l'aide « Adresses en http ou https seulement. »), bouton principal avec `#i-link`.

## Ajout : Coins des boutons (24 novembre 2026)

- **16.34 Coins des boutons** (24 novembre 2026, remplace la pilule de 16.16) : boutons texte, choix d'une option, jours, « Tout replier », pastille d'état à `--radius-sm` (12 px) ; cadres `.segmented`, `.choice--pill` à `--radius-md` ; éléments en verre (filtre des types, recherche, barre d'ajout) à 22 px ; `.chip`, `.badge-multi`, `.label`, « + Étiquette » à 8 px ; boutons-icônes, loupe, interrupteurs et pastilles de nombre ronds.

## Ajout : Projets (25 novembre 2026)

Cadrage `docs/cadrage-projets.md`, maquettes `design/projets/` (référence de chaque écran, en clair et en sombre). Les composants de `design/projets/listo-projets.css` sont passés dans `listo.css` (sections 16.35 à 16.47, identiques dans `public/css/listo.css`), ajustés à la construction ; les six icônes de `design/projets/icons-nouvelles.svg.html` sont dans le sprite (`#i-kanban`, `#i-comment`, `#i-move`, `#i-grip`, `#i-filter`, `#i-history`).

- **16.35** couleur d'une colonne : `.c-<couleur>` (les huit couleurs des étiquettes) et `.coldot` ; le nom est toujours écrit.
- **16.36** barre de menu à six boutons : `.tabbar--6` (libellés en 11 px), pastille sur six places.
- **16.37** tuile « Projets » de l'Accueil (toute la largeur ; lignes à deux étages de 16.30).
- **16.38** écran « Projets » : `.proj-card` (le nom est un lien qui couvre la carte), `.colchip`.
- **16.39** un projet sur le téléphone : `.coltabs`, `.coltab` (choisi : fond doux, liseré, gras ; `.is-drop` sous une carte tenue), `.kcards`, `.kswipe` (glisser de côté), `.kgroup` (résultats d'une recherche).
- **16.40** face d'une carte : `.kcard`, `.kcard__link`, `.kghost` (carte tenue, sans rotation si le mouvement est réduit), `.kdrop` (place où elle tombera) ; `.due`, `.kcount` (repères : 16.46).
- **16.41** ordinateur : `.pc-col--board` (projet sur toute la largeur), `.kboard`, `.kcol`, `.kcol__cards`, `.kcol__add`, `.kcol--new`, `.kfilters`, `.pfilter`.
- **16.42** carte ouverte : `.kc`, `.kc__where`, `.kfield`, `.kadd` ; ordinateur `.kdialog` (hauteur de son contenu), `.kside`.
- **16.43** « Déplacer vers… » : `.move__current`, `.move__count`, `.move__where`.
- **16.44** réglages du projet : `.col-row` (poignée à glisser), `.col-place`, `.group-title`, `.kset`.
- **16.45** choix du droit à trois options sous la personne : `.share__person--3`, `.share__access--3`, `.share-roles`.
- **16.46** détails d'une carte (étape 2) : repères de la face (`.kcard__meta`, `.due--done`, `.kcount--all`), personnes (`.kfield__person`), échéance sur une ligne (`.kdue`, `.kdone`, `.kdue__date`, `.kdue__remind`), priorité (`.kprio`), description (`.kc__block`, `.kc__desc`, `.kc__check`), liens (`.klink`, `.klink--add`), filtre du téléphone (`.kfilter__labels`, `.kfilter__rule`), `.pfilter .avatar`.
- **16.47** commentaires et historique d'une carte (étape 3) : onglets (`.tabs` du kit), `.kc__panel`, `.kcomments`, `.kcomment` (`--imported` : bulle en pointillés), `.kcomment__acts`, `.khist`, écrire (`.kc__compose` : barre en verre du téléphone ; `.kcompose` sur ordinateur), point des nouveautés dans le titre d'une tuile (`.tile__head .tile__dot`).

## Ajout : barre de menu (« bandeau du bas » avant le 3 décembre 2026) à deux boutons (26 novembre 2026)

- **16.54** `.tabbar--2` : pastille sur deux places, quand il ne reste que « Listes » et « Réglages » (Accueil, Échéances, Notes et Projets désactivés : « Échéances » se désactive dans Réglages › Fonctions depuis le 26 novembre 2026).

## Ajout : Dictée vocale (1er décembre 2026)

Maquettes validées par le propriétaire le 1er décembre 2026 (téléphone clair et sombre, ordinateur). Option de chaque compte, désactivée au départ (Réglages › Fonctions, groupe « Saisie »).

- **16.55** micro `.dictee-btn` (bouton-icône rond de 44 px ; écoute `aria-pressed="true"` : disque rouge, halo qui bat doucement, figé si les animations sont réduites ; hors ligne `aria-disabled="true"` : grisé, micro barré), dans le champ d'ajout `.addbar__field` (avant « Scanner » et « + ») ; champ qui reçoit la voix `.is-listening` (liseré rouge), `.is-overflow` (début du texte en fondu) ; `.dictee-away` (« Scanner » et loupe cachés pendant l'écoute) ; pastille `.dictee-live` (« Je vous écoute… · touchez pour arrêter », un bouton), `.dictee-hint` (« 3 articles seront ajoutés »), `.dictee-under` (ordinateur, sous le champ) ; note rapide : `.dictee-pcrow`, `.dictee-pcmic` (micro à côté de « Nouvelle note »), feuille « Note dictée » `.dictee-sheet`, `.dictee-big`, `.dictee-status`, `.dictee-text` ; Réglages › Fonctions : `.dictee-group`, `.toggle-row--off` (navigateur sans reconnaissance vocale), `.dictee-points` (feuille de confirmation).
- **Nouvelles icônes** du sprite (`icons-sprite.html`, `components.html` et `public/index.html`), même trait que les autres, couleur héritée : `i-mic` (micro) et `i-mic-off` (micro barré, comme `i-eye-off` et `i-link-off`).

## Ajout : Agenda (1er décembre 2026)

Maquettes validées par le propriétaire le 1er décembre 2026 (téléphone clair et sombre, ordinateur) : `agenda/`, cadrage `docs/cadrage-agenda.md`. L'écran « Échéances » s'appelle désormais « Agenda » (mêmes classes : `.deadlines-scope`, pastilles 16.31, bandeau 16.15), avec deux vues et la tuile de l'Accueil sur toute la largeur. Étape 1 : pas encore de rendez-vous.

- **16.56** choix de la vue `.segmented.rdv-view` (« Liste | Calendrier », icône devant le mot ; dans `.pc-tools` sur ordinateur, à côté de « Toutes | Les miennes » ; sur le téléphone, la pilule d'icônes de la section 16.57 depuis le 1er décembre 2026) ; calendrier `.cal` : `.cal__nav` (« < Mois Année > », « Aujourd'hui » `.btn--secondary.btn--sm` ; `.cal__nav--tight` quand le mois ne tient pas : titre et bouton resserrés, puis mois abrégé « Sept. 2026 », nom lu entier), `.cal__month` (annoncé, `aria-live`), `.cal__head` (initiales, lundi d'abord, `aria-hidden`), `.cal__grid` (`role="grid"`) et ses semaines `.cal__week` (`role="row"`, `display: contents` : jamais de style en ligne), jours `button.cal__day` (`role="gridcell"`, 44 px de haut ; `.is-out` : autre mois ; `aria-current="date"` : aujourd'hui, cerclé ; `aria-selected="true"` : jour choisi, plein), `.cal__num`, `.cal__dots` (trois au plus, `aria-hidden`) : `.cal__dot` rond (rendez-vous, accent), `.cal__dot--task` carré gris, `.cal__dot--late` carré rouge ; `.cal__legend` ; jour vide `.rdv-none` (« Rien ce jour-là ») ; ordinateur `.rdv-pc` (mois à gauche, 420 px, cases de 54 px ; agenda du jour à droite) ; tuile « Agenda » de l'Accueil, variante B : `.tile--wide`, `.rdv-tile__stats` / `.rdv-tile__stat` (trois nombres côte à côte, le nombre au-dessus du mot), `.rdv-tile__caption` (« Rendez-vous du jour »), `.rdv-tile__when`, `.rdv-tile__strong` (lignes des rendez-vous, étape 2).
- **16.56 (suite)**, rendez-vous (étape 2) : « + » rond `.icon-btn--accent.rdv-plus` dans la barre du haut ; ordinateur `.btn--primary.rdv-new-pc` dans l'en-tête (touche R, `.keycap`) ; ligne `.item.item--rdv` (barre d'accent `box-shadow` à gauche ; `.rdv-mark` / `.rdv-mark__tile`, icône calendrier-horloge à la place de la case, point des nouveautés `.news-badge--dot` sur l'icône ; heure en `.chip--accent`, `.rdv-rep` pour l'icône de répétition, lieu `#i-map-pin`, `.avatars`) ; une fois passée aujourd'hui `.is-past` (grisée) avec la pastille `.rdv-done` « Terminé » (jamais la couleur seule) ; feuille `.rdv-form` (`.time-row`, `.rdv-end-time` et la croix `.rdv-clear`, `.rdv-sub`, `.segmented.rdv-end`, `.rdv-count`, boutons collés en bas `.dialog__actions.rdv-actions`) ; fiche `.rdv-detail` (`.row__icon--accent`, `.rdv-hint.rdv-ro` en « Lecture seule », `.rdv-leave`) ; choix de la portée `.group.rdv-choice`.
- **16.57** barre du haut de l'Agenda sur le téléphone (« B + C », 1er décembre 2026) : pilule `.rdv-views` (`role="radiogroup"`, 44 px de haut) de deux boutons-icônes `.rdv-views__opt` (`role="radio"`, `aria-checked`, `aria-label` « Liste » / « Calendrier », 40 × 38 px, zone touchée de 44 × 44 px ; choisi : surface, bordure, ombre, icône d'accent), juste avant le « + » ; bouton rond `.rdv-mine` (44 px, `#i-user`, `aria-pressed`, « Seulement les miennes » ; enfoncé : bordure et icône d'accent, fond `--color-accent-soft`) ; bandeau `.rdv-mine-banner` (`#i-user`, `.rdv-mine-banner__text`, bouton texte `.rdv-mine-banner__all` « Tout afficher ») seulement quand le filtre est appliqué ; place : `.rdv-bar` sur la barre, puis `.rdv-bar--tight` (espaces resserrés) et `.rdv-bar--narrow` (un seul bouton rond, celui de l'autre vue), posées par l'écran qui mesure le titre.
- **16.58** « Accueil à la carte » (1er décembre 2026, maquettes `design/accueil-perso/`) : Réglages › Accueil, « Aperçu » `.group.home-preview` (`role="img"`, lu en une phrase), grille `.home-preview__grid` (deux colonnes, `aria-hidden`), case `.home-preview__tile` (icône d'accent, nom), `--wide` (pleine largeur), `--alone` (une « Moitié » seule étirée : pointillé sur son côté vide), phrase `.home-preview__hint` avec `.home-preview__swatch` ; résumé des choix d'une ligne `.row--split` en morceaux `.home-sum__part` (jamais coupés) ; feuilles « Tuile … » : sections `.home-sheet__sec` (titre `.sheet__section`), aide `.home-sheet__hint`, cases `.tick-row`, ligne « Les prochains » `.radio-row.radio-row--with` (bouton `.radio-row__pick` et choix du nombre `.segmented.segmented--mini`, cases de 44 px) ; Accueil, tuile « Agenda » : `.tile__aside` (ce qu'elle compte, à droite du titre), `.agenda-tile__task` (petit carré gris d'une tâche ou d'une carte), en « Moitié » lignes `.agenda-tile__line` et heure `.agenda-tile__time`. Lignes des listes choisies : `.tile__row` avec `.tile__lead` (16.52). Ordinateur (1er décembre 2026, option « A ») : « Moitié » = une colonne, « Pleine largeur » = deux, dans la grille de trois colonnes, à toutes les largeurs (plus de quatrième colonne à partir de 1 441 px) ; `.app--pc .tile--span2`, `--span3` posées par l'Accueil d'après `pcTileSpans` (`public/js/home-tiles.js`), chaque tuile sur exactement ses colonnes (largeur exacte partout depuis le 10 décembre 2026, une case peut rester vide) ; « Aperçu » de l'ordinateur : `.home-preview__grid--pc` (trois colonnes), `.home-preview__tile--span2`, `--span3` (plus de `--stretched` ni `--stretched2` depuis le 10 décembre 2026).
- **16.59** « + » dans le titre des tuiles de l'Accueil (2 décembre 2026, maquettes `design/accueil-perso/plus/`) : la ligne du titre devient `.tile__top` (le titre `.tile__head`, inchangé, puis le bouton `.tile__quick`, à côté et jamais dedans ; la rangée déborde de 8 px à droite pour que la zone touchée aille jusqu'au bord) ; `.tile__quick` : zone touchée de 44 × 44 px (38 px de haut comme le titre, plus `::after`), `.tile__disc` : disque de 32 px au fond `--color-accent-soft`, icône `#i-plus` d'accent, contour au focus clavier ; nom lu (`aria-label`) et info-bulle `data-pc-tip` sur ordinateur ; ordinateur : disque de 28 px dans une case de 36 px (titres de 30 px gardés). En « Moitié », `.tile__name` est coupé par « … » avant que le « + » ne soit serré. Variables du kit seulement.
- **16.60** Colonnes de la tuile « Un projet » cliquables (2 décembre 2026) : chaque pastille `.colchip` de `.tile__cols` (groupe `role="group"` nommé « Colonnes ») est un `<button>` qui ouvre le projet sur sa colonne ; `.colchip--more` (« +N ») ouvre le projet. Même aspect au repos (ni bordure ni marge ajoutées) ; zone touchée de 44 px de haut par `::after` (6 px au-dessus, 12 px au-dessous, 3 px de côté), aucune zone en plus avec une souris ; fond `--color-border` à l'appui (`:active`) et au survol sur ordinateur. Nom lu : « Ouvrir la colonne À faire de Travaux maison (2 cartes) ».
- **16.61** « Nouvelle liste » et « Modifier la liste » sur le téléphone (2 décembre 2026) : le formulaire (`.screen > form` : `.topbar`, `.body`, `.footer`) posé dans une feuille du bas `.sheet.sheet--scroll`, par-dessus l'écran en cours ; la feuille a la hauteur de son contenu (94 % au plus, puis elle défile) ; la `.topbar` du formulaire est cachée (titre et croix dans `.sheet__head`) ; le pied `.footer` (« Enregistrer ») reste collé en bas comme `.rdv-actions` ; la feuille n'a plus de marge en bas (`padding-bottom: 0`, c'est le pied qui garde la zone de sécurité) ; `scroll-padding-bottom` garde un champ qui reçoit le curseur au-dessus du pied. Clavier ouvert (`html[data-keyboard]`, `public/css/app.css`) : pied sans la zone de sécurité. Ordinateur : la fenêtre centrée d'avant (`.pc-panel__body > .screen`).
- **16.62** Barre de menu sur l'Accueil (3 décembre 2026 ; « bandeau du bas » avant cette date ; cadrage `docs/cadrage-barre-retour.md`, maquettes `design/barre-retour/`) : option de chaque compte, désactivée au départ ; la même `.tabdock` que sur les autres écrans, « Accueil » sélectionné, sans loupe. `.shell__col--tabs > .screen > .scroll.home-scroll` garde en bas la place de la barre seule (`calc(var(--dock-bottom) + 66px + var(--space-2))`, sans celle de la loupe) : la dernière tuile s'arrête au-dessus ; sous la barre, `scroll-lock.js` ne compte plus cette marge comme du vide. `.home-empty` : toutes les tuiles masquées, un `.empty` (icône `#i-home`, « Aucune tuile affichée », bouton secondaire « Choisir les tuiles ») sur toute la largeur de `.tiles`. Sans la barre, l'Accueil ne change pas au pixel près.
- **16.63** Réglage « Se répète » en un seul contrôle (3 décembre 2026, fiche d'une tâche et feuille d'un rendez-vous, `public/js/screens/repeat-every.js`) : `.repeat-every` (rangée qui passe à la ligne si l'écran est étroit) : `.repeat-every__lead` (« Tous les », « Toutes les » pour les semaines), puis `.stepper` (`role="group"`, nommé « Nombre de jours »…, 52 px de haut, bord et rayon des champs) avec deux `.stepper__btn` de 44 px (`#i-minus` « Diminuer », `#i-plus` « Augmenter », `aria-disabled="true"` aux bornes : gris, jamais `disabled`, le focus reste) autour de `.stepper__input` (40 px, chiffres, `inputmode="numeric"`), puis le `.due-picker` de l'unité (« Jamais » d'abord, puis jour, semaine, mois, an accordés avec N). « Jamais » seul : le choix d'unité avec l'icône `#i-repeat`, sans « Tous les » ni nombre. La phrase complète reste dessous (« Toutes les 3 semaines, le lundi et le jeudi »). Contour du focus clavier sur le groupe quand le nombre a le focus. Ordinateur : 40 px de haut, comme les champs. Variables du kit seulement ; icône ajoutée `#i-minus` (trait horizontal) dans `icons-sprite.html`, `components.html` et `public/index.html`. Balisage : démo 16.18 de `components.html`.
- **16.64** Deux rappels, une seule liste de choix, rappel personnalisé (4 décembre 2026, cadrage `docs/cadrage-rappels.md`, maquettes `design/rappels/`, un seul module `public/js/screens/reminders-field.js`, liste commune dans `public/js/reminders.js`) : `.reminders` range les lignes `.time-row` du champ « Rappel » (un `.due-picker` avec la cloche `#i-bell`, et « Retirer », `.btn--secondary.btn--sm`, nom lu « Retirer le rappel … », quand il y en a deux ; libellé « Rappels ») ; `.reminders__add` : « Deuxième rappel », bouton secondaire de 44 px (`#i-plus`) qui porte lui-même la liste du téléphone, invisible par-dessus (nom lu « Ajouter un deuxième rappel »), contour du focus sur le bouton ; le choix de l'autre rappel est grisé (option `disabled`, « …, déjà choisi »). Feuille « Rappel personnalisé » (`.reminder-custom`) : `.reminder-modes` (`.segmented`, `role="radiogroup"`, deux choix sur une ligne à 390 px avec la coche : marges de 4 px, jamais de passage à la ligne, texte en `--text-sm` sous 380 px), `.reminder-duration` (deux compteurs 16.63, heures et minutes, et leurs unités `.reminder-duration__unit`), `.reminder-preview` (`role="status"`, cloche dans `.reminder-preview__icon`, `.reminder-preview__title` en gras, `.reminder-preview__sub` dessous ; `.is-warning` : cloche en `--color-danger-ink`, le texte dit pourquoi), puis `.dialog__actions` « Annuler » et « OK ». Tâche : panneau dans la sous-page « Échéance » (`.subpage.is-custom`, `public/css/app.css`) ; carte et rendez-vous : feuille par-dessus la feuille, fenêtre sur ordinateur. Variables du kit seulement. Balisage : section « Rappels » de `components.html`.
- **16.75** Écrans sans menu de gauche sur ordinateur (10 décembre 2026, variante A, maquettes `design/connexion/ordinateur/`) : connexion, « Bienvenue sur Listo », changement de mot de passe imposé et « Autoriser un assistant IA » sont posés dans `.shell.shell--solo` ; à partir de 1 024 px, la colonne `.shell__col` devient une carte de 440 px au centre (bordure, `--radius-lg`, `--shadow-pop`), le contenu défile dedans quand la fenêtre est basse ; bouton du pied aligné sur les champs. Téléphone inchangé (captures identiques au pixel près). Variables du kit seulement.
- **16.76** Tuiles « Une liste » et « Une note » de l'Accueil (10 décembre 2026, maquettes `design/accueil-perso/appareils/`, T1) : `.tile__row--check` (un élément à faire, rond `.check__box` de 24 px puis le nom, nom lu « Cocher Lait »), `.tile__note` (début du texte d'une note, cinq lignes au plus coupées par « … » ; `--empty` : « Note vide »), `.tile-gap` (emplacement vide de l'Accueil de l'ordinateur, une case de la grille, cachée aux lecteurs d'écran). Variables du kit seulement.
- **16.77** Réglages › Accueil : deux Accueils et aperçu modifiable de l'ordinateur (10 décembre 2026, mêmes maquettes, T4, P1, P2, P4) : `.home-device` (« Téléphone | Ordinateur »), `.home-preview--phone`, `.home-preview__lock` (cadenas d'une tuile « Un projet » sur le téléphone), `.home-preview__tile--gap` (pointillé) ; aperçu modifiable `.home-preview--edit` : `.home-preview__head`, `.home-preview__grid--edit`, `.home-preview__tile--edit` (bouton `.home-preview__pick`, poignée `.home-preview__grip`, `.home-preview__name`, `.home-preview__kind` ; `.is-selected` : bord d'accent ET `aria-pressed` ; `.is-placeholder` : sa place pendant qu'on la glisse), `.home-preview__ghost` (la copie qui suit le pointeur, en `position: absolute` dans l'aperçu), `.home-preview__bar` (barre de la tuile choisie, voir 16.78), `.home-sheet__lock`. (`.home-preview__remove`, la croix d'un emplacement vide, retirée le 10 décembre 2026 : « Retirer » du panneau, 16.78.) Aucune nouvelle couleur ni variable.
- **16.78** Réglages › Accueil : une seule façon de régler les tuiles, l'« Aperçu » (10 décembre 2026, décision du propriétaire ; remplace la liste « Tuiles affichées », les feuilles « Tuile … », « Réordonner », `.home-order` et les lignes `.row--split` de cet écran) : aperçu modifiable sur les deux appareils (`.home-preview--edit`, la grille est une liste de boutons, plus de `role="img"`), `.home-preview--phone` (l'Accueil du téléphone vu sur ordinateur, 360 px au plus) ; `.home-preview__tile--off` (tuile qui ne s'affiche pas en ce moment : bord en pointillé, sorte en italique) ; `.home-preview__empty` (« Aucune tuile : ajoutez-en avec « Ajouter ». ») ; panneau de la tuile sélectionnée `.home-preview__panel` (`role="group"`) : barre `.home-preview__bar` (nom, `.home-preview__width` avec « Largeur » et son `.segmented`, ou `.home-preview__locked` avec le cadenas ; `.home-preview__tools` : flèches « Avant » / « Après », « Retirer » avec la corbeille), puis `.home-preview__content` (le contenu, sur deux colonnes sur ordinateur) ; bouton « Ajouter » (`.btn` avec `#i-plus`) dans `.home-preview__head`, qui passe à la ligne. Place étroite (téléphone) : la sorte des tuiles « Moitié » cachée, la largeur sur toute la ligne sous le nom, options du `.segmented` réparties. Aucune nouvelle couleur ni variable, aucune nouvelle icône.
- **16.80** Réglages › Archives et liste archivée (11 décembre 2026, maquettes `design/archives/`) : `.archive-row` (une `.trash-row` de la Corbeille dont toute la ligne ouvre la liste : `.archive-row__open`, le nom et l'icône de la liste, étiré sur la ligne par `::after` ; `.trash-row__actions` au-dessus, « Désarchiver » ou chevron) et `.readonly-banner .cart__action` (bouton « Désarchiver » du bandeau, 44 px). Nouvelle icône `i-archive` (boîte d'archives, même trait que les autres) dans `icons-sprite.html`, `components.html` et `public/index.html`. Aucune nouvelle couleur ni variable.
- **16.87** « Importer mes données » (14 décembre 2026, maquettes `design/import-donnees/`) : `.import__action` (bouton et messages sous les rubriques), `.import__hint` (ligne d'aide), `.import__file` (ligne du fichier en tête de l'aperçu), `.import__buttons` et `.import__go` (« Annuler » et « Importer » côte à côte, « Importer » prend la place qui reste). Icône `i-upload` déjà dans le sprite. Aucune nouvelle couleur ni variable.
- **16.79** Accueil de l'ordinateur : contenu des tuiles larges en colonnes (11 décembre 2026, maquettes `design/accueil-perso/colonnes/`) : `.app--pc .tile__rows--cols` (grille `grid-auto-flow: column`, écart 4 px / 16 px), avec `.tile__rows--r1` à `--r8` (lignes par colonne) et `.tile__rows--c2`, `--c3` (colonnes `minmax(0, 1fr)` qui se partagent la largeur), classes choisies par l'écran (jamais de style posé par le code), seulement sur ordinateur ; le téléphone ne change pas. Correction de 16.76 : `.tile__note` garde sa marge du bas en `border-bottom` transparente (le texte coupé ne dépasse plus dans la marge). Aucune nouvelle couleur ni variable.
- Aucune nouvelle couleur ni variable. Icônes : aucune nouvelle à l'étape 1 (`#i-menu-lines`, `#i-calendar`, `#i-chev-l`, `#i-chev-r`) ; à l'étape 2, `#i-calendar-clock` (calendrier ouvert en bas à droite, une horloge dedans) et `#i-map-pin` (repère de lieu), dans `icons-sprite.html`, `components.html` et `public/index.html`.
