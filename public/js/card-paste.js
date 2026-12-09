// Coller dans une carte ouverte, sur ordinateur (demande du propriétaire du
// 9 décembre 2026) : sans choisir d'endroit, Ctrl+V (ou Cmd+V) ajoute ce
// qui est collé à la bonne place.
// - une seule adresse http ou https : un lien de la carte (sans titre) ;
// - tout autre texte : à la fin de la description, sur une nouvelle ligne ;
// - une image seule (capture d'écran…) : une photo de la carte.
// Un message court dit ce qui a été ajouté, avec « Annuler ».
// Seulement quand aucun champ de saisie n'a le curseur : dans un champ, le
// collage reste celui du champ. Règles pures (testées sans écran) ; le
// geste lui-même est dans screens/project-card.js.

import { cleanLinkUrl, CARD_DESCRIPTION_MAX } from './projects.js';

// Ce que devient le collage : 'photo', 'link', 'text', ou null (rien)
// hasImage : une image dans le presse-papiers ; text : son texte simple.
// Le texte passe d'abord : un tableur ou un traitement de texte copient
// souvent aussi une image de ce qui est copié ; une capture d'écran, elle,
// n'a pas de texte.
export function pasteKind({ hasImage = false, text = '' } = {}) {
  const value = typeof text === 'string' ? text.trim() : '';
  if (value) return cleanLinkUrl(value) ? 'link' : 'text';
  return hasImage ? 'photo' : null;
}

// Description après l'ajout du texte collé : à la fin, sur une nouvelle
// ligne (retours à la ligne de Windows ramenés à « \n », lignes vides
// autour retirées). null si le résultat dépasse la taille permise.
export function appendedDescription(current, pasted) {
  const added = String(pasted ?? '').replace(/\r\n?/g, '\n').replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, '');
  const before = String(current ?? '').replace(/\s+$/, '');
  const next = before ? `${before}\n${added}` : added;
  return next.length > CARD_DESCRIPTION_MAX ? null : next;
}

// Vrai si le collage vise un champ de saisie (il garde alors son collage
// habituel) : champ, zone de texte, liste, ou texte modifiable
export function pasteInField(target) {
  return Boolean(target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
}
