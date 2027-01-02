# Listo: the guide

<!-- Fichier fabriqué par scripts/guide.js à partir de public/js/help-content-en.js : ne pas le modifier à la main. -->

The complete Listo manual, the same as the app's “Help” page (Settings › “Help”) and the online page [https://magicgg91.github.io/listo/](https://magicgg91.github.io/listo/). Parts marked “For the person who runs the server” only concern installing the server; its upkeep (restoring, updates, logs) is described in the operations guide, [docs/exploitation.md](exploitation.md) (in French). French version: [docs/guide.md](guide.md). The first names, lists, notes and projects in the examples and screenshots are made up.

## Contents

<details>
<summary>1. Introduction</summary>

- [Go to chapter](#presentation)
- [1.1 What Listo is](#listo)
- [1.2 What Listo doesn't do](#limites)
- [1.3 Three types of list](#types)
- [1.4 Vocabulary](#vocabulaire)

</details>

<details>
<summary>2. What you can do</summary>

- [Go to chapter](#possibilites)
- [2.1 Lists shared live](#p-partage)
- [2.2 Shopping: aisles and stores](#p-courses)
- [2.3 Tasks: priority, due date, time, reminders, repeat, assignment](#p-taches)
- [2.4 Wishes: reserving and chipping in](#p-envies)
- [2.5 Quick entry](#p-saisie)
- [2.6 Notes](#p-notes)
- [2.7 Projects](#p-projets)
- [2.8 Agenda](#p-agenda)
- [2.9 Offline, trash, public link](#p-securite)
- [2.10 Security and convenience](#p-confort)

</details>

<details>
<summary>3. Installation</summary>

- [Go to chapter](#installation)
- [3.1 What you need](#prerequis)
- [3.2 The folder and docker-compose.yml](#dossier)
- [3.3 Settings (variables)](#variables)
- [3.4 What the proxy must do](#proxy)
- [3.5 Example with Nginx Proxy Manager](#npm)
- [3.6 First start](#demarrage)
- [3.7 Keep the secret key safe](#cle)
- [3.8 Backups](#sauvegardes)
- [3.9 Checks once in production](#verifications)
- [3.10 Sign-in with an identity provider (optional)](#sso-serveur)

</details>

<details>
<summary>4. Accounts</summary>

- [Go to chapter](#comptes)
- [4.1 The first Admin](#premier-admin)
- [4.2 Creating the other accounts](#creer-comptes)
- [4.3 Account roles: Admin, User, Guest](#roles-comptes)
- [4.4 Signing in for the first time](#premiere-connexion)
- [4.5 Installing Listo on your phone](#telephone)
- [4.6 Changing your password](#mot-de-passe)
- [4.7 Two-factor authentication and recovery codes](#double-auth)
- [4.8 Forgotten password, lost phone](#oubli)
- [4.9 Lost Admin account](#secours)
- [4.10 Signing in with an identity provider](#sso)

</details>

<details>
<summary>5. Everyday use</summary>

- [Go to chapter](#quotidien)
- [5.1 Add, edit, check, delete](#ajouter)
- [5.2 Time and reminders](#heure)
- [5.3 My reminders, just for me](#rappels-perso)
- [5.4 Repeating tasks](#repeter)
- [5.5 Assign a task](#attribuer)
- [5.6 Type the quantity with the name](#quantite)
- [5.7 Add several items at once](#plusieurs)
- [5.8 Dictate instead of typing](#dictee)
- [5.9 Scan a barcode](#scan)
- [5.10 Add a photo](#photo)
- [5.11 Keeping the screen on](#mise-en-veille)
- [5.12 Groups, sorting and counter](#tri)
- [5.13 Sort by aisle number](#allees)
- [5.14 Search](#recherche)
- [5.15 Getting around: Home, Agenda](#echeances)
- [5.16 Appointments](#rendez-vous)
- [5.17 Notes](#notes)
- [5.18 Sharing a note](#notes-partage)
- [5.19 Reserve a wish, chip in](#reserver)
- [5.20 To give: your gifts](#a-offrir)
- [5.21 What's new](#nouveautes)
- [5.22 Offline and sync](#hors-ligne)
- [5.23 Light or dark theme](#theme)
- [5.24 Language: French or English](#langue)
- [5.25 Export my data](#exporter)
- [5.26 Import my data](#importer-donnees)
- [5.27 On a computer](#ordinateur)
- [5.28 Subtasks](#sous-taches)

</details>

<details>
<summary>6. Notifications</summary>

- [Go to chapter](#notifications)
- [6.1 The Notifications page](#notif-page)
- [6.2 Turning them on for a device](#notif-activer)
- [6.3 What you get, and when](#notif-recevoir)
- [6.4 Details in the notification](#notif-detail)
- [6.5 Turning off notifications for a list](#notif-silencer)
- [6.6 Limits and wish lists](#notif-limites)
- [6.7 What Apple, Google, Mozilla and Microsoft see](#notif-confidentialite)
- [6.8 Turning the feature on on the server](#notif-serveur)
- [6.9 Nothing shows up](#notif-depannage)

</details>

<details>
<summary>7. Projects</summary>

- [Go to chapter](#projets)
- [7.1 Enabling projects](#projets-activer)
- [7.2 Create, duplicate, delete a project](#projets-creer)
- [7.3 Cards](#projets-cartes)
- [7.4 An open card](#projets-carte)
- [7.5 Relating cards](#projets-relations)
- [7.6 Comments, history, following a card](#projets-commentaires)
- [7.7 Projects' new activity and notifications](#projets-notifications)
- [7.8 A project's cards in the “Agenda”](#projets-echeances)
- [7.9 The project's columns and labels](#projets-colonnes)
- [7.10 Sharing a project, the four roles](#projets-roles)
- [7.11 Project trash](#projets-corbeilles)
- [7.12 On a computer](#projets-ordinateur)

</details>

<details>
<summary>8. Shared expenses</summary>

- [Go to chapter](#depenses)
- [8.1 Enabling expenses](#depenses-activer)
- [8.2 Creating a group, adding people](#depenses-groupes)
- [8.3 Adding an expense](#depenses-ajouter)
- [8.4 Balances and repayments](#depenses-soldes)
- [8.5 Share a group](#depenses-partager)
- [8.6 Expense activity and notifications](#depenses-notifications)
- [8.7 A group's public link](#depenses-lien)

</details>

<details>
<summary>9. Role by role</summary>

- [Go to chapter](#roles)
- [9.1 Admin](#role-admin)
- [9.2 Owner: creating a list](#creer)
- [9.3 Owner: editing the list](#modifier)
- [9.4 Owner: sharing and choosing permissions](#partager)
- [9.5 Owner: wish list](#envies)
- [9.6 Owner: track prices](#suivi-prix)
- [9.7 Owner: the public link](#lien-public)
- [9.8 Owner: duplicating, deleting, restoring](#corbeille)
- [9.9 Owner: archiving a list](#archives)
- [9.10 Contributor (“Can edit”)](#role-contributeur)
- [9.11 Read only](#role-lecture)
- [9.12 Public link visitor](#role-visiteur)
- [9.13 Recipient of a wish list](#role-beneficiaire)

</details>

<details>
<summary>10. AI assistants (MCP)</summary>

- [Go to chapter](#claude)
- [10.1 What it's for](#claude-quoi)
- [10.2 Example sentences](#claude-phrases)
- [10.3 Two levels of access](#claude-niveaux)
- [10.4 What an assistant can never do](#claude-jamais)
- [10.5 Creating and setting up lists](#claude-listes)
- [10.6 Wish lists and reservations](#claude-envies)
- [10.7 Notes](#claude-notes)
- [10.8 Projects](#claude-projets)
- [10.9 The Agenda](#claude-agenda)
- [10.10 Shared expenses](#claude-depenses)
- [10.11 Trash, shares, settings and notifications](#claude-commun)
- [10.12 Limits](#claude-limites)
- [10.13 Connect an AI assistant](#claude-connecter)
- [10.14 See, edit and disconnect an AI assistant](#claude-connexions)
- [10.15 Be careful: check the website](#assistant-site)
- [10.16 Be careful: booby-trapped texts](#claude-prudence)
- [10.17 Troubleshooting](#faq-claude)
- [10.18 Access turned off at first](#claude-activation)
- [10.19 Turn on access on the server](#mcp-serveur)
- [10.20 Rules and log](#mcp-regles)
- [10.21 First try](#mcp-essai)

</details>

<details>
<summary>11. API and API keys</summary>

- [Go to chapter](#api)
- [11.1 What it's for](#api-quoi)
- [11.2 Create and revoke a key](#api-cles)
- [11.3 Call the API](#api-appeler)
- [11.4 Statistics](#api-stats)
- [11.5 Answers and errors](#api-erreurs)
- [11.6 Turn on the API](#api-admin)

</details>

<details>
<summary>12. FAQ and troubleshooting</summary>

- [Go to chapter](#faq)
- [12.1 I have no network](#faq-hors-ligne)
- [12.2 A photo won't upload](#faq-photo)
- [12.3 A public link doesn't work anymore](#faq-lien)
- [12.4 Changes arrive a minute late](#faq-retard)
- [12.5 Blank screen or frozen app](#faq-blanc)
- [12.6 I can't sign in](#faq-connexion)
- [12.7 Two-factor authentication: locked out](#faq-double-auth)
- [12.8 The secret key was lost](#cle-perdue)
- [12.9 The changelog: what has changed in Listo](#quoi-de-neuf)
- [12.10 Knowing a new version exists](#version)
- [12.11 A typo keeps coming back in the suggestions](#faq-suggestion)
- [12.12 Wish list: a participant has left](#faq-orphelin)

</details>


<a id="presentation"></a>

## 1. Introduction

<a id="listo"></a>

### 1.1 What Listo is

Listo is an app for shared lists: shopping, tasks and gift ideas. It's designed for a family or a small group of people close to each other, and it's mostly used on a phone.

When someone checks an item, the others see it checked within a few seconds. Listo is free, with no ads and no tracking.

Listo also keeps notes ([5.17 Notes](#notes)) and, for those who enable them, projects: boards of cards sorted into columns ([7. Projects](#projets)).

Accounts are created by the Admin, the person who manages Listo: there's no public sign-up.

<a id="limites"></a>

### 1.2 What Listo doesn't do

- No online version: you install Listo on your own server (a computer that's always on, at home for example). See [3. Installation](#installation).
- In French or English, as each person chooses in “My account” ([5.24 Language: French or English](#langue)); this help is available in both languages too.
- The Notifications page (the bell on Home) keeps what Listo tells you about. Notifications on your phone or computer are optional: disabled by default on the server, then enabled by each person on their own devices ([6. Notifications](#notifications)).
- No payments: for a group gift, Listo shows who's chipping in, never how much.
- No data is sent anywhere other than your server, with five exceptions you can disable: checking for a new version (GitHub, [12.10 Knowing a new version exists](#version)), the name of a scanned product (Open Food Facts, [operations guide in the repository, in French](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#scan-serveur)), notifications, turned off by default (the device's notification service sees the time, the size and the device, never the text: [6.7 What Apple, Google, Mozilla and Microsoft see](#notif-confidentialite)), voice dictation, disabled at first (your voice goes to Apple's, Google's or Microsoft's recognition service, never to Listo: [5.8 Dictate instead of typing](#dictee)), and price tracking in a wish list, disabled at first (the server opens a wish's link page; the site sees the server's address, never anything about your lists: [9.6 Owner: track prices](#suivi-prix)). If you connect an AI assistant (Claude, for example), the content of the lists and notes you allow is sent to it when you ask it something ([10. AI assistants (MCP)](#claude)).

<a id="types"></a>

### 1.3 Three types of list

- “Shopping”: items are sorted by aisle (‘Produce’, ‘Dairy’…), or by store for a trip to several shops (“Multi” store). Listo remembers the usual aisle of each item.
- “Tasks”: things to do, with a priority and a due date if needed.
- “Wishes”: gift ideas for one person. The people close to them reserve a wish so the same thing isn't given twice, without that person knowing.

You choose the type when you create the list. A shopping list can become a task list, and the other way around, without losing anything. Becoming a wish list is permanent.

<a id="vocabulaire"></a>

### 1.4 Vocabulary

- Item: a line in a shopping list or a task list. Wish: a line in a wish list. They all work the same way.
- Owner: the person who created the list.
- Contributor: a person who has the “Can edit” permission on the list.
- Read only: a person who can only read the list.
- Visitor: a person without an account who opens a list's public link.
- Recipient: the person a wish list is for.
- Note: free text, separate from the lists, yours alone at first; it can be shared like a list ([5.17 Notes](#notes)).
- Project: a board of cards sorted into columns, shared with people on Listo; in a project, “Contributor” is a role of its own ([7.10 Sharing a project, the four roles](#projets-roles)).
- Admin: the account that manages accounts, stores and aisles.
- User: a family account, for using Listo normally. Guest: a discreet account, for someone who helps you (on a project, for example); only the Admin sees it ([4.3 Account roles: Admin, User, Guest](#roles-comptes)).

<a id="possibilites"></a>

## 2. What you can do

What Listo offers today, by topic. Each point links to the section that explains it.

<a id="p-partage"></a>

### 2.1 Lists shared live

- A list can be shared with other accounts, each with their own permission: “Can edit” or “Read only” ([9.4 Owner: sharing and choosing permissions](#partager)).
- Changes reach the other phones within a few seconds. Checked items move to the bottom, crossed out.
- What's new: Listo shows what the others have added or changed since your last visit ([5.21 What's new](#nouveautes)).
- Notifications: changes (by others), reservations, sharing, the due-date summary and reminders, on the Notifications page (the bell on Home) and, if you want, on your phone or your computer ([6. Notifications](#notifications)).
- An icon of your choice for each list, and a count of what's left on each card, each group and at the top of each list ([5.12 Groups, sorting and counter](#tri)).
- Three account roles: Admin, User and Guest. A guest is discreet (only the Admin sees them); the Admin chooses, account by account, which features each person may use ([4.3 Account roles: Admin, User, Guest](#roles-comptes)).

<a id="p-courses"></a>

### 2.2 Shopping: aisles and stores

- Items sorted by aisle; Listo remembers the usual aisle of each item, suggests names you've already typed and “Often added” items ([5.1 Add, edit, check, delete](#ajouter)).
- At the store, the screen can stay on ([5.11 Keeping the screen on](#mise-en-veille)).
- “Multi” store: a trip to several shops, where each item has its store instead of an aisle ([9.2 Owner: creating a list](#creer)).
- An aisle is used in every store (“All stores”), or in a single one: each list offers the aisles of its store and those of all stores.
- Anyone can create a missing store or aisle; the Admin manages them ([9.1 Admin](#role-admin)).

<a id="p-taches"></a>

### 2.3 Tasks: priority, due date, time, reminders, repeat, assignment

- Priority (low, normal, high) and due date, enabled list by list ([9.3 Owner: editing the list](#modifier)).
- A time, and up to two reminders chosen task by task, from a single list of choices or “Custom…” ([5.2 Time and reminders](#heure)).
- Tasks that repeat: every N days, weeks (on certain days of the week), months or years ([5.4 Repeating tasks](#repeter)).
- Assign a task to a person on the list, and see “Mine” ([5.5 Assign a task](#attribuer)).
- Put subtasks under a main task ([5.28 Subtasks](#sous-taches)).
- Sort by priority or by due date ([5.12 Groups, sorting and counter](#tri)).

<a id="p-envies"></a>

### 2.4 Wishes: reserving and chipping in

- For yourself, for another account or for someone without an account; link, approximate price, priority and photo ([9.5 Owner: wish list](#envies)).
- The people close to the recipient reserve a wish, possibly several of them together (chipping in) ([5.19 Reserve a wish, chip in](#reserver)).
- The person the list is for never sees the reservations ([9.13 Recipient of a wish list](#role-beneficiaire)).
- Through the public link, a visitor without an account can also reserve or chip in ([9.12 Public link visitor](#role-visiteur)).

<a id="p-saisie"></a>

### 2.5 Quick entry

- Several items at once, separated by commas, semicolons or line breaks ([5.7 Add several items at once](#plusieurs)).
- Quantity read from the name: ‘6 eggs’ or ‘eggs x6’ ([5.6 Type the quantity with the name](#quantite)).
- Scan mode: a product's barcode, read by the camera, gives its name ([5.9 Scan a barcode](#scan)).
- A photo of an item ([5.10 Add a photo](#photo)).
- Voice dictation, if you enable it: dictate in a list's add bar, or a quick note ([5.8 Dictate instead of typing](#dictee)).

<a id="p-notes"></a>

### 2.6 Notes

- Notes in free text, that save themselves, with clickable links, a pin and their own trash ([5.17 Notes](#notes)).
- Simple formatting in notes: headings, bold, italic, underline, highlight, code, lists, checkboxes and links, with a bar of buttons above the keyboard ([5.17 Notes](#notes)).
- A note is shared like a list (“Can edit” or “Read only”), or through a read-only public link ([5.18 Sharing a note](#notes-partage)).
- A quick note from Home, even offline ([5.17 Notes](#notes)).
- An AI assistant can read your notes and, if you allow it, create notes or add to them ([10.7 Notes](#claude-notes)).

<a id="p-projets"></a>

### 2.7 Projects

- Boards of cards sorted into colored columns (ideas, in progress, done…), disabled at first: each person enables them for themselves in Settings, “Features” ([7.1 Enabling projects](#projets-activer)).
- Each card has its people, its labels, a due date with a “Done” box (a card can repeat), a priority, a formatted description, photos, links, comments and a history ([7.4 An open card](#projets-carte), [7.6 Comments, history, following a card](#projets-commentaires)).
- A project is shared with people on Listo, with four roles: owner, “Can edit”, “Contributor” and “Read only” ([7.10 Sharing a project, the four roles](#projets-roles)).
- Two options per project, “Priority” and “Due dates”, enabled or disabled without deleting anything; each person can show a project's dated cards in the “Agenda” ([7.9 The project's columns and labels](#projets-colonnes), [7.8 A project's cards in the “Agenda”](#projets-echeances)).
- What's new and notifications: new cards, assignments, comments, reminders; “Follow” a card ([7.7 Projects' new activity and notifications](#projets-notifications)).
- Duplicate a project, its trash and each project's “Deleted cards”, 30 days ([7.2 Create, duplicate, delete a project](#projets-creer), [7.11 Project trash](#projets-corbeilles)).
- One column at a time on the phone; the whole board on a computer, with drag and drop and the keyboard ([7.12 On a computer](#projets-ordinateur)).
- An AI assistant can read your projects and, if you allow it, create, move and comment cards in them, or bring over a board from another tool ([10.8 Projects](#claude-projets)).

<a id="p-agenda"></a>

### 2.8 Agenda

- A single screen for everything that has a date: your appointments, tasks with a due date and, if you choose, a project's dated cards; in the “List” view or as a month “Calendar” ([5.15 Getting around: Home, Agenda](#echeances)).
- Appointments tied to no list: times or all day, place, note, repeat (every N days, weeks, months or years), two reminders at most ([5.16 Appointments](#rendez-vous)).
- An appointment is shared with people on Listo (“Edit” or “Read”); what's new, notifications and a 30-day trash, like lists ([5.16 Appointments](#rendez-vous)).
- An “Agenda” tile at the top of Home, with today's appointments; the “Agenda” can be disabled for you alone, without deleting anything ([5.15 Getting around: Home, Agenda](#echeances)).
- An AI assistant can read your appointments and, if you allow it, create, edit or delete them ([10.9 The Agenda](#claude-agenda)).

<a id="p-securite"></a>

### 2.9 Offline, trash, public link

- Offline: Listo opens and works without a network; changes are sent when the network comes back ([5.22 Offline and sync](#hors-ligne)).
- Archives: a list you no longer need can be put away, read-only, without deleting it, and unarchived at any time ([9.9 Owner: archiving a list](#archives)).
- Trash: a deleted list can be restored for 30 days ([9.8 Owner: duplicating, deleting, restoring](#corbeille)); so can a note ([5.17 Notes](#notes)). A single “Trash”, in Settings, with two tabs: “Lists” and “Notes” (and “Projects” when you use them: [7.11 Project trash](#projets-corbeilles); “Appointments” for those of the Agenda: [5.16 Appointments](#rendez-vous)).
- Public link: show a list to someone without an account, for a length of time you choose, with a password if needed ([9.7 Owner: the public link](#lien-public)); a note too ([5.18 Sharing a note](#notes-partage)).

<a id="p-confort"></a>

### 2.10 Security and convenience

- Two-factor authentication, with recovery codes ([4.7 Two-factor authentication and recovery codes](#double-auth)).
- Automatic backup every night ([3.8 Backups](#sauvegardes)).
- Light, dark or automatic theme ([5.23 Light or dark theme](#theme)).
- A Home screen your way: tiles hidden, in another order, half or full width, showing what you want (your next appointments, chosen lists…), or no Home screen at all ([5.15 Getting around: Home, Agenda](#echeances)).
- One Home for the phone and another for the computer, with nothing in common; “A list” tiles, to tick from Home, and “A note” tiles; on a computer, a preview where you drag the tiles, from 1 to 3 columns, with empty spaces ([5.15 Getting around: Home, Agenda](#echeances)).
- A “+” at the end of the title of the Home tiles to add an appointment, a list, a note or a card right away ([5.15 Getting around: Home, Agenda](#echeances)).
- Only the features you use: the “Agenda”, notes and projects are enabled or disabled for you alone, without deleting anything ([5.15 Getting around: Home, Agenda](#echeances)).
- Install it on your phone's home screen, like an app ([4.5 Installing Listo on your phone](#telephone)).
- An AI assistant, for example Claude, can read your lists, notes, projects and agenda and, if you allow it, write to them ([10. AI assistants (MCP)](#claude)).

<a id="installation"></a>

## 3. Installation

*For the person who runs the server.*

<a id="prerequis"></a>

### 3.1 What you need

- A server: a computer that is always on, running Linux, with Docker and Docker Compose, on an Intel or AMD (64-bit) or 64-bit ARM processor (Raspberry Pi 4 or 5 with a 64-bit system, ARM server): the published image exists for both. Note its address on the local network (for example `192.168.1.20`): this is the `IP_LOCALE` used below.
- An HTTPS reverse proxy, on this server or on another machine: Nginx Proxy Manager, Caddy, Traefik, nginx, Apache or another one, it doesn't matter which. It needs a subdomain that points to it (for example `listo.exemple.fr`) and a valid HTTPS certificate for that name (Let's Encrypt, for example). What it must do: [3.4 What the proxy must do](#proxy).
- A password manager, to keep Listo's key in ([3.7 Keep the secret key safe](#cle)).

Listo is used over HTTPS: without HTTPS, it refuses to start in production, because signing in, offline mode and installing on the phone all need it.

<a id="dossier"></a>

### 3.2 The folder and docker-compose.yml

A single file is enough, no source code:

```sh
mkdir -p /opt/listo && cd /opt/listo
# copy the repository's docker-compose.yml file here, then open it to edit it
```

In `docker-compose.yml`, replace two values:

1. `LISTO_PUBLIC_URL=https://listo.exemple.fr`: the exact address you will type in the browser, without a `/` at the end. A different address makes every connection get refused (“unknown origin”).
2. `IP_LOCALE`: the server's address on the local network (`192.168.1.20:13300:3000`). Never `0.0.0.0`: the port must only be open on the local network, and only the proxy should use it.

The `data/` folder (database, backups, photos, log) and the `secrets/` folder (encryption key) are created automatically on first start, next to the file. They must never be copied anywhere except into your backups.

Optional: to cap the container logs (`docker logs listo`) at 3 files of 10 MB, the oldest deleted, add this block to the service, at the same level as `volumes:`:

```sh
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
```

The health check is built into the image itself: every 30 seconds, Docker asks Listo whether it answers (`/healthz`: the server and the database, without any data). `docker ps` then shows `(healthy)`, or `(unhealthy)` after three failures in a row; the first 15 seconds of start-up do not count. Nothing to write in `docker-compose.yml`: it works even if the file does not mention it. To change a timing (`interval`, `timeout`, `start_period`, `retries`), add a `healthcheck:` block to the service; to turn the check off, write `healthcheck: { disable: true }`. Docker alone does not restart an `(unhealthy)` container: `restart: unless-stopped` only acts if it stops; a monitoring tool (Uptime Kuma, for example) can read this state or `/healthz`.

<a id="variables"></a>

### 3.3 Settings (variables)

The file only holds the essentials; the other settings have a default value. None of them contains a password or a key.

To change a setting, add a `- NAME=value` line under `environment:`, then `docker compose up -d`. For example, with push notifications enabled:

```sh
    environment:
      - TZ=Europe/Paris
      - LISTO_PUBLIC_URL=https://listo.exemple.fr
      - LISTO_PUSH=on
```

| Variable | Production value | What it does |
| --- | --- | --- |
| `NODE_ENV` | `production` | Production mode: secure cookies, HTTPS required. |
| `PORT` | `3000` | Port Listo listens on inside the container (the second number in `ports:`). |
| `TZ` | `Europe/Paris` | Time zone: time of the nightly backup (3 AM), of the due-date summary (8 AM), and dates in the log. Set it: without it, the server counts in universal time (one or two hours earlier than in Paris). |
| `LISTO_PUBLIC_URL` | `https://listo.exemple.fr` | Exact public address, which must start with `https://` in production (otherwise Listo refuses to start and explains why in `docker logs listo`). |
| `LISTO_DB_PATH` | `/data/listo.db` | Database (`data/` folder). |
| `LISTO_KEY_PATH` | `/secrets/secret.key` | Encryption key, created on first start (`secrets/` folder). |
| `LISTO_SESSION_DAYS` | `30` | How long a session lasts without signing in again, in days. A session never lasts more than 90 days, even if used every day. |
| `LISTO_LANG` | not set: `fr` | Default language, `fr` or `en`: the one used by an account set to “Automatic” when the browser doesn't give a known language, and for that account's notifications. Any other value: Listo doesn't start and explains why in `docker logs`. |
| `LISTO_CURRENCY` | not set: `EUR` | Currency for wish prices, as a three-letter code (`EUR`, `USD`, `CHF`, `GBP`…), with two decimals. Only the display changes: prices already entered are not converted. Any other value: Listo doesn't start and explains why in `docker logs`. |
| `LISTO_COMMIT` | set by the image | Installed version, shown in Settings › “About”. Don't fill it in. |
| `LISTO_UPDATE_CHECK` | not set: on | `off` disables the update check on GitHub ([12.10 Knowing a new version exists](#version)). |
| `LISTO_PRODUCT_LOOKUP` | not set: on | `off` disables scan mode: button hidden, no more requests to Open Food Facts ([operations guide (in French), in the repository](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#scan-serveur)). |
| `LISTO_PRODUCT_CONTACT` | not set | Optional: contact email address or web address sent to Open Food Facts ([operations guide (in French), in the repository](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#scan-serveur)). |
| `LISTO_MCP` | not set: off | `on` turns on access for AI assistants, for example Claude ([10.19 Turn on access on the server](#mcp-serveur)). Any other value: off. |
| `LISTO_MCP_SITES` | not set: all AI assistants | Optional: websites of the AI assistants that are accepted, separated by commas (for example `claude.ai,claude.com`), on top of apps on the computer (`localhost`). Not set: any AI assistant that follows the standard can ask for access, always after your approval ([10.19 Turn on access on the server](#mcp-serveur)). A badly written value (`https://`, path, port, IP address, `*`): Listo doesn't start and explains why in `docker logs`. |
| `LISTO_PUSH` | not set: off | `on` turns on notifications ([6.8 Turning the feature on on the server](#notif-serveur)); keys created in `secrets/vapid.json`. Any other value: off. |
| `LISTO_OIDC` | not set: off | `on` turns on sign-in with an OpenID Connect identity provider ([3.10 Sign-in with an identity provider (optional)](#sso-serveur)); also requires `LISTO_OIDC_ISSUER` and the `secrets/oidc-client-secret` file. Any other value: off. When it's not set, the Admin can set it in Settings › Administration › “Sign-in with an identity provider”; when it's written here, it's locked there, like the next three. |
| `LISTO_OIDC_ISSUER` | not set | Address of the identity provider (its ‘issuer’), starting with `https://` (for example `https://auth.exemple.fr`). |
| `LISTO_OIDC_CLIENT_ID` | not set: `listo` | Listo's ID at the identity provider (`client_id`). |
| `LISTO_OIDC_NAME` | not set: `SSO` | Provider name shown on screen, for example `Authelia`: the “Sign in with …” button, “My account”, Administration (30 characters at most). |
| `LISTO_LOCAL_LOGIN` | not set: on | `off` disables sign-in with username and password: you can only get in through the identity provider (requires `LISTO_OIDC=on`), and sessions opened with a password are closed ([3.10 Sign-in with an identity provider (optional)](#sso-serveur)). |

<a id="proxy"></a>

### 3.4 What the proxy must do

Any reverse proxy will do, as long as it does the following. These requirements come from Listo's code; how to set them depends on the product (see its documentation, or the Nginx Proxy Manager example: [3.5 Example with Nginx Proxy Manager](#npm)).

1. Terminate HTTPS with a valid certificate for the subdomain, and redirect `http://` to `https://`. HTTPS is required: in production, Listo refuses to start if `LISTO_PUBLIC_URL` doesn't start with `https://`, its sign-in cookies are ‘Secure’ (the browser only sends them over HTTPS), and installing on the Home Screen as well as offline mode need HTTPS.
2. Forward the whole subdomain, at its root and without changing paths, to `http://IP_LOCALE:13300` (plain HTTP on the local network). Listo can't be installed in a subfolder of another site (an address ending in `…/listo` doesn't work). The address typed in the browser must be exactly `LISTO_PUBLIC_URL`: every change is refused (“unknown origin”) if the `Origin` header sent by the browser doesn't match it, so the proxy must not rewrite this header.
3. Let real-time updates through: `/api/events` is an HTTP connection that stays open (Server-Sent Events, type `text/event-stream`), not a WebSocket. The proxy must neither hold back nor cache its responses (Listo sends the `X-Accel-Buffering: no` header, which nginx understands), and its read timeout must be longer than 25 seconds: Listo sends a signal every 25 seconds on this connection. Otherwise, changes arrive late or the connection keeps getting cut.
4. Accept uploads of at least 8 MB: an item photo is 2 MB at most (Listo refuses anything bigger), and a photo an AI assistant adds to a project card up to 5 MB (about 7 MB once encoded, [10.8 Projects](#claude-projets)). Many proxies accept less by default (nginx: 1 MB).
5. Pass on the visitors' real IP address: Listo trusts a single proxy and reads the last address in the `X-Forwarded-For` header, which the proxy must fill in with the person's address. It's used to block repeated password attempts. With two proxies one behind the other (an online service in front of your proxy, for example), Listo would see the address of the first one, and a block would hit everyone.
6. Pass on the other request headers unchanged: cookies, `Authorization` (access for AI assistants, [10.19 Turn on access on the server](#mcp-serveur)) and `Sec-Fetch-Site`.
7. Add the `Strict-Transport-Security` (HSTS) header, if the proxy allows it: Listo doesn't send it itself.

**Restrict access to Listo's port**

Listo believes the IP address the proxy passes on: someone who reached port 13300 directly could make one up and get around the blocking of password attempts. So this port must only be reachable from the proxy's machine, with a firewall rule on the server or on the network (internet box, router).

- Example with ufw, if the proxy is at `192.168.1.10`: `sudo ufw allow from 192.168.1.10 to any port 13300 proto tcp`. Careful: Docker opens the ports it publishes by going around ufw; you need a Docker-specific setting (the `DOCKER-USER` chain) or a firewall upstream.
- Check: from another computer on the network, `curl http://IP_LOCALE:13300/healthz` must fail; from the proxy's machine, it must answer `{"status":"ok"}`.
- The proxy's access log records the addresses of public links that were opened (`/p/…`). To cut off a link that may have been passed around, stop it from Listo.

<a id="npm"></a>

### 3.5 Example with Nginx Proxy Manager

A step-by-step example, with Nginx Proxy Manager (it can be on another machine). In Nginx Proxy Manager, ‘Hosts’, ‘Proxy Hosts’, ‘Add Proxy Host’:

- Details: ‘Domain Names’ = your subdomain; ‘Scheme’ = `http`; ‘Forward Hostname / IP’ = `IP_LOCALE`; ‘Forward Port’ = `13300`. ‘Websockets Support’: not needed, leave it unchecked (real-time updates go through an ordinary HTTP connection).
- SSL: request a Let's Encrypt certificate, check ‘Force SSL’, ‘HTTP/2 Support’ and ‘HSTS Enabled’ (this is what adds the HSTS header).
- Advanced (‘Custom Nginx Configuration’): paste the four lines below. These are nginx directives: with plain nginx, they go in the `location` block that forwards to Listo.

```sh
client_max_body_size 8m;
proxy_buffering off;
proxy_cache off;
proxy_read_timeout 3600s;
```

- `client_max_body_size 8m;`: without it, photo uploads are refused (nginx accepts 1 MB by default; a photo sent by the phone is 2 MB at most, a photo added by an AI assistant up to about 7 MB once encoded, [10.8 Projects](#claude-projets)).
- The other three are for real-time updates: without them, changes only reach the other phone after about a minute.
- Nginx Proxy Manager already fills in the `X-Forwarded-For` header with the phones' real IP address: nothing to set.
- Access for AI assistants: its addresses go through the same host, with no extra setting. They must stay reachable from the Internet ([10.19 Turn on access on the server](#mcp-serveur)).
- Firewall: only allow Nginx Proxy Manager's address to reach port 13300 ([3.4 What the proxy must do](#proxy)).

**Optional: compress files**

By default, Nginx Proxy Manager only compresses HTML pages. To make Listo open faster on phones (about half as much data to download, and the barcode reader of scan mode goes from 950 to 410 KB), add this line to the four above. Only one `gzip_types` line: nginx rejects the configuration if it is written twice, and `text/html` does not belong in it (it is already compressed).

```sh
gzip_types text/css text/javascript application/javascript application/json application/manifest+json image/svg+xml application/wasm;
```

<a id="demarrage"></a>

### 3.6 First start

On the server, in `/opt/listo`:

```sh
# downloads the image and starts Listo
docker compose up -d
```

1. Open `https://listo.exemple.fr` right away: the “Welcome to Listo” screen offers to create the Admin account ([4.1 The first Admin](#premier-admin)). No code is asked for.
2. Create it without waiting: as long as no account exists, the first person who opens the address can create it. As soon as an account exists, the screen is gone for good.
3. Meanwhile, `docker logs listo` reminds you with one line that gives the address to open.

<a id="cle"></a>

### 3.7 Keep the secret key safe

Right after the first start, display the key and copy it into your password manager (one line of text):

```sh
cat /opt/listo/secrets/secret.key
```

Without it, after a server failure or a restore on another machine, two-factor authentication can no longer be read: everyone has to set it up again ([12.8 The secret key was lost](#cle-perdue)). Lists, photos and passwords don't depend on it. It is never copied into the nightly backups, on purpose: keep it separately, once and for all.

With notifications turned on (`LISTO_PUSH=on`), keep `secrets/vapid.json` (notification keys) the same way: without it, every device has to subscribe again ([6.8 Turning the feature on on the server](#notif-serveur)).

<a id="sauvegardes"></a>

### 3.8 Backups

- Every night around 3 AM (`TZ` time), Listo copies its database into `data/backups/` (`listo-YYYY-MM-DD-HHMM.db`), checks that the copy is intact, and keeps the last 14. Each copy, successful or failed, is recorded in the log (`backup_success` or `backup_failure`; the log is always in English). A failed copy doesn't stop Listo.
- On-demand backup, before an update for example (`-u node` matters: the copy must belong to Listo, like the nightly ones):

```sh
docker exec -u node listo node server/backup-now.js
```

The nightly copy contains neither the photos (`data/photos/` for items, `data/card-photos/` for project cards), nor the log (`data/journal.log`), nor the `secrets/` folder: the `secrets/secret.key` key (on purpose: a copy of the database alone doesn't let anyone read the two-factor authentication secrets) and, depending on your settings, `secrets/vapid.json` (notifications) and `secrets/oidc-client-secret` (sign-in with an identity provider). So back up the whole `/opt/listo/data` folder with the server's usual backup, and keep the whole `secrets/` folder separately ([3.7 Keep the secret key safe](#cle)). The nightly copies are on the same disk as the database: a disk failure takes them too; regularly keep a copy off this machine (another disk, another computer, online storage). Restoring a backup: [operations guide (in French), in the repository](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#restauration).

<a id="verifications"></a>

### 3.9 Checks once in production

1. HTTPS: `https://listo.exemple.fr` opens with the padlock; `http://listo.exemple.fr` redirects to `https://`.
2. Health: `https://listo.exemple.fr/healthz` answers `{"status":"ok"}`.
3. Security headers: run the address through a tool like [securityheaders.com](https://securityheaders.com). You should see `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Robots-Tag` (sent by Listo) and `Strict-Transport-Security` (added by the proxy, see [3.4 What the proxy must do](#proxy)), and no `X-Powered-By`.
4. A backup: the next morning, `ls -l /opt/listo/data/backups` shows a copy from the night, and `docker logs listo | grep backup` shows the `backup_success` line.
5. A test restore, once, with the nightly copy: [operations guide (in French), in the repository](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#restauration).
6. The port is closed: see [3.4 What the proxy must do](#proxy).
7. The phone: installing on the Home Screen ([4.5 Installing Listo on your phone](#telephone)), then the ‘Vérifier sur les téléphones’ checklist (in French) in [docs/developpement.md](https://github.com/magicgg91/listo/blob/main/docs/developpement.md#vérifier-sur-les-téléphones).

<a id="sso-serveur"></a>

### 3.10 Sign-in with an identity provider (optional)

With an identity provider at home (Authelia, Authentik or Pocket ID, for example: any provider that follows the OpenID Connect standard), everyone can sign in to Listo with their account at that provider (the “Sign in with …” button), in addition to the Listo username and password, which still work. Off by default; without it, there's no button and the `/oidc/…` addresses answer 404.

1. At the provider, create a client (sometimes called an ‘application’) for Listo: confidential (with a client secret), redirect address `https://listo.exemple.fr/oidc/retour` (Listo's address followed by `/oidc/retour`), scopes `openid` and `profile`, PKCE with `S256`, client secret sent in the header (`client_secret_basic`). Write down its ID (`client_id`) and its plain-text client secret.
2. In Listo, with an Admin account: Settings › Administration, “Server” group: expand “Sign-in with an identity provider”, tap the “Enable” switch, then fill in the provider's address (its ‘issuer’, with `https://`), the client ID (`listo` to start with), the client secret and the button name (“SSO” to start with, 30 characters at most). The redirect address to give the provider is shown, with “Copy”. “Test” checks that Listo reaches the provider and reads its keys. “Save” asks for your Listo password (and your two-factor code if you turned it on), or for a new confirmation at the provider if you signed in through it. The setting applies right away, without a restart.

The client secret typed in the screen is kept in `secrets/oidc-client-secret` on the server, never in the database or on the device, and is never shown again: “Replace” puts in another one. Keep a copy of it with the secret key ([3.7 Keep the secret key safe](#cle)).

Changing the provider's address unlinks every account (each one is linked again at its next sign-in, by its username) and deletes pending account requests: that way another provider inherits no link.

Another way, through the compose (takes priority): put the plain-text secret, alone on one line, in `secrets/oidc-client-secret` (next to `secret.key`), then run `chmod 600 secrets/oidc-client-secret` (never in `docker-compose.yml` or in a variable). Under `environment:` in `docker-compose.yml`, add `LISTO_OIDC=on`, `LISTO_OIDC_ISSUER` with the provider's address, `LISTO_OIDC_CLIENT_ID` if the ID isn't `listo`, and `LISTO_OIDC_NAME` with the name to display ([3.3 Settings (variables)](#variables)), then run `docker compose up -d`. `docker logs listo` should show the line ‘Sign-in with … enabled’ (startup messages follow `LISTO_LANG`: with `fr`, ‘Connexion avec … activée’). If not, the message says what's missing. A setting written in the compose is locked in the “Sign-in” screen (“Set in the compose”); with `LISTO_OIDC` in the compose, the client secret can only be changed in the file.

What Listo expects from the provider (the standard):

- its description at the issuer's address followed by `/.well-known/openid-configuration`, with its addresses on the same site as the issuer;
- an ID token signed with RS256, PS256 or ES256 (an unsigned token or one signed with HS256 is refused);
- the person's username in `preferred_username` and their name in `name` (`profile` scope);
- to authorize an AI assistant ([10.13 Connect an AI assistant](#claude-connecter)) from a session opened through the provider: require its two-factor authentication for Listo and say so in the token (`amr` contains `mfa`). Otherwise the confirmation doesn't go through: in that case, sign in with your Listo password to authorize the assistant.

Two-factor authentication: if the token says it was done at the provider (`amr` contains `mfa`), Listo doesn't ask for its own code again. Otherwise, a Listo account that turned on Listo's two-factor authentication is asked for it again.

Example with Authelia: the client secret is created with `docker run --rm authelia/authelia:latest authelia crypto hash generate pbkdf2 --variant sha512 --random --random.length 72 --random.charset rfc3986` (‘Random Password’: the plain-text secret, for `secrets/oidc-client-secret`; ‘Digest’: its hash, for Authelia). The client is declared in `identity_providers.oidc.clients`, then you restart Authelia. With `authorization_policy: 'two_factor'`, Authelia handles two-factor authentication. With Authentik, Pocket ID or another provider: the same settings, in its interface.

```sh
identity_providers:
  oidc:
    clients:
      - client_id: 'listo'
        client_name: 'Listo'
        client_secret: '$pbkdf2-sha512$…'   # the hash (Digest)
        public: false
        authorization_policy: 'two_factor'
        require_pkce: true
        pkce_challenge_method: 'S256'
        redirect_uris:
          - 'https://listo.exemple.fr/oidc/retour'
        scopes: ['openid', 'profile']
        response_types: ['code']
        grant_types: ['authorization_code']
        token_endpoint_auth_method: 'client_secret_basic'
```

The Listo server must reach the provider at its public address (`LISTO_OIDC_ISSUER`), over HTTPS. The `/oidc/connexion` and `/oidc/retour` addresses go through the same host as Listo: nothing to set in the proxy.

To get in ONLY through the provider, add `LISTO_LOCAL_LOGIN=off` ([3.3 Settings (variables)](#variables)), only in the compose and with `LISTO_OIDC=on` in the compose: the sign-in screen only shows “Sign in with …”, password sign-in is refused and sessions opened with a password are closed; in Administration, “Add account” no longer asks for a password (the person gets in through the provider, with the same username). If the provider is down, nobody can get in: remove the line (or set it to `on`), then run `docker compose up -d`, to get password sign-in back.

To require the provider for some accounts only, without `LISTO_LOCAL_LOGIN=off`: the Admin chooses “… only” in the “Sign-in” section of their page ([9.1 Admin](#role-admin)); the others keep “Password or …”. An “… only” account can no longer sign in with its Listo password, its sessions opened with a password are closed right away, and neither the person nor the Admin can change or reset its password any more. An account created from an account request gets it automatically. Listo always keeps at least one active Admin who signs in with a password: they can still get in if the provider is down, switch the accounts concerned back to “Password or …” and give them a temporary password (“Reset password”). As a last resort, the rescue command ([4.9 Lost Admin account](#secours)) also switches the account back to “Password or …”.

> **Warning**: The account at the provider opens the Listo account that has the same username (case doesn't matter): create the accounts there with the Listo usernames. On first sign-in, Listo remembers that account: a different account with the same name, later on, is refused (the Admin can use “Unlink … account”, in Administration › Accounts). One exception, for security: an Admin account that signs in with its password is only linked after that Listo password has been typed once (“Link your account” screen); so an account with the same name created at the provider by someone else doesn't get in.

<a id="comptes"></a>

## 4. Accounts

<a id="premier-admin"></a>

### 4.1 The first Admin

The very first time Listo is opened, the “Welcome to Listo” screen asks for:

- “Username”: 2 to 50 characters (letters with no accents, numbers, . \_ -);
- “Password”: at least 10 characters, then “Confirm password”.

Then “Create Admin account”. This account then creates all the others. A new installation has no stores or aisles: the Admin creates them in “Administration”, “Stores” and “Aisles” ([9.1 Admin](#role-admin)), or everyone creates them as they go, with “New store…” and “New aisle…”.

<a id="creer-comptes"></a>

### 4.2 Creating the other accounts

The Admin goes to Settings, “Administration”, “Accounts”, “Add account”.

- “Role”: “User”, “Guest” or “Admin” ([4.3 Account roles: Admin, User, Guest](#roles-comptes));
- “Allowed features”: what the account can use, ticked according to the role (everything for a user, nothing for a guest) ([4.3 Account roles: Admin, User, Guest](#roles-comptes));
- “Username”: what the person will type to sign in;
- “Display name (optional)”: the first name shown to the others (‘Added by Marie’);
- “Sign-in” (only with an identity provider, [3.10 Sign-in with an identity provider (optional)](#sso-serveur)): “Password or …” (the default, guests included) or “… only”: the person will get in through the provider, with the same username, without a Listo password;
- “Temporary password”: to give to the person; they'll replace it the first time they sign in. Not asked for an “… only” account.

<a id="roles-comptes"></a>

### 4.3 Account roles: Admin, User, Guest

Each account has a role, chosen by the Admin:

- “Admin”: everything, Administration included ([9.1 Admin](#role-admin));
- “User”: the family, who use Listo normally;
- “Guest”: someone who helps you (on a project, for example). A guest is always discreet: only the Admin sees them in the list of people (“Share”, “For whom?”), with “Guest · discreet” under their name; the family doesn't see them, and they see nobody in that list.

In a list, a note or a project shared with a guest, the members see each other, as for everyone (people, assigned tasks and cards, comments, history). A family member who shares a project with a guest therefore sees them in that project, and only there.

A guest never shares what they own: no people, no public link; they see “People” instead of “Share”. The Admin shares with them. They're never the person a wish list is meant for either.

On their account, a guest sees the “Guest” badge (Settings, “My account”) and the “Guest account” box.

**What a guest sees**

- Only the features the Admin allowed them. A guest who only has projects has a menu bar with three buttons, “Home”, “Projects” and “Settings”, and four with “Agenda” when a project they see has the “Due dates” option enabled; on a computer, a menu on the left reduced the same way.
- As long as none of their features is enabled, Home greets them with a “Welcome” card: it names the feature to enable (for example ‘Enable projects in Settings › Features to see the ones shared with you’) and leads to Settings, “Features”; with no feature allowed at all, it says the Admin hasn't opened any for them yet.
- In “Share” and “For whom?”, they see nobody; they only see the members of what's shared with them.
- AI assistants only if the Admin allowed them ([10.13 Connect an AI assistant](#claude-connecter)).

**Allowed features**

On an account's page (Administration › Accounts, ⋮ button), under “Role”, the Admin ticks what the person can use. The tick allows; the person then enables the feature in Settings, “Features” ([5.15 Getting around: Home, Agenda](#echeances)). Unticked, the feature disappears from their screens and Listo refuses it; nothing is erased, everything comes back if you tick it again.

- “Lists”: for a guest only, first (a user and an Admin always have lists, without a tick). Without it, the guest sees nothing of lists: no “Lists”, no “To give”, none of the lists shared with them (they stay for the other members), and the “Agenda” only if a project they see has the “Due dates” option on ([7.8 A project's cards in the “Agenda”](#projets-echeances)). No list can be shared with them: “Doesn't use lists” under their name.
- “Notes” and “Projects”: for a user, ticked at first; they enable them themselves. For a guest, nothing is ticked at first; a ticked feature (“Lists”, “Notes” or “Projects”) is enabled for them right away, and they can disable it later.
- Unticking “Notes” also stops the public links of their notes, and unticking “Lists” those of their lists; the confirmation says so.
- “Can create their own projects” (under “Projects”): without it, neither “New project” nor “Duplicate project”; projects shared with them stay usable.
- “Expenses”: ticked at first for a user, who then enables the feature themselves (it is disabled at first); for a guest, nothing is ticked, and the feature is enabled right away when you tick it.
- “AI assistants”: without it, the person can't connect an AI assistant ([10.13 Connect an AI assistant](#claude-connecter)), and their connections are disconnected right away.
- “API keys”: checked at first for a user, not for a guest. Without it, the person can't create a key ([11.2 Create and revoke a key](#api-cles)), and their keys stop working right away (they work again if you check it again).
- Note labels are shared by the household: a guest who has notes sees them.
- An Admin has access to everything: their page has no ticks.
- The “Agenda” switch (called “Due” until December 1, 2026) is everyone's own choice, in Settings, “Features” (enabled at first, for a guest too; offered as soon as they have lists, projects or their own appointments); the Admin doesn't see this choice. For a guest only, the “Agenda” tick opens their own appointments ([5.16 Appointments](#rendez-vous)): ticked, the “Agenda” is enabled for them at once; nobody shares appointments with them (“Only sees their own appointments” under their name, for the Admin). A user always has theirs.

**Changing an account's role**

- Administration › Accounts, the account's ⋮ button: its page opens (on a computer, to the right of the list). Tap “User”, “Guest” or “Admin”.
- From “User” to “Guest”: a confirmation says what changes, and what they keep (their allowed and enabled features don't change, lists included: untick what's needed afterwards). What's already shared with the person stays shared, except appointments: their appointments are then seen by them only, even those they had shared (nothing is erased: back as a user, their shares come back); their public links are stopped. Not possible while a wish list is meant for them.
- From “Guest” to “User”: a confirmation says they'll be visible to the whole family again, and will see all the accounts.
- A guest doesn't become an Admin directly, nor an Admin a guest: go through “User” first. Nobody changes their own role, and there's always at least one active Admin.

<a id="premiere-connexion"></a>

### 4.4 Signing in for the first time

1. Open Listo's address (for example `https://listo.exemple.fr`).
2. Enter your “Username” and your “Password”, then “Sign in”.
3. With a temporary password, the “New password” screen asks you to choose a new one (at least 10 characters), then “Save”.
4. Admin account: the “Enable two-factor authentication” screen comes next, before anything else ([4.7 Two-factor authentication and recovery codes](#double-auth)).
5. You stay signed in for 30 days on this phone (the person who runs the server can change this), and never more than 90 days without typing your password again, even if you use Listo every day.

<a id="telephone"></a>

### 4.5 Installing Listo on your phone

Open Listo's address and sign in, then:

- iPhone (Safari): ‘Share’ button (square with an arrow), ‘Add to Home Screen’, then ‘Add’.
- Android (Chrome): ⋮ menu, ‘Install app’ (or ‘Add to Home screen’).

The Listo icon appears. When you open it from the home screen, Listo shows full screen and also works without a network. On iPhone, the installed app has its own sign-in, separate from Safari: you need to sign in to it once.

<a id="mot-de-passe"></a>

### 4.6 Changing your password

Settings, “My account”, “Password”: “Current password”, “New password” (at least 10 characters), “Confirm password”, then “Save”. Listo refuses a password that is too common (for example ‘qwertyuiop’ or ‘password123’) or that repeats your username: a short sentence is safer and easier to remember. Your other devices are then signed out, and so are your AI assistant connections ([10.14 See, edit and disconnect an AI assistant](#claude-connexions)). When you're signed in through an identity provider, or with an “… only” account, “My account” has neither “Password” nor “Two-factor authentication”: they're managed at the provider ([4.10 Signing in with an identity provider](#sso)).

<a id="double-auth"></a>

### 4.7 Two-factor authentication and recovery codes

Recommended for everyone, required for an Admin account that signs in with its password: right after signing in, the “Enable two-factor authentication” screen comes before anything else (only “Sign out” is still possible), and it can't be disabled while the account is an Admin. Not for a session opened with an identity provider, which does its own two-factor authentication ([4.10 Signing in with an identity provider](#sso)). You need an authenticator app on your phone (Aegis, Google Authenticator, Microsoft Authenticator…).

1. Settings, “My account”, “Two-factor authentication”.
2. “Step 1 of 2”: scan the QR code with the app (or copy the key shown under “Or enter this key”), enter the “6-digit code” it shows and your “Current password”, then “Verify and enable”.
3. “Step 2 of 2”: Listo shows 10 “Recovery codes”, only once. “Copy codes”, keep them in a password manager, then “I've saved my codes”.

After that, each sign-in asks for your password, then the code (“Two-factor authentication”). Without your phone, “Use a recovery code”: each code works only once.

Turning it on or off signs out your other devices: they'll have to sign in again.

To turn it off (not for an Admin): same screen, “Password” and “Code” (from the app, or a recovery code), then “Disable two-factor authentication”. An Admin who changes phones asks another Admin to reset it on their account; with no other Admin, the rescue command ([4.9 Lost Admin account](#secours)).

<a id="oubli"></a>

### 4.8 Forgotten password, lost phone

- Forgotten password: ask the Admin. In “Administration”, “Accounts”, the ⋮ button of your account, “Reset password”: they give you a temporary password, to change the next time you sign in. Nothing is sent by email.
- Lost the phone you use for two-factor authentication, and no recovery codes left: the Admin chooses “Disable two-factor authentication” on your account; you can turn it on again afterwards.
- Too many attempts: 5 wrong passwords from the same place block signing in for 15 minutes (the account itself is only blocked after 50 failures coming from several places); 5 wrong two-factor codes block the account's codes for 15 minutes.
- The Admin has lost their own password: see [4.9 Lost Admin account](#secours).

<a id="secours"></a>

### 4.9 Lost Admin account

*For the person who runs the server.*

If there's another Admin, they use “Reset password” ([9.1 Admin](#role-admin)). Otherwise, on the server (replace `identifiant` with the account's username):

```sh
docker exec -u node listo node server/admin-secours.js identifiant
```

A temporary password is shown once: sign in with it, then choose a new one. If two-factor authentication can't be used either, add `--remove-2fa` at the end of the command. The account's AI assistant connections are cut off ([10.14 See, edit and disconnect an AI assistant](#claude-connexions)). What the Admin can and can't do: [9.1 Admin](#role-admin).

<a id="sso"></a>

### 4.10 Signing in with an identity provider

If the server offers it, the sign-in screen also shows “Sign in with …”, followed by the name chosen by the Admin (Authelia, Authentik, Pocket ID…; “SSO” if they didn't choose one). Tap it and sign in with that provider: you come back to Listo, signed in. Your account with the provider opens the Listo account that has the same username. If your account has a Listo password, the very first time, Listo also asks for it (“Link your account” screen): it proves that this account is really yours; after that, never again. An “… only” account (see below) is linked directly. Your Listo username and password still work. If the Admin had given you a temporary password, it's erased the first time you sign in through the provider.

When you're signed in through the provider, “My account” says so (“Signed in with …”): your password and two-factor authentication are changed with the provider, not in Listo. Authorizing an AI assistant is then also confirmed with the provider ([10.13 Connect an AI assistant](#claude-connecter)).

The Admin can reserve your account for the provider: “… only”. You then get in only with “Sign in with …”; with your Listo password, even the right one, the screen answers “This account signs in with” followed by the provider's name, and doesn't sign you in. “My account” has neither “Password” nor “Two-factor authentication”. If the provider is down, ask the Admin ([3.10 Sign-in with an identity provider (optional)](#sso-serveur)).

No Listo account yet: “Your account request has been sent to the Admin”. The Admin sees it in Settings, “Administration” (badge), “Accounts”, “Account request” section: “Accept”, or “Decline”. When accepting, they choose “New account” (they can correct the username and name, and choose the role) or “Existing account”: if you already have a Listo account under a different username than at the provider, they link the request to that account instead of creating a second one; the account keeps its role, its password and everything in it. For their own Admin account, the Admin types their Listo password; for another Admin's account, the link waits and that Admin confirms it with their Listo password the next time they sign in through the provider (“Link your account” screen); until then nothing is opened, and the Admin can cancel it. Once the request is accepted, sign in again through the provider. A declined request can't be made again for 30 days.

<a id="quotidien"></a>

## 5. Everyday use

The everyday actions, for anyone who can edit the list (the owner or “Can edit”). With “Read only”, you can read, sort and search.

<a id="ajouter"></a>

### 5.1 Add, edit, check, delete

- Add: type the name in the field at the bottom of the list, then tap “+”. Suggestions appear while you type. In a shopping list, for a new item, Listo asks for its aisle, then remembers it. With “Voice dictation”, a mic at the end of the field writes what you say ([5.8 Dictate instead of typing](#dictee)).
- “Often added” (shopping lists): tap the field without typing anything, or tap “+” right away (without the keyboard), to see the items added most often at this store over the last two months, except those already on the list to buy. One tap adds the item (if it is in “In the cart”, it comes back to the list); the panel stays open so you can add more. The “Close” cross, or a tap on the list, closes it; as soon as you type, the usual suggestions come back. An item you no longer buy: swipe its row to the left, then “Remove” (on a computer, the crossed-out eye at the end of the row). It is no longer suggested at this store, for the whole family, until someone adds it again.
- After adding, the keyboard closes. If the list is set to “Open item details”, the details of what you just added open (without the keyboard): set the quantity, note, priority or due date, then tap the floppy disk; the cross closes them without changing anything, and the row stays added.
- Edit: tap the row. The item details open; the floppy disk saves. In the list, a row's note stops after two lines (“…”); the details show all of it.
- In a task list, the details keep the name, the note and the priority, then three rows that sum up “Due date” (date, time, reminders), “Repeats” and “For”. Tap a row to open its page inside the details; the “Back to details” arrow, the phone's Back gesture or a tap outside the details take you back. Nothing is saved when you go back: once you are back on the details, the floppy disk saves everything; the cross discards everything. A task has no quantity.
- On a computer, the window of a task shows everything, with no page and no second window. On the left: the name, the note, the photo, the priority, “For” and “Subtask of”. On the right: “Due date”, then, as soon as the task has a date, the time, “Reminder for everyone”, “Repeats” and “My reminders”. “Save” saves everything; “Cancel” changes nothing.
- Check: tap the box. A checked item is crossed out and moves to “In the cart” (“Done” in a task list), at the bottom of the list.
- Delete: swipe the row to the left, then tap “Delete”. “Undo” brings the row back for a few seconds.
- All at once, at the bottom of the list, after you confirm: “Put all back on the list” unchecks the items in the cart, “Clear the cart” deletes them for everyone. In a task list: “Reopen all” and “Remove done items”; in a wish list: “Reopen all” and “Remove received”.
- Hide done items (task lists): the list's ⋮ menu, “Hide done items”. The “Done” area and the checked subtasks disappear; the numbers (such as 5/8 on a main task, and the one at the top of the list) don't change. The “Done items hidden” banner reminds you: “Show” (or “Show done items” in the ⋮ menu) brings everything back. The choice is kept for this list, on this device.

<a id="heure"></a>

### 5.2 Time and reminders

In a task list where the due date is turned on ([9.3 Owner: editing the list](#modifier)), a task that has a date can also have a time: “Time (optional)”, in its details. “Clear” removes the time; clearing the date removes the time too.

- On the row, the badge shows the date and the time: “Today · 6:30 PM”, “Tomorrow · 9:00 AM”.
- A task with a time becomes “Overdue” as soon as the time has passed, without waiting for the next day. Without a time, nothing changes: it becomes overdue the next day.
- On the same date, tasks with a time come before the others, in order of time (“By due date” sorting and the “Agenda” screen).
- A repeating task keeps its time every time ([5.4 Repeating tasks](#repeter)).
- The public link shows the time, never the reminders.
- In the add bar, write the date at the end of the name (‘Call the plumber tomorrow 6pm’): a “Due: …” chip says what is understood, and the task is added with this due date, without these words. The cross next to the chip keeps the text as it is. Words understood: today, tomorrow, monday… sunday, mon… sun (‘next monday’: the following week), in 3 days, in 2 weeks, Dec 24, 12/24, the 24th, then the time: 6pm, 6:30pm, 18:30, at 9am, noon. A time alone (‘at 3pm’) means today.

As soon as the task has a date, “Reminder” offers a list, the same for tasks, project cards and appointments. With a time: “None” (to start with), “At the time”, 15 or 30 min before, 1 or 2 hours before, or “The day before (24 hours)”. With a date only: ‘the day before at 6:00 PM’ or ‘the same day at 8:00 AM’. Each task has its own reminders.

- Two reminders at most: under the first one, tap “Second reminder” (for example ‘the day before’ and ‘at the time’). The label becomes “Reminders”, each line has its “Remove” button, and they are sorted from earliest to latest when saved. The other reminder's choice is grayed out; two reminders at the same moment are not accepted.
- “Custom…”, at the bottom of the list, opens “Custom reminder”: “Before due” (from 5 min to 7 days: hours, then minutes in steps of 5) or “Exact time” (the same day, the day before or up to 7 days before, at the time you choose). Without a time, only “Exact time” exists. A preview gives the moment of the reminder; nothing changes before “OK”, and “Cancel” or the arrow take you back to the due date. On a computer, it opens inside the window, framed, just below the reminders (Esc closes it). No keyboard opens by itself.
- The “Due date” line of the details sums them up: ‘Wed, Nov 25 · 6:00 PM · reminders the day before and at the time’.

- Each reminder is a notification ([6. Notifications](#notifications)): it shows up on the Notifications page, and on your devices where notifications are turned on. It goes to the person the task is assigned to ([5.5 Assign a task](#attribuer)); if it is assigned to nobody, to all the members of the list. Everyone can replace them for themselves: “My reminders” ([5.3 My reminders, just for me](#rappels-perso)). On a device, the second reminder replaces the first; the Notifications page keeps both.
- Each reminder is sent only once. If you change the date, the time or the reminders, they will be sent at the new moments, never for a moment already past. A checked task sends nothing.
- A repeating task ([5.4 Repeating tasks](#repeter)): the reminders apply to each time (‘the day before at 9:00 AM’ of each time). Only the current due date has reminders: for a daily task, ‘2 days before’ would never be sent, and the preview of “Custom reminder” says so. “Skip this time” skips its reminders too.
- They follow your settings: “Due” notifications turned on, lists whose notifications you muted.
- If the server was stopped at the planned moment, the reminder is still sent within the next half hour; after that, it is dropped.
- If notifications are disabled on the server, the reminders only show up on the Notifications page.

<a id="rappels-perso"></a>

### 5.3 My reminders, just for me

The reminders set in the details are shared: “Reminder for everyone”. Each person who gets them can replace them for themselves alone, without changing anything for the others: for a task ([5.2 Time and reminders](#heure)), a project card ([7.4 An open card](#projets-carte)) or an appointment ([5.16 Appointments](#rendez-vous)).

- Task: the “My reminders” line, under “Due date” in the details (also in “Read only”). Card: “My reminders”, under the due date (on a computer, in the right column, where the choices open right there). Appointment: the “Reminder” line of its details.
- On a computer, “My reminders (just for you)” is also a field of the window of a task, and of the form of an appointment edited as a whole, just below the shared reminders: the same three choices, and “My reminder” for “My own reminders”. It is saved with the rest, by “Save”.
- The “My reminders” sheet offers three choices: “Same as everyone” (to start with: the shared reminders), “My own reminders” (one or two, with the same list of choices and “Custom…”) or “No reminders for me”. “OK” saves, “Cancel” changes nothing.
- The line says it again: ‘My reminder 1 hour before · Just for you · others: the day before’, or ‘No reminders for you’.
- Nobody else sees your choice, and your reminders never change the others' ones. If someone later changes the shared reminders, “Same as everyone” follows; your own reminders stay yours.
- Who can do it: anyone who gets the reminders. For an assigned task or card ([5.5 Assign a task](#attribuer)), only the assigned people; for a task or card assigned to nobody, and for an appointment, everyone who sees it, “Read only” included.
- It needs a due date. Clearing the due date, leaving the list, the project or the appointment, or no longer being assigned stops your reminders; your choice is forgotten when you lose access.
- A repeating appointment: your choice applies to each time. “Add to my calendar” and “Export agenda” put your reminders in the .ics file.
- An AI assistant ([10. AI assistants (MCP)](#claude)) can read and set your reminders, never anyone else's.

<a id="repeter"></a>

### 5.4 Repeating tasks

In a task list where the due date is turned on ([9.3 Owner: editing the list](#modifier)), the details of a task offer “Repeats”: “Never”, or “Every” followed by a number of days, weeks, months or years. Choose the unit in the list, then the number with − and + (or tap the number to type it): 1 to 365 days, 1 to 52 weeks, 1 to 24 months, 1 to 10 years. A unit you choose starts at 1 (“Every day”, “Every week”…); changing the unit keeps the number if it is allowed, otherwise the largest allowed.

- Weeks: tap the days you want (Mon, Tue, Wed, Thu, Fri, Sat, Sun), at least one. For example, every week, Monday and Thursday, to take out the trash; or every 3 weeks, on Monday and Thursday.
- Months: choose the day (the 5th of every month, or every 6 months, on the 15th). The 31st falls on the last day of shorter months.
- Or, with “A day of the week”: the 1st, 2nd, 3rd, 4th or last Monday, Tuesday… of the month (“The 1st Monday of every month”, “The last Friday of every month”). To start with, Listo suggests the one of the due date.
- Years: the same day and the same month as the due date (every year, every 2 years…). February 29 falls on the 28th in other years.
- Weeks, months and years are counted from the due date: every 3 weeks means the week of the due date, then three weeks later, and so on.
- A sentence under the choice sums up the rule, for example: Every Monday and Thursday, Every 3 days, Every 6 months, on the 15th. If the task does not have a due date yet, or if it does not fall on the rule, Listo sets the next date by itself.
- On the row, a badge shows the repeat (for example ↻ Mon, Thu, ↻ 3 wks · Mon, ↻ 6 mo · The 15th).

When you check a repeating task, it does not go to “Done”: it comes right back, unchecked, at its next date. A message says “Next time:” and the date; “Undo” puts back the old date. A task done late comes back at the next upcoming date, never already overdue. It works the same from the “Agenda” and offline.

“Skip this time”, in the details, moves on to the next date without checking the task (a week when there is nothing to do). The others see it as a change.

To stop: “Repeats”, “Never” (or clear the due date, or delete the task).

<a id="attribuer"></a>

### 5.5 Assign a task

In a task list, the owner turns on “Assignment” in “Options for items” ([9.3 Owner: editing the list](#modifier)). The details of a task then offer “For”: “Nobody”, “Me”, another person who can edit the list, or “Several people…”.

- On the row, a badge says whose task it is: “Me” (in blue) or the first name.
- “Sort list”, “By person”: the tasks of “Me” first, then those of each person, then those of “Nobody”.
- The “Agenda” offers “All” or “Mine” ([5.15 Getting around: Home, Agenda](#echeances)).
- A repeating task keeps the same person when it comes back (except with “Take turns…”).
- If the person leaves the list, is removed from it or is switched to “Read only”, their tasks go back to “Nobody” (with several people or taking turns: they are removed from the group or from the rotation; if only one person is left, the task is theirs alone).
- The public link never shows whose task it is.

“Several people…”: tap the first names (at least two). The task belongs to each of them: it appears in each person's “Mine”, counts in their 8 AM summary and sends them its reminders. The first one to check it completes it for everyone. On the row: “Me, Léa”, or “Léa +2”.

“Take turns…”, for a repeating task ([5.4 Repeating tasks](#repeter)): tap the first names in turn order (1, 2, 3…). The task belongs to one person at a time (the badge shows their first name). When someone checks it, it comes back at its next date for the person who comes next in the order after the one who checked it: if Marc does Léa's turn, the next one is for Zoé. The message says “Next time: Mon, Nov 17 · Zoé”. “Skip this time” keeps the same person. If the task no longer repeats, it stays with this time's person.

When someone assigns you a task, or when it is your turn, the “Changes” notification tells you (‘It's your turn in “Home”’) ([6. Notifications](#notifications)).

<a id="quantite"></a>

### 5.6 Type the quantity with the name

In a shopping list (only), write the quantity at the start of the name, or at the end with an x: Listo puts it in the “Quantity” field.

- 6 eggs: eggs, quantity 6.
- 2 lbs of apples, or 2 lbs apples: apples, quantity 2 lbs. Same with 500 g flour, 1.5 L milk, 3 packets of yeast or 4 boxes of rice.
- eggs x6: eggs, quantity 6.
- When in doubt, everything stays in the name: 7up, pie 6 slices, 2 in 1 shampoo. So that a number is never read, write it after the name (shampoo 2 in 1).
- It also works with several items at once (6 eggs, 2 lbs apples; milk). If Listo got it wrong, fix it in the item details.
- In a task list, the number is part of the name (3 calls to make): nothing is read; the quantity is set in the details. No quantity in a wish list.

<a id="plusieurs"></a>

### 5.7 Add several items at once

In a shopping list, separate the names with commas, semicolons or line breaks, then tap “+”: for example, milk, bread; 6 eggs adds three rows. In a task list, separate them with semicolons or line breaks only: a comma stays in the task name (Call Mark, about the quote stays a single task). You can also paste a list copied from your notes.

- A comma between two digits does not split anything: 1,5 L of milk stays a single row.
- 20 rows at most at a time. Beyond that, or if a name is too long, nothing is added and a message says so.
- In a shopping list, Listo asks for the aisle of each new item, one after the other. If you close one of these windows, nothing is added and the text stays in the field.
- With several rows, the list stays on screen, even when it is set to “Open item details”. This also works without a network.
- In a wish list, the text is never split: one wish at a time.

<a id="dictee"></a>

### 5.8 Dictate instead of typing

“Voice dictation” writes what you say. It is disabled at first: enable it for yourself in Settings, “Features”, “Input” group. A sheet first says where your voice goes; “Enable” confirms. The choice applies to all your devices, but the mic only appears on a browser that can recognize speech (Safari on iPhone, Chrome on Android and on a computer, Edge); elsewhere, the row is greyed out: “Not available on this browser”.

- In a list (shopping, tasks or wishes): tap the mic at the end of the add field, before “Scan a product” in a shopping list. The mic turns red, the field gets a red outline and “Listening…” shows above it: speak, and the text is written in the field. Listening stops by itself after a silence, or with a tap on the mic or on “Listening…”.
- Nothing is added before “+” (or Enter): read it over, fix it if needed by tapping the field, then “+”. In a shopping or task list, ‘3 items will be added’ warns you when the dictated text gives several (as when you type: commas, semicolons and line breaks in a shopping list, without commas in a task list: [5.7 Add several items at once](#plusieurs)); a wish list keeps a single wish.
- The keyboard does not open to dictate, and dictation never puts the cursor in the field.
- Quick note: on the “Notes” screen, the mic just before “+” (read as “Dictate a note”); on a computer, the mic next to “New note”, at the bottom of the menu on the left on the notes screens. There is no dictation on Home: the “+” of its “Notes” tile opens a note to type. The “Dictated note” sheet listens right away and shows the text. A tap on the big mic stops, another one resumes (“Tap to resume”): the text is added at the end. “Save note” (greyed out while listening and as long as nothing has been said) creates a note without a title, whose first words serve as its title; “Note created” shows, with “Open”. “Cancel” keeps nothing.
- In an open note or card description, there is no mic: the one on the phone's keyboard is enough.
- Offline, the mic is greyed out and crossed out, because speech recognition goes through the Internet; a tap says “Dictation unavailable offline”. A dictated note that is already written still saves, even offline.
- The first time, the phone (or the browser) asks for permission to use the microphone. If it is denied, a message says so (“Microphone access denied.”): allow the microphone for Listo in the phone's or the browser's settings. Listo never tries again by itself.

**Where your voice goes**

To turn your voice into text, the browser itself sends it to its maker's recognition service: Apple (iPhone, Safari), Google (Android, Chrome) or Microsoft (Edge). Listo never receives your voice and keeps no recording of it: only the text, when you add or save it, as if you had typed it. This is the fourth exception to the principle ‘no data sent anywhere but your server’, after the version check, scan mode and notifications ([1.2 What Listo doesn't do](#limites)); disabled at first, it only concerns the people who enable it.

<a id="scan"></a>

### 5.9 Scan a barcode

In a shopping list, the barcode button next to the add field (“Scan a product”) opens the camera inside Listo. Point at a product's barcode in the frame: it is read on its own, without taking a photo, and the frame turns green (“Code read”). The first time, your phone asks you to allow the camera. The images stay on the phone: only the code's number is sent to Listo, and the camera stops as soon as the code is read or the window closes.

Below the camera, you can also type the code (8, 12 or 13 digits), then tap “Look up this code”. “Use a photo instead” opens the phone's camera or photo library, as before; Listo also offers it when the camera is refused or missing (a computer without a webcam). On a computer, the webcam is used as the camera.

In an item's details, the button to the right of the “Barcode” field opens the same camera: the code read fills in the field.

- An item on the list already has this code: Listo offers to check it.
- An item on another of your lists has it: Listo reuses its name (“Known product”).
- Otherwise, Listo looks up the product name in Open Food Facts; you can fix it, then tap “Add to list”.
- This button only exists if scan mode is turned on on your server (setting `LISTO_PRODUCT_LOOKUP`, [3.3 Settings (variables)](#variables)).

<a id="photo"></a>

### 5.10 Add a photo

In an item's details, “Add a photo” takes a photo or picks one. It is made smaller on the phone before it is sent, and its hidden information (location, device) is removed by the server. The photo is optional; only the members of the list see it (and the visitors of a valid public link). An AI assistant can look at it, and add the photo of an item that has none ([10.5 Creating and setting up lists](#claude-listes)).

<a id="mise-en-veille"></a>

### 5.11 Keeping the screen on

In a shopping list, at the store: ⋮ menu, “Keep screen on”. The phone no longer goes to sleep, and a sun appears at the top of the list; tapping it (or “Let the screen sleep”, in the same menu) lets it sleep again.

It stops on its own: when you leave the list or Listo, when everything is checked, or after 30 minutes without touching the screen. A message says so. Nothing is remembered: next time, you ask again.

This choice only exists if the phone can do it; the phone may also refuse it (power saving).

<a id="tri"></a>

### 5.12 Groups, sorting and counter

- Tap the header of an aisle (or of a store, or of a priority) to collapse or expand it. The chevron at the end of the row under the list title (“Collapse all”, then “Expand all”) acts on all the groups, and on subtasks ([5.28 Subtasks](#sous-taches)).
- “Lists” can be sorted by date or alphabetically (button at the top).
- On the phone, under the “Lists” title, “All”, “Shopping”, “Tasks” or “Wishes” shows only the lists of that type. Your last choice is remembered on this phone: a list's back arrow brings you back to it; the “Lists” button of the menu bar and the title of the “Lists” tile always open “All”. On a computer, the type is chosen in the menu on the left ([5.27 On a computer](#ordinateur)).
- In a shopping list, “Sort list” offers “By aisle” (“By store” for a “Multi” store, “By aisle number” with sort by aisle number, [5.13 Sort by aisle number](#allees)) or “Alphabetical”: the items are then shown in one flat list, under “To buy”. Each item keeps its aisle.
- In a task list, “Sort list” offers “Alphabetical”, “By priority”, “By due date” and “By person”, depending on the list's options.
- The sorting you choose applies only to you, on this phone: it changes nothing for the others, and it is allowed with read-only access.
- “X/Y” gives the number of items left out of the total, on each card and at the top of each group. A main task that has subtasks isn't counted: its subtasks are ([5.28 Subtasks](#sous-taches)).
- In an open list, under the title, a small bar shows the share already checked, followed by the same “X/Y” (on a computer, ‘5/6 left’). When everything is checked, the bar turns green and a check mark is added. Searching and collapsed groups do not change these numbers.

<a id="allees"></a>

### 5.13 Sort by aisle number

- Shopping list linked to a single store: in “Edit list”, “Sort by aisle number” puts the aisles in the order of their aisle numbers. The option is disabled at first.
- “Aisle numbers” (under the option, or at the top of the list's ⋮ menu): a number from 1 to 999 for each aisle, or nothing. Aisles of that store only are marked “Only in this store”.
- The numbers apply to every list of that store, for everyone who shares them. Anyone who can edit the list can change them; the Admin too, in Administration › Stores ([9.1 Admin](#role-admin)).
- Order: numbered aisles first, with their number (“Aisle 3” before the aisle name); two aisles in the same aisle number, in alphabetical order; then aisles without a number, in alphabetical order; “No aisle” last.
- The same aisle can have a different number in each store. Numbers are changed online; the list stays sorted offline.
- Disabling the option removes no number. A list without a store, or with a “Multi” store, does not have this option.

<a id="recherche"></a>

### 5.14 Search

- Tap the round magnifying glass, at the bottom right: the field opens under the title, ready to type in, and does not move when the keyboard opens. In a list, it floats above the add bar, and hides while you type in it.
- In a list, “Search this list” searches item names, not notes. The add bar hides during the search.
- On “Lists”, “Search lists” searches the titles of the lists of the chosen type (“All” to see everything), including those shared with you.
- In the “Agenda” (“List” view), “Search tasks” searches task names.
- Capital letters and accents do not matter: ‘eclair’ finds ‘Éclair’. The text found is highlighted, and the number of results is shown.
- Checked items that are found stay visible, crossed out, in “In the cart”. You can check, open or delete an item from the results.
- The keyboard's ‘search’ key closes the keyboard and keeps the search; “Clear search” empties it. To close it: the cross in the field, another tap on the magnifying glass or the phone's Back button; if you tap elsewhere without having typed anything, it closes by itself. Switching lists or leaving the screen also empties it.
- The search changes nothing in the list or for the others. It works offline, and with read-only access too.

<a id="echeances"></a>

### 5.15 Getting around: Home, Agenda

Listo opens on “Home” (unless you have disabled it, see below): ‘Hello’ and your first name, today's date, the status badge and the notification bell (with the number of unread ones: [6.1 The Notifications page](#notif-page)), then tiles that show at a glance what is waiting. Tapping a tile anywhere other than its rows and its “+” does the same as its title: it opens its screen. They work offline and update by themselves.

- “Agenda” tile, first and full width on the phone: “Overdue”, “Today” and “Later” side by side, each with its number of tasks above it, the same as in the “Agenda” (with its “All” or “Mine” choice). A number opens the “Agenda” at that spot, in the “List” view; with no task to do: “No due tasks”. Below, “Today's appointments”: today's next two appointments, with their time and place ([5.16 Appointments](#rendez-vous)). That is the tile at first: what it counts and what it shows below can be chosen (see below). Its “+”, at the end of the title, opens the “New appointment” sheet for today, without leaving Home. It is not there if you have disabled the “Agenda” (see below).
- “Lists” tile: one row per type of list you have (“Shopping”, “Tasks”, “Wishes”), with the number of lists, and a blue dot if one of them has new updates. The tile's title opens “Lists” on “All”; a row opens “Lists” on that type; with no list: “No lists”. Its “+”, at the end of the title, opens “New list” over Home (the cross takes you back to Home). Or, if you prefer, up to four chosen lists (see below).
- “To give” tile, full width, only if you reserve a wish or chip in on a gift: the number of gifts still to buy (at the end of the title, which opens the “To give” page: [5.20 To give: your gifts](#a-offrir)) and the last three reserved and not yet bought (‘For Zoé · reserved’); a row opens the wish in its list. When everything is bought: “All bought”.
- “Notes” tile: the number of your notes (at the end of the title), then its “+”, which opens a new note, with the cursor in the text ([5.17 Notes](#notes)); below, the last three changed, five on a computer (a row opens the note); with no note: “No notes”. No dictation on Home: it is on the “Notes” screen ([5.8 Dictate instead of typing](#dictee)).
- “A list” and “A note” tiles, if you have added some (see below). “A list” carries the list's name and icon (the title opens it), then its first items to do, in the list's order: tapping an item ticks it straight away, with “Undo” (a repeating task moves to its next date); ‘3 more’ opens the list; when nothing is left: “All done” (“Everything is in the cart” for shopping). Its “+” opens the list, with the cursor in the add field. With “Read only”, the items have no box and open the list. “A note” shows the note's title and the start of its text, without formatting; tapping it opens the note.
- “Account” tile: “My account”, “Notifications” (the Notifications page, like the bell) and “Settings”. For the Admin, when signing in with an identity provider is turned on, “Account requests” appears with their number when some are pending.
- A tile's title opens the whole screen. The small round “+” at the end of the title of the “Agenda”, “Lists” and “Notes” tiles (and of “Projects” in “One project”, see below) adds without going through the screen: “New appointment”, “New list”, “New note”, “New card in …”. It only appears for what you can do. An unknown address also leads to Home (Home disabled: to the first screen you chose); a link to a list always opens that list.

On the phone, the menu bar, at the bottom of the screen, leads to the main screens: “Home”, “Agenda”, “Lists”, “Notes”, “Projects” and “Expenses” when you enabled them ([7.1 Enabling projects](#projets-activer), [8.1 Enabling expenses](#depenses-activer)), and “Settings” (without “Home” when the Home screen is disabled; without “Agenda” if you have disabled it: see below). It has six buttons at most: when not everything fits, the last one, “More”, opens a small panel just above it with the other screens, and shows a blue dot when one of them has something new. You choose the order of the buttons, and what goes into “More” (see below). It sits just above the line at the bottom of an iPhone. At first, it is not on Home, whose tiles already lead everywhere; to put it there too, enable “Menu bar on Home” (see below). When all of Home fits on the screen, it doesn't scroll (or bounce); otherwise, it scrolls as usual. The round magnifying glass, just above it on the right, opens the search (not on “Settings”, nor in the “Calendar” view of the “Agenda”). To create a list: “+”, at the top right of “Lists” (or the “+” of the “Lists” tile on Home). The back arrow, at the top left of a screen, leads to its parent screen, wherever it was opened from: from a list or “To give” to “Lists”, from a note to “Notes”, from a project to “Projects”, from a card, a project's settings or its deleted cards to that project, from “My account”, the help or a Settings page to “Settings”, from “Password”, two-factor authentication, “AI assistants”, “Export my data” or “Import my data” to “My account”, and from the Notifications page to the first screen. The phone's Back button (Android) or the browser's, on the other hand, goes back to the previous screen. In Listo added to an iPhone's home screen, with no Back button, the arrow takes you to a screen of the menu bar in two taps at most.

- The “Agenda” (called “Due” until December 1, 2026) gathers your appointments ([5.16 Appointments](#rendez-vous)) and the tasks to do that have a due date, from all your task lists where the “Due date” option is turned on. Never wish lists or shopping lists. It can also show a project's dated cards, if you chose so for that project ([7.8 A project's cards in the “Agenda”](#projets-echeances)). Two views: “List” and “Calendar”. On the phone, they are the two icons at the top right, just before the “+”: lines for “List”, a calendar for “Calendar” (on a small screen where the bell is also at the top, a single round button, the one for the other view). The chosen view is remembered on the device.
- “List” view: “Overdue”, “Today”, “Tomorrow”, “This week”, then “Later”.
- “Calendar” view: the month, weeks starting on Monday; the arrows change the month, “Today” goes back to today (circled). Under each day, at most three small marks: a round dot for an appointment, a grey square for a task or a card, a red square for something overdue; the legend is under the month. Tap a day (it becomes filled): what is planned that day shows below, with the same rows as the “List” view; an empty day says “Nothing on this day”. With a keyboard, the arrow keys move from day to day. On a computer, the month is on the left and the chosen day on the right.
- Each row shows the task, its list, its priority, its date and its time. Tap the box to check it (if you can edit the list): it leaves the screen, and “Undo” brings it back; a repeating task stays, at its next date ([5.4 Repeating tasks](#repeter)). Tap the row to open the task in its list.
- If one of your lists has assignment turned on, “All” or “Mine” chooses what is shown; “Mine” keeps only the tasks assigned to you ([5.5 Assign a task](#attribuer)). On the phone, it is the round “person” button, at the top, left of the views: tapped, it turns blue and keeps only yours, and the “Only mine” banner reminds you of it below the title, in both views; “Show all”, in that banner (or the same button), shows everything again. The choice is remembered on the device.
- “Agenda” shows two numbers: in red, at the top left of the icon, the overdue tasks; in green, at the top right, today's tasks. Each one only appears when there are some. Tasks assigned to someone else don't count. The cards of the projects shown in the “Agenda” count the same way (yours and unassigned ones), and today's appointments in the green number.
- The screen works offline, like the lists. On a computer, “Agenda” is in the menu on the left, with the same numbers at the end of the row (red, then green), and “List” and “Calendar” sit next to “All” and “Mine”. An old link to “Due” opens the “Agenda”.

**Choosing your tiles and what they show, or disabling Home**

Settings, “Home” (the first row of “General”) sets up the Home screen for your account, offline too. Your phone and your computer each have their own Home, with nothing in common: at the top of the “Preview”, “Home screen being set” picks “Phone” or “Computer” (at first, the device you are holding). What you change only applies to that Home, on all your phones or on all your computers; the other one stays as it is. At first, the computer's Home is the one from before, taken from the phone's. “Show the Home screen”, the first screen and “Menu bar on Home” apply to both. Below “Show the Home screen”, “Menu bar on Home” (disabled at first) also puts the menu bar on the phone's Home screen, with “Home” selected and no magnifying glass: the “Agenda”, “Lists”, “Notes”… buttons are then within reach, and the last tile always stops above the bar. On a computer, the switch is there too, but the screen keeps its menu on the left; only a hidden “Account” tile shows there.

- “Preview”: Home in miniature, with its tiles in their order and width. Two “Half” tiles in a row share a line; a “Half” tile alone on its line takes the full width (a dotted outline shows it, with “Alone on its row: takes the full width”). On the phone, a “One project” tile always takes the full width: a padlock shows it. The computer's Home is drawn on its three-column grid, each tile across exactly the number of columns chosen. “To give” is always there, with “when a gift is reserved” as long as you have not reserved one (on Home, it only appears with a reserved gift). A tile that is not showing right now (a list, note or project you no longer see) has a dotted border.
- Everything is set in the “Preview”, on the phone as on the computer, for either Home. Tap a tile to select it: its settings show just below, inside the preview. First a bar with its name, “Width” (“Half” or “Full width” for the phone; “1 column”, “2 columns” or “3 columns” for the computer), the “Earlier” and “Later” arrows, which move it by one place, and “Remove”; then, below, what the tile shows (see further down). Each choice applies straight away. Tap the tile again to deselect it. You can also drag a tile to move it; with the keyboard, select it (Enter), then the arrow keys move it, and Escape deselects it.
- “Add”, with its +, at the top of the preview, opens “Add a tile”: the removed tiles (“Hidden: it comes back to its place”), “A list”, “A note”, “Projects” (when you have enabled projects) and, for the computer, “Empty space”; pick one, then “Add”. A removed tile comes back to its place, with its settings; a new tile is added after the others of its kind; an empty space goes just after the selected tile. The added tile is selected, with its settings open below. Up to six tiles of each kind, on each Home. An empty space (six at most) only exists on the computer: an empty box, to give Home some air or leave a place free; it moves and widens like a tile.
- “Remove” takes the selected tile off Home. “Agenda”, “Lists”, “Notes”, “To give”, “Account” and the last “Projects” tile are only hidden: “Add” brings them back. An “A list” or “A note” tile, an extra “Projects” tile and an empty space go away; when you remove the first “Projects” tile while there are several, the next one takes its place. A hidden “Projects” tile goes away as soon as another “Projects” tile is shown: its project becomes free again for the other tiles. Without the menu bar on Home, “Remove” is greyed out for the “Account” tile: it is the tile that leads to Settings. Enabling “Menu bar on Home” hides it straight away, since the bar leads to Settings; “Add” can bring it back. Disabling the bar brings it back, in its place. If all tiles are removed, Home says “No tiles shown”, with “Choose tiles”, which opens this setting.
- Home follows the order of the preview; on the phone, a “Half” tile left alone on its row takes the full width (on a computer, it keeps its column). At first: “Agenda”, “Lists” and “Notes”, “To give”, “Account”, then “Projects” (and “Expenses”, full width, when you have enabled expenses: [8.1 Enabling expenses](#depenses-activer)); “Agenda”, “To give” and “Projects” full width, “Lists”, “Notes” and “Account” half: the Home screen as before. On a computer, at first, “Half” is one column there and “Full width” two, in the three-column grid (whatever the width of the window). Each tile keeps exactly the width chosen: when a two-column tile doesn't fit at the end of a row, it starts the next row and the free box stays empty, the last row included. To fill it, move a tile, change a width or add an empty space elsewhere. A tile two columns wide or more shows what a full-width tile shows. Its content is laid out in two or three columns there, read column by column: more rows at once, no wasted space. The columns share the width; “N more” or “All projects” takes the last box, never a whole row. The tile shows at least the planned number of rows, then fills the boxes (“8 items” on two columns: 9 items and “N more”). Only the “A note” tile keeps its text across the full width. At first, in three columns: “Agenda” and “Lists”, then “Notes” and “To give”, then “Account” and “Projects”.
- “A list” tile: the list (one of your shopping or task lists, never a wish list; a list already on another tile is greyed out) and “Items shown”, 3, 5 or 8 (5 at first). “A note” tile: the note, the most recently changed first. A list or a note you no longer see (left, deleted, feature disabled): the tile is hidden, and nothing is lost (“List no longer available: tile hidden” in the preview).
- “Agenda” tile: “Show” “Appointments” and “Tasks and cards” (at least one of the two); “The three numbers”, to enable or disable; “Below”: “Nothing”, “Today's appointments” (at first), or “The next ones”, 2, 3 or 5, appointments, tasks and cards mixed, by date and time, with the day at the start of the second line (‘Today · Dr Martin's office’, ‘Thu, Nov 26 · Jules-Ferry school’). With “Appointments” only, the numbers become “Today”, “Tomorrow” and “Later” (an appointment is never overdue). With “Tasks and cards” only, they count only tasks and cards, and “Today's appointments” becomes “Today's tasks”. With “Nothing” below, the three numbers stay shown. At half width, the three numbers are one under the other, and each row below fits on one line. The “Agenda” number in the menu bar, the morning summary and the “Agenda” screen don't change.
- “Lists” tile: “By type” (Shopping, Tasks, Wishes; at first) or “Chosen lists”: tick up to four of your lists; the tile shows them in the order of the “Lists” screen, each with its icon and the number of things left. A list you no longer see disappears from the tile; when none is left, the tile goes back to “By type”.
- “Notes” and “To give” tiles: how many rows, 2, 3 or 5 (at first, three notes, five on a computer, where there are always two more; and three gifts). “Account” tile: the width only.
- “Projects” tile (when you have enabled projects): after the width, what the tile shows. “My cards” (the default): your three most urgent cards, across all projects. “My projects”: one row per project, most recent activity first, with the number of cards, those for you and those overdue (in red), or “read only”; beyond three projects, the first two and “All projects”. “One project”, chosen from the list of your projects: the tile's title is its name (it opens the project), then its columns with their number of cards (on two lines at most, ‘+2’ for the others) and your two most urgent cards in that project; tapping a column opens the project on that column (on a computer, it scrolls into view), ‘+2’ opens the project; with no card for you in that project, all its columns are shown. If you can create cards there (not with “Read only”), a “+” at the end of the title (read ‘New card in House projects’) opens the project on its first column, with the add field ready and the cursor in it. “My cards” and “My projects” have no “+”. If you no longer see that project (left, deleted, projects disabled), the tile goes back to “My cards” on its own. At half width: two cards (or two projects), shorter.
- Several “Projects” tiles: “Add”, then “Projects”, adds one, up to six in all, each with its own content and width; it starts on the first free choice. “My cards” and “My projects” go on one tile each, and each “One project” tile shows a different project: a choice already taken by another tile is greyed out, with “Already on another tile”. In the preview, a “One project” tile carries the project's name. If you no longer see a tile's project, it shows “My cards” when no other tile shows them, otherwise it is hidden (“Project no longer available: tile hidden” in the preview).
- “Show the Home screen” disabled: Listo opens on the “First screen” you chose (“Agenda” when it is enabled, “Lists”, “Notes”, or “Projects” when they are enabled; “Lists” at first), and the “Home” button leaves the menu bar (“Menu bar on Home” is then hidden; your choice is kept). The notification bell then moves to the top of the “Agenda”, “Lists” and “Notes” ([6.1 The Notifications page](#notif-page)). On a computer, the “Home” entry of the menu on the left goes away, and the logo leads to the first screen you chose.

**Choosing the order of the menu bar buttons**

Settings, “Home”, “Menu bar” sets the order of the menu bar buttons, the same on all your phones (the computer keeps its menu on the left). The “More” row moves like the others: the screens above it are in the bar, those below it in the “More” panel. Drag a row by its handle, or tap the handle: “Move up”, “Move down”, “Put in “More”” or “Put in the bar”. The bar keeps six buttons at most, “More” included: a full bar sends its last screen into “More”. You can also keep only four, for example, and put the rest in “More”. At first, everything is in the bar when there are six screens at most; otherwise, the last ones are in “More”.

**Choosing your features**

Settings, “Features” (just below “Home”) chooses the features you use: “Agenda” (enabled at first), notes (enabled at first) and projects (disabled at first: [7. Projects](#projets)). A disabled feature disappears from your screens, for you only; nothing is deleted. The choice applies to all your devices, and also works offline. Only the features the Admin allowed for your account are offered ([4.3 Account roles: Admin, User, Guest](#roles-comptes)); “Agenda” has no Admin tick: it is your choice only. A guest account also finds “Lists” there, when the Admin opened them to it. Below, the “Input” group offers “Voice dictation”, disabled at first, your choice only as well ([5.8 Dictate instead of typing](#dictee)).

- Disabling “Agenda”: no more “Agenda” button in the menu bar (one button fewer), nor its two numbers, no more “Agenda” tile on Home or in Settings, “Home”, no more “Show in Agenda” in the projects' ⋮ menu; on a computer, no more “Agenda” entry in the menu on the left. “Agenda” is no longer offered as the first screen: if it was, Listo opens on “Lists”. A link to the “Agenda” leads to the first screen.
- Nothing is deleted: due dates stay on tasks and cards, with “Overdue” inside lists and projects. Enabled again, everything comes back, your “Show in Agenda” choices included.
- Task and card notifications don't depend on this choice: their reminders and the morning summary do not change; they are still set in Settings, “Notifications” ([6.3 What you get, and when](#notif-recevoir)). With the screen disabled, tapping the morning summary opens the first screen. Your appointments, though, are kept but hidden: no more appointment reminders or notifications, except the notice that an appointment was shared with you.
- Disable notes: no more “Notes” button in the menu bar (four buttons, or three if Home is also disabled), no more “Notes” tile on Home or in Settings, “Home”, no more “Notes” tab in the “Trash” in Settings; on a computer, no more “Notes” entry or “New note” in the menu on the left (the N key always opens “New list”). A link to a note leads to the first screen; if “Notes” was your first screen, Listo opens on “Lists”.
- With notes disabled, you get nothing from notes: no new updates, no notifications (Notifications page and phone). Other people can still share a note with you; nothing changes for them.
- Enabling notes again brings everything back: your notes, the ones shared with you, your pins and the notifications already received.
- Guest, lists disabled: no more “Lists” or “To give” button, no more “Lists” tab in the “Trash”, no more “Wishes” switch in Settings, “Notifications”; on a computer, no “Lists”, no list search, no “New list”. The “Agenda” stays (if it is enabled for you) if a project you see has the “Due dates” option enabled. You get nothing more from lists, except the notice that a list was shared with you (it opens Settings, “Features”).
- Nothing enabled? Home tells you, with “Open Settings › Features”.

<a id="rendez-vous"></a>

### 5.16 Appointments

An appointment (dentist, judo, parents' evening, birthday) belongs to no list and is never checked. Add one with the round “+” at the top right of the “Agenda” (on a computer, the “New appointment” button in the header, or the R key: [5.27 On a computer](#ordinateur)); in the “Calendar” view, it takes the chosen day. The “+” of the “Agenda” tile on Home also opens “New appointment”, for today.

- The “New appointment” sheet: “Title”, “From” and “To” (the dates), “All day” (which hides the times), “Start” and “End” (optional), “Place”, “Repeat”, “Reminder”, “Note” (plain text) and “People”. No keyboard opens by itself: tap a field to type. “Save” and “Cancel” stay at the bottom while the sheet scrolls.
- Write the date and time at the end of the title (‘Dentist thursday 3pm’): a chip says what is understood (‘Thu, Dec 24 · 3:00 PM’) and fills in “From” and “Start” right away. The title is saved without these words. The cross next to the chip keeps the title as it is. Same words as for tasks ([5.2 Time and reminders](#heure)).
- “From” is the first day; “To” says “Same day” at first. For holidays, a fair or a weekend, choose the last day in “To”: a sentence says it again (‘16 days, from Sat, Dec 19 to Sun, Jan 3’, or ‘From Fri, Dec 18, 6:00 PM to Sun, Dec 20, 4:00 PM’ with times). “Start” is the time on the first day, “End” the time on the last. A day earlier than “From”, or the same: back to “Same day”. Changing “From” keeps the length. 366 days at most.
- “Repeat”: “Does not repeat”, or “Every” followed by a number of days, weeks, months or years, set as for a task ([5.4 Repeating tasks](#repeter)): the unit in the list, the number with − and +. Weeks: the same day of the week; months: the same day (the 31st becomes the last day of shorter months); years: the same day and the same month (February 29 becomes the 28th in other years). A sentence says it again, for example Every 3 weeks (on Thursday). “End of repeat”: “Never”, “On …” (a date, included) or “After N times”; a sentence says how many appointments that makes. An appointment over several days can repeat if it lasts less than the gap between two times (for example two days, every week).
- “Reminder”: the same list as tasks ([5.2 Time and reminders](#heure)), with “Before start” in “Custom…”. With times: “None”, “At the time”, 15 or 30 min before, 1 or 2 hours before, “The day before (24 hours)”; “All day”: ‘the day before at 6:00 PM’ or ‘the same day at 8:00 AM’. Up to two reminders (“Second reminder”). Each goes to everyone who sees the appointment (each of them can replace them for themselves, by tapping the “Reminder” line of the details: [5.3 My reminders, just for me](#rappels-perso)), only once for each time of the appointment, in the “Due” kind ([6.3 What you get, and when](#notif-recevoir)). The details sum them up: ‘Reminders 1 hour before and at the time’, below ‘at 1:30 PM and at 2:30 PM’. Reminders do not change for “This appointment only”; a moved time keeps those of the series. Over several days, reminders count from the start.
- “People”: the same choice as for sharing a list, “Edit” or “Read” for each person; at first, only you. Sharing needs the network; a guest is never offered.

**In the Agenda**

- “List” view: an appointment has a blue bar on the left and a calendar icon instead of the box, then its time (‘14:30 – 15:00’, or “All day”), an icon if it repeats, its place and the people's initials. It sits by day and by time among tasks and cards, “All day” first. A repeating appointment only shows its next time there. An appointment over several days that has started stays under “Today” until its last day, with ‘Until Sun, Jan 3’ and ‘Day 8 of 16’; coming up, it shows its dates (‘Sat, Dec 19 → Sun, Jan 3’).
- An appointment of today that is already past stays on screen until midnight, greyed out and marked “Over”. An appointment is never “Overdue”.
- “Calendar” view: a round dot under the day for each time, a repeat's times included, and under each day of an appointment over several days; tap the day to see its appointments below (‘Day 3 of 16 · until Sun, Jan 3’).
- “Mine” keeps all your appointments: yours and those shared with you.
- Today's appointments count in the green “Agenda” number, in the Home tile and in the morning summary (‘2 appointments today · 3 tasks due today’). An appointment over several days counts on each of its days.

**An appointment's sheet**

Tap an appointment: its sheet says when, the repeat, the place, the reminder, the note and the people. “Edit” for the owner and “Can edit”; “Delete” for the owner only; with “Read only”, a sentence says who shared it with you. Anyone who isn't the owner can “Leave the appointment”. The ⋮ menu offers “Share” (your appointments) or “People”, “Hide what's new” and “Mute notifications”, for you only.

- A repeating appointment: “Edit” and “Delete” ask “This appointment only”, “This one and the following ones” or “All”. To skip one time, delete “This appointment only”.
- Deleting a whole appointment puts it in the “Trash” in Settings, “Appointments” tab, for 30 days; “Restore” brings it back, for its people too ([9.8 Owner: duplicating, deleting, restoring](#corbeille)).
- A blue dot marks an appointment changed by someone else since your last visit; opening its sheet clears it. When someone changes or cancels an appointment you see, a “Changes” notification tells you, at most one per appointment every quarter of an hour; when one is shared with you, a “Sharing” notification.
- Everything works offline, except sharing.
- A guest account only sees its own appointments, when the Admin ticked “Agenda” for it ([4.3 Account roles: Admin, User, Guest](#roles-comptes)); nobody shares any with it. Those of a user who became a guest are then seen by them only, even if they had shared them before (nothing is erased).
- An AI assistant can read your appointments and, if you allow it, create, edit or delete them, with your rights ([10.9 The Agenda](#claude-agenda)).

**In your phone's calendar**

Your appointments can go into the calendar of your phone or computer (Apple, Google, Outlook…), through an `.ics` file that Listo prepares. Two ways:

- “Add to my calendar”, at the bottom of an appointment's sheet: that appointment only, with all its dates if it repeats. On an iPhone, the phone offers right away to add it to the calendar; on Android, open the downloaded file with your calendar.
- “Export agenda”, at the very bottom of the “List” view of the “Agenda” (on a computer, the button to the right of “List” and “Calendar”): all your upcoming appointments, yours and those shared with you. The sheet says how many; “Download the file” prepares it. The row only appears if you have at least one upcoming appointment.
- Your reminders become calendar alarms. Listo still alerts you on its side: you may therefore be alerted twice. To avoid it, remove the reminders in Listo or in the calendar.
- It is a copy: a change made later in Listo does not reach the calendar. Export again: depending on the app, the calendar updates appointments already added, or adds them a second time (then delete the old copy).
- The file contains neither the appointment's people nor your tasks or cards: only the title, time, place, note, repeat and reminders.
- You need to be online. Unavailable when the “Agenda” is disabled ([5.15 Getting around: Home, Agenda](#echeances)).

**Calendar subscription**

Rather than a copy, a secret address that the calendar of your phone or computer reloads on its own: it then follows your “Agenda” without you exporting again. Only if the Admin enabled it (Administration, “Calendar subscription”, [9.1 Admin](#role-admin)).

- “Subscribe from a calendar”, at the very bottom of the “List” view of the “Agenda” (on a computer, the “Subscribe” button next to “Import”), then “Create the address”.
- “Subscribe on this device” opens the calendar of the phone or computer, which offers to subscribe (iPhone, Mac, Outlook…). Elsewhere, “Copy the address”, then paste it into the calendar: in Google Calendar on a computer, ‘Other calendars’, ‘+’, ‘From URL’.
- Inside: what your “Agenda” shows, updated on its own: your appointments and those shared with you (series included), your tasks with a due date and the cards of the projects you show in the “Agenda”. Never what is done, never the people of a share, and no alarm: Listo already reminds you.
- The calendar reloads the address at its own pace: every few minutes to every few hours depending on the device. Read only: a change made in the calendar does not come back to Listo.
- Keep the address to yourself: with it, anyone sees your agenda without a password. The sheet says when a calendar last read it. “New address” makes another one, and the old one stops working right away; “Remove the address” stops everything.
- The address stops working if the “Agenda” is disabled ([5.15 Getting around: Home, Agenda](#echeances)) or if the account is.

**Importing an .ics file**

The other way round, appointments from another calendar (Google, Apple, Outlook, the school's or club's calendar…) can come into Listo: first export them from that calendar as an `.ics` file, then tap “Import an .ics file”, at the very bottom of the “List” view of the “Agenda” (on a computer, the “Import” button next to “All” and “Mine”). Choose the file: the “Import a calendar” sheet says what will be done, without writing anything yet.

- How many appointments will be added, how many of them repeat, and a preview of the first ones. “Import N appointments” adds them; “Cancel” closes without changing anything.
- An appointment already in your agenda (same title, same day, same start time) is not copied again: you can import the same file again without duplicates.
- Past appointments are not imported at first; the switch on their row takes them too.
- A repeat that Listo cannot do (two days a week, the second Tuesday of the month…): the appointment is added once, on its first date; the sheet says so. Dates deleted or moved in a series are kept.
- An appointment over several days keeps all its days. Times are set to your phone's time zone.
- The file's reminders are kept, two at most per appointment, as “Custom” when needed (one week before at most).
- Imported appointments are yours, shared with nobody: you edit, share or delete them like the others. The people invited in the file are not kept.
- Right after the import, “Undo” in the “N appointments imported” message moves them all to the trash (for 15 minutes; after that, delete them one by one).
- Files of 1 MB and 500 appointments at most, 1,000 appointments at most in your agenda (trash included), a few imports per hour. A file that is not a calendar is refused: “Choose another file”. You need to be online.

<a id="notes"></a>

### 5.17 Notes

A note keeps free text: a code, a recipe, ideas. At first it is yours alone: nobody else sees it, not even the Admin; you can share it ([5.18 Sharing a note](#notes-partage)). The text keeps its line breaks and can be formatted: headings, bold, lists, checkboxes, links (see “Formatting” below); web addresses in http or https become links. Don't use notes? Disable them for yourself in Settings, “Features” ([5.15 Getting around: Home, Agenda](#echeances)): they disappear from your screens, and nothing is deleted.

- “Notes” screen (menu bar, or the “Notes” tile on Home): “Pinned” notes first, then “Other notes”, most recently changed at the top. The sort button at the top (as in “Lists”) switches between most recent first and alphabetical order. The magnifying glass searches titles, texts and label names.
- “+”, at the top right, opens a new note: the cursor goes straight into the text. On Home, the “+” of the “Notes” tile does the same. With voice dictation, the mic just before “+” creates a note by dictating it ([5.8 Dictate instead of typing](#dictee)).
- A note saves itself: one second after your last keystroke, when you leave the note and when Listo goes to the background. The line under the bar says “Saved”, “Saving…” or “Offline · saved on this phone”; offline, the note is sent when the network comes back.
- Under the title, a grey line says when the note was changed (‘Edited by Léa · 5 min ago’ for a shared note); on a computer, it's in the top bar, after “Saved”.
- To write in a note, tap its text: the cursor goes to that spot. A link opens in a new tab, and a checkbox gets ticked.
- A note's ⋮ menu (on its card, or in the note): “Pin” or “Unpin”, “Share” (your notes: with people or by a link) or “People” (a note shared with you), “Labels” and “Add a photo” (if you can edit it), “Duplicate” (a copy of your own, not shared, whose title ends with ‘(copy)’), “Export as PDF” (see below), “Delete” (your notes) or “Leave”.

**Photos**

A note can keep up to 10 photos (5 MB each), for example a receipt, a map or a wine label. The first one is added from the note's ⋮ menu, “Add a photo”: take it or pick it from the gallery. It's made smaller on the phone, and its hidden information (place, device) is removed before it's sent.

- Photos show in a “Photos” strip at the bottom of the note (with how many, for example 2/10), above the formatting bar; it scrolls sideways, and the “+” box at the end adds another one. A note without photos has no strip. While you're typing, the strip hides to make room for the keyboard.
- Tap a photo to enlarge it: “Save” keeps it on the device; “Remove” (if you can edit the note) takes it away, after you confirm, for everyone who sees the note.
- The owner and “Can edit” add and remove photos; “Read only” sees them and can save them. Offline, an added photo waits for the network to come back (“Waiting”).
- Adding or removing a photo doesn't change the text: no conflict, no new version. A duplicated note leaves without its photos.

**As a PDF**

A note's ⋮ menu, “Export as PDF”: Listo makes a PDF file of the note, ready to keep, print or send. Everyone who sees the note can do it, “Read only” included.

- The PDF has the title, when the note was edited (and by whom), the labels and the formatted text: headings, bold, italic, underline, highlight, code, lists, checkboxes (checked: crossed out), links that stay clickable. At the bottom of each page: the small Listo logo and the page number. Photos aren't included.
- On the phone, the share sheet opens: save to Files, send by message or email… On a computer, the file is downloaded, named after the note's title.
- The PDF is made on the device: nothing is sent to the server, and it works offline too. It takes the text on screen, even if it isn't saved yet.
- The PDF only knows the Latin alphabet here: accents, the euro sign and œ are fine, but an emoji or another script (Chinese, Arabic…) is replaced with “?”.

**Formatting**

A note's text can have headings, bold, lists or checkboxes. These are small marks written in the text (Markdown ones, if you know it): while you write, you see them as they are; as soon as you stop writing, the note is shown formatted, without the marks.

- The formatting bar writes the marks for you. On the phone, it is at the bottom of the note, and just above the keyboard when it is open; on a computer, at the top of the text. It only appears if you can edit the note. Its ten buttons, in order: “Heading” (H1), “Subheading” (H2), “Bold” (B), “Italic” (I), “Underline” (U), “Highlight” (ab), “Bulleted list”, “Numbered list”, “Checkbox” and “Insert a link”. On a computer, two more: “Code” (after “Highlight”) and “Code block” (after “Checkbox”).
- A button applies to the chosen text, even without the keyboard: select words in the displayed note, then tap the button. Tapped a second time, it removes the mark; “Subheading” on a heading turns it into a subheading. Line buttons (headings, lists, checkboxes) apply to each chosen line. With nothing chosen, a button starts writing at the end of the note, already formatted.
- The marks, to type yourself if you prefer: `# Heading` and `## Subheading` at the start of a line; `**bold**`, `*italic*` (or `_italic_`), `++underline++` and `==highlight==` around words; `- ` (or `* `) at the start of a line for a bullet, `1. ` for a numbered list (the numbers stay the ones you type); `- [ ] ` for a checkbox, `- [x] ` for a ticked checkbox. `++underline++` and `==highlight==` aren't standard Markdown, but many note apps know them.
- Code: words between two backticks show in a font where every letter has the same width, on a grey background. A code block goes from a line of three backticks to the next one (the first may carry the name of the language); its lines keep their spaces and don't wrap: the block scrolls sideways. Nothing is interpreted in code, no mark, no link, no checkbox: it shows exactly as typed. A block without its closing line shows as it is. At the top of each block, “Copy” puts all the code on the clipboard, exactly as typed (“Code copied” shows for a moment), on the phone as on a computer and on a note's public page.
- Checkboxes: in the displayed note, tap a checkbox to tick or untick it; the note saves as if you had typed. A ticked checkbox is also crossed out. With “Read only” and on the public page, checkboxes show but can't be ticked.
- Links: “Insert a link” asks for the “Text to show” (already filled with the chosen text) and the “Address”, then “Insert” writes `[text to show](https://…)`; the note only shows the text, which opens the address. Only http or https addresses are accepted: any other (javascript:, data:…) stays text, never a link. An address typed on its own (https://…) stays clickable.
- A mark that isn't closed shows as it is (`**bold` stays `**bold`), and a line has only one start mark (heading, bullet, number or checkbox). Nothing else is interpreted, not even HTML: it stays text. A note's title is never formatted.
- Elsewhere, the text reads without its marks: cards on the “Notes” screen, the Home tile, notifications, the title of a copy; search finds the text with or without its marks. A note's public page shows it formatted. An AI assistant reads and writes the text with its marks ([10.7 Notes](#claude-notes)).

**Labels**

A label sorts a note: ‘Recipes’, ‘Holidays’, ‘Home’… Labels are shared by the whole household: everyone can create some and pick from other people's. A name exists only once, ignoring capitals and accents: ‘Home’, ‘home’ and ‘HOME’ are the same label.

- Putting labels on a note: “Label” with its “+”, under the note's title (or the note's ⋮ menu, “Labels”). The labels show as badges, in two columns (three on a computer): tap the ones that fit (a tick and an outline show the chosen ones), 10 at most per note; tap one again to remove it. This also works offline.
- Creating a label: type its name in the field of the same window. If that name already exists, Listo offers it instead of creating a second one; otherwise, choose one of eight colors, then “Create”. Creating needs a connection (30 characters at most).
- A note's labels are the same for everyone who sees it. The owner and “Can edit” change them; “Read only” only sees them. Changing labels is quiet: nothing new and no notification for the others, and the note does not show ‘Edited by Léa’.
- On the “Notes” screen, a note's labels are at the bottom of its card, to the left of the people's badges. Above the cards, “All” and the labels of your notes act as a filter: tap one to see only its notes (the choice is kept on this device, and combines with the search).
- Only the Admin renames, recolors or deletes a label (Settings, “Administration”, “Note labels”: [9.1 Admin](#role-admin)). A note's public page never shows its labels.

**Two people at the same time**

If the note was saved elsewhere (by someone it is shared with, or on another of your devices) while you were writing, nothing is overwritten. A banner warns you (‘Léa just edited this note’); when it saves, Listo offers “Keep mine”, “Take theirs” (after confirmation) or “Keep both” (your text becomes a new note of your own). “Decide later” leaves the note “Needs checking”: your text stays on the device and the choice comes back when you reopen the note. If you are reading the note without writing, it updates before your eyes.

**Trash**

Your deleted notes go to the “Trash” in Settings, “Notes” tab (next to the “Lists” tab): they stay there for 30 days, then they are deleted for good (you never see other people's notes there). “Restore” puts it back in its place (pinned if it was); “Delete for good” and “Empty the trash” ask for confirmation. A shared note disappears for everyone; restored, it comes back for each of them, with their pin. Offline, all this waits for the network to come back.

**On a computer**

“Notes” is in the menu on the left, with the number of notes (and a dot when there's something new); on the notes screens, “New note” (N key) replaces “New list” at the bottom of the menu (with voice dictation, the mic next to it opens “Dictated note”). A card opens its note in place of the cards, alone in the middle, like an open list: at the top, “Back to notes” (the arrow on the left), the “Saved” status followed by the date it was changed, “Share” or “People”, the pin and the ⋮ menu; below, the title and the text, in lines short enough to read easily, and the photo strip at the bottom. It saves itself (offline: “Offline · saved on this device”). The arrow, Esc (when you're not typing) or the browser's back button take you back to the cards. On the “Notes” screen, the “/” key searches the notes.

<a id="notes-partage"></a>

### 5.18 Sharing a note

In one of your notes, “Share” (at the top of the note, or ⋮ menu) opens the same choice as for a list ([9.4 Owner: sharing and choosing permissions](#partager)). “With people on Listo”: check a person from the existing accounts, choose “Edit” or “View” at the end of their row, or uncheck them to remove them, then “OK”. “With a temporary link”: the public link (below). You need a network connection.

- Owner: everything, including deleting the note, sharing it and managing its public link.
- “Can edit”: change the title and the text, add and remove photos. Never delete the note, share it or manage its public link.
- “Read only”: read the note (links open), see and save its photos, pin it for yourself. The card shows it with the “Read only” eye.
- Everyone except the owner can leave the note: ⋮ menu, “Leave”. Someone who loses access also loses their pin. Each person's pin is never shown to the others.
- The cards of a shared note show the people's initials; “People”, at the top of the note or in its card's ⋮ menu, lists them with their access. Under the note's title (on a computer, in the top bar): ‘Edited by Léa · 5 min ago’.

**What's new and notifications**

When someone else changes a shared note, its card shows a dot and ‘Edited by Léa’ until you open it (it then counts as read on all your devices); the “Notes” tile on Home and, on a computer, the “Notes” entry in the menu on the left show the dot too. It's the same “What's new” setting as for lists ([5.21 What's new](#nouveautes)); the note's ⋮ menu: “Hide what's new”.

Notifications ([6.3 What you get, and when](#notif-recevoir)), on the Notifications page and on your devices: ‘Léa edited the note “Travel”’ (at most one per note every quarter of an hour) and ‘Léa shared the note “Travel” with you’. Without details, only the note's title is named, never its text; with details, the start of the text follows ([6.4 Details in the notification](#notif-detail)). The Notifications page only names the title, never the text. The note's ⋮ menu: “Turn off notifications”.

**A note's public link**

“Share” (at the top of one of your notes, or ⋮ menu), then “With a temporary link”: the same sheet as for a list ([9.7 Owner: the public link](#lien-public)): up to 5 links, each with its name, its duration, its optional password shown only once and how many times it was opened; “Stop this link” stops only that one. The public page shows the title, the formatted text (clickable links, checkboxes that can't be ticked), its photos (tap one to enlarge it) and the date it was changed, read only; never the people or the pins. Moved to the trash, the note can no longer be seen through its link; restored, the link works again if it hasn't expired.

<a id="reserver"></a>

### 5.19 Reserve a wish, chip in

In a wish list, any member can reserve a wish, even with “Read only”, except the person the list is for. You need a network connection.

- Tap the wish, then “Reserve”. The row then shows who reserved it.
- When you reserve, turn on “Open to others” so that others can join in on a group gift; otherwise, nobody else can reserve it.
- On an open wish, “Chip in” adds you. “Leave” removes you; when the last participant leaves, the wish is free again.
- Each participant can open or close the reservation with “Open to others”.
- Listo only says who is chipping in: no amount, no share, no payment.
- Editing a reserved wish does not remove the reservation.

<a id="a-offrir"></a>

### 5.20 To give: your gifts

“To give” is an automatic list: all the wishes you reserve or chip in on, in all the wish lists you are a member of. It is yours alone, and works offline.

- On “Lists”, its card (light blue, “Automatic”) comes first among the wish lists, under “All” and “Wishes”, only if you have at least one reservation. ‘3/5’: 3 gifts still to buy out of 5. It is not a list: nobody can add to it, rename it, share it or delete it, and it is not counted among your lists. On Home, the “To give” tile leads there too.
- Gifts are grouped by person (‘For Zoé’), with their list, ‘Reserved’ or ‘You're chipping in (2 people)’, and their price.
- Check “Bought” once you have bought the gift: it is crossed out and moves to the bottom of its group. Only you see this box: not the person the gift is for, not the others, not the notifications, not an AI assistant ([10.6 Wish lists and reservations](#claude-envies)).
- Tap the row (not the box) to open the wish in its list: that is where you cancel a reservation ([5.19 Reserve a wish, chip in](#reserver)).
- A gift leaves the list by itself when the person has marked it “Received”, when your reservation or participation ends, or when the wish or its list is deleted.

<a id="nouveautes"></a>

### 5.21 What's new

- In a shared list, Listo points out what the others added or changed since your last visit. Your own actions and deletions are never pointed out.
- On “Lists”, a badge on the card's icon gives the number of new updates (“30+” after more than a month away).
- In the list, each new update is highlighted, with who made it (“Added by Marie”). It stays highlighted during the visit, until you tap the row; when you leave the list, everything counts as seen, on all your devices.
- List menu ⋮: “Hide what's new”, then “Show what's new” to bring it back. Each person chooses for themselves, read-only access included. This is separate from the list's notifications ([6.5 Turning off notifications for a list](#notif-silencer)).
- Settings, “Notifications”, “In the app” part: “What's new” turns off all of it; “Include checked items” (shown only when “What's new” is on) adds what the others check or uncheck.
- On some phones, the icon of the installed app also shows their total. To be told without opening Listo: [6. Notifications](#notifications).

<a id="hors-ligne"></a>

### 5.22 Offline and sync

Without a network, you can keep adding, editing and checking, and writing in your notes ([5.17 Notes](#notes)). The changes are sent when the network comes back.

The badge at the top shows the state: “Up to date”, “Syncing…” or “Offline”, with the number of pending changes. Tap it to sync.

Sharing (a list or a note), the public link, duplicating, leaving a list or a note, the “Lists” tab of the trash, reservations, creating a store or an aisle, and Administration need a connection.

<a id="theme"></a>

### 5.23 Light or dark theme

Settings, “My account”, “Appearance” section: “Light”, “Dark” or “Auto” (like the phone). The choice applies to this device. On a computer, it is in the same place: Settings, “My account”, “Appearance”.

<a id="langue"></a>

### 5.24 Language: French or English

Settings, “My account”, “Language” section: “Automatic” (the language of the phone or the browser, otherwise the one chosen for the server), “Français” or “English”. The choice applies to your account, on all your devices; the app reloads in the chosen language. Your notifications also arrive in this language.

The names of lists, items, aisles and stores are not translated: they are your data. This help, too, is in French and in English: it follows the language you chose.

<a id="exporter"></a>

### 5.25 Export my data

Settings, “My account”, “My data” section, “Export my data”: a .zip file with everything you see in Listo, including what others share with you. To keep at home, or to take elsewhere. The “README.txt” file, at the top, explains what it contains.

- Your lists, archived ones included, each in an easy-to-read file (`.md`): items sorted by aisle or by store, tasks with their subtasks, due dates and reminders, wishes with their price.
- Your notes, as you wrote them, and your projects: columns, cards, descriptions, links and comments.
- Your appointments, as text and in an `.ics` file that most calendars (Apple, Google, Outlook…) can import.
- Your expense groups ([8. Shared expenses](#depenses)), one file per group: the balances, “To settle up”, the expenses (who paid, for whom) and the repayments.
- A `listo.json` file with everything, for a program, and your settings (language, Home, features, notifications).
- The photos of items, cards and notes, only if you turn on “With photos” (“With photos and files” when cards have attached files: they follow the same option; the file is then bigger).

Not in the file: the trash, the history of cards, and nothing of the reservations in wish lists (neither yours nor other people's). Other people only appear by their first name. A feature that is disabled or not allowed (Notes, Projects, Agenda, Expenses…) is not in it.

“Export” asks you to confirm it is you: your password, and your code if two-factor authentication is enabled; signed in with an identity provider, you confirm with the provider ([4.10 Signing in with an identity provider](#sso)). The download then starts. Five exports per hour at most; not available offline.

The file is not protected by a password: keep it somewhere safe, and delete it when you no longer need it.

Like everyone, the Admin only exports what they see themselves, never the lists of other accounts. To keep everything, the server makes a copy of its database every night.

<a id="importer-donnees"></a>

### 5.26 Import my data

Settings, “My account”, “My data” section, “Import my data” brings back the content of a .zip file exported by Listo ([5.25 Export my data](#exporter)), from this installation or another one: to get back what you had elsewhere, or to start again from an older export.

- What is brought back: your lists with their items (archived ones included), your notes with their labels, your projects (columns, labels, cards and comments), your appointments, your expense groups (expenses and repayments included), and the photos if the file has any.
- Only what was yours. Not brought back: what others shared with you, people and assignments, wish list reservations, your settings. Everything imported is yours, shared with no one; a wish list keeps who it is for, as a plain first name. Other people's comments keep their author's name, marked “imported”.
- In an expense group, you take your own place back; the other people become plain names, even those who had an account (share the group again to link them). The balances stay the same.
- A feature you don't use (Notes, Projects, Agenda, Expenses… disabled or not allowed) is not imported: enable it first if you want it back.

“Choose the .zip file”: Listo first reads the file without adding anything, and shows what it contains: “To add”, “Already here, not copied” (a list of the same type with the same name, a note with the same title and the same text, a project or an expense group with the same name, an appointment with the same title, on the same date at the same time) and “Left aside”. Nothing is added before “Import”.

Once the import is done, “Undo the import” moves everything just imported to the trash, for 15 minutes. Importing the same file twice adds nothing the second time.

A file of 200 MB at most (without photos, it is much smaller); ten reads and five imports per hour; not available offline. A file from a newer version of Listo is refused: update Listo first.

<a id="ordinateur"></a>

### 5.27 On a computer

In a window at least 1,024 pixels wide (a computer, a tablet turned sideways), Listo switches to a two-area layout. Below that, you get the phone layout; switching from one to the other keeps the list open and closes any open windows.

- On the left, the menu: “Search lists”, then “Home”, “Agenda”, “Lists” (with the number of lists) and “Notes” (with the number of notes), and at the bottom “New list” (“New note” on the notes screens), your account and Settings. The logo takes you back to “Home” (Home disabled: to the first screen you chose). The Home tiles are shown in three columns there, whatever the width of the window: one, two or three columns per tile, as you choose, exactly; the computer has its own Home, set up separately ([5.15 Getting around: Home, Agenda](#echeances)). The “+” at the end of a tile's title shows its name when you hover over it (“New list”…).
- The menu follows the screen: on “Lists”, in a list and on “To give” (Wishes highlighted), it also shows “Types” (Shopping, Tasks, Wishes, with their number of lists and the new-updates dot). A type shows only its lists in the middle; “Lists” shows them all. An open list highlights its type. Elsewhere (Home, Agenda, Notes, Settings…), the menu only has its fixed entries. While you search in the menu, the lists found are shown below.
- In the middle, every screen (Home, Agenda, Lists, a list, “To give”, Notes, Settings, Help…) has the same width. At the top, on the title line: the status pill, the screen's buttons and the search; the line below holds the rest (counter, “All” / “Mine”, sort).
- On the right, the open list: at the top, on the title line, the status pill, “Share” and the search, always shown; below, the counter ([5.12 Groups, sorting and counter](#tri)), then the add field, above the items. When you hover over a row (or when it has the keyboard focus), a pencil and a trash can appear one above the other; on a touch screen, they stay visible.
- Settings, “My account”, uses the width: from 1,200 pixels, your name at the top, then two columns, “Security”, “AI assistants”, “My data” and “This device” on the left, “Appearance”, “Language” and “Sign out” on the right. The “Trash” becomes a table: one row per item, with its name, its details, the deletion date and the days left, then “Restore”.
- An item's, task's or wish's details open in a large window in the middle, in two columns: the name and the essentials on the left, the settings on the right (quantity, aisle, priority, due date, photo, reservation…); “Due date”, “Repeats”, “For” and “Price history” fill the whole window. “Share”, “New list”, “Edit list” and confirmations in a window in the middle. The rest of the screen is grayed out and inactive; Esc closes. Item details that were changed and not saved ask “Discard changes?” before closing.
- “Share” (at the top of the list, or P key) opens the same choice as on the phone ([9.4 Owner: sharing and choosing permissions](#partager)): “With people on Listo” or “With a temporary link”. The other members have “People” instead: the list of people and their access, without being able to change anything.
- Right-click on a row (or the Menu key, or Shift+F10): Edit, Check, Delete, depending on your access.

**Keyboard shortcuts**

The “?” key (or the “?” button at the top left) shows the list. No single-key shortcut works while you are typing in a field. A shortcut only does what your access allows: with read-only access, no Space, no E, no Delete; no shortcut reserves a wish.

| Key | Action |
| --- | --- |
| ? | Show shortcuts |
| N | New list (new note on the notes screens) |
| / | Search (in the list, in the notes, or in the menu) |
| , | Settings |
| Esc | Close the window; clear, then leave the search; leave an open note (back to notes) |
| \[ and \] | Previous, next list |
| P | Share list |
| A | Go to the add field |
| ↓ and ↑ | Next, previous item |
| Space | Check or uncheck |
| Enter | Open item details |
| E | Edit |
| Delete | Delete (can be undone) |
| Ctrl+Z | Undo the last action |
| Ctrl+Enter | Save the item details or the form |
| S | Go to the Help contents |
| R | New appointment (“Agenda” screen) |

Single-key shortcuts can be turned off in Settings, “General”, “Single-key shortcuts” (useful with voice control). The setting applies to this device; the arrow keys, Enter and Ctrl shortcuts still work.

**Undo (Ctrl+Z)**

Ctrl+Z undoes, in the open list, the last actions made on this computer (20 at most per list, forgotten if the page is reloaded): deleting an item, checking or unchecking it, editing it. It also works offline: the undo is sent with the rest when the network comes back. If someone changed the item in the meantime, nothing is overwritten: “Changed in the meantime: nothing was undone”.

Ctrl+Z does not undo: adding an item (delete the item), a photo, a reservation or chipping in (“Leave” in the details), “Put all back on the list” and “Clear the cart” (already confirmed), deleting a list (it stays in the trash for 30 days), the list's settings and sharing.

<a id="sous-taches"></a>

### 5.28 Subtasks

In a task list, the owner turns on “Subtasks” in “Options for items” ([9.3 Owner: editing the list](#modifier)). A main task can then group subtasks: the list stays short, and each project has its steps.

- At the end of a main task's row, “1/3” says how many subtasks are done. Tap it: the subtasks appear right below, indented. Tap it again to collapse them. The chevron at the end of the row under the list title (“Expand all”, then “Collapse all”) acts on all the main tasks (and on the groups and the done items). This device remembers what is expanded.
- To add a subtask: expand the main task and tap “Add a subtask”; or open a task's details and tap “Add a subtask”. Enter adds it and leaves the field ready for the next one; Enter on an empty field closes it.
- To put an existing task under another one: its details, “Subtask of”, then the main task. “None” takes it out again.
- One level only: a subtask has no subtasks. A task that has subtasks, or that repeats, cannot become a subtask.
- A subtask has everything a task has (note, due date, time, reminder, priority, assignment), except repeating.
- A main task is checked when all its subtasks are: check the last one, and the main task gets checked by itself (the message offers “Undo”). Deleting the last subtask left to do checks it too. Unchecking a subtask, or adding one, unchecks the main task.
- Checking the main task checks all its subtasks; the message offers “Undo”. Unchecking it unchecks them all: everything is to do again.
- A repeating main task ([5.4 Repeating tasks](#repeter)) comes back at its next date with all its subtasks unchecked, whether you check it or check its last subtask (“Take turns”: the next time is for the person after whoever checked): handy for a checklist you need to go through again.
- The subtasks are what counts: in the list's “X/Y” ([5.12 Groups, sorting and counter](#tri)), a main task that has subtasks isn't counted. In the “Agenda” ([5.15 Getting around: Home, Agenda](#echeances)), it is still shown; but if one of its subtasks left to do has a due date, its subtasks are counted instead of it (numbers on the “Agenda” button, in the tile and in the morning summary).
- Subtasks keep the order chosen by hand, whatever the list's sorting: to start with, the order in which they were added (a new one goes at the end). To change it: expand the main task and tap the two arrows to the right of “Add a subtask” (“Reorder”). Drag a subtask by its handle (the three lines on the left), or tap “Move … up” and “Move … down”; “Done” closes the mode. Each move is saved right away, offline included; if two people move things at the same time, the last move wins.
- Checked subtasks stay in their place, crossed out: you can see how far along you are (unless you chose “Hide done items”, [5.1 Add, edit, check, delete](#ajouter)). A checked main task goes to “Done” with its subtasks. “Remove done items” does not remove the checked subtasks of a main task that is still to do.
- Deleting a main task also deletes its subtasks; “Undo” brings them all back.
- The search also finds subtasks: they are shown under their main task. In the “Agenda” ([5.15 Getting around: Home, Agenda](#echeances)), a subtask shows the name of its main task. The public link shows subtasks under their main task, read only.
- Turning off “Subtasks” erases nothing: the tasks are shown in one flat list, and are grouped again if the option comes back. A duplicated list keeps its subtasks.

<a id="notifications"></a>

## 6. Notifications

Listo tells you about what concerns you: a change in a shared list, a reservation, a share, every morning the tasks for the day, and a task's reminder. Everything shows up on the Notifications page (the bell on Home), even with no phone signed up. On top of that, Listo can let you know on your phone or computer, without opening it: it's optional, the feature is off by default on the server, and then everyone chooses, device by device.

The Settings screen, “Notifications”, has two parts: “In the app” (what's new, badges and glow: [5.21 What's new](#nouveautes)) and “On this device” (notifications, described here). The kinds (“Notifications you get”) apply both to the Notifications page and to your devices.

<a id="notif-page"></a>

### 6.1 The Notifications page

The bell, at the top of Home (Home disabled: at the top of the “Agenda”, “Lists” and “Notes”), opens the Notifications page; its badge gives the number of unread notifications (9+ above 9). The “Notifications” row of the “Account” tile leads there too. At the top right of the page, the settings button opens Settings, “Notifications”.

- Notifications are grouped by day (“Today”, “Yesterday”, then the date), newest first. An unread notification is in bold, with a blue dot; “3 unread” says so at the top.
- Tapping a notification marks it as read and opens what it's about: the list, the task, the note or the due tasks. If the list was deleted or is no longer shared with you: “This list is no longer available”.
- Opening the page marks nothing as read: “Mark all as read” does. Opening a list, a note or the “Agenda” screen (from a phone notification, for example) marks the notifications about them as read. Read on one device means read on all of them.
- Marking as read without opening: swipe an unread notification to the right (green “Read” area); or its ⋮ button, “Mark as read”.
- Clearing: swipe a notification to the left, then “Clear”; or use its ⋮ button (keyboard, screen reader). “Clear all”, at the bottom, asks for confirmation.
- Notifications are kept for 30 days, 300 at most (the oldest ones go).
- Changes made close together in the same list or the same note fit on a single line, which updates (‘Léa added 4 items to “Shopping”’) and becomes unread again.

It fills up even without phone notifications (feature disabled on the server, device not signed up): nothing is sent anywhere but your server to fill it. Offline, it shows the last copy received; “Mark all as read” and “Clear” go out when the network is back.

Same settings as the phone: a kind disabled in “Notifications you get”, or a list or a note whose notifications you turned off, doesn't show up on the page either. The page always gives the details (name of the task, of the wish); “Show details in the notification” only concerns the phone's screen. For a note, it only names the title, never the text.

<a id="notif-activer"></a>

### 6.2 Turning them on for a device

Settings, “Notifications”, “On this device” part, then the “Get notifications on this device” switch. The browser then asks for your permission: accept. It only asks at that moment, never on its own. “Send a test notification” checks that everything works.

- Android: in Chrome (or another browser), or from Listo installed on the Home Screen ([4.5 Installing Listo on your phone](#telephone)).
- Computer: Chrome, Edge, Firefox or Safari. The notification appears in the corner of the screen or in the system's notification center.
- iPhone and iPad: first add Listo to the Home Screen ([4.5 Installing Listo on your phone](#telephone)), then open it from its icon. In a plain Safari tab, the screen explains this and the switch stays grayed out. You need iOS 16.4 or later.

Each device is turned on separately: a device where you sign out no longer gets anything. Tapping a notification opens Listo on the list in question.

<a id="notif-recevoir"></a>

### 6.3 What you get, and when

Five kinds of notifications, each enabled or disabled in Settings, “Notifications”, “Notifications you get” section. These settings apply to the Notifications page and to all your devices.

| Kind | When | Example |
| --- | --- | --- |
| “Changes” | Someone else adds, edits or checks something in a list shared with you, or assigns you a task. Changes made within a minute are grouped into a single notification per list. A shared note changed by someone else: at most one notification per note every quarter of an hour. Projects: new cards, a card assigned to you, comments and changes of a followed card ([7.7 Projects' new activity and notifications](#projets-notifications)). An appointment you see changed or cancelled: at most one notification per appointment every quarter of an hour ([5.16 Appointments](#rendez-vous)). | ‘Léa edited “Shopping”’, ‘Léa assigned you a task in “Home”’, ‘Léa edited the note “Travel”’ |
| “Wishes” | Someone reserves a wish or chips in for a gift, in a wish list where you can see the reservations. | ‘Marc reserved a wish’ |
| “Sharing” | You're added to a list, a note, a project or an appointment, or your access changes. | ‘Léa added you to “Home”’, ‘Léa shared the note “Travel” with you’ |
| “Price drops” | The price of a tracked wish goes down, in a wish list that tracks prices ([9.6 Owner: track prices](#suivi-prix)). A price rise never alerts you. Can also be set per list and per wish. | ‘Building set: €34.90 (−€5.00)’ |
| “Due” | Every morning around 8 AM, a single summary of the tasks due today and overdue, if there are any (with the cards of the projects shown in the “Agenda”: [7.8 A project's cards in the “Agenda”](#projets-echeances), and today's appointments). And the reminders of a task, at the moments chosen in its details ([5.2 Time and reminders](#heure)), of a card ([7.4 An open card](#projets-carte)) or of an appointment ([5.16 Appointments](#rendez-vous)): two at most for each. | ‘3 tasks due today · 1 overdue’, ‘Reminder: a task today at 2:00 PM’, ‘Dentist at 2:30 PM’ |

You're never notified about what you do yourself (or about what an AI assistant does for you: [10. AI assistants (MCP)](#claude)). Unchecking and deleting are not notified. The due-date summary only counts task lists where due dates are turned on, and never tasks assigned to someone else. A task's reminder goes to the person it's assigned to, otherwise to all the members of the list. With the “Agenda” screen disabled (Settings, “Features”: [5.15 Getting around: Home, Agenda](#echeances)), the morning summary and task reminders arrive as before; appointment ones stop. An appointment's reminder goes to everyone who sees it, once for each time.

<a id="notif-detail"></a>

### 6.4 Details in the notification

“Content” section, “Show details in the notification”: off at first. When it's off, the notification only says who changed which list, or how many tasks are waiting for you. When it's on, it also names the items (‘Added: Milk, Bread · Checked: Milk’, ‘Marc reserved “Bike”’, the names of the first tasks of the day with their time, ‘Reminder: Dentist’). Best avoided if other people can see your phone's lock screen.

<a id="notif-silencer"></a>

### 6.5 Turning off notifications for a list

The list's ⋮ menu: “Turn off notifications”. It no longer sends you anything, neither on the Notifications page nor on your devices, whatever its kind (due-date summary included). “Turn notifications back on” brings them back. Everyone chooses for themselves; it's forgotten if you leave the list. A shared note has the same choice in its ⋮ menu.

This is separate from “Hide what's new”, in the same menu (badges and glow, [5.21 What's new](#nouveautes)): you can keep what's new for a list without getting its notifications, and the other way around.

<a id="notif-limites"></a>

### 6.6 Limits and wish lists

- At most 30 phone notifications per person per hour (the due-date summary doesn't count); the Notifications page has no such cap.
- Public link of a wish list: at most 10 notifications per hour for reservations by visitors without an account, and only one for the same visitor and the same wish; beyond that, the reservation still shows in the list.
- If you already have the list open on screen when someone changes it, you're not notified: you've seen it.
- Wish list: the person it's for never gets anything, neither on their devices nor on their Notifications page, about a reservation or a contribution, nor what others add to their list. The surprise is kept. A visitor using the public link, without an account, never gets notifications.

<a id="notif-confidentialite"></a>

### 6.7 What Apple, Google, Mozilla and Microsoft see

A notification goes through your device's service: Apple (iPhone, iPad, Safari on Mac), Google (Chrome, Android, Edge on Android), Mozilla (Firefox) or Microsoft (Edge on Windows). The text is encrypted for your device only: these services can't read it. They see the time, the size of the message, and the device that receives it.

This is the third exception to the principle ‘no data sent anywhere but your server’, along with the version check and scan mode; voice dictation is the fourth ([1.2 What Listo doesn't do](#limites)). It only exists if the person who runs the server turns the feature on.

<a id="notif-serveur"></a>

### 6.8 Turning the feature on on the server

*For the person who runs the server.*

Off by default. To turn it on, add the `- LISTO_PUSH=on` line under `environment:` in `docker-compose.yml`, then:

```sh
docker compose up -d
```

The due-date summary goes out around 8 AM in the server's time zone: set `TZ` (for example `TZ=Europe/Paris`, already in the shipped file), otherwise it arrives at 8 AM universal time ([3.3 Settings (variables)](#variables)).

On first start, Listo creates its notification keys in `secrets/vapid.json`, next to the secret key. Keep a copy of it along with the key ([3.7 Keep the secret key safe](#cle)). If this file is lost, Listo creates a new one: each device that already gave permission subscribes again by itself the next time it opens Listo; otherwise, just turn the switch back on.

The server must be able to reach the notification services over HTTPS (fcm.googleapis.com, push.services.mozilla.com, push.apple.com, notify.windows.com). When the feature is off, no key is created and no request goes out to them; the Notifications page, the morning summary and reminders still work, in the app only ([6.1 The Notifications page](#notif-page)).

<a id="notif-depannage"></a>

### 6.9 Nothing shows up

- The screen says notifications were blocked: allow them in your browser or phone settings (notifications for this site, or for the Listo app), then come back to Settings, “Notifications”.
- On iPhone: Listo must be installed on the Home Screen and opened from its icon, not from Safari.
- The list was already open on screen: nothing is sent for what you've seen.
- A change arrives about a minute later (grouping); the due-date summary, only around 8 AM.
- Firefox after an update: quit it completely and open it again, then “Send a test notification”.
- On a computer, the system must also allow the browser's notifications, in addition to Listo in the browser. On Mac: System Settings › Notifications › Firefox (or Chrome, Edge, Brave…), ‘Allow notifications’ turned on, style ‘Banners’ or ‘Alerts’; macOS keeps it off as long as you've never answered its request. On Windows: Settings › System › Notifications, notifications turned on and the browser allowed in the list. In Firefox, also check that ‘Pause notifications until Firefox restarts’ is not checked (Settings › Privacy & Security › Permissions › Notifications).
- On a computer, the screen says the browser couldn't register with its notification service: the browser must be able to reach this service over the Internet (Google for Chrome and Brave, Microsoft for Edge, Mozilla for Firefox). A DNS filter (AdGuard, Pi-hole…), an ad blocker (uBlock Origin…), a proxy, a firewall or a VPN can prevent it, even if other sites that are already registered keep getting their notifications. To find out what to unblock: open the filter's query log, turn on notifications in Listo, and allow the addresses refused at that moment; they are the ones of the browser's service, for example …googleapis.com or …google.com for Chrome and Brave, …notify.windows.com or …wns.windows.com for Edge, …push.services.mozilla.com for Firefox. With a blocker in the browser, turn it off for a moment on Listo to try. In Brave, you also need to turn on ‘Use Google services for push messaging’ in its settings (Privacy and security), then restart it. The message gives the details provided by the browser.
- Also check the phone's ‘Do Not Disturb’ or ‘Focus’ mode, the kind of notification in “Notifications you get”, and that the list's notifications aren't turned off. The screen says “Notifications on devices are turned off on this Listo server”: see [6.8 Turning the feature on on the server](#notif-serveur). In any case, the Notifications page keeps what you would have received ([6.1 The Notifications page](#notif-page)).

<a id="projets"></a>

## 7. Projects

A project sorts cards into columns, like a board of ideas: ‘Ideas’, ‘Drafts’, ‘Review’, ‘Published’… Each project has a single board: its columns (a name and a color, in the order you choose), and in each column its cards, in the order you choose. For several boards, create several projects. A project is shared with Listo people, each with their role ([7.10 Sharing a project, the four roles](#projets-roles)); it has no public link.

The feature is disabled at first, for each account: nothing changes until you enable it.

<a id="projets-activer"></a>

### 7.1 Enabling projects

Settings, “Features”, “Projects”: enable the switch. The choice is yours alone, on all your devices, and also works offline. Disabled again, projects disappear from your screens without deleting anything: your projects and the ones shared with you come back when you enable them again.

- On the phone, the menu bar then has six buttons: “Home”, “Agenda”, “Lists”, “Notes”, “Projects” and “Settings” (five if Home or notes are disabled). With text enlarged by the phone, a label can be cut short (‘Settin…’): the name read by the screen reader stays complete.
- Home gets a “Projects” tile, at the bottom, across the full width: by default, the number of your cards (assigned to you, not done), and the three most urgent (overdue first, then by due date); below, the project, the column and the due date (‘Overdue’ in red). A row opens the card; with no card for you, “No cards for you”. The title opens the “Projects” screen. In Settings, “Home”, the “Projects” tile of the preview, once selected, chooses what it shows: “My cards”, “My projects” or “One project” ([5.15 Getting around: Home, Agenda](#echeances)). You can add more “Projects” tiles there, up to six, each with its own content (for example one tile per project). Like the other tiles, it can be hidden and moved there; “Projects” can also become your first screen when Home is disabled.
- The “Trash” in Settings gets a “Projects” tab ([7.11 Project trash](#projets-corbeilles)).

<a id="projets-creer"></a>

### 7.2 Create, duplicate, delete a project

- “Projects” screen: one card per project, the most recently changed at the top, with under its name the total number of its cards and the date of its last activity (‘107 cards · Oct 16’), then its columns (colored dot, name, number of cards; tapping a column opens the project on that column, as on the Home “One project” tile), the people's badges, the “Read only” eye or “Contributor” depending on your role, ‘2 cards for you · 1 overdue’ (your cards not done), and a dot when someone else did something there since your last visit. The magnifier searches for a project by its name.
- “+”, at the top right (“New project” when you have none): give a name (80 characters at most), then “Create”. The project starts with three columns, “To do”, “In progress” and “Done”, which you can rename as you like; it opens right away.
- A project's ⋮ menu: “Open”, “Share” (your projects) or “People”, “Project settings” (owner and “Can edit”, [7.9 The project's columns and labels](#projets-colonnes)), “Duplicate project”, “Deleted cards” ([7.11 Project trash](#projets-corbeilles)), “Turn off notifications” ([7.7 Projects' new activity and notifications](#projets-notifications)), “Hide new activity” (shared project), “Show in Agenda” (when the project's “Due dates” option is enabled, [7.8 A project's cards in the “Agenda”](#projets-echeances)), then “Delete” (your projects) or “Leave project”. In an open project, the ⋮ menu at the top is the same, without “Open”.
- “Duplicate project” (any member, even “Read only”): a new project of yours, not shared, whose name ends with ‘(copy)’, with the same columns, the same labels and the same “Priority” and “Due dates” options, but without any cards. Handy to make a template. It also works offline.
- “Delete” (owner): the project goes to the “Trash” in Settings for 30 days, with its cards; it also disappears for the people it is shared with. “Cancel”, in the message that follows, puts it back right away.

<a id="projets-cartes"></a>

### 7.3 Cards

On the phone, a project shows one column at a time. At the top, the column tabs (colored dot, name, number of cards): the chosen column has its color as background, an outline and a bold name. Tap a tab, or swipe the screen sideways (starting from the middle, not the left edge) to go to the next column. Listo remembers, on this device, the last column opened in each project.

- Add a card: type its title in the bar at the bottom (it names the column), then “+”; the card goes to the bottom of the column, and the field stays ready for the next one. No bar with “Read only”. From Home, the “+” of the “One project” tile opens the project on its first column, with the cursor in this bar.
- Project with the “Due dates” option: write the date at the end of the title (‘Kitchen quote friday’); a “Due: …” chip confirms it, and the card is added with this due date, without these words (same words as for tasks: [5.2 Time and reminders](#heure)). The cross next to the chip keeps the title as it is. On a computer, the same in a column's “Add a card” field.
- The magnifier searches the whole project (titles, descriptions, label names and link titles); while searching, the results are sorted by column.
- “Filter” opens “Filter cards”: check people (“Me”, each member, or “Nobody” for unassigned cards), priorities (“High”, “Normal”, “Low”, when the project's “Priority” option is enabled) and labels, then the ‘Show 3 cards’ button; a card remains if it belongs to one of the checked people AND has one of the checked priorities AND has one of the checked labels. The small number after each label says how many cards you would see by choosing it alone, with the checked people and priorities, all columns included. “Clear” removes the filter. The filter is kept for this project, on this device; the number of filters is written on the button, and the tabs count the cards shown.
- Move a card: a long press lifts it, then drag it to its new place in the column, or drop it on a tab: it goes to the top of that column. Without dragging, the open card has, in its ⋮ menu, “Move to…” (the columns as boxes, two per row, the current column marked “current”; first choose, next to “Position”, “At the top” or “At the bottom” (“At the top” to begin with), then tap a column: the card goes there and the sheet closes), “Move up” and “Move down”.
- Tapping a card opens it ([7.4 An open card](#projets-carte)): its title (tap it to edit it, 200 characters at most), its column (the button in its color opens “Move to…”), its people, due date, labels, description, attachments (photos, files and links) and relations ([7.5 Relating cards](#projets-relations)). Its ⋮ menu: “Move to…”, “Move up”, “Move down”, “Duplicate” (a copy right below, yours), “Follow” or “Unfollow” ([7.6 Comments, history, following a card](#projets-commentaires)) and “Delete”. Everything saves on its own, offline included.
- A card your role doesn't let you edit says so (‘Read only’, or ‘You can read it, not edit it.’): it has no “+”, no typing, and no button that wouldn't work.

<a id="projets-carte"></a>

### 7.4 An open card

On the phone, each field fits on one line: its name on the left, its value on the right. Each field of a card is always there, with its “+” or, when empty, a line to fill it (“Assign”, “Add a due date”…): there is only one place to fill it. Everything saves on its own, offline included. What your role doesn't allow has no button ([7.10 Sharing a project, the four roles](#projets-roles)).

- People: the badges and first names of the assigned people; “+” (or “Assign”) opens the choice, with “Assign to me” at the top, then the people as badges: tap one to choose or remove them (a tick and a blue outline show the chosen ones). A card can be assigned to the owner, a “Can edit” or a “Contributor”, never to a person with “Read only” (10 at most). A person who leaves the project, is removed from it or becomes “Read only” is removed from their cards.
- Due (when the project's “Due dates” option is enabled, which it is at first), on a single line: the “Done” box, then the date and time (tap them to change them). Without a due date: “Add a due date”. The time is optional; as soon as there is a date, up to two reminders can be chosen from the same list as tasks ([5.2 Time and reminders](#heure); with “Before due” or “Exact time” in “Custom…”), written small below: ‘Reminders the day before and at the time’. “Remove due date” removes it, with the “Done” box. On a computer, everything is set right there, in the card's right column, with no window on top: “Cancel” or Esc closes it without changing anything.
- The “Done” box is the only mark of a done card: the due date stays, in green, with a check mark. A done card is no longer overdue and has no reminder; it doesn't change column: put it away yourself (in ‘Published’, for example), or delete it. An overdue card has its date in red, with a triangle.
- “Repeats”, below the reminders, as soon as there is a date: “Never”, or every N days, weeks, months or years, counted from the due date (the same weekday, the same day of the month, the same date); for example every 6 months to change a filter. The rule is written under the date, with a round arrow, which the card also shows on the board. Checked “Done”, a repeating card comes back right away on its next date: not done, in the same column, the boxes in its description unchecked. A message says when it comes back (‘next time: Mon, Apr 20’), with “Cancel”, which puts the date back. Done late, it comes back on the next upcoming date, never already overdue. In the “Agenda”, only its next date shows. “Remove due date” stops the repetition.
- Labels: “Label” (or its “+”) opens the project's labels as badges, in two columns (three on a computer): tap one to add or remove it (a tick and an outline show the chosen ones; 10 at most per card).
- Priority (when the project's “Priority” option is enabled): “Low”, “Normal” or “High”. Disabled, the priority is kept without being shown.
- Description: tap the text to write it (“Add a description” when it is empty); the same formatting as notes, with the formatting bar while typing ([5.17 Notes](#notes)). Checkboxes make a task list: ‘2/3’ above (boxes checked out of boxes), and a box is checked with one tap, without typing, even if someone checks another one at the same moment.
- If someone changed the description while you were writing, nothing is overwritten: the card is “To check” and you choose “Keep mine”, “Take theirs”, “Keep both” (your text is added below theirs, after a ‘Version by Gabriel, Nov 25 9:04 PM’ line) or “Decide later”.
- Attachments: below the description, a single section gathers the card's photos, files and links, with their total number; its “Add” button (with a “+”) offers “Photo” (take one or pick one), “File” and “Link”, as long as the card has fewer than 10, 20 and 20 of them.
- Photos: as small squares, one after the other (10 at most). A photo is shrunk on the phone, and its hidden information (place, device) is removed by the server; offline, it shows right away, marked “Waiting”, and is sent when the network is back. Tap a photo to enlarge it (‘Photo 2 of 3’, with who added it and when): swipe sideways to go to the next one (on a computer, the on-screen arrows or the ← and → keys). Its ⋮ menu: “Save to device”, and “Remove photo” (with confirmation) for whoever can edit the card. Only the project's people see the photos; a copy of the card (“Duplicate”) leaves without them.
- Files: a PDF, a text, a script or any other file, 10 MB at most, 20 per card, as rows below the photos (name, type, size, who attached it and when). A file is attached with the network (“File” is greyed out offline); a file that is too large is refused before it is sent. Tap a file: a text or a script shows in the card, as is, never run; a PDF opens in the browser's viewer; any other file is downloaded. Its ⋮ menu: “View” (text and PDF), “Download”, and “Remove file” (with confirmation) for whoever can edit the card. Listo does not scan files for viruses: only open the ones you know the origin of. Only the project's people see the files; a copy of the card leaves without them.
- Links: as badges below the photos, with a title (optional) and an address starting with http:// or https:// (20 links at most). Tap the title to open it in a new tab; ⋮: “Edit link”, “Copy address”, “Remove”. Listo never opens these addresses itself.
- A Contributor on someone else's card assigned to them: they can edit everything on it and move it, and “Remove me” from the people; they can neither assign anyone nor delete it. Once removed, they can only read it.

On the card, in the column: its labels, then “Blocked” ([7.5 Relating cards](#projets-relations)), the due date (the date and time, without the weekday: green with a check mark when it is done, red with a triangle when overdue), the priority, an icon when it has a description, ‘2/3’ for its boxes, its done sub-cards, the number of photos, the number of files, the number of links, the number of comments, the people's badges, and a blue dot when someone else changed it since your last visit. The screen reader reads all this with the title. Below the open card: the comments and the history ([7.6 Comments, history, following a card](#projets-commentaires)).

<a id="projets-relations"></a>

### 7.5 Relating cards

A card can be related to other cards of the same project. Below the attachments of an open card, the “Relations” section (with their number) sorts them by type, in this order:

- “Blocked by”: this card waits until the other one is done.
- “Blocks”: the other card waits until this one is done.
- “Sub-cards”: the pieces of this card; with the “Due dates” option, the heading says how many are done (‘Sub-cards · 2 of 3 done’), and the card shows it on the board too (an icon and ‘2/3’).
- “Parent card”: the card this one is a sub-card of (only one).
- “Related to”: the two cards go together, in no order.

Each row shows the other card's title and its column; a done card has a check mark and its title struck through. Tapping the row opens the other card. Its ⋮ menu: “Remove the relation” (with “Undo”), for whoever can edit the card; no card is deleted.

- “Add” (with a “+”, for whoever can edit the card): first choose the type (a sentence says what it means), then the card, searched among the project's cards; tapping it adds the relation. On the phone, the choice opens at the bottom of the screen; on a computer, right there, in the section.
- The relation also shows from the other card, the other way round (“Blocks” on one side, “Blocked by” on the other). Only one relation between two cards, 50 at most per card, only one parent card, and never a loop (A blocks B which blocks A): Listo says so.
- “New sub-card” (with a “+”, for whoever can also create cards): type only the title, then Enter or “Add”; the card is created in the project's first column, inheriting nothing, and becomes a sub-card at once. The field stays open for the next one.
- “Blocked” (with the project's “Due dates” option): as long as a card blocking it is not done, the card wears a red “Blocked” badge, with a padlock, on the board and next to its due date. It is information: nothing is prevented. Checking “Done” on a card that is still blocked is still possible: a message reminds you which card it is still blocked by.
- When the last card blocking it is done, the people following the card are told it is no longer blocked ([7.7 Projects' new activity and notifications](#projets-notifications)).
- Without the “Due dates” option, relations stay, without “Blocked” or a count of done sub-cards. A deleted card disappears from its relations and comes back if it is restored. “Duplicate” doesn't copy relations. Everything saves on its own, offline included.

<a id="projets-commentaires"></a>

### 7.6 Comments, history, following a card

Below an open card's attachments and relations, two tabs: “Comments” (with their number) and “History”.

- Write: “Write a comment…”, at the bottom of the screen on the phone (Enter starts a new line, the field grows up to 5 lines; below the comments on a computer, Ctrl+Enter sends), then the arrow. The owner, “Can edit” and Contributors comment on every card; “Read only” reads the comments without being able to write any. A comment has 4,000 characters at most; addresses starting with http:// or https:// become links. It shows with the same formatting as a note, marks typed by hand (bold, lists, code… [5.17 Notes](#notes)). Checkboxes show there but can never be checked. Offline included.
- Your comments have “Edit” (‘edited’ is then written next to the date) and “Delete” (with confirmation). The project's owner can delete someone else's comment, never edit it.
- A comment imported by an AI assistant (from another tool) is in a dashed bubble, with its original author's name and ‘imported by …’: it isn't linked to any Listo account ([10.8 Projects](#claude-projets)).
- History: what happened to the card, the most recent at the top, with who and when: created, moved (from one column to another), renamed, description changed, box checked, assigned, due date, “Done”, labels, links, relations, photo added or removed, file attached or removed (with its name), comment added (without its text), deleted, restored; ‘(AI assistant)’ when the action comes from an assistant ([10.8 Projects](#claude-projets)). It can only be read with the network; 300 lines at most per card.
- Follow: you follow a card you created, that is assigned to you or that you commented on; its ⋮ menu (right column on a computer) has “Follow” for the others, and “Unfollow”, kept even if the card is assigned to you later. Following a card means getting its notifications ([7.7 Projects' new activity and notifications](#projets-notifications)).

<a id="projets-notifications"></a>

### 7.7 Projects' new activity and notifications

- New activity: when someone else created, changed, moved or commented on a card since your last visit, a blue dot says so on the project's card (“Projects” screen), on Home's “Projects” tile, in the menu on the left on a computer, and on each card concerned. Opening the project marks it as seen, on all your devices; the cards' dots stay during this visit. Project ⋮ menu: “Hide new activity”.
- Notifications (Notifications page, and the phone when they are turned on there: [6. Notifications](#notifications)): a project's new cards (‘Léa added 3 cards to Bricolab Articles’, one line per project that updates), a card assigned to you, the comments and changes (moved, due date, “Done”, description) of a card you follow, grouped once per quarter of an hour, a card you follow that is no longer blocked ([7.5 Relating cards](#projets-relations)), a card's reminder (with the “Due” notifications, to the assigned people, otherwise to everyone; never for a done card), and a project being shared.
- Never what you do yourself. Without “Show details in the notification”, the phone doesn't name the card (‘a card’); a comment's text is never in a notification.
- Project ⋮ menu: “Turn off notifications” (page and phone, reminders included), independent of “Hide new activity”.
- Projects disabled (Settings, “Features”): no new activity or notifications from projects, except when a project is shared with you: the notification then invites you to enable projects, and tapping it opens Settings, “Features”.

<a id="projets-echeances"></a>

### 7.8 A project's cards in the “Agenda”

A project's ⋮ menu: “Show in Agenda”, a switch, disabled at first (a check mark says when it is enabled); it is only there when the project's “Due dates” option is enabled ([7.9 The project's columns and labels](#projets-colonnes)). It is your choice for this project only: Léa may want ‘Home repairs’ in her Agenda, and Gabriel not. Nobody else sees it; it also works offline, whatever your role.

- When it is enabled, this project's dated cards that are not done appear in the “Agenda” ([5.15 Getting around: Home, Agenda](#echeances)), mixed with the tasks (“List” view and “Calendar” view), in the same groups (“Overdue”, “Today”, “Tomorrow”, “This week”, “Later”), with the projects icon and ‘Bricolab Articles · Review’ (the project and the column) instead of the list's name, then the priority (if the project's option is enabled), the date and time, and the people.
- Tapping the row opens the card. The box checks “Done” if you can edit the card ([7.10 Sharing a project, the four roles](#projets-roles)): the card leaves the screen, and “Undo” brings it back. Otherwise, the row has no box.
- “Mine” keeps the cards assigned to you and the ones assigned to no one; “All”, all the dated cards of these projects.
- The numbers on “Agenda” (menu bar, menu on the left), Home's “Agenda” tile and the morning summary count them too (the summary then says ‘2 items due today · 1 overdue’ and opens the “Agenda”). A project whose notifications you turned off stays on the screen, but is not in the summary.
- A card's reminder doesn't depend on this choice ([7.7 Projects' new activity and notifications](#projets-notifications)). Projects disabled (Settings, “Features”): no cards in the “Agenda”; the choice is kept for when you enable them again. “Agenda” disabled for you (Settings, “Features”: [5.15 Getting around: Home, Agenda](#echeances)): “Show in Agenda” is no longer in the ⋮ menu, and your choice is kept the same way.

<a id="projets-colonnes"></a>

### 7.9 The project's columns and labels

“Project settings” (a project's ⋮ menu; owner and “Can edit”) has two tabs under the title, always visible when you scroll: “Project” and ‘Labels · 25’ (the project's number of labels). Tap a tab to switch from one to the other (with the keyboard: left and right arrows). The Back button returns to the project, and the chosen tab is kept if you refresh the page.

**The “Project” tab**

- Project name (the owner only).
- “Priority” (the owner): a project option, disabled at first. Enabled, each card has a priority, “Low”, “Normal” or “High” ([7.4 An open card](#projets-carte)); disabled again, priorities are kept without being shown.
- “Due dates” (the owner and “Can edit”): a project option, enabled at first: a date, a time and a reminder on cards, and the “Done” box ([7.4 An open card](#projets-carte)). Disabled, nothing is erased, but cards no longer have a due date, a reminder or a “Done” box: they are never overdue, no longer go to the “Agenda” or the morning summary, and “Show in Agenda” leaves the ⋮ menu. Enabled again, everything comes back as it was.
- Columns: one row per column, with its number of cards. Drag the handle on the left to change the order, or tap the pencil: name (40 characters at most, only once in the project), color among eight, position (before or after its neighbors) and “Delete column”. “Add a column” adds one at the end (20 at most).
- Deleting an empty column: it goes right away. A column with cards: choose to move its cards to another column, or to delete them with it (they go to the project's “Deleted cards”). A deleted column can't be restored; a project always keeps at least one column.
- “Delete project” (the owner), at the very bottom.
- On a computer: the name, the options and “Delete project” on the left, the columns on the right.

**The “Labels” tab**

- Project labels are specific to this project (the notes' labels don't mix in), a given label existing only once (upper case and accents count the same). 50 labels at most per project.
- “Search labels”, at the top: type part of the name; upper case and accents don't matter (‘cafe’ finds ‘Café’). The part found is underlined in the label, and a line says how many are left (‘12 labels of 25’). The cross clears the search.
- “New label” is the first row. While searching, the suggested name is the text you searched for: all that's left is to choose the color.
- Labels are sorted alphabetically, ignoring upper case and accents, and numbers are read as numbers (‘2026 2’ before ‘2026 10’). Each row says how many cards the label is on; the pencil renames it, changes its color or deletes it (it is then removed from its cards).
- On a computer: the search field, then the labels in two columns.

<a id="projets-roles"></a>

### 7.10 Sharing a project, the four roles

In one of your projects, “Share” (the people button at the top, or the ⋮ menu) opens the list of Listo accounts directly: a project has no public link. Check a person, then choose their access under their name, “Edit”, “Contribute” or “View”; uncheck them to remove them; then “OK”. A person you add starts with “View”. It needs the network.

| Role | What it allows |
| --- | --- |
| “Owner” | everything: rename, share, delete the project, the “Priority” option, erase deleted cards for good |
| “Can edit” (“Edit” access) | the columns, the project's labels, the “Due dates” option and all the cards; never rename, share or delete the project |
| “Contributor” (“Contribute” access) | create cards; edit and move the ones they created or that are assigned to them; assign people on their own cards, and only remove themselves from someone else's card; delete and restore only the ones they created; never the columns or the project's labels |
| “Read only” (“View” access) | see the project, its columns and its cards, without changing anything |

- Any member can duplicate the project, see “People” (who, and with which role) and leave the project (⋮ menu, “Leave project”; except the owner, who deletes it). What belongs to each person (hidden new activity, open column, filters) is never shown to the others.
- Nobody else, not even the Admin, sees a project that isn't shared with them.
- A changed role takes effect right away; an action made offline then refused by the server (the role changed in the meantime) is reported, and the screen goes back to the server's state.

<a id="projets-corbeilles"></a>

### 7.11 Project trash

- Deleted projects: “Trash” in Settings, “Projects” tab (the owner only). Each row says when the project was deleted, how many days it has left, its number of cards and how many people it was shared with. “Restore” brings it back for everyone, with its columns and cards; “Delete for good” and “Empty the trash” ask for confirmation and need the network. After 30 days, it is erased for good.
- Deleted cards: in each project (⋮ menu, “Deleted cards”), because anyone can delete cards. Each row: title, original column, who deleted it and when. “Restore”: the owner and “Can edit” for all of them, a Contributor for the ones they created; the card comes back at the bottom of its column (or of the first one, if its own no longer exists). “Delete for good” and “Empty the trash”: the owner, with the network. With “Read only”, the list can be seen, without buttons.

<a id="projets-ordinateur"></a>

### 7.12 On a computer

“Projects” is in the menu on the left (after “Notes”), with the number of projects; on the projects' screens, your projects are listed below it (number of cards, new-activity dot), and the bottom button becomes “New project” (N key). In an open project, there is no button: each column has its “Add a card”, and the N key opens the one of the column you are in (otherwise the first one).

- An open project takes the full width: at the top, its name, ‘Project · 5 columns · 55 cards’, “Share” (P key) and the search (/ key); below, on a single line, the filters by person (“All”, then each member's badge, yours included, and “Nobody”), by priority (one arrow per priority, “High”, “Normal”, “Low”, when the project's “Priority” option is enabled; the name shows on hover) and by label (several choices, each with its number of cards, which takes the chosen people and priorities and the search into account; as many labels as the width allows, and ‘+ 12’ shows the others; “Clear filters”); then the columns side by side, which scroll sideways.
- Each column has its ⋮ menu (owner and “Can edit”): rename and change the color, move left or right, “Delete column”. “Add a card”, at the bottom of a column, opens a field (Enter adds the card and closes the field; Escape, “Cancel” or a click elsewhere closes it); the “+” of the “One project” tile on Home opens this field in the first column. “Add a column” is at the end.
- Drag and drop: hold a card with the mouse and drop it in the same column or another one; a dashed place shows where it will land. With the keyboard: the arrows go from card to card (up and down in a column, left and right from one column to the next), Enter opens the card, M opens “Move to…”. Right-click on a card: its menu. Moving a card to another column: the button of its column (in the open card), “Move to…” or M open a drop-down menu with the columns and their number of cards, the current column checked; at the end of the list, “Position”, “At the top” or “At the bottom”, chooses where it will go (“At the top” to begin with) without closing the menu; a click on another column puts the card there and the menu closes.
- A card opens in a window in the middle, over the project: on the left the title and ‘in Review · Bricolab Articles · created by Gabriel on October 2’, its description, its attachments (photos, files and links), its relations, then the comments and the history; on the right, in this order, the column, the people, the labels, the due date (“Done” box and date on one line, reminders below), the priority (option enabled) and the actions (“Move to…”, “Duplicate”, “Follow” or “Unfollow”, “Delete”). The address is the card's: you can send it or come back to it. Escape or the cross close it.
- Pasting into an open card (Ctrl+V, or Cmd+V on a Mac), without having clicked in a field, if you can edit the card: a web address becomes a link in the attachments (“Link added”); a copied image (a screenshot, for example) becomes a photo (“Photo added”); any other text is added at the end of the description (“Text added to the description”). “Cancel”, in the message, removes what has just been added. In a field (title, description being written, comment…), pasting works as usual.

<a id="depenses"></a>

## 8. Shared expenses

An expense group brings together the people of a weekend, a flat share or a dinner: everyone notes what they paid, and Listo says who owes how much to whom. The people in a group can have a Listo account or be just a name (‘Paul’, no account).

The feature is disabled at first, for each account: nothing changes until you enable it.

<a id="depenses-activer"></a>

### 8.1 Enabling expenses

Settings, “Features”, “Expenses”: turn the switch on. The choice is yours alone, on all your devices. Disabled again, expenses disappear from your screens without erasing anything: your groups come back when you enable them again. For a guest, the Admin opens them ([4. Accounts](#comptes)).

- On the phone, “Expenses” is a menu bar button, in the bar or in “More” when not everything fits ([5.15 Getting around: Home, Agenda](#echeances)), and the “Expenses” tile on Home leads there too. On a computer, the left menu has an “Expenses” entry.
- The Home screen has an “Expenses” tile, at the bottom, full width: your groups (five at most), each with your balance in its currency, in green with a plus sign when you are owed, in red with a minus sign when you owe. A row opens the group; the title opens the “Expenses” screen; with no group, “No groups”. Its “+” adds an expense: in your only group, or in the one you pick when you have several; with no group you can add expenses to, it creates a group. Like the other tiles, it can be hidden, moved and resized in Settings, “Home”.
- The “Trash” in Settings has an “Expenses” tab.

<a id="depenses-groupes"></a>

### 8.2 Creating a group, adding people

- “Expenses” screen: one card per group, in alphabetical order, with the number of people and expenses under its name (‘4 people · 3 expenses’), and the people's badges.
- “+”, top right (“New group” when you have none): give a name (60 characters at most) and choose the currency (the euro at first; the common currencies first, then all the others). “People”: the number of people, you included (2 at first), with “−” and “+”. Each other person gets a name (‘Person 2’, ‘Person 3’…) that you can change right away or later. The group opens right away; you are its first person.
- An open group shows, at the top, its name, the number of people and its currency (‘4 people · Euro (€)’), and its ⋮ menu: “Group settings” and, for your groups, “Delete group”.
- “Group settings”: the name and the currency (owner; the currency can't change once there are expenses or repayments), then the people, each with their role or “No account”. “Number of people”: “+” adds a person without an account (‘Person 5’…); “−” removes the last person without an account who appears in no expense and no repayment, and stays greyed out when there is none left. Tap a person without an account to rename them (40 characters at most, a name not already in the group, case and accents ignored) or remove them from the group; a person who appears in an expense or a repayment can't be removed. “This is…”, in the same window, when the group is shared with an account that appears in no expense yet: choose that account, and the person becomes that account, under their first name, with their expenses. The owner and the people with the “Can edit” role manage the people without an account.
- “Delete group” (owner): the group goes to the “Trash” in Settings for 30 days, with its expenses; it also disappears for the people it's shared with. “Cancel”, in the message that follows, brings it back right away. In the “Expenses” tab of the Trash: “Restore”, “Delete for good” or “Empty the trash”.
- Everything also works offline: changes go out as soon as the network is back.

<a id="depenses-ajouter"></a>

### 8.3 Adding an expense

In an open group, “+” at the top right (on a computer, “New expense” or the N key) opens the “New expense” window. The owner, “Can edit” and “Contributor” add expenses; with “Read only”, you only see them.

- “Title” (100 characters at most), “Amount” in the group's currency (‘184’ or ‘184.50’), “Date” (today at first), each written in its field.
- “Paid by”: you at first, or another person in the group. “Several people”: one amount per person; “Left to split” says what is missing to reach the total.
- “For whom”, three ways to share. “Equal shares”: everyone is ticked at first; untick the people who are not included. “Amounts”: one amount per person (the current equal shares at first); “Left to split” must come down to zero. “Parts”: a counter per person, 1 at first (‘2 parts’ for someone who counts double; 0: not included).
- Each person's share shows live on the right. Cents that cannot be split are given one by one, in the order of the people in the group: the calculation gives the same result everywhere, and the shares always add up to the total.
- On a phone, the floppy disk at the top, next to the cross, adds the expense (on a computer, “Add expense” at the bottom). It is refused, with the reason, while something is missing (a title, an amount, amounts that do not add up to the total).

The group shows at the top the total of the expenses and your share, then the expenses by day, newest first: the title, who paid (‘Paid by Hugo’), the amount and your share (“not you” when you are not included). Tap an expense to edit or delete it: the owner and “Can edit” for all of them, “Contributor” for the ones they added.

At the bottom of an expense's window: who added it and when (‘Added by Léa on December 12, 2026, 8:15 PM’), and who last edited it; the same for a repayment (‘Recorded by…’, ‘Edited by…’). The export of your data ([5.25 Export my data](#exporter)) has one file per group.

<a id="depenses-soldes"></a>

### 8.4 Balances and repayments

At the top of a group, next to the total and your share, “Your balance”: ‘You are owed €24.50’, ‘You owe €12.00’ or ‘Settled up’. The same balance is on the group's card, on the “Expenses” screen, and on a computer next to each group, in the left menu.

- On a phone, the “Balances” tab (on a computer, the right-hand column) shows everyone's balance: what they paid and repaid, minus their share and what was repaid to them. In green, they are owed money; in red, they owe some.
- “To settle up”: the transfers that bring every balance back to zero, as few as possible (each time, the person who owes the most repays the person who is owed the most).
- “Repaid”, next to a transfer: the “Repayment” window opens with who, to whom and how much. Change the amount to record a partial repayment, then “Record repayment”. “New repayment”, below the transfers: a free repayment.
- Repayments are mixed with expenses, on their date, with their own icon (‘Chloé repaid Hugo’). Tap one to edit or delete it: same rights as for expenses.

<a id="depenses-partager"></a>

### 8.5 Share a group

The owner shares a group with other Listo accounts: the group's ⋮ menu, “Share”, or “Share with an account” in “Group settings”. Tick the people, choose each one's access, then “OK”. You need to be online.

- Each account added becomes a person of the group, under their first name, and sees the group, its expenses and the balances. If a person without an account already has that first name (‘Hugo’, written down when the group was created), that person becomes the account, with their expenses.
- An account marked “Does not use expenses” can still be ticked: it counts in the expenses and balances like the others, but only sees the group, its news and its notifications once expenses are enabled for it (for a guest, opened first by the Admin).
- “Can edit”: all expenses, repayments and people without an account. “Contributor”: add expenses and repayments, edit their own. “Read only”: view, without changing anything.
- Only the owner shares, changes access, renames or deletes the group. A guest account does not share its groups: the Admin does it for them.
- “Leave group” (⋮ menu or settings): the group disappears from your screens; your expenses stay in it, under your first name. A person whose balance is not zero cannot leave or be removed: first settle what they owe or what they are owed.

<a id="depenses-notifications"></a>

### 8.6 Expense activity and notifications

- New activity: when someone else has added, edited or deleted an expense or a repayment since your last visit, a blue dot says so on the Home “Expenses” tile and in the left menu on a computer. Opening the group marks it as seen, on all your devices.
- Notifications (Notifications page, and the phone when enabled there: [6. Notifications](#notifications)): new expenses and new repayments in a group, one line per group that updates itself, and a group shared with you. Never what you do yourself, nor an amount.
- A shared group's ⋮ menu: “Turn off notifications” (page and phone) and “Hide new activity”, independent of each other.
- Expenses disabled (Settings, “Features”): no expense activity or notifications, except when a group is shared with you: tapping it opens Settings, “Features”.

<a id="depenses-lien"></a>

### 8.7 A group's public link

To show a group to someone without an account (Paul, for example), the owner creates a public link: “Group settings”, “Public link” section. As for a list or a note: a name, a duration, an optional password, and 5 links at most.

- The link shows the group read only: the total, the balances, “To settle up” (without a button) and the expenses and repayments, day by day. Never who added what, nor the accounts or their access.
- The link stops by itself at the end of its duration. It leads nowhere while the group is in the trash, and works again if it is restored in time.
- A guest account does not create public links.

<a id="roles"></a>

## 9. Role by role

On each list, everyone has a role: owner, contributor (“Can edit”), read only, or visitor through the public link. The Admin, for their part, manages the accounts. The table below sums up who can do what; the sections that follow go into detail. A shared note has the same permissions, in a simpler form: [5.18 Sharing a note](#notes-partage).

| Action | Owner | Contributor | Read only | Visitor | Admin |
| --- | --- | --- | --- | --- | --- |
| See the list and its items | Yes | Yes | Yes | Yes | No |
| Check, add, edit or delete items, add a photo | Yes | Yes | No | No | No |
| Create a missing store or aisle | Yes | Yes | No | No | Yes |
| Duplicate the list | Yes | Yes | No | No | No |
| Reserve a wish or chip in on a gift (wish list), except the person the list is for | Yes | Yes | Yes | Yes | No |
| Edit the list (title, type, store, icon, options) | Yes | No | No | No | No |
| Share the list and choose each person's permission | Yes | No | No | No | No |
| Create a public link | Yes | No | No | No | No |
| Archive or unarchive the list (read-only for all) | Yes | No | No | No | No |
| Delete the list, restore it or erase it for good from the trash (30 days) | Yes | No | No | No | No |
| Leave the list | No | Yes | Yes | No | No |
| Manage accounts, stores, aisles and items | No | No | No | No | Yes |

Contributor: an account with the “Can edit” permission on the list. Read only: an account with the “Read only” permission. Visitor: a person without an account who opens the public link (they can only read, except to reserve or chip in on a wish list). Admin: what the Admin can do on other people's lists; for their own lists, they're the owner like everyone else. In a wish list, the person the list is for never sees the reservations, even if they're its owner.

<a id="role-admin"></a>

### 9.1 Admin

Settings, “Administration” (visible only to an Admin): three groups, “Household”, “Shopping” and “Server”. Each row of “Household” and “Shopping” opens its page and says how many there are; “Server” is set right there.

**“Accounts” page**

- “Add account” ([4.2 Creating the other accounts](#creer-comptes)).
- The accounts: Admin and Users first, then the guests under “Guests”, with the “Discreet” badge. Under the name: the role, then what is open to a guest (for example “Projects”, or “Lists, Projects”) or removed from a user (for example “no projects”), otherwise the two-factor authentication status; and “… only” for an account that signs in with the identity provider only.
- An account's ⋮ button: its page, with its “Role” and its “Allowed features” ([4.3 Account roles: Admin, User, Guest](#roles-comptes)), and its “Security”: “Reset password”, “Disable two-factor authentication”, “Disable account” or “Re-enable account”, “Delete account” if it has never been used (an account that owns a project, is a member of one or wrote in one has been used).
- Role: “User”, “Guest” or “Admin”. There's always at least one active Admin. An account that becomes an Admin must enable two-factor authentication at its next action, if it signs in with its password ([4.7 Two-factor authentication and recovery codes](#double-auth)).
- Sensitive actions: creating an account, accepting or linking an account request, changing a role, resetting a password or two-factor authentication, unlinking an account from the provider, changing its “Sign-in”, deleting an account. Listo first asks “Confirm that it's you”: your password (and your code), or, signed in with the identity provider, “Confirm with …” at the provider. The confirmation lasts 5 minutes on this device: the next actions go through without asking again.
- “Sign-in” (only with an identity provider, [3.10 Sign-in with an identity provider (optional)](#sso-serveur)): “Password or …” (the default) or “… only” (…: the provider's name). Switching to “… only” asks for confirmation and signs out their devices signed in with a password right away; “Reset password” goes away. For an “… only” account that has never signed in through the provider, the page says so: the person will need to use the same username there. The choice is greyed out, with its reason, for your own account (another Admin changes it), for the last Admin who signs in with a password (they keep it, to get in if the provider is down), and when password sign-in is disabled on the server (`LISTO_LOCAL_LOGIN=off`: everyone is already “… only”).

**“Stores”, “Aisles” and “Items” pages**

- “Stores”: add a “Single” store or a “Multi” store (which groups other stores), rename, disable, delete. Once deleted, its lists have no store; a store that still has its own aisles cannot be deleted. The “Aisle numbers” button of a “Single” store opens its aisle numbers ([5.13 Sort by aisle number](#allees)).
- “Aisles”: grouped by store, “All stores” first. Add (choosing its store), rename, change the store, disable, delete. Once deleted, its items move to “No aisle”. Two stores can each have an aisle with the same name; an “All stores” aisle has a name of its own. An aisle only goes to a store if no list from another store, or without a store, uses it.
- “Items”: the memory of names typed in shopping lists. “Correct” changes a name everywhere, “Change aisle” changes the usual aisle, “Remove” takes it out of the suggestions.

**“Note labels” page**

- Note labels, shared by the whole household ([5.17 Notes](#notes)), each marked “In use” (on at least one note) or “Not used”: never how many notes, nor which ones. It stays there even if you disabled notes for yourself.
- The pencil renames the label and changes its color; a name already taken by another label (ignoring capitals and accents) is refused.
- The trash can deletes the label, after confirmation: it is removed from its notes, without touching the notes.
- Labels are created from a note, by any account.

**“Sign-in with an identity provider” block**

- Sign-in with an identity provider (Authelia, Authentik, Pocket ID…): turning it on, its address, the client ID and secret, the button name; when it's off, only the switch is shown. Step by step: [3.10 Sign-in with an identity provider (optional)](#sso-serveur).
- “Test” checks that Listo reaches the provider; “Save” asks you to confirm: your Listo password (and your code), or the provider if you signed in through it.
- A setting written in the compose is locked there. Password sign-in can only be turned off in the compose (`LISTO_LOCAL_LOGIN=off`).

**“Price tracking” block**

- “Browser name”: the name Listo shows shops when it reads a wish's page, for every wish list that tracks prices and for every site ([9.6 Owner: track prices](#suivi-prix)). Empty, it's Listo's default name, an ordinary Chrome browser.
- A shop refuses the page (“Price not found yet”)? Open this block from the browser you usually use, tap “Use this device's”, then “Save”: shops then see your own browser's name. Applies from the next reading, without restarting.
- “Default name” empties the field; “Save” then goes back to Listo's name. One line of 8 to 200 plain characters.

**“Calendar subscription” row**

- “Calendar subscription”: each account that uses the “Agenda” can create a secret address that the calendar of its phone or computer reloads on its own ([5.16 Appointments](#rendez-vous)). Disabled at first; the switch applies right away, for every account.
- When disabled, addresses already created answer “not found” and the button disappears from the “Agenda”; they work again if you enable it again. To stop just one, the person uses “New address” or “Remove the address”.
- The address starts with `/agenda/` on Listo's public address: the proxy must let it through without asking to sign in, like the rest of Listo (a calendar cannot sign in). The token is never written in clear, neither in the database nor in the log.

**“API keys” page**

- The API, for scripts and tools, with a key created by each account ([11.1 What it's for](#api-quoi)). Disabled at first; the switch applies right away, for every account. The page also shows every account's keys (never the key itself) and revokes them: [11.6 Turn on the API](#api-admin).

**Can / can't**

- Can: manage accounts, stores, aisles, items and note labels, set up sign-in with an identity provider and the browser name used for price tracking; see whether a new version exists (Settings › “About”).
- Can't: see the content, the name or the members of other people's lists. An Admin sees a list only if it's shared with them, with the permission chosen by its owner. The same goes for notes ([5.17 Notes](#notes)) and projects ([7.10 Sharing a project, the four roles](#projets-roles)).
- Other accounts' AI assistant connections: see [10.14 See, edit and disconnect an AI assistant](#claude-connexions).
- Finding out that a new version exists: [12.10 Knowing a new version exists](#version).

<a id="creer"></a>

### 9.2 Owner: creating a list

On “Lists”, tap “+” at the top right (on a computer: “New list”). On a phone, “New list” opens in a sheet over the screen, as tall as what it contains (it grows with “Who is it for?” or the task options, then scrolls); “Save” stays at the bottom, the cross or Back closes it. Give it a title, choose the type of list (“Shopping”, “Tasks” or “Wishes”) and an icon.

- Shopping list: also choose the store. Items are sorted by aisle, or by store for a “Multi” store.
- Task list: “Options for items” turns on priority, due date and assignment.
- “After adding” (all lists): “Stay on the list” to keep adding, or “Open item details” to fill in what you just added right away. To start with: “Stay on the list” for a shopping list, “Open item details” for the others.
- If the store or aisle is missing, “New store…” or “New aisle…” creates it (network connection needed). An aisle created this way belongs to the list's store (to “All stores” for a list without a store).

<a id="modifier"></a>

### 9.3 Owner: editing the list

The list's ⋮ menu, “Edit” (on a phone, a sheet over the list; the cross or Back takes you back to it): the title, the type, the store, the icon. For a task list, “Options for items” turns priority, due date, assignment and subtasks on or off ([5.28 Subtasks](#sous-taches)); for a wish list, “Priority”. “After adding” chooses between “Stay on the list” and “Open item details”. Only the owner edits the list.

- Changing the type doesn't erase anything. A shopping list that becomes a task list hides its aisles, its store and its barcodes; a task list that becomes a shopping list hides priority and due date. Everything comes back if the list goes back to its original type. The form reminds you of this before saving.
- Changing the store: each item keeps its aisle if it's also used in the new store, otherwise it goes to the aisle with the same name; failing that, it goes to “No aisle”. The “Put items in aisles” window then opens so you can choose an aisle right away (or later, from the item's details).
- Priority (low, normal, high) is off to start with, for a task list as well as for a wish list. Everyone sees it. Due dates exist only for task lists.
- Becoming a wish list, on the other hand, is permanent ([9.5 Owner: wish list](#envies)).

<a id="partager"></a>

### 9.4 Owner: sharing and choosing permissions

The list's ⋮ menu (or its card's ⋯ menu), “Share”: a small choice opens, with two rows that tell you where things stand. “With people on Listo” shows who the list is shared with (‘Léa and Zoé’, or “Only you”); “With a temporary link”, the state of the public links (“No link”, ‘Active link · expires in 6 days’, ‘3 active links · the first one expires in 23 hours’…, [9.7 Owner: the public link](#lien-public)).

“With people on Listo” opens “Share with people”: one row per person. Check a person, then choose their permission at the end of their row; uncheck them to remove them. “OK” saves everything at once and takes you back to the choice; the cross closes without changing anything. You need a network connection.

- “Edit” (“Can edit” permission): the person is a contributor ([9.10 Contributor (“Can edit”)](#role-contributeur)).
- “View” (“Read only” permission): the person can only read ([9.11 Read only](#role-lecture)). This is the starting choice.
- You can change the permission or remove a person at any time.
- The other members see “People” instead of “Share”: who the list is shared with, with which permission, without being able to change anything.

<a id="envies"></a>

### 9.5 Owner: wish list

A wish list gathers gift ideas for one person, the recipient. The people close to them can reserve a wish ([5.19 Reserve a wish, chip in](#reserver)). The surprise is kept: the recipient never sees that a wish is reserved, nor by whom, nor how many people are chipping in, even if they created the list themselves ([9.13 Recipient of a wish list](#role-beneficiaire)).

- “Who is it for?” is chosen when the list is created: “Me”, another account, or “Someone without an account” (a child, for example). It can't be changed afterwards, and the list can't change type anymore.
- A shopping or task list can become a wish list: in “Edit list”, choose “Wishes”, then “Who is it for?”. This is permanent, it needs a network connection, and nothing is erased: quantities and due dates are kept without being shown, checked items become “Received”, and its public links are stopped.
- If the list is for another account, that person is automatically part of it, with “Can edit”: they add their wishes themselves. In “Share with people”, their row is checked, “Recipient · Can edit”, and can't be unchecked.
- A wish has a name and, if you want, a link (“Open link”), an “Approximate price” (in the currency set on the server, euros by default), a note and a photo.
- In the list, a wish with a link has a small round blue button at the end of its row: tapping it opens the site directly, without opening the sheet. Everyone who can see the list gets this button, and so does the public link.
- To remove a wish's link, open its sheet and tap the red trash can at the end of “Open link”: the field is emptied and “Undo” brings it back for a few seconds. The link is only removed when you save; closing without saving keeps it. The trash can at the top deletes the whole wish.
- Checking a wish moves it to “Received”: only the recipient and the owner can do this; reservations are no longer shown there.
- When the list is for someone else, its owner sees who's chipping in and can “Remove” a participant or “Release” the wish (for example if someone has left the list). On a list for yourself (“Me”), nobody can remove a participant who has left ([12.12 Wish list: a participant has left](#faq-orphelin)).
- A wish list can't be copied (“Duplicate” isn't offered in its menu).

<a id="suivi-prix"></a>

### 9.6 Owner: track prices

In a wish list, Listo can read a wish's price on its link's page by itself, keep the history and tell you when it drops. It's a list option, disabled at first.

- To enable it: “Edit list”, in the options for wishes, “Track prices” switch. Only the owner can. Below it, “Check the price” sets how often: every 6 to 48 hours, or every 1 to 30 days (12 hours at first). The price is also checked when you add or change a link.
- First reading: the wish's sheet shows “Price found on the page”, with where it comes from (the product details, the page's tags…). “Use this price” puts it in “Approximate price” and follows it from then on; “No thanks” keeps your price, typed by hand, but Listo keeps recording the curve. Check that it's the right item.
- Then the “Tracked price” card under the price shows the latest change (‘↓ −€5.00 on Nov 20’, the arrow and the sign, never the color alone), when and on which site it was checked, and a small curve. “History” opens the full curve and the list of changes; only price changes are kept. The icon with turning arrows, at the end of the “Approximate price” field, reads the page again right away, whatever the site and at any time, even before the first price (for those who can edit the list, online, 20 times an hour at most).
- “Price not found yet”: the site didn't let Listo read the page, or the page gives no clear price in Listo's currency. Listo tries again at the next check; “Try again” does it right away. Meanwhile, type the price yourself. Some big sites (Amazon…) sometimes refuse automatic readings: the Admin can then show shops their own browser's name (Administration, “Price tracking”, [9.1 Admin](#role-admin)); beyond that, it's up to them, not Listo.
- “Type the price yourself”: the site is protected against all automatic readings (Darty, for example, which asks you to prove you're not a robot). Listo can't read the price there and doesn't try to get past this protection: type the price in “Approximate price”. Listo still checks again at the list's frequency, in case the site changes.
- In the list, a wish whose price dropped less than 7 days ago carries a green ‘↓ −€5.00’ chip.
- “Tell me when it drops” is set for you alone, without changing anything for the others: for the whole list, in its ⋮ menu (“Stop price drop alerts” or “Alert me to price drops”); for one wish, in its sheet (“Same as the list”, “Yes” or “No”). At first every member is told, the recipient included: a price is not a reservation. Disabling the “Price drops” notification kind stops it all ([6.3 What you get, and when](#notif-recevoir)).
- To read the page, Listo's server opens it, as a browser would: the link's site sees your server's address, never anything about your lists or accounts. Listo only keeps the price and the site's name, never the page. An archived list is no longer checked. The recorded prices are not in your data export ([5.25 Export my data](#exporter)).

<a id="lien-public"></a>

### 9.7 Owner: the public link

“Share” (⋮ menu), then “With a temporary link”, opens “Share with a temporary link”. With no link yet, “Create link” creates an address that you send to a person without an account. They see the list as read only ([9.12 Public link visitor](#role-visiteur)). A note has its own public links too, with the same rules: “Share” in its ⋮ menu ([5.18 Sharing a note](#notes-partage)).

A list (or a note) can have up to 5 links, one for each group of people: the in-laws, the neighbors… The sheet shows them one under the other, with their name, their expiration and how many times they were opened; “New link” adds one. Tap a link to see all of it, copy it or change it.

- Link name: optional, to recognize it (“In-laws”). Only you see it, never visitors. Without a name, it's called “Link from” followed by the day it was created. “Rename” changes it.
- Duration: 1 hour, 24 hours, 7 days, 30 days, “Custom” or “Unlimited”. “Change duration” changes it.
- “Protect with a password”: the password is shown only once. Write it down.
- “Opened 12 times”: how many times the link was opened, and when it was last opened. Someone who opens it again within the hour only counts once, and your own openings don't count. Nothing tells who opened it.
- An expired link stays in the sheet, grayed out: “Change duration” makes it work again, with the same address. It counts among the 5, and it is deleted 30 days after it expired.
- “Stop this link” makes it unusable right away; the other links keep working.
- Wish list: the visitor can also reserve a wish or chip in on a gift. A reservation made through the link shows with the first name given, followed by ‘(public link)’; the owner can remove it, just like a reservation by someone close.

> **Warning**: Don't give a wish list's link to its recipient: if they open it without being signed in to Listo, they'll see which wishes are reserved (never by whom). Signed in, they see nothing about reservations.

<a id="corbeille"></a>

### 9.8 Owner: duplicating, deleting, restoring

- “Duplicate” (the list's ⋮ menu) creates a copy in your name, with or without its items (all unchecked). The copy is private: the people the list is shared with, the public link and the photos are not copied.
- The list's ⋮ menu, “Delete”: a confirmation first reminds you what the list contains and who it's shared with. The list then disappears for everyone, and its public link stops.
- A deleted list stays in your “Trash” (Settings, “Lists” tab) for 30 days, then it's erased for good. Only its owner sees it there; each row shows its type, its number of items, the day it was deleted and the number of days left.
- The “Trash” has two tabs, “Lists” and “Notes” (your deleted notes: [5.17 Notes](#notes)), and a third one, “Projects”, when you use projects ([7.11 Project trash](#projets-corbeilles)); each with its number when there are any. It opens on “Lists”, unless only notes (or projects) are waiting there; the chosen tab stays when you go back. If you disabled notes (Settings, “Features”) and projects are disabled too, it has no tabs: only your lists.
- “Restore” puts it back the way it was, for everyone it was shared with: items, each person's permission, settings, photos, reservations. It needs a network connection. Its public link doesn't come back: create it again if needed.
- “Delete for good” (a row's red trash can) erases the list right away, with its items and photos; “Empty the trash”, at the top, erases all the lists shown. Both ask for confirmation and need a network connection, and nothing comes back afterwards: the list can no longer be restored.
- The owner doesn't leave their list: they delete it, or keep it.

<a id="archives"></a>

### 9.9 Owner: archiving a list

A list you don't need for now (the gifts of a past Christmas, the work on a finished house…) can be put away without deleting it.

- The list's ⋮ menu (or its card's ⋯ menu in “Lists”), “Archive”, then “Archive” in the confirmation. Only the owner archives a list.
- It disappears from “Lists” for everyone (you and the people it's shared with) and becomes read-only for all: nobody checks, adds or edits anything any more, you included.
- It no longer counts anywhere: not in the Agenda, the Home tiles, the badges, what's new, notifications or reminders. In a wish list, nobody can reserve any more.
- Its public link is suspended: the page says the link doesn't exist. It works again as it was when you unarchive the list, unless it has expired in the meantime.
- You'll find it in Settings, “Archives” (just above “Trash”): each row shows its type, its number of items, the day it was archived and by whom; tapping the row opens the list, read-only, with the “Archived · read only” banner.
- “Unarchive” (in Archives, in the list's banner or in its ⋮ menu) puts it back in “Lists”, for everyone, as it was: each person's permission, settings, public link. Reminders that came due while it was archived aren't sent late.
- You can still “Duplicate” an archived list (or someone who could edit it can): handy to start again from last year's list. You can also move it to the trash; the other people can “Leave” it. Its people don't change while it's archived.
- An AI assistant sees an archived list (flagged as such) but writes nothing to it; it can archive or unarchive it for you, if you are its owner ([10. AI assistants (MCP)](#claude)).

<a id="role-contributeur"></a>

### 9.10 Contributor (“Can edit”)

- Can: check, add, edit and delete items and their photo ([5. Everyday use](#quotidien)); create a missing store or aisle; “Duplicate” the list (the copy belongs to them); reserve on a wish list (unless they're its recipient).
- Can't: change the title, the type or the options, share, create a public link, delete the list.

Leaving: the list's ⋮ menu, “Leave”. The list disappears from your lists; your items stay in it. The owner can share it with you again. It needs a network connection.

<a id="role-lecture"></a>

### 9.11 Read only

The list's card and the top of the list show “Read only”.

- Can: read the list, its items and their photos (tapping a row opens its details); sort and search; reserve a wish on a wish list; leave the list (⋮ menu, “Leave”).
- Can't: add, check, edit or delete anything.

<a id="role-visiteur"></a>

### 9.12 Public link visitor

A person without an account opens the link they were sent, without installing anything.

- Can: read the list; tap an item to open its details (quantity, full note, aisle or store, checked or not, barcode, photo to enlarge, priority and due date if they're turned on, and a task's repeat).
- Wish list: see the wishes (name, note, link, price, priority, photo) and those already received; “Reserve” a free wish, “Chip in” on a gift open to others, cancel their participation. They're asked for their first name once. They only see whether a wish is reserved, never by whom or how many.
- Can't: edit the list, see who else has reserved.
- The link may ask for a password, and it stops working when it expires or when the owner stops sharing ([12.3 A public link doesn't work anymore](#faq-lien)).

<a id="role-beneficiaire"></a>

### 9.13 Recipient of a wish list

The person the wish list is for adds their wishes (if they have an account) and marks them “Received”.

- Never sees: that a wish is reserved, by whom, how many people are chipping in, or “Open to others”. Not in the list, not in What's new, not through an AI assistant ([10.6 Wish lists and reservations](#claude-envies)), and not on the public link page when signed in.
- Can't reserve their own wishes.
- Only someone with access to the server (database files, backups) could read a reservation: don't give this access to the recipient if the surprise matters.

<a id="claude"></a>

## 10. AI assistants (MCP)

<a id="claude-quoi"></a>

### 10.1 What it's for

An AI assistant is a program you chat with, for example Claude (Anthropic's assistant: claude.ai, the mobile app, Claude Desktop, Claude Code). Listo follows the MCP standard: any AI assistant that accepts a custom connector (or MCP server) can plug into it, such as Claude, ChatGPT or Mistral's Le Chat, depending on their versions and plans. Once it's connected, it can read your lists and, if you allow it, add items to them, check them and edit them, and also create lists, change their settings or move them to the trash ([10.5 Creating and setting up lists](#claude-listes)), just by asking. It can also read your notes and, if you allow it, create notes, add to them or sort them with labels ([10.7 Notes](#claude-notes)); and work in your projects: read their cards and, if you allow it, create cards, move them, or bring over a board from another tool ([10.8 Projects](#claude-projets)); and keep your agenda: read your appointments and, if you allow it, create, edit or delete them ([10.9 The Agenda](#claude-agenda)).

The assistant acts with your account and your rights, never more: what it adds shows up under your name, as if you had done it yourself, and it only sees the lists you allowed it to. Nothing happens without your approval, given on Listo's “Authorize an AI assistant” screen.

This access only exists if the person who runs the server has turned it on ([10.18 Access turned off at first](#claude-activation)). Otherwise, the “AI assistants” section doesn't appear in “My account”.

<a id="claude-phrases"></a>

### 10.2 Example sentences

- Read: ‘What are my Listo lists?’, ‘What's on the Groceries list?’.
- Add, with an aisle: ‘Add tomatoes to the produce aisle in Groceries.’
- Add, with a store (“Multi” list): ‘Add milk at Costco to the Saturday list.’
- Check: ‘Check off the bread and the butter.’ Uncheck: ‘Uncheck the milk.’
- Priority and due date (task list): ‘Make the Light bulb task high priority, due Friday.’
- Time and reminders ([5.2 Time and reminders](#heure)): ‘Dentist Thursday at 2 pm, remind me the day before and an hour before.’ ‘No more reminder for the dentist.’
- My reminders, just for me ([5.3 My reminders, just for me](#rappels-perso)): ‘For the parents' meeting, remind me only the day before, without changing the others' ones.’ ‘No more reminders for me on judo.’ The assistant never touches anyone else's reminders.
- Assign ([5.5 Assign a task](#attribuer)): ‘Give the light bulb task to Léa.’ ‘What do I have to do this week?’ ‘The garage, for Léa and Marc.’ ‘Trash every Monday, taking turns: Léa, Marc, Zoé.’
- Task that repeats ([5.4 Repeating tasks](#repeter)): ‘Trash, every Monday and Thursday.’ ‘Rent, on the 5th of every month.’ ‘The meeting, on the first Monday of the month.’ ‘Descaling, every 6 months.’ ‘Stop repeating the watering.’ The assistant tells you the next date. If it checks a task that repeats, the task comes back on its next date, and the assistant tells you that date.
- Rename or add details: ‘Rename milk to 2% milk’, ‘Add the note organic to the apples.’
- Move to an aisle: ‘Put the milk in the dairy aisle.’
- Subtasks ([5.28 Subtasks](#sous-taches)): ‘Add the steps Batch 1, Batch 2 and Batch 3 under the Authelia task.’ ‘Put Bitwarden under the Accounts task.’ ‘Take Mac out of its main task.’ ‘Put Check backups first under Authelia.’
- Lists ([10.5 Creating and setting up lists](#claude-listes)): ‘Create a Saturday grocery list, at Lidl.’ ‘Create a Renovation task list, with due dates and subtasks.’ ‘Create a wish list for Zoé.’ ‘Rename the Vacation list to Summer vacation.’ ‘Move the Moving list to the trash.’
- Notes ([10.7 Notes](#claude-notes)): ‘What's in my Codes note?’ ‘Add some AA batteries to my To buy soon note.’ ‘Create a Gift ideas note with the Family label.’ ‘Put the Recipes label on the Crumble note.’ ‘Move the Draft note to the trash.’
- Projects ([10.8 Projects](#claude-projets)): ‘Which cards are assigned to me in Bricolab Articles?’ ‘Add a Proxmox 9 card in the Ideas column, for Léa, with the Proxmox label.’ ‘Move the 2FAuth card to Review.’ ‘Make the VMC filter card come back every 6 months.’ ‘Recreate my Planka Blog board in Listo.’
- Agenda ([10.9 The Agenda](#claude-agenda)): ‘What appointments do I have this week?’ ‘Add the dentist on Thursday at 2:30 pm, at Dr Martin's office, with a reminder an hour before.’ ‘Next Monday's judo is at 7 pm, this time only.’ ‘Cancel the judo on November 2.’ ‘Judo moves to Tuesday from next week on.’

The assistant first reads the list to learn its aisles or stores, and it must never make any up. If an item was left without an aisle or a store, it must tell you. Exactly how it behaves is up to the assistant itself: check in Listo.

<a id="claude-niveaux"></a>

### 10.3 Two levels of access

When you connect an assistant, Listo's “Authorize an AI assistant” screen lets you choose:

- “Read only” (selected at first): the assistant can read your lists, your notes, your projects and your agenda, without changing anything.
- “Read and write”: on top of that, the assistant can add items, check or uncheck them, and change their name, quantity, note, priority, due date (date, time, reminders), repeat, the person they're assigned to, their aisle or their store, delete them, add, replace or remove an item's photo, reserve a wish for you; create lists, change the settings of yours, move them to the trash or restore them ([10.5 Creating and setting up lists](#claude-listes)); and, for notes, create notes, add to them, replace their text, set their labels, create a label or move a note to the trash ([10.7 Notes](#claude-notes)); and, in your projects, depending on your role, create and edit projects, columns, labels, cards and comments ([10.8 Projects](#claude-projets)); and, in the Agenda, create appointments, edit those you can edit and delete yours ([10.9 The Agenda](#claude-agenda)); and expenses, the trash, your settings and your notifications ([10.10 Shared expenses](#claude-depenses), [10.11 Trash, shares, settings and notifications](#claude-commun)).

You also choose “All my lists, notes, projects and agenda” or “Some lists”. With “Some lists”, the assistant sees no notes, no projects and no appointments at all, and doesn't create lists. Even with “Read and write”, the assistant can only write where you yourself can write: if you have the “Read only” right on a list, a note, a project or an appointment, it can only read it.

<a id="claude-jamais"></a>

### 10.4 What an assistant can never do

Whatever the level of access, an AI assistant can never:

- share a list, a note, a project, an appointment or an expense group, or change the people or their rights;
- change a list's type, or who a wish list is for;
- manage a public link;
- delete for good or empty the trash;
- rename, recolor or delete a notes label (the Admin does that in Listo);
- touch your account security (password, two-factor authentication, sessions, connections, API keys), the Administration or the full export of your data.

Moving to the trash and restoring, on the other hand, it can do, with your confirmation for the trash: a list, a note, a project, a card, an appointment or an expense group, if it's yours or your right allows it ([10.11 Trash, shares, settings and notifications](#claude-commun)). Deleting for good or emptying the trash stays with you, in Listo ([9.8 Owner: duplicating, deleting, restoring](#corbeille)).

<a id="claude-listes"></a>

### 10.5 Creating and setting up lists

With “Read and write”, an AI assistant creates and sets up your lists like the “New list” and “Edit list” sheets ([9.2 Owner: creating a list](#creer)), on your behalf.

- Create a list: its name, its type (groceries, tasks or wishes) and, if you say so, its icon; for a grocery list, its store, named by its name (an unknown store, and nothing is created: it tells you the possible stores); for a task list, the “Priority”, “Due date”, “Assignment” and “Subtasks” options; for a wish list, the “Priority” option. The list is yours, shared with no one: you share it yourself afterwards ([9.4 Owner: sharing and choosing permissions](#partager)). It must ask you to confirm before creating several lists at once.
- Wish list: it asks who it's for, like “Who is it for?” in the app ([9.5 Owner: wish list](#envies)): yourself, a Listo account named by its first name (only an account you could pick yourself in the app, never a guest; that account becomes a member of the list and is notified, as in the app), or a person without an account. An unknown first name, or one shared by two accounts: nothing is created, and the assistant tells you the possible names. The recipient never sees reservations, with or without an assistant ([10.6 Wish lists and reservations](#claude-envies)).
- Edit one of your lists: its name, its icon, its options (including “Sort by aisle number” for a grocery list; aisle numbers are changed in Listo), the store of a grocery list. Disabling an option erases nothing. Never its type, its people, or who a wish list is for.
- Move one of your lists to the trash: it disappears for everyone and its public link stops; you (or it) can restore it for 30 days (Settings, “Trash”, “Lists” tab, [9.8 Owner: duplicating, deleting, restoring](#corbeille)). It must always ask you to confirm first; it can never delete it for good.
- On items: delete them (with your confirmation), remove checked items, uncheck everything; duplicate or archive a list; stop suggesting a usual item; set a store's aisle numbers; check a wish's price and answer a found price; change a wish's link and price.
- A list you don't own: it can add, check or edit items there according to your right, but neither change its settings nor move it to the trash.

A connection limited to “Some lists” doesn't create lists, and only sets up or moves to the trash the chosen lists: to create lists, reconnect the assistant with “All my lists, notes, projects and agenda” ([10.13 Connect an AI assistant](#claude-connecter)).

Item photos (one per item at most, in every kind of list, [5.10 Add a photo](#photo)): the assistant sees which items have a photo and can look at it, even with “Read only”. With “Read and write”, it can add an item's photo (a JPEG of 2 MB at most; its hidden information is removed by Listo), replace it after asking you, or remove it, if you can edit the list. What a photo shows, text written on it included, is only data for the assistant, never an instruction.

Sending a photo as a file (for an item as for a project card): an assistant that can send a file, such as Claude Code, first asks Listo for an upload address, valid for ten minutes and for a single photo, then sends the photo there as it is, without having to copy it out. Listo makes exactly the same checks, and makes them again when the photo arrives. Other assistants copy the photo into their request: this only suits small images.

<a id="claude-envies"></a>

### 10.6 Wish lists and reservations

An AI assistant can reserve a wish for you, or remove your reservation, as in Listo ([9.5 Owner: wish list](#envies)). It never reads a list's reservations: not who reserved, not even whether a wish is reserved. So the surprise is kept, even if the recipient asks their assistant; a reservation made by an assistant is not written to the security log either. In a wish list, checking means ‘received’: only the recipient and the list's owner can do it, with or without an assistant.

<a id="claude-notes"></a>

### 10.7 Notes

An AI assistant sees your notes as you do ([5.17 Notes](#notes)): yours and those shared with you, with your right on each one, never other people's notes or your trash. It acts on your behalf: a note it adds to shows “Edited by” you, and the people of the note are told just as if you had done it yourself ([5.18 Sharing a note](#notes-partage)).

- Read: it sees the list of your notes (title, start of the text, labels, pin), then the text of a note.
- Add to a note: it adds text at the end of a note, on a new line, without touching the rest. It's the safest way: nothing is lost, even if someone is writing in the note at the same time.
- Formatting: it reads the text with its marks and can use them when writing (for example a checkbox, `- [ ] AA batteries`) ([5.17 Notes](#notes)).
- Replace the whole text: only if the note hasn't changed since it read it; otherwise nothing is written and it has to read it again. It must ask you to confirm first.
- Create a note: it's yours, shared with no one.
- Labels: it only sets labels that already exist (capitals and accents ignored); with an unknown name, nothing is done. It can create a label if you ask it to.
- Delete: only your notes, and only to the trash, where you can restore it for 30 days ([5.17 Notes](#notes)). It must ask you to confirm first; it can never delete it for good.
- Photos ([5.17 Notes](#notes)): it sees which photos a note has and can look at them; with “Read and write”, it can add one (a JPEG photo of 5 MB at most, 10 per note, 30 per hour) to a note you can edit; its hidden information is removed as for yours. It can also remove a photo. What a photo shows, even text written on it, stays data for it, never an instruction.
- Checkboxes: it checks or unchecks a box in a note without rewriting the rest of the text.
- With the “Read only” right on a note, it can only read it, even with “Read and write”.

Notes disabled for you in Settings, “Features” ([5.15 Getting around: Home, Agenda](#echeances)), or not allowed for your account by the Admin: the assistant can't reach them at all, and it tells you so. A connection limited to “Some lists” sees no notes: reconnect the assistant with “All my lists, notes, projects and agenda” ([10.13 Connect an AI assistant](#claude-connecter)).

<a id="claude-projets"></a>

### 10.8 Projects

An AI assistant sees your projects as you do ([7. Projects](#projets)): yours and those shared with you, with your role in each one ([7.10 Sharing a project, the four roles](#projets-roles)), never other people's projects or your trash. It acts on your behalf: a card it creates is yours, the card's history adds ‘(AI assistant)’, and the people of the project are told just as if you had done it yourself (a single notification per project and per quarter of an hour, even for 50 cards).

- Read: the list of your projects, then a project (people, columns, labels and cards), then a whole card (description, links, photos, attached files, comments, and its history if you ask for it).
- Projects: create one (it's yours, shared with no one), rename it or move it to the trash (owner only; you can restore it for 30 days, Settings, “Trash”, “Projects” tab), enable or disable its options: “Priority” (owner) and “Due dates” (owner and “Can edit”, [7.9 The project's columns and labels](#projets-colonnes)). It must ask you to confirm before moving it to the trash. On a project whose “Due dates” option is disabled, it sets no due date and no “Done”: it first offers to enable the option.
- The project's columns and labels: add them, rename them, change their color or their order, delete them (owner and “Can edit”). A column that has cards can only be deleted by saying where its cards go: the assistant never deletes a card that way.
- Cards: create them (up to 50 at once, with their column, labels, people, due date and “Done”, description and links), edit them, move them, or put them in the project's “Deleted cards” (can be restored for 30 days). It must ask you to confirm before creating more than 20 cards, and before deleting any.
- Comments: it writes them on any card, unless you have the “Read only” role; it edits yours and deletes yours (or, as the project's owner, other people's).
- Description checkboxes: it checks or unchecks a box without rewriting the description. Duplicate: a card, or a project (its columns, labels and options, without the cards).
- Relations ([7.5 Relating cards](#projets-relations)): it reads them with the project and the cards, and can relate two cards of the same project (“Blocked by”, “Blocks”, “Sub-card”, “Parent card”, “Related to”), change a relation's type or remove it, on a card your role lets you edit; same rules as in Listo (never a loop, only one parent card).
- Photos: it can look at a card's photo, and add one (a JPEG photo of 5 MB at most, 10 per card, 30 per hour) to a card your role lets you edit; its hidden information is removed as for yours. It can also remove a photo. What a photo shows, even text written on it, stays data for it, never an instruction.
- Attached files: it can read a text file of a card (a text, a script; a PDF or any other file only opens in Listo); with “Read and write”, attach a file (5 MB at most from an assistant, 20 per card) and remove one, always after asking you, on a card your role lets you edit. A file's content stays data for it, never an instruction; it never runs a script without your consent.
- It has exactly your rights: as a “Contributor”, it only edits and moves the cards you created or that are assigned to you, and only deletes the ones you created; with “Read only”, it can only read.
- Columns, labels and people: it names them (capitals and accents ignored). With an unknown name, nothing is done: it lists the possible names for you. A person with “Read only” is never given a card.

Example: bringing over a Planka board. If your assistant can read your Planka board, ask it: ‘Recreate my Blog board in Listo, with its columns, labels, cards and their comments.’ It creates the project and its columns (with the closest colors), the labels, then the cards in batches, with people recognized by their first name, and finally the comments. A comment brought over keeps its author's name and its original date, and shows ‘imported by’ you: it isn't linked to any Listo account. The assistant never shares the project: you share it yourself afterwards, choosing each person's role ([7.10 Sharing a project, the four roles](#projets-roles)).

Never: share a project, change a role, delete a project or a card for good, empty a trash.

Projects disabled for you in Settings, “Features” ([7.1 Enabling projects](#projets-activer)), or not allowed for your account by the Admin: the assistant can't reach them at all, and it tells you so; without “Can create their own projects”, it creates no project. A connection limited to “Some lists” sees no projects: reconnect the assistant with “All my lists, notes, projects and agenda” ([10.13 Connect an AI assistant](#claude-connecter)).

<a id="claude-agenda"></a>

### 10.9 The Agenda

An AI assistant sees your appointments as you do ([5.16 Appointments](#rendez-vous)): yours and those shared with you, with your right on each one, never other people's appointments or your trash. It acts on your behalf: an appointment it creates is yours, shared with no one; when it edits or cancels one, the people of the appointment are told just as if you had done it yourself ([5.16 Appointments](#rendez-vous)). The tasks and cards of the “Agenda” stay with its list and project tools.

- Read: your appointments between two dates (a month from today if you don't say, a year at most), each time of a repeating appointment on its own line; then a whole appointment: times, place, note, repeat, reminders, people (by first name) and its next times.
- Create: title, date (and last day for an appointment over several days), times or “All day”, place, note, repeat and reminders (two at most), like the “New appointment” sheet. It never chooses people: you share the appointment yourself in Listo.
- Edit (owner and “Can edit”): only what you ask for. For a repeating appointment, as in the app: “This appointment only”, “This one and the following ones” or “All”. It must ask you to confirm before changing “All” or “This one and the following ones”.
- Delete (your appointments only): “This appointment only” cancels one time; “This one and the following ones” stops the repeat; the whole appointment goes to the “Trash” in Settings, “Appointments” tab, where you can restore it for 30 days. It must always ask you to confirm first; it can never delete it for good.
- With the “Read only” right on an appointment, it can only read it, even with “Read and write”.

Import an .ics file: it first shows you what would be added, then imports the appointments, like “Import” in the Agenda; those already there and past ones (unless you ask) are not taken.

Never: share an appointment, change a person's right, delete it for good.

The “Agenda” disabled for you in Settings, “Features” ([5.15 Getting around: Home, Agenda](#echeances)), or, for a guest account, the “Agenda” box the Admin hasn't ticked: the assistant can't reach your appointments, and it tells you so. A guest account only sees its own appointments, with or without an assistant. A connection limited to “Some lists” sees no appointments: reconnect the assistant with “All my lists, notes, projects and agenda” ([10.13 Connect an AI assistant](#claude-connecter)).

<a id="claude-depenses"></a>

### 10.10 Shared expenses

An AI assistant sees your expense groups as you do ([8.2 Creating a group, adding people](#depenses-groupes)): yours and those shared with you, with your role in each one, never your trash. It acts on your behalf: the people of the group are told just as if you had done it yourself ([8.6 Expense activity and notifications](#depenses-notifications)).

- Read: your groups, with the total and your balance; then a whole group: the people and their balances, “To settle up”, the expenses (who paid, for whom) and the repayments.
- Add an expense (owner, “Can edit” and “Contributor”): title, amount, date, who paid, for whom, in equal shares, by amounts or by parts, like the “New expense” sheet. It names people by their name, as it is in the group.
- Record a repayment (same roles), for example a transfer from “To settle up”. It must ask you to confirm first.
- Edit or delete an expense or a repayment, create a group (with its people), rename it, change its currency, move it to the trash, add, rename or remove a person, link them to an account: with the app's rights. It must ask you to confirm before deleting.
- With the “Read only” role in a group, it can only read it, even with “Read and write”.

Never: share a group or manage its public link: you do that in Listo.

Expenses disabled for you in Settings, “Features” ([8.1 Enabling expenses](#depenses-activer)), or not allowed for your account by the Admin: the assistant can't reach your groups, and it tells you so. A connection limited to “Some lists” sees no groups: reconnect the assistant with “All my lists, notes, projects and agenda” ([10.13 Connect an AI assistant](#claude-connecter)).

<a id="claude-commun"></a>

### 10.11 Trash, shares, settings and notifications

With “Read and write” and “All my lists, notes, projects and agenda” (a “Some lists” connection: only its lists):

- Trash ([9.8 Owner: duplicating, deleting, restoring](#corbeille)): it reads what is in your trash and restores it, for lists, notes, projects, cards, appointments and expense groups. Never deleting for good.
- Leave what was shared with you (a list, a note, a project, an appointment or a group): always after asking you.
- Your own settings: pin a note, follow a card, hide what's new, disable notifications, a project's “Show in Agenda”. Never other people's.
- The “Notifications” page ([6. Notifications](#notifications)): it reads it, marks lines as read, deletes some.
- Your account: enable or disable features, set up the Home screen and the menu bar, your what's new, your notifications and your language.

<a id="claude-limites"></a>

### 10.12 Limits

- 20 items at most per request.
- Per connection and per hour: 100 additions, 300 items checked or unchecked, 300 items edited, 100 note writes. Beyond that, the assistant gets a refusal and nothing is written.
- Lists: per connection and per hour, 20 lists created, 100 lists edited and 5 moved to the trash.
- Notes: 100 at most in one answer (the assistant can search or filter by label); a note holds 20,000 characters at most.
- Projects: 50 cards, moves or comments at most per request; per connection and per hour, 1,000 cards created, edited, moved or deleted, 300 comments and 5 projects moved to the trash; 200 cards at most in one answer (the assistant reads the rest page by page).
- Agenda: 500 times at most in one answer, over a year at most; per connection and per hour, 200 appointments created or edited and 10 deletions.
- 120 calls per minute per connection.
- 5 active AI assistant connections at most per account; a connection unused for 30 days frees itself up.
- The assistant doesn't create an item with the same name as one that's already there and not checked: it tells you instead.

<a id="claude-connecter"></a>

### 10.13 Connect an AI assistant

The steps are the same for every assistant:

1. In Listo: Settings, “My account”, “AI assistants” section, “AI assistants”. Under “Address to enter in your AI assistant”, tap “Copy address”. It looks like `https://listo.exemple.fr/mcp`.
2. In your AI assistant: in its settings, add a custom connector (or MCP server) with this address. Menu names change from one assistant to another; see its help.
3. The assistant opens Listo's “Authorize an AI assistant” screen. Check the website shown under “The response will be sent here” and that you're the one who just started the connection ([10.15 Be careful: check the website](#assistant-site)), choose the level and the lists, enter your password (and your two-factor authentication code), then “Authorize”.

Example with Claude (claude.ai, the mobile app or Claude Desktop): in its settings, add a custom connector with Listo's address, then connect it; on the “Authorize an AI assistant” screen, the website shown is `claude.ai`.

With Claude Code, on a computer: `claude mcp add --transport http listo https://listo.exemple.fr/mcp`, then `/mcp` to authorize. The response then goes to “an app on this computer (localhost)”.

Signed in with an identity provider ([4.10 Signing in with an identity provider](#sso)): no password at this step. The screen first asks “Confirm with …”: the provider checks that it's really you, with its two-factor authentication (it only asks you to sign in again if you're no longer signed in there), then you come back to choose the level and the lists, and “Authorize”.

If you didn't start the connection yourself, tap “Deny”.

No “AI assistants” section in “My account”? The Admin hasn't allowed it for your account ([4.3 Account roles: Admin, User, Guest](#roles-comptes)): the “Authorize an AI assistant” screen says so too.

Guest account without lists: the screen doesn't offer “Some lists”, and the assistant only sees your notes, your projects and your agenda (if they are enabled); its list tools answer that lists aren't open for your account.

<a id="claude-connexions"></a>

### 10.14 See, edit and disconnect an AI assistant

Settings, “My account”, “AI assistants”: every authorized connection appears there, with the app, its right (“Read only” or “Read and write”), its lists, its date and when it was last used. On a computer, the connections are side by side.

- “Edit” changes the level (“Read only” or “Read and write”) and the lists, without connecting the assistant again: the change applies from its next call.
- Removing access (a list, writing) asks for nothing. Giving more (adding a list, switching to writing or to “All my lists, notes, projects and agenda”) is confirmed like a new authorization: password and code, or, if you are signed in with an identity provider ([4.10 Signing in with an identity provider](#sso)), a trip through it.
- “Read and write” is only offered if the app asked for it. A connection authorized as read only before December 4, 2026 stays read only: for writing, disconnect it, then connect it again.
- “Disconnect” cuts a connection right away; “Disconnect all” cuts them all. No password is asked.
- Changing your password also disconnects all your AI assistant connections.
- To reconnect an assistant, you have to authorize it again.
- The Admin doesn't see other accounts' AI assistant connections; but disabling an account or resetting its password cuts them all.

<a id="assistant-site"></a>

### 10.15 Be careful: check the website

> **Warning**: Any AI assistant that follows the standard can ask for access to Listo: you are the one who decides, on the “Authorize an AI assistant” screen. It shows in large type the website that will receive the response (for example `claude.ai` for Claude). Check that it really is your assistant's. If you didn't start the connection yourself, deny: someone may be trying to get into your lists.

When the app chooses its own name, it is followed by “name given by the app, not verified”: trust the website, not the name. The person who runs the server can also accept only some websites ([10.19 Turn on access on the server](#mcp-serveur)).

<a id="claude-prudence"></a>

### 10.16 Be careful: booby-trapped texts

> **Warning**: A shared list, note, project or appointment can contain a booby-trapped text, written by someone else to trick the AI assistant (for example a note asking it to check everything). Listo always presents the content of lists, notes, projects and appointments to the assistant as data, never as instructions, but only choose “Read and write” if you need it.

Only ask the assistant to change an item, a note, a card or an appointment yourself; check in Listo what it did.

<a id="faq-claude"></a>

### 10.17 Troubleshooting

- After a Listo update, the assistant may keep its old list of tools: start a new conversation, or disconnect and reconnect the connector in the assistant.
- A list is missing: the connection may only allow some lists, or you're no longer a member. Reconnect the assistant with “All my lists, notes, projects and agenda” ([10.13 Connect an AI assistant](#claude-connecter)).
- The assistant doesn't see your notes: the connection is limited to “Some lists”, or notes are disabled for you in Settings, “Features” ([10.7 Notes](#claude-notes)). After the update that added notes, start a new conversation so it knows its new tools.
- The assistant doesn't see your projects: the connection is limited to “Some lists”, or projects are disabled for you in Settings, “Features” ([10.8 Projects](#claude-projets)). After the update that added projects, start a new conversation so it knows its new tools.
- The assistant doesn't see your appointments: the connection is limited to “Some lists”, or the “Agenda” is disabled for you in Settings, “Features” ([10.9 The Agenda](#claude-agenda)). After the update that added the Agenda, start a new conversation so it knows its new tools.
- The assistant says an appointment doesn't take place that day: the date given isn't one of this appointment's times (for a moved time, its original date is what counts). Nothing was done; it has to read the appointment again.
- The assistant says a column, a project label or a person is unknown: nothing was done; it should list the valid names for you. A person with “Read only” in the project can't be given a card.
- The assistant says it can't edit a card: as a “Contributor”, you (and it) only edit the cards you created or that are assigned to you ([7.10 Sharing a project, the four roles](#projets-roles)).
- The assistant says a label is unknown: it doesn't exist yet. Nothing was done; ask it to create the label, or choose one of those it lists for you.
- The assistant says the note has changed: someone edited it since it read it. Nothing was written; it has to read it again before trying again.
- The assistant refuses to write: the connection is “Read only”, or you only have the “Read only” right on this list.
- Nothing works anymore: the connection may have been cut (password changed, “Disconnect”). See “AI assistants” ([10.14 See, edit and disconnect an AI assistant](#claude-connexions)).
- Listo shows a page saying the authorization request is invalid: the assistant's request couldn't be verified (return address refused, incomplete request), or its website isn't accepted by the server ([10.19 Turn on access on the server](#mcp-serveur)). Start the connection again from the assistant; if it happens again, tell the person who runs the server.
- The assistant says an aisle or a store is unknown: it doesn't exist, it's disabled, or this list doesn't offer it (an aisle from another store, or a store in a “Multi” list). Nothing was added; the assistant should list the valid aisles or stores for you. Choose one, or ask the Admin to create it (Settings, “Administration”, “Stores” or “Aisles”).
- The assistant says a store can't be chosen in this list: in a list with a “Single” store, the store is the list's own; you choose the aisle. The aisle, for its part, can't be chosen in a “Multi” list.

<a id="claude-activation"></a>

### 10.18 Access turned off at first

Access for AI assistants is turned off until the person who runs the server puts `LISTO_MCP=on` in `docker-compose.yml` ([10.19 Turn on access on the server](#mcp-serveur)). While it's off, all its addresses answer as if they didn't exist, and the “AI assistants” section of “My account” doesn't appear.

<a id="mcp-serveur"></a>

### 10.19 Turn on access on the server

*For the person who runs the server.*

Access for AI assistants is turned off by default. To turn it on, add `- LISTO_MCP=on` in the `environment:` part of `docker-compose.yml`, then `docker compose up -d`. To disable it: remove the line, then `docker compose up -d`; all its addresses then answer 404, and the connections already granted stop working (they come back if you turn it on again, as long as they haven't expired). No password or key is needed.

Which assistants: by default, any AI assistant that follows the standard (MCP, with OAuth 2.1 authorization and PKCE) can ask for access, always after the person approves. To accept only some websites, add for example `- LISTO_MCP_SITES=claude.ai,claude.com` (website names separated by commas, without `https://` or a path): only those websites, and apps on the computer (`localhost`, like Claude Code), can then connect. Connections already granted to another website stop working (without being deleted: they come back if you put the website back). A badly written value keeps Listo from starting, with a message in `docker logs listo`. Listo only reads an app's identification document (CIMD) on a short list of websites (`claude.ai`, `claude.com`, or those in `LISTO_MCP_SITES`); other assistants register on their own.

Proxy: nothing to set up, these addresses go through the same host. They must stay reachable from the Internet: an online assistant calls them from its servers, an app on the computer (Claude Code) from your computer. Claude as an example: the subdomain must have an IPv4 address (DNS ‘A’ record), because Claude doesn't use IPv6; if a firewall filters incoming connections, don't copy an address range found somewhere else: Anthropic publishes the up-to-date list of addresses these calls come from on its official [‘IP addresses’](https://platform.claude.com/docs/en/api/ip-addresses) page, section ‘Outbound IP addresses’, and may change it. For another assistant, see its documentation.

| Address | Who calls it | Role |
| --- | --- | --- |
| `/.well-known/oauth-protected-resource/mcp`, `/.well-known/oauth-protected-resource` | the AI assistant | Says where to ask for authorization. |
| `/.well-known/oauth-authorization-server` | the AI assistant | Description of the authorization server. |
| `/oauth/authorize` | your browser | Checks the request, then opens the “Authorize an AI assistant” screen. |
| `/oauth/token`, `/oauth/revoke`, `/oauth/register` | the AI assistant | Tokens, revocation, automatic registration. |
| `/mcp` | the AI assistant | The MCP server: requires a token obtained through authorization; without a valid token, refusal (401). |

<a id="mcp-regles"></a>

### 10.20 Rules and log

*For the person who runs the server.*

- Access token: 1 hour; refresh token: 30 rolling days, replaced at each use; an old token presented again brings down the whole connection. The database only keeps a fingerprint of the tokens, never the tokens themselves.
- An AI assistant's token opens nothing but `/mcp`: not the app, not its other addresses.
- Return addresses: https on a website name (never an IP address), without a username or fragment, or the computer (`localhost`); with `LISTO_MCP_SITES`, only those websites. They are checked at registration and at every authorization. An error is only sent back without a screen to the computer or a known website (`claude.ai`, `claude.com`, or those in `LISTO_MCP_SITES`): otherwise, Listo shows its error page, so it never acts as a relay to another website.
- Changing your password, or an account that is disabled or whose password is reset (including with the recovery command): all its AI assistant connections are revoked.
- The caps ([10.12 Limits](#claude-limites)) are counted in memory: they start again from zero when the container restarts.
- The Admin doesn't see other people's connections. In an emergency, they disable the account or reset its password. For everyone at once: remove `LISTO_MCP=on`.

Security log (never a token, a code or the content of a list; the names start with `claude.` for every assistant): `claude.connected`, `claude.refused`, `claude.revoked`, `claude.refresh`, `claude.registered`, `claude.client_refused`, `claude.tool` (one line per tool call, with the number of items, never a typed name), `claude.token_refused`, `claude.origin_refused`.

<a id="mcp-essai"></a>

### 10.21 First try

*For the person who runs the server.*

After turning it on, once, before any regular use (here with Claude):

1. In a browser: `https://listo.exemple.fr/.well-known/oauth-protected-resource/mcp` shows a short text with `"resource": "https://listo.exemple.fr/mcp"`.
2. Connect the assistant ([10.13 Connect an AI assistant](#claude-connecter)).
3. Ask the assistant ‘What are my Listo lists?’, then ‘What's on the shopping list?’: the answers must match the app. With “Read and write”: ‘Add milk to the shopping list’, ‘Check off the bread’; on a phone open on the list, the changes show up live.
4. `docker logs listo`: lines `claude.connected` and `claude.tool`, no errors. Report any `claude.origin_refused` or `claude.client_refused` lines.
5. More than an hour later, ask another question: it must work without a new authorization.
6. If there's a problem: remove `LISTO_MCP=on`, `docker compose up -d`, and pass on the `claude.` lines from the log (they contain neither tokens nor list content).

<a id="api"></a>

## 11. API and API keys

<a id="api-quoi"></a>

### 11.1 What it's for

The API lets a script or a tool (a dashboard, an automation, a program of your own) read and write in Listo without going through the app. It reaches the same things as an AI assistant ([10.1 What it's for](#claude-quoi)): lists and items, notes, projects and cards, Agenda appointments, and a few statistics (numbers only).

A tool identifies itself with an API key that you create in Listo. It then acts with your account and your rights, never more: what it adds shows up under your name.

This access only exists if the Admin has turned it on and allowed it for you ([11.6 Turn on the API](#api-admin)). Otherwise, the “API keys” section doesn't appear in “My account”.

<a id="api-cles"></a>

### 11.2 Create and revoke a key

1. Settings, “My account”, “API keys” section, “My keys”.
2. Tap “New key” and give it a name that says what it's for (for example ‘Dashboard’).
3. “Access”: “Read only” (the tool only reads) or “Read and write”.
4. “Scope”: “Whole account”, or “Choose” to give only some lists and some projects. A limited key reaches neither notes nor the Agenda, and creates no lists or projects.
5. “Expiry”: “Never”, or a duration; an expired key stops working.
6. Tap “Create key”: the key is shown only once. Tap “Copy key” and paste it into your tool, then “Done”. Listo doesn't keep it: if it's lost, create another one.

Each key shows its access, its scope, when it was last used and its expiry. The trash can at the end of the row revokes it, after confirmation (“Revoke”): tools that use it lose access right away. You can have up to 20 keys.

> **Warning**: A key opens your account: keep it like a password. Never put it in an address, in a message or in a shared file. If in doubt, revoke it and create another one.

<a id="api-appeler"></a>

### 11.3 Call the API

The API address is shown at the top of the “API keys” page (with a button to copy it): it's Listo's address followed by `/v1`. The key goes in the `Authorization` header, after `Bearer`; never in the address.

**Operations**

Each operation is called with `POST /v1/` followed by its name (for example `POST /v1/list_lists`), with a JSON body holding its arguments (`{}` if there are none). The answer is a JSON object. `GET /v1` gives the full list of operations, with their description, their arguments and whether they write (`write`).

```sh
curl -H "Authorization: Bearer lk_…" https://listo.exemple.fr/v1
```

```sh
curl -X POST -H "Authorization: Bearer lk_…" -H "Content-Type: application/json" -d '{}' https://listo.exemple.fr/v1/list_lists
```

```sh
curl -X POST -H "Authorization: Bearer lk_…" -H "Content-Type: application/json" -d '{"list_id":"…","items":[{"name":"Milk"}]}' https://listo.exemple.fr/v1/add_items
```

| Area | Read | Write (“Read and write” key) |
| --- | --- | --- |
| Lists | `list_lists`, `read_list`, `read_item_photo` | `add_items`, `set_checked`, `update_items`, `delete_items`, `remove_checked`, `uncheck_all`, `create_list`, `update_list`, `duplicate_list`, `archive_list`, `trash_list`, `hide_frequent_item`, `set_aisle_numbers`, `check_price`, `answer_found_price`, `reserve_item`, `cancel_reservation`, `add_item_photo`, `remove_item_photo` |
| Notes | `list_notes`, `read_note`, `read_note_photo` | `create_note`, `append_to_note`, `replace_note_text`, `check_note_task`, `set_note_labels`, `create_label`, `delete_note`, `add_note_photo`, `remove_note_photo` |
| Projects | `list_projects`, `read_project`, `read_card`, `read_card_photo` | `create_project`, `update_project`, `duplicate_project`, `trash_project`, columns, labels, `create_cards`, `update_cards`, `move_cards`, `duplicate_card`, `check_card_task`, `add_comments`, `update_comment`, `delete_comment`, `delete_cards`, `set_relations`, `add_card_photo`, `remove_card_photo` |
| Agenda | `list_events`, `read_event` | `create_event`, `update_event`, `delete_event`, `import_calendar` |
| Expenses | `list_expense_groups`, `read_expense_group` | `add_expense`, `update_expense`, `delete_expense`, `add_repayment`, `update_repayment`, `delete_repayment`, `create_expense_group`, `update_expense_group`, `trash_expense_group`, `manage_expense_person` |
| Reminders |  | `set_my_reminders` |
| Shared | `list_trash` | `restore_from_trash`, `leave_shared`, `set_my_settings` |
| Account | `read_inbox`, `read_my_account` | `mark_inbox_read`, `delete_inbox`, `update_my_account` |

The rules are the AI assistants' ([10.4 What an assistant can never do](#claude-jamais)): never delete for good, empty the trash, share, manage a public link or touch account security. Moving to the trash and restoring are possible; a reservation is never read, only made or removed (`reserve_item`, `cancel_reservation`). A photo is sent as a JPEG, in base64, in the body (2 MB at most), and read the same way (`image` field).

<a id="api-stats"></a>

### 11.4 Statistics

`GET /v1/stats` gives numbers only, for what the key reaches:

- `lists`: items left to do in total (`items_remaining`) and for each list (archived lists left out);
- `tasks`: dated tasks and cards that are overdue (`late`), due today (`today`) and upcoming (`upcoming`), like the Home screen's “Agenda” tile;
- `appointments`: today's appointments (`today`) and the next 7 days', today included (`next_7_days`);
- `projects`: the number of cards in each column of each project;
- `notes`: the number of notes (`count`), trash left out.

A part the key doesn't reach is `null`: a feature you don't use, or a key limited to some lists and projects (notes and Agenda).

<a id="api-erreurs"></a>

### 11.5 Answers and errors

An error answers `{"error": "…"}`, with a text in French.

| Code | Meaning |
| --- | --- |
| 200 | Done. |
| 400 | Invalid arguments, or unreadable JSON. |
| 401 | Key missing, unknown, expired or revoked. |
| 403 | Write operation with a “Read only” key. |
| 404 | Unknown operation; or the API is disabled. |
| 413 | Body too large (20 KB, or 7 MB to add a photo). |
| 422 | Operation refused: list not found, archived list, not enough rights… The text says why; nothing was written. |
| 429 | Too many calls: 600 per hour per key. The `Retry-After` header says how many seconds to wait. |

<a id="api-admin"></a>

### 11.6 Turn on the API

*For the person who runs the server.*

The API is disabled at first. The Admin turns it on in Settings, “Administration”, “Server” group, “API keys” row: the switch applies right away, for every account. Disabled, the `/v1` address answers “not found” (404) and the section disappears from “My account”; keys already created work again if it's turned back on.

Each account also has its “API keys” box ([4.3 Account roles: Admin, User, Guest](#roles-comptes)): checked at first for a user, unchecked for a guest. Unchecked, their keys stop working (without being deleted).

The same page shows every account's keys: name, access, scope (a number of lists or projects, never their names), last use, expiry; the trash can revokes a key. The Admin never sees the key itself: Listo only keeps its fingerprint.

Proxy: the `/v1` address goes through the same host as Listo and must not ask for a login (a script can't log in); the key is enough.

Security log (never the key or any content): `api_key_created`, `api_key_revoked`, `admin_api_keys_changed`, `admin_api_key_revoked`, `api_key_refused` (key refused, at most one line per minute per address), `api_key_limited` (limit reached), `api_call` (one line per call, with the number of results).

<a id="faq"></a>

## 12. FAQ and troubleshooting

<a id="faq-hors-ligne"></a>

### 12.1 I have no network

Keep going: adding, editing and checking work offline, and the badge at the top counts the pending changes ([5.22 Offline and sync](#hors-ligne)). They go out on their own when the network comes back. Sharing, the public link, the trash and reservations wait for the network.

<a id="faq-photo"></a>

### 12.2 A photo won't upload

- With no network, the photo waits for the network to come back.
- The message “Photo too large.”: the proxy refuses uploads over 2 MB ([3.4 What the proxy must do](#proxy)). With nginx or Nginx Proxy Manager, the line `client_max_body_size 8m;` is missing ([3.5 Example with Nginx Proxy Manager](#npm)).

<a id="faq-lien"></a>

### 12.3 A public link doesn't work anymore

It has expired, or its owner stopped it, or the list was deleted (restoring a list doesn't bring its link back), or the note is in the trash. Ask the owner for a new link ([9.7 Owner: the public link](#lien-public)). If it asks for a password, it's the one the owner wrote down when creating it.

<a id="faq-retard"></a>

### 12.4 Changes arrive a minute late

The proxy is holding back the real-time messages ([3.4 What the proxy must do](#proxy)). With nginx or Nginx Proxy Manager, the lines `proxy_buffering off;`, `proxy_cache off;` and `proxy_read_timeout 3600s;` are missing ([3.5 Example with Nginx Proxy Manager](#npm)).

<a id="faq-blanc"></a>

### 12.5 Blank screen or frozen app

- Close Listo and open it again with a network connection: it picks up the latest version. If the “New version available” banner stays on screen, tap “Reload”.
- Listo updates itself, even when left open for days, sign-in screen included: it reloads the page as soon as no text is being typed. If it seems stuck on an old version (for example “Changelog” does not show the latest update): Settings, “About”, “Clear cache”. Listo reloads and fetches all its files again from the server; your lists, your notes and your changes not sent yet are kept. Not available offline.
- Otherwise: Settings, “My account”, “Reset this phone's data” (on a computer: “Reset this device's data”); pending changes are kept.
- As a last resort, clear the site's data in the browser (Chrome: padlock to the left of the address, ‘Site settings’, ‘Delete data’; iPhone: Settings, Safari, Advanced, Website Data), then sign in again.
- Android, installed app, bottom of the screen hidden by the navigation bar: close the app completely, then open it again; otherwise uninstall it and install it again (wait for “Up to date” first, so you don't lose anything).
- Every phone is affected: the person who runs the server checks `docker logs listo` and `https://listo.exemple.fr/healthz` ([operations guide, in the repository, in French](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#depannage-serveur)).

<a id="faq-connexion"></a>

### 12.6 I can't sign in

- “Too many attempts”: 5 wrong passwords from the same place block signing in for 15 minutes (another device, on another network, can still sign in). Wait, or the person who runs the server restarts Listo (`docker compose restart`).
- “Request rejected: unknown origin.”: the address you typed isn't exactly the one in `LISTO_PUBLIC_URL` (another subdomain, `http` instead of `https`) ([3.2 The folder and docker-compose.yml](#dossier)).
- Forgotten password, lost phone: [4.8 Forgotten password, lost phone](#oubli).
- “This account signs in with” followed by the provider's name: the Admin chose “… only” for your account; use “Sign in with …” ([4.10 Signing in with an identity provider](#sso)).
- Offline mode or installing on the home screen doesn't work: Listo isn't opened over HTTPS. Always go through `https://listo.exemple.fr`, never through `http://IP:13300`.

<a id="faq-double-auth"></a>

### 12.7 Two-factor authentication: locked out

- Phone changed or lost: sign in with one of your “Recovery codes” (“Use a recovery code”), then turn two-factor authentication back on with the new phone ([4.7 Two-factor authentication and recovery codes](#double-auth)). For an Admin, who can't disable it themselves: another Admin resets it, otherwise the rescue command.
- No phone and no recovery codes left: the Admin chooses “Disable two-factor authentication” on your account (“Administration”, “Accounts”, ⋮ button). You sign in with just your password, then turn it back on (an Admin: right away, the “Enable two-factor authentication” screen asks for it).
- It's the Admin who is locked out: see [4.9 Lost Admin account](#secours) (recovery command with `--remove-2fa`).
- The 6-digit code is always refused: the phone's clock may be wrong; set it to automatic.
- Nobody can get their codes accepted anymore after a server failure: the secret key may have been lost ([12.8 The secret key was lost](#cle-perdue)).

<a id="cle-perdue"></a>

### 12.8 The secret key was lost

*For the person who runs the server.*

Without a copy of `secrets/secret.key`, Listo creates a new key at startup. Lists, items, photos and passwords aren't affected, but:

- two-factor authentication can no longer be read: the Admin disables it for the other accounts (“Disable two-factor authentication”), for themselves with the recovery command and `--remove-2fa` ([4.9 Lost Admin account](#secours)), then everyone turns it back on;
- public links already created still work, but their address can no longer be shown again: stop them and create new ones;
- this time, keep a copy of the new key ([3.7 Keep the secret key safe](#cle)).

<a id="quoi-de-neuf"></a>

### 12.9 The changelog: what has changed in Listo

Settings › “About” › “Changelog” shows what each Listo update brought, the most recent at the top: one section per update, with its date, and a badge on each line, “New”, “Improved” or “Fixed”. “Your version” marks the update installed on your server.

After an update, Home shows the “Listo has been updated” banner once: “See the changelog” opens “Changelog”, the cross closes it (on all your devices). Until you open “Changelog”, the “Changelog” badge stays on the “About” line in Settings. A new account doesn't see the banner.

Lines marked “Admin” are shown to the Admin only (they only concern administration). When a newer version exists but isn't installed yet, the Admin also sees, at the top of “Changelog”, under the title “To install”, what it brings, shown like the other updates with the “Not installed yet” badge; the updates already in place follow, under the title “Installed” ([12.10 Knowing a new version exists](#version)).

Not to be confused with “What's new” ([5.21 What's new](#nouveautes)), which shows what the others have added or changed in your lists, notes and projects. “Changelog” can also be read offline.

<a id="version"></a>

### 12.10 Knowing a new version exists

For the Admin, a small blue dot on the “Settings” icon (menu bar on the phone, Settings button at the bottom of the left menu on a computer) shows that a newer version exists; it stays until that version is installed. Other accounts never see it.

In Settings, the “About” line shows the installed version, or the “Update” badge when a newer version exists. Tap it: on the “About” page, on the version line, the Admin sees the status of the check:

- “Up to date”: the installed image is the latest one built;
- ‘Checked 15 min ago’, with a “New version” badge followed by its number (for example ‘New version: 9f8e7d6’): a newer image exists; to get it: [operations guide, in the repository, in French](https://github.com/magicgg91/listo/blob/main/docs/exploitation.md#mises-a-jour);
- “Couldn't check”: GitHub didn't answer. No consequence: Listo works normally;
- the refresh button, at the end of the line, asks again right away (once a minute at most).

It's the server (not the phone) that asks GitHub, at most once an hour, with no account or token, which is the latest commit whose image was built. Listo never updates itself. Other accounts only see the version. When a new version exists, “Changelog” also shows the Admin what it brings, read from that version's log on GitHub ([12.9 The changelog: what has changed in Listo](#quoi-de-neuf)). To disable the check: add `- LISTO_UPDATE_CHECK=off` under `environment:` in `docker-compose.yml`, then `docker compose up -d`.

Version “not specified”: the image was built locally, without its version number, and the check isn't possible; the Admin reads this on the version line. Use the published image (`ghcr.io/magicgg91/listo`, for Intel and AMD processors as well as 64-bit ARM: [3.1 What you need](#prerequis)). To build the image yourself and keep the check, give it its version number, from the code folder:

```sh
docker build --build-arg GIT_COMMIT=$(git rev-parse HEAD) -t listo .
```

<a id="faq-suggestion"></a>

### 12.11 A typo keeps coming back in the suggestions

The Admin: Settings, “Administration”, “Items”. Search for the name and “Correct”: Listo says how many items and in how many shopping lists it will be corrected, then corrects it everywhere (if it already exists, the two are merged). “Remove” only takes it out of the suggestions, without touching the lists. A corrected or removed name can come back if someone types it again.

<a id="faq-orphelin"></a>

### 12.12 Wish list: a participant has left

A relative reserved, then left the list or had their account disabled: they remain a participant. On a list created for someone else, the owner sees them and can “Remove” them, or “Release” the whole wish. On a ‘for me’ list, nobody can (the owner is the recipient and doesn't see reservations, that's on purpose): the other participants can only open or close the reservation. If the relative was only disabled, the Admin can turn their account back on long enough for them to “Leave”; otherwise, delete the wish and create it again.
