// Textes du suivi des prix d'une liste d'envies (screens/price-watch.js,
// formulaire de la liste, fiche d'un souhait, menu de la liste), en
// français. Chaque nom commence par « prix. ».

export default {
  // Options de la liste (« Modifier la liste », listes d'envies)
  'prix.option.suivre': 'Suivre les prix',
  'prix.option.suivre.detail': 'Listo relève le prix sur la page du lien de chaque souhait.',
  'prix.frequence': 'Vérifier le prix',
  'prix.frequence.toutes.heures': 'Toutes les',
  'prix.frequence.toutes.jours': 'Tous les',
  'prix.frequence.nombre.heures': 'Nombre d\'heures',
  'prix.frequence.nombre.jours': 'Nombre de jours',
  'prix.frequence.unite': 'Heures ou jours',
  'prix.frequence.heures': { one: 'heure', other: 'heures' },
  'prix.frequence.jours': { one: 'jour', other: 'jours' },
  'prix.frequence.detail': 'De 6 heures à 30 jours. Le prix est aussi vérifié quand vous ajoutez ou changez un lien.',

  // Fiche d'un souhait
  'prix.indicatif.suivi': 'Mis à jour par le suivi des prix. Vous pouvez toujours le changer.',
  'prix.attente': 'Listo va chercher le prix sur la page du lien : il apparaîtra ici dans quelques minutes.',
  'prix.suivi.titre': 'Prix suivi',
  'prix.variation.baisse': '−{diff} le {date}',
  'prix.variation.hausse': '+{diff} le {date}',
  'prix.variation.premier': 'Premier relevé le {date}',
  'prix.verifie.heures': { one: 'Vérifié {when} sur {host}, toutes les heures.', other: 'Vérifié {when} sur {host}, toutes les {count} heures.' },
  'prix.verifie.jours': { one: 'Vérifié {when} sur {host}, tous les jours.', other: 'Vérifié {when} sur {host}, tous les {count} jours.' },
  'prix.quand.date': 'le {date}',
  'prix.quand.aujourdhui': 'aujourd’hui à {time}',
  'prix.derniere.echec': 'Dernière vérification {when}, sans prix trouvé.',
  // Pourquoi aucun prix (une phrase)
  'prix.raison.blocked': '{host} n’a pas laissé Listo lire la page.',
  'prix.raison.missing': 'Aucun prix trouvé sur cette page.',
  'prix.raison.currency': 'Le prix de cette page n’est pas en {currency}.',
  'prix.raison.failed': 'La page n’a pas pu être lue.',
  'prix.echec.titre': 'Prix pas trouvé pour l’instant',
  'prix.echec.suite': 'Listo réessaiera à la prochaine vérification ; en attendant, tapez le prix vous-même.',
  'prix.echec.reessayer': 'Réessayer',
  // Site protégé contre les lectures automatiques (DataDome…), 15 décembre 2026
  'prix.protege.titre': 'Prix à taper vous-même',
  'prix.protege.texte': '{host} refuse les lectures automatiques : Listo ne peut pas y lire le prix. Tapez-le dans « Prix indicatif ».',
  // Premier prix trouvé
  'prix.trouve.titre': 'Prix trouvé sur la page : {price}',
  'prix.trouve.source.produit': 'Lu dans les informations du produit ({host}). Vérifiez qu’il s’agit bien du bon article.',
  'prix.trouve.source.balises': 'Lu dans les balises de la page ({host}). Vérifiez qu’il s’agit bien du bon article.',
  'prix.trouve.source.bloc': 'Lu dans le bloc de prix de la page ({host}). Vérifiez qu’il s’agit bien du bon article.',
  'prix.trouve.source.texte': 'Lu dans le texte de la page ({host}). Vérifiez qu’il s’agit bien du bon article.',
  'prix.trouve.non': 'Non merci',
  'prix.trouve.oui': 'Utiliser ce prix',
  'prix.trouve.utilise': 'Prix indicatif mis à jour',
  // « Me prévenir d'une baisse », pour soi seul
  'prix.alerte.titre': 'Me prévenir d’une baisse',
  'prix.alerte.commeListe.oui': 'Comme la liste (oui)',
  'prix.alerte.commeListe.non': 'Comme la liste (non)',
  'prix.alerte.oui': 'Oui',
  'prix.alerte.non': 'Non',
  'prix.alerte.detail': 'Pour vous seul. Le réglage de la liste est dans son menu ⋮.',
  'prix.historique': 'Historique',
  'prix.verifier.maintenant': 'Vérifier le prix maintenant',
  'prix.verifier.horsLigne': 'Vérifier le prix demande une connexion.',
  'prix.verifier.trouve': 'Prix vérifié : {price}',
  'prix.verifier.rien': 'Prix pas trouvé cette fois',
  // Courbe (nom lu)
  'prix.courbe.lu': 'Évolution du prix : {points}',
  'prix.courbe.point': '{price} le {date}',
  'prix.courbe.dernier': '{price} depuis le {date}',

  // Historique du prix
  'prix.historique.titre': 'Historique du prix',
  'prix.historique.sous': '{item} · {host}',
  'prix.historique.changements': 'Changements de prix',
  'prix.historique.le': 'Le {date}',
  'prix.historique.premier': 'Premier relevé',
  'prix.historique.pied': 'Seuls les changements de prix sont gardés. Dernière vérification : {when}.',

  // Liste et menu ⋮ de la liste
  'prix.liste.baisse': '−{diff}',
  'prix.liste.baisse.lu': 'Prix en baisse de {diff}',
  'prix.menu.couper': 'Ne plus prévenir des baisses de prix',
  'prix.menu.activer': 'Prévenir des baisses de prix',
  'prix.menu.coupe': 'Plus d’alerte de baisse de prix pour cette liste',
  'prix.menu.active': 'Alertes de baisse de prix activées pour cette liste',
};
