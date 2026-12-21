// Textes des rappels (public/js/reminders.js, screens/reminders-field.js),
// en français : la liste commune des tâches, des cartes et des rendez-vous
// (décisions du 4 décembre 2026, docs/cadrage-rappels.md). Chaque nom
// commence par « rappels. ».

export default {
  // Liste de choix
  'rappels.aucun': 'Aucun',
  'rappels.aLHeure': 'À l\'heure',
  'rappels.avant': '{duration} avant',
  'rappels.veille24': 'La veille (24\u00a0h avant)',
  'rappels.court.veille': 'la veille',
  'rappels.jourMeme': 'Le jour même à {time}',
  'rappels.veille': 'La veille à {time}',
  'rappels.joursAvant': { one: '{count}\u00a0jour avant à {time}', other: '{count}\u00a0jours avant à {time}' },
  // Sans l'heure (titre de la fiche d'un rendez-vous « Toute la journée »)
  'rappels.jourMeme.seul': 'Le jour même',
  'rappels.veille.seul': 'La veille',
  'rappels.joursAvant.seul': { one: '{count}\u00a0jour avant', other: '{count}\u00a0jours avant' },
  'rappels.personnalise': 'Personnalisé…',
  // Durées (« 1 h 30 avant »)
  'rappels.duree.minutes': '{count}\u00a0min',
  'rappels.duree.heures': { one: '{count}\u00a0h', other: '{count}\u00a0h' },
  'rappels.duree.heuresMinutes': '{hours}\u00a0h\u00a0{minutes}',
  'rappels.duree.jours': { one: '{count}\u00a0jour', other: '{count}\u00a0jours' },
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
  'rappels.perso.aideDuree': 'De 5\u00a0min à 7\u00a0jours ; les minutes vont de 5 en 5.',
  'rappels.perso.quelJour': 'Quel jour',
  'rappels.perso.jour.0': 'Le jour même',
  'rappels.perso.jour.1': 'La veille',
  'rappels.perso.jour.n': '{count}\u00a0jours avant',
  'rappels.perso.jour.lu': 'Quel jour : {value}. Changer',
  'rappels.perso.aQuelleHeure': 'À quelle heure',
  'rappels.perso.heure.lu': 'À quelle heure : {value}. Changer',
  'rappels.perso.aideHeure': 'Le jour même, la veille, ou jusqu\'à 7\u00a0jours avant.',
  'rappels.perso.aideHeure.repete': 'Le jour même, la veille, ou jusqu\'à 7\u00a0jours avant. Pour ce qui se répète : à chaque fois.',
  // Aperçu : « Mercredi 25 novembre à 16:30 », dessous « 1 h 30 avant l'échéance (18:00) »
  'rappels.perso.apercu': '{date} à {time}',
  'rappels.perso.apercu.echeance': '{duration} avant l\'échéance ({time})',
  'rappels.perso.apercu.debut': '{duration} avant le début ({time})',
  'rappels.perso.apercu.trop': 'De 5\u00a0min à 7\u00a0jours.',
  'rappels.perso.apercu.revient': 'Cette tâche revient avant : ce rappel ne partira pas.',
  'rappels.perso.apercu.identique': 'C\'est déjà l\'autre rappel.',
  'rappels.perso.annuler': 'Annuler',
  'rappels.perso.ok': 'OK',

  // Fiche d'un rendez-vous : moments des rappels (« à 13:30 et à 14:30 »,
  // réunis par formatList)
  'rappels.fiche.a': 'à {time}',
  'rappels.fiche.veilleA': 'la veille à {time}',
  'rappels.fiche.joursAvantA': { one: '{count}\u00a0jour avant à {time}', other: '{count}\u00a0jours avant à {time}' },

  // Rappels propres à chacun (design/rappels-perso) : « Mes rappels »
  'rappels.miens.titre': 'Mes rappels',
  'rappels.miens.sous': '{title} · {when}',
  'rappels.miens.quand': '{day}, {time}',
  'rappels.miens.aide': 'Pour vous seulement : les autres ne voient pas vos rappels et gardent les leurs.',
  'rappels.miens.commeTous': 'Comme tout le monde',
  'rappels.miens.commeTous.aucun': 'Aucun rappel pour l’instant',
  'rappels.miens.propres': 'Mes propres rappels',
  'rappels.miens.propres.sous': 'Un ou deux, rien que pour vous',
  'rappels.miens.aucun': 'Aucun rappel pour moi',
  'rappels.miens.aucun.sous.item': 'Vous ne recevez rien pour cette tâche',
  'rappels.miens.aucun.sous.card': 'Vous ne recevez rien pour cette carte',
  'rappels.miens.aucun.sous.appointment': 'Vous ne recevez rien pour ce rendez-vous',
  'rappels.miens.annuler': 'Annuler',
  'rappels.miens.ok': 'OK',
  'rappels.miens.enregistre': 'Vos rappels sont enregistrés.',
  // Ligne cloche de la fiche d'un rendez-vous, et valeur de la ligne
  // « Mes rappels » (tâche, carte)
  'rappels.miens.fiche.un': 'Mon rappel {label}',
  'rappels.miens.fiche.plusieurs': 'Mes rappels {labels}',
  'rappels.miens.fiche.sous': 'Pour vous seulement · les autres : {labels}',
  'rappels.miens.fiche.seul': 'Pour vous seulement',
  'rappels.miens.fiche.aucun': 'Aucun rappel pour vous',
  'rappels.miens.fiche.aucun.sous': 'Les autres : {labels}',
  'rappels.miens.fiche.vide': 'Aucun rappel',
  'rappels.miens.fiche.ajouter': 'Ajouter un rappel pour vous',
  'rappels.miens.valeur.pourVous': '{labels}, pour vous',
  'rappels.miens.ligne.lu': 'Mes rappels : {text}, modifier',
  // Champ des rappels communs d'une tâche
  'rappels.pourTous.un': 'Rappel pour tous',
  'rappels.pourTous.deux': 'Rappels pour tous',
  // Fenêtre unique de l'ordinateur (design/fenetre-unique) : « Mes rappels »
  // dans le formulaire d'une tâche ou d'un rendez-vous
  'rappels.miens.pourVous': 'pour vous seulement',
  'rappels.miens.commeTous.avec': 'Comme tout le monde ({labels})',
  'rappels.miens.commeTous.sans': 'Comme tout le monde (aucun rappel)',
  'rappels.miens.choix.lu': 'Mes rappels, pour vous seulement : {label}, changer',
  'rappels.miens.champ.un': 'Mon rappel',
  'rappels.miens.champ.deux': 'Mes deux rappels',
};
