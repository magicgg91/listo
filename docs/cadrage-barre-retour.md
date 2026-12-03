# Listo : barre de menu sur l'Accueil et flèche « < » vers l'écran parent (cadrage)

**Statut : construit** (3 décembre 2026, une seule étape, une seule PR). Le propriétaire a validé ce cadrage le 3 décembre 2026 et répondu « oui » aux six questions de la section 9 (réponses notées en 9.1). Maquettes et captures : `design/barre-retour/`.

**Nom (décision du propriétaire du 3 décembre 2026)** : la barre du bas du téléphone s'appelle « **barre de menu** » (« menu bar » en anglais), et non plus « bandeau du bas », partout où une personne peut le lire (interface, aide, guide, site, README, cahier des charges). L'interrupteur s'appelle « Barre de menu sur l'Accueil », avec la ligne « Les boutons Agenda, Listes, Notes… aussi sur l'Accueil. ». Les noms internes (`tabbar`, `.tabbar`, `TAB_SCREENS`…) ne changent pas. Le texte ci-dessous a été écrit avec l'ancien nom et mis au nouveau ; les maquettes du dossier `design/barre-retour/` montrent encore « Bandeau du bas sur l'Accueil ».

Document de conception rédigé le 3 décembre 2026, à partir de deux demandes du propriétaire du même jour. Maquettes faites sur l'application réelle (copie de travail hors dépôt, réglages posés en base) : planches `design/barre-retour/planche-clair.png` et `planche-sombre.png`, schéma de la flèche `fleche-clair.png` et `fleche-sombre.png`. Une seule étape, une seule PR. Une fois construit, chaque point rejoint le cahier des charges (Écrans, Navigation, Modèle de données).

## 1. Contexte

- **Barre de menu.** Depuis le 23 novembre 2026 (décision redite après essai), le téléphone n'a pas de barre de menu sur l'Accueil : ses tuiles mènent partout, et la tuile « Compte » ne se masque jamais, parce qu'elle est le seul chemin de l'Accueil vers les Réglages (`ALWAYS_SHOWN`, `home-tiles.js`). Conséquence : qui veut garder une fonction activée sans sa tuile (par exemple Listes ou Projets) n'a plus de chemin direct vers elle depuis l'Accueil.
- **Flèche « < ».** La flèche dessinée en haut à gauche d'un écran appelle `goBack()` (`public/js/router.js`) : elle revient dans l'historique, et ne va à l'écran de repli que si l'écran a été ouvert directement. Un projet ouvert depuis la tuile de l'Accueil revient donc à l'Accueil, alors que son nom lu est « Retour aux projets » ; l'écran Projets n'est alors joignable qu'en passant par un autre écran de la barre (Listes, Notes…). Même chose pour une liste ouverte depuis la tuile Agenda, une note créée par le « + » de la tuile Notes, etc.

## 2. Décisions du propriétaire (3 décembre 2026)

