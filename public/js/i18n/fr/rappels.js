// Textes des rappels (public/js/reminders.js, screens/reminders-field.js),
// en français : la liste commune des tâches, des cartes et des rendez-vous
// (décisions du 4 décembre 2026, docs/cadrage-rappels.md). Chaque nom
// commence par « rappels. ».

export default {
  // Liste de choix
  'rappels.aucun': 'Aucun',
  'rappels.aLHeure': 'À l\'heure',
  'rappels.avant': '{duration} avant',
  'rappels.veille24': 'La veille (24 h avant)',
  'rappels.court.veille': 'la veille',
  'rappels.jourMeme': 'Le jour même à {time}',
  'rappels.veille': 'La veille à {time}',
  'rappels.joursAvant': { one: '{count} jour avant à {time}', other: '{count} jours avant à {time}' },
  // Sans l'heure (titre de la fiche d'un rendez-vous « Toute la journée »)
  'rappels.jourMeme.seul': 'Le jour même',
  'rappels.veille.seul': 'La veille',
  'rappels.joursAvant.seul': { one: '{count} jour avant', other: '{count} jours avant' },
  'rappels.personnalise': 'Personnalisé…',
  // Durées (« 1 h 30 avant »)
  'rappels.duree.minutes': '{count} min',
  'rappels.duree.heures': { one: '{count} h', other: '{count} h' },
  'rappels.duree.heuresMinutes': '{hours} h {minutes}',
  'rappels.duree.jours': { one: '{count} jour', other: '{count} jours' },
  // Résumés : « rappel la veille », « rappels la veille et à l'heure »
  'rappels.resume.un': 'rappel {label}',
  'rappels.resume.plusieurs': 'rappels {labels}',
  'rappels.resume.titre.un': 'Rappel {label}',
  'rappels.resume.titre.plusieurs': 'Rappels {labels}',

  // Le champ « Rappel » (screens/reminders-field.js)
  'rappels.champ.un': 'Rappel',
  'rappels.champ.deux': 'Rappels',
  'rappels.changer': 'Rappel : {label}. Changer',
  'rappels.changer.deuxieme': 'Deuxième rappel : {label}. Changer',
  'rappels.retirer': 'Retirer',
  'rappels.retirer.lu': 'Retirer le rappel {label}',
  'rappels.ajouter': 'Deuxième rappel',
  'rappels.ajouter.lu': 'Ajouter un deuxième rappel',
  'rappels.dejaChoisi': '{label}, déjà choisi',

  // La feuille « Rappel personnalisé »
  'rappels.perso.titre': 'Rappel personnalisé',
  'rappels.perso.retour': 'Retour à l\'échéance',
  'rappels.perso.modes': 'Sorte de rappel',
  'rappels.perso.avantEcheance': 'Avant l\'échéance',
  'rappels.perso.avantDebut': 'Avant le début',
  'rappels.perso.heurePrecise': 'Heure précise',
  'rappels.perso.combien': 'Combien de temps avant',
  'rappels.perso.h': 'h',
  'rappels.perso.min': 'min',
  'rappels.perso.heures': 'Nombre d\'heures',
  'rappels.perso.minutes': 'Nombre de minutes',
  'rappels.perso.moins': 'Diminuer',
  'rappels.perso.plus': 'Augmenter',
  'rappels.perso.aideDuree': 'De 5 min à 7 jours ; les minutes vont de 5 en 5.',
  'rappels.perso.quelJour': 'Quel jour',
  'rappels.perso.jour.0': 'Le jour même',
  'rappels.perso.jour.1': 'La veille',
  'rappels.perso.jour.n': '{count} jours avant',
  'rappels.perso.jour.lu': 'Quel jour : {value}. Changer',
  'rappels.perso.aQuelleHeure': 'À quelle heure',
  'rappels.perso.heure.lu': 'À quelle heure : {value}. Changer',
  'rappels.perso.aideHeure': 'Le jour même, la veille, ou jusqu\'à 7 jours avant.',
  'rappels.perso.aideHeure.repete': 'Le jour même, la veille, ou jusqu\'à 7 jours avant. Pour ce qui se répète : à chaque fois.',
  // Aperçu : « Mercredi 25 novembre à 16:30 », dessous « 1 h 30 avant l'échéance (18:00) »
  'rappels.perso.apercu': '{date} à {time}',
  'rappels.perso.apercu.echeance': '{duration} avant l\'échéance ({time})',
  'rappels.perso.apercu.debut': '{duration} avant le début ({time})',
  'rappels.perso.apercu.trop': 'De 5 min à 7 jours.',
  'rappels.perso.apercu.revient': 'Cette tâche revient avant : ce rappel ne partira pas.',
  'rappels.perso.apercu.identique': 'C\'est déjà l\'autre rappel.',
  'rappels.perso.annuler': 'Annuler',
  'rappels.perso.ok': 'OK',

  // Fiche d'un rendez-vous : moments des rappels (« à 13:30 et à 14:30 »,
  // réunis par formatList)
  'rappels.fiche.a': 'à {time}',
  'rappels.fiche.veilleA': 'la veille à {time}',
  'rappels.fiche.joursAvantA': { one: '{count} jour avant à {time}', other: '{count} jours avant à {time}' },
};
