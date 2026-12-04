# Listo : deux rappels, une seule liste de choix, rappel personnalisé (cadrage)

**Statut : validé le 4 décembre 2026** (réponses du propriétaire en section 10). Document de conception du 4 décembre 2026, à partir des demandes du propriétaire du même jour. Maquettes faites sur l'application réelle (copie de travail hors dépôt, champs posés dans la page) : `design/rappels/planche-clair.png` (avec la capture ordinateur) et `design/rappels/planche-sombre.png`, écrans A à G ; libellés finaux de la feuille D : `design/rappels/avant-echeance.png`. Une seule étape, une seule PR. Une fois construit, chaque point rejoint le cahier des charges (Écrans, Modèle de données, Notifications) et la ligne « Heure et rappel » de `CLAUDE.md`.

## 1. Contexte

- **Un seul rappel** par tâche (`items.remind_before`), par carte (`cards.remind_before`) et par rendez-vous (`appointments.remind_before`), en minutes avant l'heure.
- **Deux listes de choix qui ont divergé** (captures du propriétaire `actuel-tache.png`, `actuel-rdv.png`) :
  - tâches et cartes (`REMINDERS`, `public/js/due-time.js`) : Aucun, À l'heure, 15 min, 30 min, 1 h, 2 h avant, « La veille (24 h avant) » ;
  - rendez-vous (`APPOINTMENT_REMINDERS`, `public/js/appointments.js`) : Aucun, 15 min, 1 h, « La veille » ; « Toute la journée » : la veille seulement, à 18:00 (`ALL_DAY_REMINDERS`, `ALL_DAY_EVE_TIME`).
  - Les textes sont aussi en double (`repetition.rappel.*`, `agenda.rdv.rappel.*`, `projets.rappel.*`), et le MCP a deux vocabulaires (`remind` des listes, `remind_before` en minutes des projets, `reminder` de l'Agenda).
- **Un rappel demande une heure** pour une tâche ou une carte (`ops.rappelSansHeure`, contrainte de `cards.remind_before`).
- **Suivi des envois** : une signature « date heure délai » par tâche (`push_reminders`, une ligne par tâche), par carte et par personne (`card_reminders`), par fois et par personne (`appointment_reminders`) ; changer la signature permet un nouvel envoi, y compris tout de suite si le nouveau moment est passé depuis moins de 30 minutes (`REMIND_LATE_MS`).

## 2. Décisions du propriétaire (4 décembre 2026)

1. **Jusqu'à deux rappels** sur les tâches, les cartes et les rendez-vous (par exemple « la veille et à l'heure », « 1 h avant et à l'heure ») : **oui**.
2. **Une seule liste de choix**, la même partout, lue par les trois, pour qu'elles ne divergent plus jamais.
3. **« Toute la journée »** : « Le jour même à 8:00 » s'ajoute à « La veille à 18:00 », donc deux rappels possibles là aussi : **oui**.
4. **Un choix « Personnalisé… »** : une durée avant l'heure, ou une heure précise.
5. **Maquettes d'abord** : **oui** (ce document et ses planches).

## 3. Écrans (planches A à G)

### 3.1 Le champ « Rappel » (tâche A, B ; rendez-vous E, F ; carte : même champ)

- **Un rappel** (A) : la liste de choix comme aujourd'hui (liste du téléphone posée, invisible, sur le champ, `due-picker`), puis la ligne **« + Deuxième rappel »** (bouton secondaire de 44 px, icône `#i-plus`). Ce bouton porte lui-même la liste du téléphone, posée invisible dessus : le toucher ouvre directement la liste du deuxième rappel, sans programme qui l'ouvre tout seul. Aucun rappel : pas de ligne « + Deuxième rappel ».
- **Deux rappels** (B, E, F) : le libellé devient « Rappels » ; deux champs l'un sous l'autre, **du plus tôt au plus tard**, chacun avec **« Retirer »** à droite (même bouton que « Effacer » de la date et de l'heure, `.time-row`). Retirer le premier fait remonter le second. Pas de troisième ligne.
- Le texte d'aide (à qui part le rappel) reste sous le champ, inchangé.
- **Noms lus** : « Rappel : La veille (24 h avant). Changer », « Deuxième rappel : À l'heure. Changer », « Retirer le rappel La veille (24 h avant) », « Ajouter un deuxième rappel ».
- Sous-page « Échéance » de la fiche d'une tâche (téléphone et ordinateur, capture ordinateur), feuille « Échéance » d'une carte (`screens/project-card.js`), feuille d'un rendez-vous (`screens/appointment.js`) : le même contrôle, un seul module d'écran `public/js/screens/reminders-field.js` (comme `repeat-every.js`). Kit 16.64 (`.reminders`, `.reminders__add`), qui reprend `.time-row`, `.due-picker`, `.btn--sm`.

### 3.2 La liste commune (C, F)

Une seule liste, dans un seul fichier, `public/js/reminders.js`, lue par les tâches, les cartes et les rendez-vous :

| Échéance | Choix, dans l'ordre |
|---|---|
| **Avec une heure** (tâche ou carte avec heure, rendez-vous à heure) | Aucun · À l'heure · 15 min avant · 30 min avant · 1 h avant · 2 h avant · La veille (24 h avant) · ─ · Personnalisé… |
| **Sans heure** (« Toute la journée » ; tâche ou carte avec seulement une date, question 10.2) | Aucun · La veille à 18:00 · Le jour même à 8:00 · ─ · Personnalisé… |

- Les rendez-vous gagnent « À l'heure », « 30 min » et « 2 h » ; leur « La veille » devient « La veille (24 h avant) », comme les tâches (même valeur qu'aujourd'hui).
- **Un rappel personnalisé déjà choisi** s'affiche comme un choix de plus, coché, juste avant « Personnalisé… » (par exemple « 1 h 30 avant ») ; « Personnalisé… » rouvre alors la feuille avec ses valeurs.
- **Deux rappels distincts** : dans la liste de l'un, le choix de l'autre est grisé (option désactivée, nom lu « déjà choisi »).
- Heures écrites par `formatTime` (« 18:00 » en français, « 6:00 PM » en anglais), comme partout dans Listo.
- Sur le téléphone, c'est la liste du système (planche C : dessinée à l'identique avec `.menu`) ; sur l'ordinateur, la liste du navigateur.

### 3.3 La feuille « Rappel personnalisé » (D)

- Tâche : sous-page de la fiche (flèche « < » vers « Échéance ») ; carte et rendez-vous : feuille par-dessus la feuille (comme « Ajouter une sous-tâche »), fenêtre sur ordinateur. Boutons « Annuler » et « OK » ; rien n'est changé avant « OK ».
- En haut, deux choix (`.segmented`, `role="radiogroup"`) : **« Avant l'échéance »** (tâches et cartes) ou **« Avant le début »** (rendez-vous), et **« Heure précise »** (décision 10.7). Pour tenir sur une ligne à 390 px avec la coche, les deux choix ont des marges intérieures réduites (4 px) et ne passent jamais à la ligne (`.reminder-modes`, kit 16.64) ; sur un téléphone plus étroit, le texte se réduit un peu (`font-size` plus petit sous 380 px). Sans heure, seul « Heure précise » existe (pas de choix en haut).
- **Avant l'échéance / Avant le début** : « Combien de temps avant », deux compteurs du kit 16.63 (« − N + ») : **heures** (0 à 168) puis **minutes** (0 à 55, de 5 en 5) ; nombres écrits au clavier après un toucher. Phrase d'aide « De 5 min à 7 jours ; les minutes vont de 5 en 5. »
- **Heure précise** : « Quel jour » (liste : Le jour même, La veille, 2 jours avant … 7 jours avant) et « À quelle heure » (sélecteur d'heure du téléphone, minutes libres).
- **Aperçu** sous les réglages (une ligne avec la cloche) : le moment calculé pour l'échéance ou la fois en cours (« Mercredi 25 novembre à 16:30 », dessous « 1 h 30 avant l'échéance (18:00) » ou « La veille à 9:00 ») ; pour ce qui se répète, la phrase d'aide le dit : « à chaque fois ».
- **Curseur** : aucun ouvert tout seul (ni à l'ouverture, ni en changeant de mode) ; le clavier ne s'ouvre que si la personne touche un nombre.
- Un choix personnalisé égal à un choix de la liste (« 1 h 00 avant », « la veille à 18:00 » sans heure) est enregistré comme ce choix.

### 3.4 Où on lit les rappels (G)

- Résumé de la ligne « Échéance » de la fiche d'une tâche : « mer. 25 nov. · 18:00 · rappels la veille et à l'heure » (libellés courts, en minuscules).
- Fiche d'un rendez-vous : une seule ligne cloche « Rappels 1 h avant et à l'heure », dessous « à 13:30 et à 14:30 » ; « Toute la journée » : « Rappels la veille et le jour même », dessous « la veille à 18:00 et le jour même à 8:00 ».
- Face d'une carte (`.kdue__remind`) : « Rappels la veille et à l'heure » (peut passer à la ligne).
- Libellés courts : « à l'heure », « 15 min avant »…, « la veille » (pour « La veille (24 h avant) »), « la veille à 9:00 », « 3 jours avant à 9:00 », « 1 h 30 avant ». Deux rappels : un texte à deux valeurs (`rappels.deux` : « rappels {first} et {second} »), jamais deux morceaux collés.

## 4. Données (migration 58)

### 4.1 Les règles

Une colonne texte remplace chaque `remind_before` : **`reminders`** (NULL : aucun), une ou deux règles séparées par une virgule, rangées du plus tôt au plus tard, 20 caractères au plus.

| Règle | Sens | Exemples |
|---|---|---|
| `b<minutes>` | minutes **avant l'heure**, 0 à 10 080 (7 jours), multiple de 5 ; demande une heure | `b0` à l'heure, `b90` 1 h 30 avant, `b1440` la veille (24 h avant) |
| `d<jours>@HH:MM` | **jour de l'échéance moins N jours** (0 à 7), à cette heure locale ; avec ou sans heure | `d1@18:00` la veille à 18:00, `d0@08:00` le jour même à 8:00, `d3@09:00` |

- Exemple le plus long : `d7@23:55,d6@23:55` (17 caractères). Contrainte en base : `reminders IS NULL OR (length(reminders) BETWEEN 2 AND 20 AND reminders GLOB '[bd]*')` ; les vraies règles sont dans `public/js/reminders.js` (une seule fonction `cleanReminders(value, { hasTime })`, utilisée par le téléphone, les opérations et le MCP).
- `public/js/reminders.js` porte aussi : `REMINDERS_MAX = 2`, `BEFORE_MAX = 10080`, `BEFORE_STEP = 5`, `DAYS_BEFORE_MAX = 7`, `TIMED_CHOICES = ['b0','b15','b30','b60','b120','b1440']`, `DAY_CHOICES = ['d1@18:00','d0@08:00']`, `reminderMoments(rules, date, time)` (millisecondes, heure locale), `sortReminders`, `reminderLabel(rule, { short })`. Il remplace `REMINDERS`, `isReminder`, `reminderLabel`, `reminderAt` de `due-time.js` et `APPOINTMENT_REMINDERS`, `ALL_DAY_REMINDERS`, `ALL_DAY_EVE_TIME`, `reminderMoment` de `appointments.js` (garde-fou : section 8).
- **`reminders_set_at`** (texte, date ISO), sur `items`, `cards` et `appointments` : posé **par le serveur** quand il applique un changement de date, d'heure, de « Toute la journée », de répétition ou de rappels, et quand une tâche qui se répète passe à sa fois suivante (cochée ou « Passer cette fois »).

### 4.2 Le suivi des envois

Une ligne **par moment** remis (et non plus une signature par tâche) :

- `item_reminders (item_id, moment, sent_at)`, clé `(item_id, moment)`, remplace `push_reminders` ;
- `card_reminders (card_id, user_id, moment, sent_at)`, clé `(card_id, user_id, moment)` ;
- `appointment_reminders (appointment_id, user_id, occurrence, moment, sent_at)`, clé `(appointment_id, user_id, occurrence, moment)`.

`moment` = « AAAA-MM-JJTHH:MM » local. Règle d'envoi, la même pour les trois : un moment part **une seule fois** (ligne notée avant la remise, comme aujourd'hui), s'il est **atteint**, s'il a **moins de 30 minutes de retard** (redémarrage) et s'il n'est **pas antérieur à `reminders_set_at`**. Conséquences :

- deux règles qui tombent au même moment donnent **une** notification (même clé) ;
- une modification ne renvoie jamais un moment déjà remis ;
- une modification ne déclenche jamais d'envoi immédiat pour un moment déjà passé (aujourd'hui, une signature changée peut partir tout de suite) ;
- un nouveau moment futur part normalement (heure déplacée de 10:00 à 10:30 : le rappel « 1 h avant » repart à 9:30).