1. **Option « Barre de menu sur l'Accueil »**, propre à chaque compte, **désactivée au départ** (l'Accueil reste sans barre tant que la personne ne l'active pas).
2. **La tuile « Compte » ne se masque que quand la barre est sur l'Accueil**, et cela se fait tout seul :
   - activer la barre **masque la tuile Compte d'office** ; son interrupteur, dans Réglages › Accueil, est alors désactivé mais libre : la personne peut la remettre ;
   - désactiver la barre **ramène la tuile Compte** et verrouille de nouveau son interrupteur (allumé et grisé, comme aujourd'hui).
3. **La flèche « < » dessinée dans un écran mène à son écran parent**, partout, de la même façon (un projet → Projets, une liste → Listes, une note → Notes…).
   - Le Retour du système (Android) et le Retour du navigateur continuent de revenir dans l'historique.
   - Feuilles et fenêtres superposées : inchangées.

## 3. Écrans

### 3.1 Accueil avec la barre (maquettes A2, A3, B)

- La barre est celle des autres écrans (même élément, même place, mêmes boutons : `tabScreens`, `TAB_SCREENS` ne changent pas) ; **« Accueil » est le bouton sélectionné** (pastille dessous, `aria-current="page"`).
- **Pas de loupe** sur l'Accueil (rien à y chercher ; `loupe.set(null)`, comme sur Réglages).
- En-tête inchangé (« Bonjour … », date, pastille d'état, cloche). La cloche reste le chemin vers la page Notifications quand la tuile Compte est masquée ; « Mon compte » et « Demandes de compte » (Admin) restent dans Réglages.
- **Défilement** : l'Accueil défile normalement ; la zone garde en bas la place de la barre (`--dock-bottom` + 66 px + 16 px, sans la place de la loupe : 164 px sur les autres écrans), si bien que la dernière tuile s'arrête toujours au-dessus de la barre (A3). Règle « tout tient dans l'écran » (`scroll-lock.js`) : voir 5.3.
- **Boutons de la barre depuis l'Accueil** : règle de `goToTab` inchangée (depuis l'Accueil, l'écran choisi s'ajoute par-dessus ; « Accueil » depuis un autre écran revient en arrière). Appuyer sur « Accueil » quand on y est : rien.
- Barre désactivée : l'Accueil d'aujourd'hui, au pixel près (A1).
- **Ordinateur** : inchangé (menu de gauche ; jamais de barre).

### 3.2 Réglages › Accueil (maquettes C1 à C4)

- Section « Écran d'accueil », juste sous « Afficher l'Accueil » : interrupteur **« Barre de menu sur l'Accueil »**, ligne dessous « Les boutons Agenda, Listes, Notes… aussi sur l'Accueil. » Montré seulement quand « Afficher l'Accueil » est activé.
- Appliqué tout de suite, comme le reste de l'écran (file d'attente, hors ligne compris), avec l'effet sur Compte de la décision 2 (C3 : capture prise juste après un vrai appui).
- Ligne « Compte » de « Tuiles affichées » :
  - barre désactivée : interrupteur allumé et grisé, phrase lue « Toujours affichée : elle mène aux réglages » (inchangé, C4) ;
  - barre activée : interrupteur libre, désactivé au départ ; phrase lue « Facultative : la barre de menu mène aux réglages ».
- « Aperçu » : suit les tuiles affichées (Compte disparaît quand elle est masquée, C2).
- Ordinateur : l'interrupteur y figure aussi (rangement identique sur téléphone et ordinateur, décision du 10 novembre 2026), sans effet sur l'écran de l'ordinateur ; seule la tuile Compte masquée se voit aussi sur l'Accueil de l'ordinateur (le menu de gauche y mène aux Réglages). Voir question 9.3.

### 3.3 La flèche « < » (schéma D)

Inventaire de toutes les flèches « < » dessinées à l'écran (recherche de `goBack(` et `chev-l` dans `public/js/`), et leur parent :

