// Textes de public/js/screens/claude-connections.js et public/js/screens/claude-consent.js, en anglais (traduction à l'étape 4).
// Mêmes noms que public/js/i18n/fr/claude.js.

export default {
  // Communs aux deux écrans
  'claude.acces.lecture': 'Read only',
  'claude.acces.ecriture': 'Read and write',
  'claude.application.nom': '“{name}” ({detail})',
  'claude.application.nonVerifie': 'name given by the app, not verified',
  'claude.application.fourni': 'name published by the app\'s website',
  'claude.local': 'an app on this computer (localhost)',
  'claude.chargement': 'Loading…',
  'claude.toutesMesListes': 'All my lists, notes, projects and agenda',

  // Assistants IA : en-tête et adresse
  'claude.connexions.titreLocal': '{host} (this computer)',
  'claude.connexions.copiee': 'Address copied',
  'claude.connexions.copieImpossible': 'Can\'t copy: select the address and copy it yourself.',
  'claude.connexions.titre': 'AI assistants',
  'claude.connexions.intro': 'An AI assistant (for example Claude: claude.ai, the mobile app, Claude Desktop, Claude Code) can read your lists and, if you gave it “Read and write”, add items, check them and edit them (name, quantity, note, priority, due date), change the settings of your lists or move them to the trash, on behalf of your account. With “All my lists, notes, projects and agenda”, it can also read your notes, projects and agenda and, with “Read and write”, create lists, create notes, add to them, set their labels or move them to the trash, in your projects, with your role in each one, create or edit columns, labels, cards and comments, and, in the Agenda, create, edit or delete appointments. Every connection you have authorized shows up here.',
  'claude.connexions.adresse': 'Address to enter in your AI assistant',
  'claude.connexions.adresse.detail': 'Add it as a custom connector (or MCP server) in your AI assistant:',
  'claude.connexions.copier': 'Copy address',
  'claude.connexions.aide': 'Using Listo with an AI assistant',
  'claude.connexions.aide.detail': 'Help: connecting, what the assistant can do',

  // Assistants IA : chargement
  'claude.connexions.reseau': 'Internet connection needed',
  'claude.connexions.reseau.texte': 'You need to be online to see, edit and disconnect AI assistant connections.',
  'claude.connexions.indisponibles': 'Connections unavailable',

  // Assistants IA : la liste
  'claude.connexions.section': 'Connections',
  'claude.connexions.aucune': 'No connections',
  'claude.connexions.aucune.texte': 'Add Listo in your AI assistant with the address above, then authorize it.',
  'claude.connexions.deconnecter.question': 'Disconnect {name}?',
  'claude.connexions.deconnecter.texte': 'The AI assistant will no longer be able to read or change your lists, notes, projects and agenda through this connection. To reconnect it, you\'ll have to authorize it again.',
  'claude.connexions.deconnecter': 'Disconnect',
  'claude.connexions.deconnectee': 'Disconnected',
  'claude.connexions.tout.question': 'Disconnect all?',
  'claude.connexions.tout.texte': 'All your AI assistant connections are cut off right away. To reconnect an assistant, you\'ll have to authorize it again.',
  'claude.connexions.tout': 'Disconnect all',
  'claude.connexions.tout.fait': 'All connections disconnected',
  'claude.connexions.section.nombre': 'Connections ({count})',

  // Assistants IA : une connexion
  'claude.connexions.aucuneListe': 'No lists (deleted or left)',
  'claude.connexions.jamais': 'never',
  'claude.connexions.reponse': 'Response sent to: {host}',
  'claude.connexions.listes': 'Lists: {lists}',
  'claude.connexions.date': 'Connected on {date}',
  'claude.connexions.utilisation': 'Last used: {used}',
  'claude.connexions.deconnecter.nom': 'Disconnect {name}',

  // Autoriser un assistant IA : niveaux d'accord
  'claude.autoriser.lecture.texte': 'The AI assistant will be able to read your lists (and your notes, projects and agenda, with “All my lists, notes, projects and agenda”), without changing anything.',
  'claude.autoriser.ecriture.texte': 'The AI assistant will be able to read your lists, add items, check them and edit their items (name, quantity, note, priority, due date, repeat), change the settings of your lists (name, icon, options, store) and move them to the trash. With “All my lists, notes, projects and agenda”, it will also be able to create lists, read your notes, create notes, add to them or replace their text, set their labels and move them to the trash; and, in your projects, with your role in each one, create projects, columns, labels, cards and comments, edit them, move cards, and move cards or a project to the trash; and, in the Agenda, create appointments, edit those you can edit and move yours to the trash. It can never delete an item, restore anything, delete anything for good or empty the trash, or share anything.',
  'claude.autoriser.ecriture.avertissement': 'A shared list, note, project or appointment can contain booby-trapped text, written to trick the AI assistant into changing your items, notes, cards or appointments. That\'s why this level requires more trust: choose it only if you need it.',

  // Autoriser un assistant IA : titre et demande introuvable
  'claude.autoriser.titre': 'Authorize an AI assistant',
  'claude.autoriser.expiree': 'Request not found or expired',
  'claude.autoriser.expiree.texte': 'Start the connection again from your AI assistant.',
  'claude.autoriser.impossible': 'Can\'t show this request',

  // Autoriser un assistant IA : confirmation chez le fournisseur d'identité
  'claude.autoriser.fournisseur.echec': '{provider} didn\'t confirm a sign-in with two-factor authentication for this account: the confirmation didn\'t go through. Try again.',
  'claude.autoriser.refuser': 'Deny',
  'claude.autoriser.intro': 'An AI assistant is asking for access to your Listo lists, notes, projects and agenda. It will act with your account and your permissions, never more.',
  'claude.autoriser.attention': 'Only continue if you just started the connection from your AI assistant.',
  'claude.autoriser.nomSeul': '“{name}”',
  'claude.autoriser.application': 'App requesting access',
  'claude.autoriser.fournisseur.texte': 'You are signed in with {provider}: confirm your identity first. {provider} checks that it\'s really you, with its two-factor authentication, then you\'ll come back here to choose the access and the lists.',
  'claude.autoriser.fournisseur.confirmer': 'Confirm with {provider}',

  // Autoriser un assistant IA : le formulaire
  'claude.autoriser.retour': 'The response will be sent here',
  'claude.autoriser.compte': 'Your Listo account ({username})',
  'claude.autoriser.niveau': 'Access',
  'claude.autoriser.aucuneListe': 'You don\'t have any lists yet.',
  'claude.autoriser.listes': 'Lists',
  'claude.autoriser.certainesListes': 'Some lists',
  'claude.autoriser.sansListes': 'My notes, my projects and my agenda (lists aren\'t open for your account)',
  'claude.autoriser.motDePasse': 'Password',
  'claude.autoriser.code': 'Code',
  'claude.autoriser.code.aide': '6-digit code from your authenticator app, or one of your recovery codes.',
  'claude.autoriser.autoriser': 'Authorize',
  'claude.autoriser.local': 'The response will go to an app installed on this computer (for example Claude Code), not to a website. Deny if you didn\'t start it yourself.',
  // Avertissement pour un site (pas l'ordinateur) : {host}, celui qui recevra la réponse
  'claude.autoriser.site': 'Check that {host} really is the website of your AI assistant. If you didn\'t start this connection yourself, deny: someone may be trying to get into your lists.',
  'claude.autoriser.fournisseur.confirme': 'Identity confirmed with {provider} (valid for 5 minutes).',
  'claude.autoriser.motDePasse.confirmer': 'Confirm with your password.',
  'claude.autoriser.question': 'Did you just start this connection from your AI assistant? If not, deny.',
  'claude.autoriser.choisirListe': 'Choose at least one list.',
  'claude.autoriser.motDePasse.manquant': 'Enter your password',
  'claude.autoriser.code.manquant': 'Enter a code',

  // Edit a connection (December 4, 2026)
  'claude.connexions.modifier': 'Edit',
  'claude.connexions.modifier.nom': 'Edit {name}',
  'claude.modifier.titre': 'Edit connection',
  'claude.modifier.intro': 'The change applies from the AI assistant\'s next call, without connecting it again. Removing access asks for nothing; giving more is confirmed, like a new authorization.',
  'claude.modifier.lectureSeulement': 'This app only asked to read. To give it write access, disconnect it, then connect it again from the AI assistant.',
  'claude.modifier.elargir': 'You are giving more access: confirm with your password.',
  'claude.modifier.elargir.fournisseur': 'You are giving more access: “Save” first takes you to {provider}, which checks that it\'s really you, then you come back here.',
  'claude.modifier.reprendre': 'Identity confirmed with {provider}: check your choices, then tap “Save”.',
  'claude.modifier.enregistrer': 'Save',
  'claude.modifier.fait': 'Connection updated',
  'claude.modifier.introuvable': 'Connection not found',
  'claude.modifier.introuvable.texte': 'It may have been disconnected, or not used for 30 days.',
};
