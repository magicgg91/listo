// Textes de server/notify.js, server/push.js, server/routes/push.js, server/news.js (contenu des notifications, réponses du serveur), en français.
// Chaque nom commence par « alertes. ».

export default {
  // Dernier élément d'une énumération trop longue (formatList, server/notify.js) :
  // « Lait, Pain et 3 autres », « Léa, Marc et 2 autres »
  'alertes.noms.autres': { one: '{count} autre', other: '{count} autres' },
  // Auteur inconnu ou disparu
  'alertes.quelquun': 'Quelqu\'un',
  'alertes.ancienMembre': 'Un ancien membre',
  // Auteur d'une nouveauté dont le compte n'existe plus (Nouveautés, server/news.js)
  'alertes.nouveautes.ancienMembre': 'un ancien membre',

  // a) Modifications des autres (titre)
  'alertes.tour.detail': 'C\'est votre tour : {names}',
  'alertes.tour': 'C\'est votre tour dans « {list} »',
  // Une personne (un) ou plusieurs (plusieurs) ; count : nombre de tâches
  'alertes.attribue.un': { one: '{people} vous a attribué une tâche dans « {list} »', other: '{people} vous a attribué {count} tâches dans « {list} »' },
  'alertes.attribue.plusieurs': { one: '{people} vous ont attribué une tâche dans « {list} »', other: '{people} vous ont attribué {count} tâches dans « {list} »' },
  // count : nombre de personnes qui ont modifié la liste
  'alertes.modifie': { one: '{people} a modifié « {list} »', other: '{people} ont modifié « {list} »' },
  // a) Modifications des autres (texte)
  'alertes.changements': { one: '{count} changement', other: '{count} changements' },
  'alertes.detail.pourVous': 'Pour vous : {names}',
  'alertes.detail.ajoute': 'Ajouté : {names}',
  'alertes.detail.modifie': 'Modifié : {names}',
  'alertes.detail.coche': 'Coché : {names}',

  // c) Envies : réservation ou participation
  'alertes.envie.visiteur': '{name} (lien public)',
  'alertes.envie.participe.nom': '{actor} participe à « {item} »',
  'alertes.envie.participe': '{actor} participe à un cadeau',
  'alertes.envie.reserve.nom': '{actor} a réservé « {item} »',
  'alertes.envie.reserve': '{actor} a réservé un souhait',
  'alertes.envie.liste': 'Liste « {list} »',

  // d) Partage
  'alertes.partage.ajoute': '{actor} vous a ajouté à « {list} »',
  'alertes.partage.ajoute.modification': 'Vous pouvez la modifier.',
  'alertes.partage.ajoute.lecture': 'En lecture seule.',
  'alertes.partage.droit': 'Votre droit sur « {list} » a changé',
  'alertes.partage.droit.modification': 'Vous pouvez maintenant la modifier.',
  'alertes.partage.droit.lecture': 'Elle est maintenant en lecture seule pour vous.',

  // Notes (étape 3) : modifications des autres (count : nombre de
  // personnes), partage, droit changé ; sans titre : « une note »
  'alertes.note.modifie': { one: '{people} a modifié la note « {note} »', other: '{people} ont modifié la note « {note} »' },
  'alertes.note.modifie.sansTitre': { one: '{people} a modifié une note', other: '{people} ont modifié une note' },
  'alertes.note.partage': '{actor} a partagé la note « {note} » avec vous',
  'alertes.note.partage.sansTitre': '{actor} a partagé une note avec vous',
  'alertes.note.droit': 'Votre droit sur la note « {note} » a changé',
  'alertes.note.droit.sansTitre': 'Votre droit sur une note a changé',
  'alertes.noteIntrouvable': 'Note introuvable.',

  // Projets (étape 3) : nouvelles cartes, attribution, commentaires et
  // modifications d'une carte suivie, rappel, partage. count : nombre de
  // personnes ; {cards} : « 3 cartes ». Sans le détail, la carte n'est pas
  // nommée ; jamais le texte d'un commentaire.
  'alertes.projet.cartes': { one: '{count} carte', other: '{count} cartes' },
  'alertes.projet.ajoute': { one: '{people} a ajouté {cards} dans « {project} »', other: '{people} ont ajouté {cards} dans « {project} »' },
  'alertes.projet.attribue': { one: '{people} vous a attribué {cards} dans « {project} »', other: '{people} vous ont attribué {cards} dans « {project} »' },
  'alertes.projet.attribue.nom': { one: '{people} vous a attribué « {card} » dans « {project} »', other: '{people} vous ont attribué « {card} » dans « {project} »' },
  'alertes.carte.commente': { one: '{people} a commenté une carte dans « {project} »', other: '{people} ont commenté une carte dans « {project} »' },
  'alertes.carte.commente.nom': { one: '{people} a commenté « {card} »', other: '{people} ont commenté « {card} »' },
  'alertes.carte.commentaires': { one: '{count} commentaire', other: '{count} commentaires' },
  'alertes.carte.modifie': { one: '{people} a modifié une carte dans « {project} »', other: '{people} ont modifié une carte dans « {project} »' },
  'alertes.carte.modifie.nom': { one: '{people} a modifié « {card} »', other: '{people} ont modifié « {card} »' },
  'alertes.carte.change.deplacee': 'Déplacée vers « {column} »',
  'alertes.carte.change.move': 'Déplacée',
  'alertes.carte.change.due': 'Échéance changée',
  'alertes.carte.change.done': 'Faite',
  'alertes.carte.change.undone': 'Plus faite',
  'alertes.carte.change.describe': 'Description modifiée',
  'alertes.carte.debloquee': 'Une carte que vous suivez n\'est plus bloquée dans « {project} »',
  'alertes.carte.debloquee.nom': '« {card} » n\'est plus bloquée',
  'alertes.carte.rappel.aujourdhui': 'Rappel : une carte aujourd\'hui à {time}',
  'alertes.carte.rappel.demain': 'Rappel : une carte demain à {time}',
  'alertes.carte.rappel.date': 'Rappel : une carte le {date} à {time}',
  'alertes.carte.rappel.journee.aujourdhui': 'Rappel : une carte aujourd\'hui',
  'alertes.carte.rappel.journee.demain': 'Rappel : une carte demain',
  'alertes.carte.rappel.journee.date': 'Rappel : une carte le {date}',
  'alertes.carte.dansProjet': 'Dans « {project} »',
  'alertes.projet.partage': '{actor} a partagé le projet « {project} » avec vous',
  'alertes.projet.droit.modifier': 'Vous pouvez modifier toutes les cartes et les colonnes.',
  'alertes.projet.droit.contribuer': 'Vous pouvez ajouter des cartes et commenter.',
  'alertes.projet.droit.lire': 'En lecture seule.',
  'alertes.projet.activer': 'Activez « Projets » dans Réglages › Fonctions pour le voir.',
  'alertes.liste.activer': 'Activez « Listes » dans Réglages › Fonctions pour la voir.',

  // b) Résumé quotidien des échéances
  'alertes.echeances.aujourdhui': { one: '{count} tâche à faire aujourd\'hui', other: '{count} tâches à faire aujourd\'hui' },
  // En retard, après « … à faire aujourd'hui »
  'alertes.echeances.retard': '{count} en retard',
  // En retard, seules
  'alertes.echeances.retard.seules': { one: '{count} tâche en retard', other: '{count} tâches en retard' },
  // Tâche à heure précise (détail) : « Plombier (14:00) »
  'alertes.echeances.heure': '{name} ({time})',
  'alertes.dans': 'Dans « {list} »',
  'alertes.dansListes': 'Dans {count} listes',
  // Avec des cartes des projets montrés dans Échéances (étape 4 du cadrage
  // des projets) : « 3 échéances aujourd'hui · 1 en retard »
  'alertes.echeances.aujourdhui.cartes': { one: '{count} échéance aujourd\'hui', other: '{count} échéances aujourd\'hui' },
  'alertes.echeances.retard.seules.cartes': { one: '{count} échéance en retard', other: '{count} échéances en retard' },
  'alertes.echeances.dansListesProjets': 'Dans {count} listes et projets',

  // e) Rappel d'une tâche (sans le détail : titre)
  'alertes.rappel.aujourdhui': 'Rappel : une tâche aujourd\'hui à {time}',
  'alertes.rappel.demain': 'Rappel : une tâche demain à {time}',
  'alertes.rappel.date': 'Rappel : une tâche le {date} à {time}',
  'alertes.rappel.journee.aujourdhui': 'Rappel : une tâche aujourd\'hui',
  'alertes.rappel.journee.demain': 'Rappel : une tâche demain',
  'alertes.rappel.journee.date': 'Rappel : une tâche le {date}',
  // e) Rappel d'une tâche (avec le détail : titre, puis texte)
  'alertes.rappel.detail': 'Rappel : {name}',
  'alertes.rappel.detail.aujourdhui': 'Aujourd\'hui à {time} · « {list} »',
  'alertes.rappel.detail.demain': 'Demain à {time} · « {list} »',
  'alertes.rappel.detail.date': 'Le {date} à {time} · « {list} »',
  'alertes.rappel.detail.journee.aujourdhui': 'Aujourd\'hui · « {list} »',
  'alertes.rappel.detail.journee.demain': 'Demain · « {list} »',
  'alertes.rappel.detail.journee.date': 'Le {date} · « {list} »',

  // Notification test (server/push.js)
  'alertes.test.corps': 'Notification test : les notifications arrivent bien sur cet appareil.',

  // Réponses de l'API des notifications (server/routes/push.js)
  'alertes.abonnementRefuse': 'Abonnement refusé : ce service de notification n\'est pas reconnu.',
  'alertes.autreCompte': 'Cet appareil reçoit déjà les notifications d\'un autre compte. Déconnectez ce compte sur cet appareil, puis réessayez.',
  'alertes.reglageInvalide': 'Réglage des notifications invalide.',
  'alertes.silencerInvalide': 'Valeur « muted » invalide (true ou false).',
  'alertes.listeIntrouvable': 'Liste introuvable.',
  'alertes.tropDeDemandes': 'Trop de demandes. Réessayez dans quelques minutes.',
  // Résultat de la notification test
  'alertes.test.inactif': 'Les notifications ne sont pas activées sur cet appareil.',
  'alertes.test.expire': 'L\'abonnement de cet appareil a expiré. Désactivez puis réactivez les notifications.',
  'alertes.test.refuse': 'Le service de notification a refusé l\'envoi. Réessayez plus tard.',
  'alertes.test.sansReponse': 'Le service de notification n\'a pas répondu. Réessayez plus tard.',

  // Rendez-vous de l'Agenda (server/notify.js) : modifications, annulations,
  // partage, rappels, résumé du matin
  'alertes.rdv.modifie': { one: '{people} a modifié « {title} »', other: '{people} ont modifié « {title} »' },
  'alertes.rdv.annuleFois': { one: '{people} a annulé « {title} » du {date}', other: '{people} ont annulé « {title} » du {date}' },
  'alertes.rdv.annule': { one: '{people} a annulé « {title} »', other: '{people} ont annulé « {title} »' },
  'alertes.rdv.le': 'Le {date}',
  'alertes.rdv.partage': '{actor} a partagé le rendez-vous « {title} » avec vous',
  'alertes.rdv.partage.modification': 'Vous pouvez le modifier.',
  'alertes.rdv.partage.lecture': 'En lecture seule.',
  'alertes.rdv.activer': 'Activez « Agenda » dans Réglages › Fonctions pour le voir.',
  'alertes.depenses.droit.modifier': 'Vous pouvez ajouter et modifier toutes les dépenses.',
  'alertes.depenses.droit.contribuer': 'Vous pouvez ajouter des dépenses.',
  'alertes.depenses.droit.lire': 'En lecture seule.',
  'alertes.depenses.activer': 'Activez « Dépenses » dans Réglages › Fonctions pour le voir.',
  'alertes.rdv.rappel.aujourdhui': '{title} à {time}',
  'alertes.rdv.rappel.demain': '{title} demain à {time}',
  'alertes.rdv.rappel.date': '{title} le {date} à {time}',
  'alertes.rdv.rappel.journee.aujourdhui': '{title} aujourd\'hui',
  'alertes.rdv.rappel.journee.demain': '{title} demain',
  'alertes.rdv.rappel.journee.date': '{title} le {date}',
  'alertes.rdv.aujourdhui': { one: '{count} rendez-vous aujourd\'hui', other: '{count} rendez-vous aujourd\'hui' },
  'alertes.prix.baisse': 'Un prix a baissé dans « {list} »',
  'alertes.prix.baisse.nom': '{item} : {price} (−{diff})',
  'alertes.prix.baisse.liste': 'Prix en baisse · {list}',
};