| Écran (route) | Fichier | Aujourd'hui (repli de `goBack`) | Parent proposé | Nom lu proposé |
|---|---|---|---|---|
| Une liste (`list`) | `screens/list.js` (téléphone seulement) | `lists` | Listes | « Retour aux listes » (inchangé) |
| À offrir (`gifts`) | `screens/gifts.js` | `lists` | Listes | « Retour » → **« Retour aux listes »** |
| Une note, nouvelle note (`note`, `newNote`) | `screens/note.js` (téléphone, et `pc-note__back` sur ordinateur) | `notes` | Notes | « Retour aux notes » (inchangé) |
| Un projet (`project`) | `screens/project.js` (téléphone) | `projects` | Projets | « Retour aux projets » (inchangé) |
| Une carte, écran du téléphone (`projectCard`) | `screens/project-card.js` | `project` | Son projet | « Retour au projet » (inchangé) |
| Réglages du projet, deux onglets (`projectSettings`, `projectSettingsTab`) | `screens/project-settings.js` | `project` | Son projet (quel que soit l'onglet) | « Retour au projet » (inchangé) |
| Cartes supprimées (`projectTrash`) | `screens/project-trash.js` | `project` | Son projet | « Retour au projet » (inchangé) |
| Mon compte (`account`) | `screens/account.js` | `settings` | Réglages | « Retour » → **« Retour aux réglages »** |
| À propos (`about`) | `screens/settings.js` | `settings` | Réglages | **« Retour aux réglages »** |
| Mot de passe (`password`) | `screens/settings.js` | `account` | Mon compte | « Retour » → **« Retour à Mon compte »** |
| Double authentification, chaque étape (`twoFactor`) | `screens/settings.js` | `account` | Mon compte | **« Retour à Mon compte »** |
| Codes de secours (étape de la 2FA) | `screens/settings.js` (`finish`) | `account` (remplacé) | inchangé (fin d'étape) | « Retour aux réglages » (faux) → **« Retour à Mon compte »** |
| Assistants IA (`claudeConnections`) | `screens/claude-connections.js` | `account` | Mon compte | **« Retour à Mon compte »** |
| Corbeille, ses onglets (`trash`, `trashTab`) | `screens/trash-page.js` | `settings` | Réglages | **« Retour aux réglages »** |
| Réglages › Notifications (`notifications`) | `screens/notifications.js` | `settings` | Réglages | **« Retour aux réglages »** |
| Réglages › Accueil (`homeSettings`) | `screens/home-settings.js` | `settings` | Réglages | **« Retour aux réglages »** |
| Réglages › Fonctions (`features`) | `screens/features.js` | `settings` | Réglages | **« Retour aux réglages »** |
| Aide, une section (`help`, `helpSection`) | `screens/help.js` | `settings` | Réglages | « Retour » → **« Retour aux réglages »** |
| Page Notifications (`inbox`) | `screens/inbox.js` | premier écran | Premier écran (`openingScreen()` : l'Accueil, sinon l'écran choisi) | « Retour » → **« Retour à l'Accueil »** (ou « … à l'Agenda / aux listes / aux notes / aux projets ») |
| Administration, ses onglets (`admin`) | `screens/admin.js` | `settings` | Réglages | « Retour aux réglages » (inchangé) |
| Page d'un compte, téléphone (`adminAccount`) | `screens/admin.js` | `admin` / comptes | Administration › Comptes | « Retour aux comptes » (inchangé) |

Sans flèche, donc hors sujet : Accueil, Agenda, Listes, Notes, Projets, Réglages (écrans de la barre) ; « Autoriser un assistant IA » (`authorize`, pas de flèche) ; adresses qui redirigent (`oldDeadlines`, `noteTrash`, `oldNoteTrash`, `oldClaudeConnections`, `appointment` : l'Agenda, puis la fiche du rendez-vous en feuille ; `login` et `newList` / `editList`, en feuille).

Inchangées (pas une navigation entre écrans) : flèche « Retour » de l'étape du code à la connexion (`login.js`), « Retour à la fiche » d'une sous-page de fiche (`list.js`, dans une feuille), croix et « Retour » du formulaire de liste (`list-form.js`, feuille), flèches de mois du Calendrier (`deadlines.js`), fermeture de la carte en fenêtre sur ordinateur (`project-card.js`, fenêtre superposée), bouton « Accueil » de la barre (`tabbar.js`, `goBack('home')`, déjà juste : l'Accueil est l'écran de départ).

## 4. Données

- **Barre sur l'Accueil** : un champ de plus dans le réglage « Accueil », `tabbar` (booléen, `false` au départ), gardé dans `users.home_options` (texte JSON de la migration 56), comme les choix « à la carte » : **sans migration**. Il n'est écrit que s'il diffère du départ (`homeOptionsToKeep` : `{"tabbar":true}`). Valeur abîmée ou inconnue : `false`, sans rien dire. Le texte reste loin de sa limite de 1 000 caractères (moins de 500 au pire avec quatre listes choisies).
  - Pourquoi pas une colonne : le réglage n'a de sens qu'avec l'Accueil affiché, il voyage déjà avec le reste (`homeFromRow`, `/api/me`, synchronisation `home`, opération `account.home`, file d'attente hors ligne, `store.js`), et la contrainte CHECK suffit. Une colonne `home_tabbar` (migration 57) serait l'autre choix, sans avantage ici.
- **Tuile Compte masquée** : dans `users.home_tiles.hidden`, comme les autres tuiles (au pire 133 caractères, limite 200). Règle gardée par le réglage lui-même : « Compte masquée » n'existe **que** avec `tabbar: true` (voir 5.1). L'ordre (`order`) n'est jamais touché : Compte revient à sa place.
- Rien de nouveau n'est montré aux autres comptes, aux assistants IA, au lien public ni aux journaux. La flèche ne touche aucune donnée.

## 5. Règles

### 5.1 Réglage « Accueil » (`public/js/home-tiles.js`, vérifié par `server/home.js`)

- `defaultHome()` : `tabbar: false`. `HOME_OPTIONS` reçoit `tabbar` ; `optionInvalid('tabbar')` : refusé s'il n'est pas un booléen (`ops.accueilTuileInvalide`, ou un nouveau texte `ops.accueilBarreInvalide`).
- `normalizeHome` : `hidden` garde `account` seulement si `tabbar` est vrai (règle unique : « Compte masquée ⇒ barre de menu sur l'Accueil ») ; sinon il l'écarte, sans rien dire.
- `applyHomeChange` (décision 2) : passage de `tabbar` de faux à vrai → `account` ajouté à `hidden` ; passage à faux → `account` retiré (par `normalizeHome`). Changement de `tabbar` et de `hidden` dans la même opération : `hidden` demandé d'abord, puis l'effet de la barre. Le serveur et la copie locale appliquent la même fonction : résultat identique, hors ligne compris, sur tous les appareils.
- `homeChangeProblem` : `hidden` qui contient `account` n'est plus refusé en soi ; il est refusé (`ops.accueilCompteToujours`, texte gardé) quand le réglage obtenu n'a pas la barre (contrôle fait sur le résultat d'`applyHomeChange`, dans `setHome` et dans `store.js`).
- `ALWAYS_SHOWN` devient « toujours affichée sans la barre » ; une seule règle pour l'écran : `accountLocked(home) = !normalizeHome(home).tabbar`.
- Nouvelle règle pure `tabsOnHome(home, features)` : vrai si l'Accueil est le premier écran (`firstScreen(...) === 'home'`) **et** `tabbar` vrai. Accueil désactivé : faux, quel que soit le choix gardé (l'option est cachée, sa valeur gardée sans effet).

### 5.2 Barre (`public/js/tabbar.js`, `public/js/app.js`)

- `hasTabs('home')` = `tabsOnHome(app.data.home, shownFeatures())` ; les autres écrans : inchangés. Téléphone seulement (`mount` ne pose jamais la barre sur ordinateur).
- Le réglage changé sur un autre appareil (synchronisation) : l'Accueil affiché se redessine avec ou sans la barre (comme pour « Afficher l'Accueil » aujourd'hui).

### 5.3 Défilement (`public/js/scroll-lock.js`, `public/css/app.css`)

- CSS : `.shell__col--tabs > .screen > .home-scroll { padding-bottom: calc(var(--dock-bottom) + 66px + var(--space-2)); }` (pas de place pour la loupe).
- Avec la barre, la marge du bas n'est plus « du vide » : c'est la place de la barre. `markFit` ne la compte donc plus comme marge tolérée (`slack` = 0 sous `.shell__col--tabs`). Sinon, quand seule cette marge dépasse, la zone serait bloquée (`.scroll--fits`) et la dernière tuile resterait en partie sous la barre. Sans la barre : règle d'aujourd'hui, inchangée.

### 5.4 Flèche vers le parent (`public/js/router.js`, nouveau `public/js/parents.js`)

- **Une table** : `parentOf(route)` (fonction pure, `parents.js`) donne `{ name, params }` pour chaque route qui a une flèche (tableau 3.3) ; `inbox` → `openingScreen()`.
- **Une fonction** : `goParent()` (`router.js`), appelée par toutes les flèches du tableau à la place de `goBack(...)` :
  1. parent = `parentOf(app.route)` ; parent pas disponible pour la personne (`screenAllowed` faux : fonction désactivée, invité sans Listes, Accueil désactivé…) → **premier écran** (`openingScreen()`) ;
  2. si l'entrée d'historique précédente est exactement ce parent (même adresse), `history.back()` : cas le plus courant (Projets → projet → « < »), rien ne change par rapport à aujourd'hui, et pas de doublon dans l'historique ;
  3. sinon, `navigate(parent, params, { replace: true })` : le parent **remplace** l'écran quitté. Le Retour du système ne revient donc jamais sur l'écran quitté et ne boucle pas : Accueil → projet → « < » → Projets, puis Retour (ou « Accueil » de la barre) → Accueil.
- Pour savoir quelle est l'entrée précédente, `navigate` garde l'adresse de l'écran de départ dans l'état de l'historique (`history.state.from`) ; les entrées des fenêtres superposées la recopient, et `replaceAddress` (onglets) la garde.
- Les écrans appellent `goParent()` sans argument ; le nom lu de la flèche vient de la même table (`backLabel(parent)`), ce qui corrige les « Retour » muets du tableau.
- Les écrans qui se ferment d'eux-mêmes vers leur parent (carte supprimée → son projet, note supprimée → Notes, mot de passe changé → Mon compte) passent aussi par `goParent()`.
- iPhone (application sur l'écran d'accueil) : pas de Retour du système, la flèche est le seul chemin de retour. Avec le parent, elle mène toujours à un écran de la barre en deux appuis au plus (carte → projet → Projets), d'où tout est joignable.

### 5.5 Formulaires et pages où la flèche « annule »

- Mot de passe, double authentification (chaque étape), page d'un compte (Administration) : la flèche y quitte sans enregistrer. Le parent (Mon compte, Administration › Comptes) est aussi l'écran d'où on les ouvre : **le comportement ne change pas**, seule la règle est unifiée (`goParent()`). Recommandé.
- Étapes internes d'un même écran (code de connexion, codes de secours, sous-page d'une fiche) : restent des « retours d'étape », hors de la règle.
- Note nouvelle ou modifiée : rien à annuler (enregistrement automatique) ; la flèche mène à Notes.

## 6. Cas limites

- **Accueil désactivé** : l'option est cachée et sans effet (valeur gardée) ; Compte suit la règle 5.1 (sans barre, jamais masquée). L'Accueil réactivé retrouve la barre et Compte masquée si le choix était fait.
- **Toutes les tuiles masquées** avec la barre : l'Accueil n'a plus que son en-tête. Proposé : une phrase courte, « Aucune tuile affichée », et un bouton « Choisir les tuiles » (Réglages › Accueil) ; voir question 9.4.
- **Invité sans fonction utilisée** : l'invitation `welcomeHint` reste en tête ; la barre, si elle est activée, n'a que « Accueil » et « Réglages » (`.tabbar--2`).
- **Projets désactivés, notes désactivées** : barre de l'Accueil identique à celle des autres écrans (cinq, quatre… boutons).
- **Lien direct** vers un projet, une note, une carte (notification, favori) : la flèche mène au parent (remplacé), le Retour du système sort de Listo comme aujourd'hui.
- **Carte ouverte depuis l'Agenda, la tuile Projets ou une notification** : flèche → son projet, puis → Projets (et non l'Agenda). **Liste ouverte depuis l'Agenda ou la tuile Agenda** : flèche → Listes. **Note créée par le « + » de la tuile Notes** : flèche → Notes. **Réglages du projet ouverts depuis le menu ⋮ de l'écran Projets** : flèche → le projet (et non Projets). Conformes à la décision 3 ; voir question 9.2.
- **Aide ouverte par un renvoi** (« ? » des Assistants IA, raccourcis du clavier) : flèche → Réglages ; le Retour du système revient au renvoi.
- **Mon compte ouvert par la tuile Compte** : flèche → Réglages (son parent), d'où la barre ramène à l'Accueil.
- **Parent supprimé ou invisible** (projet mis à la corbeille pendant qu'une carte est ouverte, liste quittée) : l'écran fait déjà son repli ; `goParent()` mène alors à l'écran parent du parent quand il n'est plus visible (Projets, Listes), sinon au premier écran.
- **Mouvement réduit** : la pastille de la barre arrive sur « Accueil » sans glisser, comme ailleurs.

## 7. Tests

- `test/home-tiles.test.js` : `tabbar` au départ faux, abîmé → faux ; `homeOptionsToKeep` ; `normalizeHome` écarte `account` de `hidden` sans barre et le garde avec ; activer la barre masque Compte, le désactiver la ramène **à sa place** (ordre identique) ; `hidden` avec `account` refusé sans barre ; `tabsOnHome` faux quand l'Accueil est désactivé ou n'est pas le premier écran.
- Serveur (`account.home` par `/api/ops`) : écriture de `home_options` et `home_tiles`, refus d'un `tabbar` qui n'est pas un booléen, d'un Compte masqué sans barre ; chacun ne modifie que son réglage ; rien chez un autre compte ; file d'attente : barre puis tuiles dans l'ordre, résultat identique au serveur et sur le téléphone.
- le test qui couvre déjà `contentFits` (`test/gifts.test.js`) : marge de la barre jamais comptée comme marge tolérée.
- Nouveau `test/parents.test.js` : `parentOf` pour chaque route du tableau 3.3 ; toute route qui dessine une flèche a un parent ; repli au premier écran quand le parent n'est pas permis ; `goParent` : `history.back()` quand l'entrée précédente est le parent, sinon remplacement (profondeur inchangée) ; aucun `goBack(` dans `public/js/screens/` (sauf les étapes internes et les fenêtres listées) : garde-fou par lecture des fichiers, comme `test/focus.test.js`.
- Noms lus : chaque flèche a un « Retour à… » (plus de « Retour » seul), en français et en anglais (`test/help-en.test.js` pour l'aide, test des textes `i18n`).
- Captures avant / après sur le téléphone : avec les réglages de départ, tous les écrans identiques au pixel près (Accueil compris, flèches comprises) ; l'ordinateur inchangé.
- Sur de vrais appareils (à dire, pas à annoncer comme fait) : iPhone en application d'écran d'accueil (barre au-dessus du trait d'accueil, défilement sans rebond quand tout tient), Android (Retour du système après une flèche : jamais de boucle).

## 8. Documentation à mettre à jour

- Aide en français et en anglais (`public/js/help-content.js`, `public/js/help-en/`) : Accueil (barre facultative, tuile Compte), Réglages › Accueil, navigation (la flèche mène à l'écran parent ; Retour du téléphone : l'écran précédent) ; puis `node scripts/guide.js` (guide, site) et `node scripts/doc-links.js`.
- README.md et README.fr.md s'ils décrivent la navigation du téléphone.
- `docs/cahier-des-charges.md` : Écrans (Accueil, Réglages › Accueil, navigation et flèche), Modèle de données (`users.home_options.tabbar`, Compte masquable avec la barre).
- `docs/exploitation.md` : sans migration ; nouvelle clé de `home_options`.
- Kit : `design/listo.css` (marge du bas de `.home-scroll` avec la barre ; nouvelle sous-section 16.60, construite en 16.62) et `design/README.md`.
- Textes `public/js/i18n/fr.js`, `en.js` (fichiers `reglages`, nouvelles clés « Retour à … ») ; commentaires d'en-tête de `home-tiles.js`, `home.js`, `tabbar.js`, `router.js`, `home-settings.js`, `scroll-lock.js`.
- `public/sw.js` : nouvelle version ; `parents.js` dans `APP_FILES`.
- `CLAUDE.md`, puce « Navigation du téléphone » : « PAS sur l'Accueil » devient « pas sur l'Accueil, sauf option de chaque compte (3 décembre 2026) », et la règle de la flèche.
- Annonce courte pour les proches.

## 9. Questions au propriétaire

1. **Compte de retour à sa place** : quand la barre est désactivée, la tuile Compte revient à la place qu'elle avait dans l'ordre des tuiles (l'ordre n'est jamais changé). **Recommandé : oui.**
2. **Parent strict, même quand on vient d'ailleurs** : une carte ouverte depuis l'Agenda revient à son projet (pas à l'Agenda) ; une liste ouverte depuis l'Agenda revient à Listes ; les réglages d'un projet ouverts depuis l'écran Projets reviennent au projet. **Recommandé : oui**, une seule règle partout (le Retour du système garde le chemin parcouru).
3. **Ordinateur** : l'interrupteur est aussi montré dans Réglages › Accueil de l'ordinateur (sans effet sur son écran), et Compte masquée vaut aussi pour l'Accueil de l'ordinateur. **Recommandé : oui** (un seul réglage, rangement identique).
4. **Accueil sans aucune tuile** avec la barre : phrase « Aucune tuile affichée » et bouton « Choisir les tuiles ». **Recommandé : oui** (plutôt qu'interdire de masquer la dernière tuile).
5. **Page Notifications** : flèche vers le premier écran (l'Accueil, ou l'écran choisi), nom lu « Retour à l'Accueil » (ou « … aux listes »…). **Recommandé : oui.**
6. **Formulaires** (mot de passe, double authentification, page d'un compte) : la flèche continue d'annuler et de mener à l'écran d'où on les ouvre (qui est aussi leur parent). **Recommandé : oui**, sans changement visible.

### 9.1 Réponses du propriétaire (3 décembre 2026)

Les six réponses sont « oui » :

1. La tuile « Compte » revient à sa place dans l'ordre quand la barre est désactivée.
2. Parent strict, même quand l'écran a été ouvert d'ailleurs (une carte ouverte depuis l'Agenda revient à son projet).
3. Ordinateur : l'interrupteur y est aussi, et « Compte » masquée vaut aussi pour l'Accueil de l'ordinateur.
4. Barre activée et toutes les tuiles masquées : « Aucune tuile affichée » et le bouton « Choisir les tuiles ».
5. Page Notifications : la flèche mène au premier écran, lue « Retour à l'Accueil » (ou le nom du premier écran quand l'Accueil est désactivé).
6. Formulaires : la flèche continue d'annuler vers l'écran d'où on les ouvre (leur parent), comme décrit en 5.5.

## 10. Ce qui a été construit (3 décembre 2026)

- **Réglage** : `tabbar` dans `users.home_options` (sans migration), règles dans `public/js/home-tiles.js` (`HOME_OPTIONS`, `applyHomeChange`, `homeChangeProblem(change, current)`, `accountLocked`, `tabsOnHome`), vérifiées par `server/home.js` (contrôle de « Compte masquée » sur le résultat, avec le réglage actuel) et appliquées de même par la copie locale (`store.js`, file d'attente hors ligne). Refus : `ops.accueilBarreInvalide` (valeur qui n'est pas un booléen), `ops.accueilCompteToujours` (texte précisé : « … sans la barre de menu sur l'Accueil »).
- **Écrans** : `tabbar.js` (`hasTabs('home')`), `app.js` (l'Accueil est reposé quand le réglage change sur un autre appareil), `screens/home.js` (« Aucune tuile affichée », « Choisir les tuiles »), `screens/home-settings.js` (interrupteur, ligne « Compte »), `scroll-lock.js` (`bottomSlack` : aucune marge tolérée sous la barre), kit 16.62 (16.60 et 16.61 étaient déjà pris).
- **Flèche** : `public/js/parents.js` (`parentOf`, `parentTarget`, `backLabelKey`, `parentStep`), `router.js` (`goParent`, `setParentRule`, `backLabelNow`, `history.state.from` gardé par `navigate`, les fenêtres superposées et `replaceAddress`), règle de la personne dans `app.js` (premier écran, fonctions utilisées, rôle, projet visible). Toutes les flèches « < » des écrans passent par `goParent()` ; restent sur `goBack` : le bouton « Accueil » de la barre de menu, le formulaire de liste (feuille) et la carte en fenêtre sur ordinateur. Noms lus dans `navigation.retour.*` ; les anciens « Retour » seuls ont disparu.
- **Tests** : `test/barre-accueil.test.js`, `test/parents.test.js`, garde-fou du nom dans `test/vocabulary.test.js`.

## Après l'essai (3 décembre 2026)

Accueil → page Notifications → une liste → « < » (Listes remplace la liste) → bouton « Accueil » de la barre de menu : ce bouton faisait un simple retour en arrière et ramenait à la page Notifications. Il passe maintenant par `goBackTo('home')` (`router.js`, la même règle que la flèche : simple retour quand l'écran d'avant est l'Accueil, sinon l'Accueil remplace l'écran quitté). Test : `test/parents.test.js`.