Les rangées remises depuis plus de 60 jours sont effacées (règle de `purgeDeleted`, étendue aux trois tables). Fenêtre de recherche : de la veille à **J + 8** (aujourd'hui J + 2), pour « 7 jours avant ».

### 4.3 Conversion des valeurs existantes

- `items.remind_before` et `cards.remind_before` : `m` → `b<m>` (`0` → `b0`, `1440` → `b1440`) ; NULL reste NULL.
- `appointments.remind_before` : à heure, `15`, `60`, `1440` → `b15`, `b60`, `b1440` ; « Toute la journée » avec `1440` → `d1@18:00` (ce qu'il voulait dire).
- Les anciennes tables de suivi sont vidées et **`reminders_set_at` = moment de la migration** partout : aucun rappel déjà passé ne repart, aucun rappel futur n'est perdu (seul un rappel tombé pendant un arrêt du serveur, moins de 30 minutes avant la mise à jour, ne part pas).
- Les colonnes `remind_before` sont retirées (`ALTER TABLE … DROP COLUMN`), avec leurs contraintes. La synchronisation envoie `reminders` (liste) à la place de `remindBefore` ; la copie locale du téléphone est remplacée à la synchronisation suivante.
- **File d'attente d'une ancienne version** : une opération qui arrive encore avec `remindBefore` (téléphone resté hors ligne pendant la mise à jour) est acceptée et lue comme une seule règle `b<m>` (ou `d1@18:00` pour « Toute la journée »), pendant une version au moins.

## 5. Règles

1. **Au plus deux rappels**, distincts : même règle deux fois, ou deux règles qui tombent au même moment pour l'échéance actuelle (`b1440` et `d1@18:00` pour une échéance à 18:00) : refus 400 `ops.rappelsIdentiques` ; trois règles ou une règle hors des bornes : `ops.rappelInvalide`.
2. **`b…` demande une heure** (`ops.rappelSansHeure`, inchangé). Effacer l'heure (ou passer en « Toute la journée ») retire les rappels `b…` et garde les `d…` ; ajouter une heure garde les `d…`. Effacer la date efface tout (inchangé).
3. **Tâche ou carte avec une date seulement** : rappels `d…` acceptés (question 10.2). Sinon, la règle d'aujourd'hui reste : pas de champ « Rappel » sans heure.
4. **Ordre** : enregistrés et montrés du plus tôt au plus tard, calculés sur l'échéance (ou la fois) en cours ; pendant la modification, les lignes ne bougent pas sous le doigt : le tri se fait à « Enregistrer » et à la réouverture.
5. **Destinataires, catégorie, sourdines** : inchangés (tâche : la personne attribuée, sinon les membres ; carte : personnes attribuées, sinon membres ; rendez-vous : tous ceux qui le voient ; catégorie « Échéances » ; « Couper les notifications »). Chaque rappel est une notification et une ligne de la page Notifications ; le deuxième remplace le premier sur l'appareil (même `tag`, question 10.9). Les 30 notifications par heure comptent chaque rappel.
6. **Contrôles des fonctions** : chaque chemin repasse par les contrôles d'aujourd'hui (`listsRefusal` et l'option « Échéances » de la liste ; `featuresFor` et `deadlinesOn` des projets ; `agendaRefusal`, case de l'Admin d'un invité comprise) ; une tâche cochée, une carte faite, un projet à l'option « Échéances » désactivée, une liste d'envies ou de courses : aucun rappel.
7. **Confidentialité** : les règles sont des données de la tâche, de la carte ou du rendez-vous, vues de leurs membres comme aujourd'hui ; jamais de titre, de lieu, de note ni de texte de carte dans `inbox` ni dans le journal ; jamais sur le lien public ; rien de nouveau envoyé ailleurs que sur le serveur.
8. **Rendez-vous « Ce rendez-vous seulement »** : les rappels ne se changent pas pour une seule fois (inchangé) ; une fois déplacée garde les règles de la série, calculées sur sa nouvelle date et heure.

## 6. MCP

Un seul vocabulaire, le même pour `add_items` et `update_items` (`server/mcp-tools.js`), `create_cards` et `update_cards` (`due.reminders`, `server/mcp-projects.js`), `create_event` et `update_event` (`server/mcp-agenda.js`) :

```json
"reminders": ["day_before", "at_time"]
"reminders": [{ "minutes_before": 90 }]
"reminders": [{ "days_before": 1, "at": "09:00" }, "at_time"]
"reminders": []
```

- Mots de la liste commune : `at_time`, `15min`, `30min`, `1h`, `2h`, `day_before` (avec une heure : 24 h avant ; sans heure : la veille à 18:00, comme l'Agenda aujourd'hui), `same_day` (sans heure : le jour même à 8:00). Personnalisés : `{ "minutes_before": 5…10080 }` (multiple de 5 ; demande une heure), `{ "days_before": 0…7, "at": "HH:MM" }`.
- `[]` ou `null` : aucun rappel ; champ absent : inchangé. Zéro, un ou deux éléments ; plus, ou deux qui tombent au même moment : **refus de tout l'appel, rien d'écrit** (mêmes textes que l'application, `ops.rappelsIdentiques`…).
- Anciens champs gardés en écriture, pour un seul rappel : `remind` (listes), `remind_before` (projets), `reminder` (Agenda) ; donnés avec `reminders` dans le même élément : refus.
- Lecture (`read_list`, `read_project`, `read_card`, `list_events`, `read_event`) : `reminders` toujours sous la forme ci-dessus (mot quand c'est un choix de la liste, objet sinon), et `next_reminder` (date et heure du prochain rappel), jamais de numéro ni d'identifiant de compte.
- `update_event` avec `scope: "this"` : `reminders` refusé (inchangé). Descriptions des outils mises à jour (deux rappels au plus, mots, objets, exemple « la veille et à l'heure ») ; aucune nouvelle limite de débit.

## 7. Cas particuliers

- **Sans heure** : seulement des règles `d…` (liste « sans heure ») ; « 7 jours avant à 9:00 » au plus.
- **Toute la journée** : `d1@18:00`, `d0@08:00`, ou personnalisé `d…` ; les deux de la planche F ensemble.
- **Répétition** : les règles sont relatives à chaque fois (« la veille à 9:00 » vaut pour chaque fois, question 10.1). Rendez-vous : chaque fois a ses moments, suivis par fois et par personne. Tâche : seule l'échéance en cours a des rappels ; un rappel qui tomberait avant que la fois devienne l'échéance en cours (tâche quotidienne, « 2 jours avant ») ne part jamais : l'aperçu de la feuille personnalisée le dit (« Cette tâche revient avant : ce rappel ne partira pas »).
- **« Passer cette fois »** et tâche cochée qui revient : l'échéance passe à la fois suivante, `reminders_set_at` est reposé : les moments déjà passés de la nouvelle fois ne partent pas, les suivants partent normalement ; ceux de la fois passée qui n'étaient pas encore partis ne partent plus.
- **Heure changée après un envoi** : le moment déjà remis ne repart pas ; le nouveau moment part s'il est encore à venir, jamais s'il est déjà passé au moment de la modification.
- **Deux rappels au même moment** : refusé à l'enregistrement ; si une modification de l'heure les fait tomber ensemble plus tard (`b120` et `d0@16:00` quand l'heure passe à 18:00), une seule notification (même clé) ; la fiche les montre toujours tous les deux.
- **Hors ligne** : les rappels se règlent hors ligne (file d'attente, règles vérifiées sur le téléphone par `cleanReminders`) ; l'envoi ne dépend que du serveur ; une modification qui arrive en retard est datée par le serveur (`reminders_set_at`), donc aucune rafale de rappels déjà passés à la reconnexion.
- **Changement d'heure (heure d'été)** : `b…` compte des minutes réelles (« La veille (24 h avant) » d'une échéance à 18:00 après le changement tombe à 17:00 ou 19:00, comme aujourd'hui) ; `d…` vise l'heure de l'horloge (« la veille à 18:00 » reste à 18:00).
- **Serveur arrêté** : un moment passé depuis moins de 30 minutes part au redémarrage (inchangé), une fois.

## 8. Tests

- `test/reminders.test.js` (nouveau) : formes valides et refusées (`b5`, `b7`, `b10085`, `d8@09:00`, `d1@24:00`, trois règles, doublons, chaîne trop longue), tri, moments (fin de mois, 29 février, changement d'heure, sans heure, « Toute la journée »), libellés longs et courts en français et en anglais (pluriels par `Intl.PluralRules`), égalité de moment ; **garde-fou** : `due-time.js`, `appointments.js`, `projects.js` et les trois écrans n'ont plus de liste de rappels à eux (recherche de `REMINDERS`, `APPOINTMENT_REMINDERS`, `1440` dans ces fichiers), et les trois outils MCP lisent les mots de `reminders.js`.
- Migration 58 : conversion de chaque valeur (dont « Toute la journée » `1440` → `d1@18:00`), tables de suivi vides, `reminders_set_at` posé, rien d'envoyé juste après la migration pour un moment passé.
- Envoi (`test/notify*.test.js`, `test/appointments*.test.js`, projets) : deux rappels partent chacun une fois ; même moment = une notification ; modification après envoi = rien de renvoyé ; heure déplacée = le nouveau moment part une fois ; moment déjà passé à la modification = rien ; redémarrage dans les 30 minutes ; « Passer cette fois » ; tâche quotidienne avec « 2 jours avant » ; rendez-vous qui se répète (chaque fois, chaque personne, fois déplacée) ; carte faite, option « Échéances » désactivée, Listes, Projets ou Agenda non utilisés, sourdines : rien.
- Opérations : refus 400 (`ops.rappelInvalide`, `ops.rappelsIdentiques`, `ops.rappelSansHeure`), ancien champ `remindBefore` d'une file d'attente accepté.
- MCP : les trois outils (mots, objets, `[]`, anciens champs, refus de tout l'appel sans rien écrire, lecture).
- Restent verts : « identique avec ou sans réservation », « annuaire identique avec ou sans invités », routes des listes des invités, `test/focus.test.js` (feuille personnalisée sans curseur), `test/vocabulary.test.js`, `test/help-en.test.js`, `compose-params`.
- Captures avant/après : écrans sans rappel identiques au pixel près ; les écrans avec un rappel ne changent que par la ligne « + Deuxième rappel » et la liste des rendez-vous (chaque différence expliquée). Notifications sur un vrai téléphone : à vérifier par le propriétaire (non vérifiable ici).

## 9. Documentation à mettre à jour

Aide en français et en anglais (`public/js/help-content.js`, `public/js/help-en/` : chapitres des tâches, des projets, de l'Agenda, des notifications), puis `node scripts/guide.js` et `node scripts/doc-links.js` (guide et site) ; `README.md` et `README.fr.md` (liste des fonctions) ; `docs/cahier-des-charges.md` (Écrans, Modèle de données, Notifications, MCP) ; `docs/exploitation.md` (migration 58) ; `design/listo.css` et `design/components.html` (kit 16.64) ; maquettes dans `design/rappels/` ; ligne « Heure et rappel » et parties Agenda, Projets et MCP de `CLAUDE.md` ; textes `public/js/i18n/fr/` et `en/` (un seul jeu `rappels.*`, les anciens `repetition.rappel.*`, `agenda.rdv.rappel.*`, `projets.rappel.*` retirés) ; consignes du serveur MCP (`instructions`) ; `public/sw.js` (version, nouveaux fichiers `reminders.js` et `screens/reminders-field.js` dans `APP_FILES`).

## 10. Décisions (questions ouvertes, réponses du propriétaire du 4 décembre 2026)

1. **Sens de « heure précise »** : relatif à l'échéance ou à la fois (« le jour même / la veille / N jours avant, à HH:MM ») ; il suit une échéance déplacée et chaque fois d'une répétition.
2. **Rappel sans heure pour une tâche ou une carte** : **oui**, avec la liste « sans heure » (La veille à 18:00, Le jour même à 8:00, Personnalisé…), comme « Toute la journée ».
3. **Bornes de « Avant l'échéance »** : **de 5 min à 7 jours**, minutes de 5 en 5.
4. **Jours de « Heure précise »** : **0 à 7 jours avant**.
5. **Heures de « Toute la journée »** : **fixes**, 18:00 la veille et 8:00 le jour même ; une autre heure passe par « Personnalisé… ».
6. **Ordre et distinction** : du plus tôt au plus tard, trié à l'enregistrement ; le choix de l'autre rappel grisé dans la liste ; même moment refusé à l'enregistrement, fusionné à l'envoi.
7. **Retirer un rappel** : **« Retirer »** sur chaque ligne quand il y en a deux ; avec un seul, choisir « Aucun ».
8. **Libellé « La veille (24 h avant) »** : le même partout, rendez-vous à heure compris.
9. **Deux notifications sur l'appareil** : **le deuxième rappel remplace le premier** (même `tag`) ; la page Notifications garde les deux lignes.
10. **Noms des deux modes** : **« Avant l'échéance »** (tâches et cartes), **« Avant le début »** (rendez-vous) et **« Heure précise »** (choix du propriétaire ; une ligne à 390 px avec des marges réduites, voir 3.3).
11. **Écriture des heures** : « 18:00 », « 8:00 » (`formatTime`).
12. **Rappels propres à chacun** : hors de cette demande.

Dans tout le document, « avant l'heure » (règle `b…`) désigne ce mode.

## 11. Construit le 4 décembre 2026

Construit tel que décrit ci-dessus (migration 58, `public/js/reminders.js`, `public/js/screens/reminders-field.js`, kit 16.64), avec ces écarts, chacun choisi comme l'option la plus simple et la plus sûre :

1. **Copie locale rechargée** : la forme des rappels change dans la synchronisation (`reminders`, une liste), donc `SNAPSHOT_VERSION` passe à 6 ; chaque téléphone recharge une fois toute sa copie locale.
2. **Opérations** : `reminders` doit être une liste (ou `null`) ; une chaîne est refusée (400 `ops.rappelInvalide`). L'ancien champ `remindBefore` d'une file d'attente hors ligne reste accepté (minutes → `b…`, ancien `1440` « Toute la journée » → `d1@18:00`).
3. **Anciens champs des assistants IA acceptés** : `remind` (listes), `remind_before` (projets), `reminder` (agenda), traduits dans les nouvelles règles ; envoyer l'ancien et le nouveau champ ensemble est refusé. `day_before` sans heure (tâche, carte ou rendez-vous « Toute la journée ») devient « La veille à 18:00 » (`d1@18:00`).
4. **Réponses des assistants IA** : erreur de forme (mot inconnu, objet mal formé) = erreur de paramètres (-32602) ; erreur de sens (rappel « avant l'échéance » sans heure, deux rappels identiques, plus de deux) = refus de l'outil, rien d'écrit. `next_reminder` est donné à l'heure locale du serveur ; `read_list` donne `reminders` (même vide) dès qu'il y a une échéance ; les entrées de `list_events` donnent aussi `reminders`. `update_cards` avec une échéance et sans `reminders` garde les rappels existants (ceux « avant l'échéance » sont retirés si l'heure disparaît).
5. **Règles gardées telles quelles** : un rappel personnalisé « La veille à 18:00 » n'est jamais converti en « 24 h avant », même quand l'échéance est à 18:00 ; deux règles différentes qui tombent au même moment ne donnent qu'une notification (fusion à l'envoi).
6. **Rendez-vous qui se répète** : `reminders_set_at` est porté par la série ; modifier les rappels redate toute la série. Cas limite accepté : un rappel d'une autre fois, en retard de moins de 30 minutes et pas encore envoyé au moment de la modification, peut ne pas partir.
7. **Avertissement « revient »** (rappel personnalisé plus tôt que la fois précédente d'une répétition) : comparé au minuit local de (échéance − écart entre deux fois), l'écart venant de `occurrenceAfter`.
8. **Place du panneau « Rappel personnalisé »** : pour une tâche, un panneau dans la sous-page Échéance (titre qui reçoit le focus, `tabindex="-1"`, sans clavier ni curseur ; exception justifiée ajoutée à `test/focus.test.js`, et une flèche de plus à `ALLOWED_ARROWS` dans `test/parents.test.js`) ; pour une carte et un rendez-vous, une feuille superposée avec la croix de fermeture.
9. **Séparateurs** : la liste des choix utilise `<hr>` dans le `<select>` pour séparer « Personnalisé… ».
10. **Textes** : les résumés à deux rappels utilisent `rappels.resume.plusieurs` avec `{labels}` assemblé par `formatList` (`Intl.ListFormat`) au lieu de `{first} et {second}` : le garde-fou `i18n-grammaire` refuse les énumérations assemblées à la main. Les noms des textes sont tous écrits en entier dans le code (garde-fou `i18n-textes`). « 2 h » est un pluriel en français comme en anglais.
11. **Vue en lecture seule d'une tâche** : montre aussi les rappels (libellés longs puis courts).
12. **Base** : la contrainte CHECK de la colonne `reminders` vérifie la forme et la longueur ; « pas de rappel sans échéance » et « pas de rappel avant l'heure sans heure » sont vérifiés par le serveur (opérations, MCP), pas par la base.
