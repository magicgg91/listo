// Textes de la « Dictée vocale » (public/js/dictation.js et
// public/js/screens/dictation.js ; décision du 1er décembre 2026), en
// français. Chaque nom commence par « dictee. ».

export default {
  // Bouton micro (barre d'ajout d'une liste, écran Notes, menu de gauche)
  'dictee.dicter': 'Dicter',
  'dictee.arreter': 'Arrêter la dictée',
  'dictee.horsLigne': 'Dictée indisponible hors ligne',

  // Pendant l'écoute : la pastille (un bouton qui arrête l'écoute)
  'dictee.ecoute': 'Je vous écoute…',
  'dictee.ecoute.toucher': 'touchez pour arrêter',
  'dictee.ecoute.cliquer': 'cliquez sur le micro pour arrêter',
  'dictee.ecoute.lu.toucher': 'Je vous écoute. Touchez pour arrêter.',
  'dictee.ecoute.lu.cliquer': 'Je vous écoute. Cliquez sur le micro pour arrêter.',
  // Sous le champ d'ajout (courses, tâches) : ce que « + » ajoutera
  'dictee.plusieurs': '{items} seront ajoutés',

  // Note rapide : écran Notes, menu de gauche de l'ordinateur (plus sur
  // l'Accueil depuis le 2 décembre 2026)
  'dictee.note.dicter': 'Dicter une note',
  'dictee.note.titre': 'Note dictée',
  'dictee.note.reprendre.toucher': 'Touchez pour reprendre',
  'dictee.note.reprendre.cliquer': 'Cliquez pour reprendre',
  'dictee.note.reprendre': 'Reprendre la dictée',
  'dictee.note.texte': 'Texte dicté',
  'dictee.note.enregistrer': 'Enregistrer la note',
  'dictee.note.creee': 'Note créée',

  // Activation (Réglages › Fonctions) : la feuille de confirmation
  'dictee.activer.titre': 'Activer la dictée vocale ?',
  'dictee.activer.texte.telephone': 'Pour écrire ce que vous dites, votre téléphone envoie votre voix à Apple (iPhone) ou à Google (Android), qui la transforme en texte.',
  'dictee.activer.texte.pc': 'Pour écrire ce que vous dites, votre navigateur envoie votre voix à Apple (Safari), à Google (Chrome) ou à Microsoft (Edge), qui la transforme en texte.',
  'dictee.activer.garde': 'Listo ne garde jamais d\'enregistrement de votre voix : seulement le texte, quand vous l\'ajoutez ou l\'enregistrez.',
  'dictee.activer.internet': 'Il faut être connecté à Internet.',
  'dictee.activer.micro.telephone': 'La première fois, le téléphone vous demandera l\'autorisation d\'utiliser le micro.',
  'dictee.activer.micro.pc': 'La première fois, le navigateur vous demandera l\'autorisation d\'utiliser le micro.',
  'dictee.activer.bouton': 'Activer',

  // Messages courts (jamais de nouvel essai tout seul)
  'dictee.erreur.micro': 'Accès au micro refusé.',
  'dictee.erreur.silence': 'Je n\'ai rien entendu.',
  'dictee.erreur.reseau': 'Dictée impossible sans connexion.',
  'dictee.erreur.langue': 'Langue non reconnue par ce navigateur.',
  'dictee.erreur.indisponible': 'Dictée non disponible sur ce navigateur.',
  'dictee.erreur.autre': 'La dictée n\'a pas marché.',
};
