# Listo

Application web de listes partagées (courses, tâches, envies), notes, projets et agenda, mobile-first, gratuite, sans publicité, auto-hébergée. Interface et aide en français et en anglais, au choix de chaque compte.

Ce fichier donne les conventions techniques du code. Les documents de travail (cahier des charges, cadrages, maquettes) ne sont pas dans ce dépôt.

## Façon de travailler

- Code simple, lisible, commenté en français. Messages de commit en français, courts et factuels.
- Tests automatisés sur les points sensibles (droits d'accès, synchronisation, file d'attente hors ligne) : `npm test`. `npm run lint` (ESLint, `eslint.config.js`) doit rester propre.
- Ne jamais annoncer un test ou une vérification non faite ; dire ce qui exige de vrais appareils.
- Branche par défaut : `main`, qu'on ne pousse jamais directement. Le travail se fait sur `dev`, puis une pull request `dev` → `main`.

## Choix techniques

- Interface : HTML, CSS et JavaScript natifs (modules ES). Pas de framework, pas d'étape de compilation, pas de bibliothèque d'icônes (icônes SVG du sprite `design/icons-sprite.html`).
- Serveur : Node.js avec Express. Base : SQLite via better-sqlite3. Temps réel : Server-Sent Events. Hors ligne : service worker + IndexedDB.
- Dépendances serveur : express, better-sqlite3, qrcode. Toute autre dépendance se discute d'abord (avantages, inconvénients, alternative).
- Aucune bibliothèque d'image : les photos sont réduites sur le téléphone puis contrôlées par du code simple côté serveur (`cleanJpeg` : signature et structure JPEG, métadonnées EXIF retirées).
- Un seul conteneur Docker, derrière un proxy inverse. Port publié sur l'adresse du réseau local seulement. L'image est construite et publiée sur ghcr.io/magicgg91/listo par `.github/workflows/docker.yml` à chaque fusion sur `main`. Le `docker-compose.yml` de production utilise `image:`, jamais `build:` ; le test local passe par `docker-compose.dev.yml`. Contrôle de santé dans le `Dockerfile` (HEALTHCHECK sur `/healthz`).

## Design

- Kit de design : `design/README.md`, `design/listo.css`, `design/components.html`, `design/icons-sprite.html`, `design/icones/`. Utiliser les noms de classes et de variables CSS du kit.
- Thème : attribut `data-theme` sur `<html>` (`light`, `dark` ou `auto`).
- Icônes : `<svg class="icon" aria-hidden="true"><use href="#i-nom"/></svg>`.
- Accessibilité : zones tactiles d'au moins 44 px, un élément coché est aussi barré (jamais la couleur seule), `aria-label` sur les boutons-icônes. Un bouton dont le nom lu dit plus que son texte affiché prend `speak:` dans `h()` (ou `speakAs`, `public/js/dom.js`), jamais un `aria-label` qui remplace le texte affiché.
- Interface ordinateur à partir de 1 024 px (`app--pc`) ; le téléphone ne change pas pour autant.
- Curseur automatique interdit, sauf après un geste explicite dont le but est d'écrire (garde-fou `test/focus.test.js`).

## Sécurité (application exposée sur Internet)

- Aucun secret, mot de passe ni clé dans le code ou dans le dépôt. `data/` (base) et `secrets/` (clés) sont dans `.gitignore` et `.dockerignore`.
- scrypt, cookie HttpOnly/Secure/SameSite, limitation des tentatives, vérification des droits côté serveur sur chaque requête, SQL paramétré, `textContent` et jamais `innerHTML`, Content-Security-Policy stricte.
- Lien public (`/p/<jeton>`), OAuth et MCP (`LISTO_MCP=on`), OpenID Connect (`LISTO_OIDC=on`) : réponses construites champ par champ (jamais à partir des objets internes), jetons jamais écrits en clair en base ni dans les journaux, expiration et révocation contrôlées par le serveur à chaque requête. Désactivés, ces adresses répondent 404.
- Listes d'envies : une réservation n'est jamais transmise au bénéficiaire, sous aucune forme ; le test « identique avec ou sans réservation » doit rester vert.
- Tout nouveau chemin de données (route, opération, champ de synchronisation, notification, temps réel, outil MCP) passe par l'annuaire propre à chaque compte (`directoryFor`, `canSee`) et par les contrôles des fonctions (`listsRefusal`, `featuresFor`, `allowedFor`, `agendaRefusal`) ; les listes archivées sont filtrées. Les tests `test/comptes.test.js` et `test/comptes-listes.test.js` restent verts.

## Textes et documentation

- Langues : textes dans `public/js/i18n/fr/` et `en/`, lus par `t()` (écrans) ou `translate()` (serveur) ; pluriels par `Intl.PluralRules`, jamais de morceaux de phrase assemblés, jamais de HTML. Le journal de sécurité est en anglais.
- Aide : `public/js/help-content.js`, chapitres `public/js/help-fr/` et `public/js/help-en/` (même structure, `test/help-en.test.js`). Toute modification se fait dans les deux langues, puis `node scripts/guide.js` (guide `docs/guide*.md` et `site/`) et `node scripts/doc-links.js`.
- README.md (anglais) et README.fr.md (français) se tiennent à jour ensemble. Tout nouveau paramètre de configuration figure dans le tableau du guide. Les fichiers compose gardent le strict nécessaire, sans aucun commentaire (test `compose-params`).
- Vocabulaire : les fonctions et options sont « activées » ou « désactivées » (« enabled / disabled »), garde-fou `test/vocabulary.test.js`. Entre un nombre et son unité, une espace insécable.
- Service worker : incrémenter la version (`public/sw.js`) à chaque changement de fichier servi ; ajouter les nouveaux fichiers à `APP_FILES`.
- « Quoi de neuf » : à chaque pull request, une entrée en tête de `public/changelog.json`, numérotée comme la version du service worker, en français et en anglais, phrases courtes et sans détail technique (garde-fou `test/quoi-de-neuf.test.js`).
