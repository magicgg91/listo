// « Dictée vocale » à l'écran (décision du propriétaire du 1er décembre
// 2026, maquettes validées ; kit 16.55). Les règles et la machine à états
// sont dans ../dictation.js ; ici, les boutons et les feuilles :
//
// - micButton : le bouton micro (« Dicter » ; disque rouge « Arrêter la
//   dictée » pendant l'écoute ; grisé, micro barré et aria-disabled hors
//   ligne : un appui dit « Dictée indisponible hors ligne ») ;
// - listDictation : le micro dans la barre d'ajout d'une liste (courses,
//   tâches, envies). Le texte s'écrit dans le champ pendant qu'on parle ;
//   RIEN n'est ajouté avant « + » ou Entrée (on vérifie d'abord). Pendant
//   l'écoute : liseré rouge du champ, pastille « Je vous écoute… · touchez
//   pour arrêter » (un bouton qui arrête), ni loupe ni « Scanner » sur le
//   téléphone ; courses et tâches : « 3 articles seront ajoutés » quand le
//   texte en donne plusieurs (bulk-add.js ; jamais pour les envies) ;
// - noteDictationButton et openDictatedNote : la note rapide (écran Notes,
//   menu de gauche de l'ordinateur ; plus sur l'Accueil depuis le
//   2 décembre 2026, ni ligne « Dicter » dans la tuile Notes) : une feuille
//   « Note dictée » (grand micro, texte lu seulement, « Annuler » et
//   « Enregistrer la note », grisé pendant l'écoute et tant que rien n'est
//   dit), qui crée la note par l'opération habituelle note.create (file
//   d'attente : hors ligne compris une fois le texte là), sans titre (les
//   premiers mots servent de titre), puis « Note créée » avec « Ouvrir » ;
// - askDictationConsent : la feuille de confirmation à l'activation
//   (Réglages › Fonctions) : où va la voix, ce que Listo garde.
//
// Jamais de clavier ouvert ni de curseur mis dans un champ par la dictée
// (test/focus.test.js) ; textes posés avec textContent (h()).

import { h, icon, replace } from '../dom.js';
import { app, onDataChange } from '../app.js';
import { openSheet, toast, onPc } from '../ui.js';
import * as actions from '../actions.js';
import { navigate } from '../router.js';
import { t, getLocale } from '../i18n.js';
import { dictationOn } from '../features.js';
import { createDictation, dictationSupported, recognitionOf, recognitionLang, micState } from '../dictation.js';
import { splitItems } from '../bulk-add.js';
import { countItems } from '../words.js';
import { isWishList, commasFor } from '../list-types.js';
import { NOTE_BODY_MAX } from '../notes.js';

// Le micro est-il proposé ? « Dictée vocale » activée dans Réglages ›
// Fonctions (réglage du compte) ET un navigateur qui sait reconnaître la voix
export const dictationAvailable = () => dictationOn(app.data.features) && dictationSupported(window);

// Connecté ? (le navigateur le dit ; la reconnaissance vocale passe par
// Internet)
const isOnline = () => navigator.onLine !== false;

// Suit les changements de connexion ; renvoie la fonction qui arrête
function watchOnline(onChange) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

// Langue de la reconnaissance : celle du compte (ou sa variante du navigateur)
const lang = () => recognitionLang(getLocale(), navigator.languages ?? [navigator.language]);

// Nouvelle dictée (constructeur du navigateur ; messages courts)
const newDictation = (onChange) => createDictation({ Recognition: recognitionOf(window), onChange, onError: (key) => toast(t(key)) });

// Bouton micro. className : ses classes (« icon-btn », « btn btn--secondary
// btn--icon »…) ; label : son nom au repos ; onPress : appui quand il est
// utilisable. Renvoie { el, set(state) } ('idle', 'listening', 'offline').
export function micButton({ className = 'icon-btn', label = t('dictee.dicter'), iconClass = '', onPress }) {
  let state = 'idle';
  const el = h('button', {
    class: `${className} dictee-btn`,
    type: 'button',
    // Un appui ne lui donne pas le focus (le champ d'ajout, qui le contient,
    // ne paraît donc pas « sélectionné ») ; au clavier, Tab l'atteint
    onMousedown: (event) => event.preventDefault(),
    onClick: (event) => {
      // Dans une liste, le micro est dans le cadre du champ (un <label>) :
      // sans cela, Safari sur iPhone passe l'appui au champ (curseur,
      // clavier, articles récents) et l'écoute s'arrête aussitôt (vu sur
      // iPhone le 1er décembre 2026)
      event.preventDefault();
      event.stopPropagation();
      if (state === 'offline') toast(t('dictee.horsLigne'));
      else onPress();
    },
  });
  const set = (next) => {
    state = next;
    el.setAttribute('aria-label', next === 'listening' ? t('dictee.arreter') : label);
    if (next === 'offline') {
      el.removeAttribute('aria-pressed');
      el.setAttribute('aria-disabled', 'true');
    } else {
      el.setAttribute('aria-pressed', String(next === 'listening'));
      el.removeAttribute('aria-disabled');
    }
    replace(el, icon(next === 'offline' ? 'mic-off' : 'mic', iconClass));
  };
  set(isOnline() ? 'idle' : 'offline');
  return { el, set };
}

// Pastille « Je vous écoute… · touchez pour arrêter » (un bouton : un appui
// arrête l'écoute)
function livePill(onStop) {
  const pc = onPc();
  return h('button', {
    class: pc ? 'dictee-live' : 'dictee-live glass', // verre : téléphone (au-dessus de la liste)
    type: 'button',
    'aria-label': t(pc ? 'dictee.ecoute.lu.cliquer' : 'dictee.ecoute.lu.toucher'),
    onClick: onStop,
  },
  h('span', { class: 'dictee-live__dot', 'aria-hidden': 'true' }),
  h('span', {}, h('b', {}, t('dictee.ecoute')), h('span', { class: 'dictee-live__sub' }, ` · ${t(pc ? 'dictee.ecoute.cliquer' : 'dictee.ecoute.toucher')}`)));
}

// --- Barre d'ajout d'une liste ---
// input : le champ ; field : son cadre (label.addbar__field) ; addbar : la
// barre (téléphone : .addbar ; ordinateur : .pc-add) ; getList() : la liste
// affichée ; canUse() : barre utilisable (pas en lecture seule) ; scanButton
// et loupe : cachés pendant l'écoute sur le téléphone ; pc : ordinateur.
// Renvoie { el (le bouton, à poser dans le champ), refresh(), commit(),
// sync(), stop() } :
// - refresh() : montre ou cache le micro (réglage, navigateur, droits) ;
// - commit() : « + » ou Entrée pendant l'écoute : l'écoute s'arrête et le
//   texte affiché reste dans le champ, pour être ajouté ;
// - sync() : après un ajout, l'indication « … seront ajoutés » suit le champ ;
// - stop() : écran quitté, droit retiré : l'écoute est abandonnée.
export function listDictation({ input, field, addbar, getList, canUse, scanButton = null, loupe = null, pc = false }) {
  const hint = h('p', { class: 'dictee-hint', role: 'status', hidden: true });
  const pill = livePill(() => dictation.stop());
  pill.hidden = true;
  // Ordinateur : la ligne sous le champ (pastille, puis l'indication)
  const under = pc ? h('div', { class: 'dictee-under', hidden: true }, pill, hint) : null;
  if (pc) addbar.append(under);
  else addbar.append(pill, hint);
  // Texte que la dictée a laissé dans le champ (l'indication reste tant
  // qu'il n'a pas changé)
  let dictated = null;

  const dictation = newDictation(({ text, done }) => {
    // Jamais plus long que ce que le champ accepte à la main (maxlength :
    // une valeur posée par le code ne le respecte pas toute seule)
    const value = input.maxLength > 0 ? text.slice(0, input.maxLength) : text;
    input.value = value;
    dictated = value;
    if (done) showListening(false);
    showEnd();
    showHint();
  });

  // Téléphone : on voit la fin du texte dicté (les derniers mots dits) ; le
  // début s'efface en fondu, jusqu'à ce que la personne touche le champ
  function showEnd() {
    if (pc) return;
    const measure = () => {
      input.scrollLeft = input.scrollWidth;
      field.classList.toggle('is-overflow', dictated !== null && input.value === dictated && input.scrollWidth > input.clientWidth + 1);
    };
    measure();
    requestAnimationFrame(measure); // (après le changement de la barre)
  }
  const mic = micButton({ label: t('dictee.dicter'), onPress: () => toggle() });

  // « 3 articles seront ajoutés » : courses et tâches (jamais les envies),
  // pendant l'écoute et après, tant que le champ garde le texte dicté
  function showHint() {
    const list = getList();
    const count = dictated !== null && input.value === dictated && list && !isWishList(list) ? splitItems(input.value, { commas: commasFor(list) }).length : 0;
    if (count > 1) replace(hint, icon('layers', 'icon--xs'), t('dictee.plusieurs', { items: countItems(count, list) }));
    hint.hidden = count < 2;
    if (under) under.hidden = hint.hidden && pill.hidden;
  }

  function showListening(on) {
    field.classList.toggle('is-listening', on);
    addbar.classList.toggle('is-dictating', on);
    pill.hidden = !on;
    mic.set(on ? 'listening' : micState({ online: isOnline() }));
    // Téléphone : ni « Scanner » ni loupe pendant l'écoute (une seule
    // saisie à la fois) ; ils reviennent ensuite
    if (!pc && loupe) loupe.classList.toggle('dictee-away', on);
    if (!pc && scanButton) scanButton.classList.toggle('dictee-away', on);
    if (under) under.hidden = hint.hidden && pill.hidden;
  }

  function toggle() {
    if (dictation.listening) {
      dictation.stop();
      return;
    }
    if (!canUse()) return;
    // Jamais de curseur : le champ perd le sien s'il l'avait (le clavier
    // se replie), la voix écrit dedans sans l'ouvrir
    if (document.activeElement === input) input.blur();
    if (dictation.start({ lang: lang(), base: input.value })) showListening(true);
  }

  // La personne touche le champ pendant l'écoute : l'écoute s'arrête, le
  // texte reste (elle corrige au clavier) ; elle tape : l'indication suit
  input.addEventListener('focus', () => {
    commit();
    field.classList.remove('is-overflow');
  });
  input.addEventListener('input', () => showHint());

  function commit() {
    if (dictation.commit() !== null) showListening(false);
  }

  function refresh() {
    const shown = dictationAvailable() && canUse();
    mic.el.hidden = !shown;
    if (!shown) stop();
    if (!dictation.listening) mic.set(micState({ online: isOnline() }));
  }
  function stop() {
    if (!dictation.listening) return;
    dictation.cancel();
    showListening(false);
  }
  const unwatch = watchOnline(() => {
    // Hors ligne pendant l'écoute : le navigateur s'arrête de lui-même
    // (erreur « network ») ; le bouton suit
    if (!dictation.listening) mic.set(micState({ online: isOnline() }));
  });
  const unsubscribe = onDataChange(() => refresh());
  refresh();

  return {
    el: mic.el,
    refresh,
    commit,
    sync: () => {
      showEnd();
      showHint();
    },
    stop,
    dispose() {
      stop();
      unwatch();
      unsubscribe();
    },
  };
}

// --- Note rapide ---

// Bouton micro qui ouvre la feuille « Note dictée » (nom lu « Dicter une
// note »). className : ses classes ; caché quand la dictée n'est pas
// proposée (réglage, navigateur). Renvoie { el, refresh(), dispose() }.
export function noteDictationButton({ className = 'icon-btn', iconClass = '' } = {}) {
  const mic = micButton({ className, iconClass, label: t('dictee.note.dicter'), onPress: () => openDictatedNote({ returnTo: mic.el }) });
  mic.el.setAttribute('title', t('dictee.note.dicter'));
  const refresh = () => {
    mic.el.hidden = !dictationAvailable();
    mic.set(micState({ online: isOnline() }));
  };
  const unwatch = watchOnline(refresh);
  const unsubscribe = onDataChange(refresh);
  refresh();
  return { el: mic.el, refresh, dispose: () => { unwatch(); unsubscribe(); } };
}

// Feuille « Note dictée ». Ouverte par un appui (la reconnaissance vocale ne
// démarre qu'après un geste) : l'écoute commence tout de suite. Le grand
// micro arrête, puis reprend (le nouveau texte s'ajoute à la suite).
// « Enregistrer la note » : grisé pendant l'écoute et tant que le texte est
// vide. Hors ligne : rien ne s'ouvre, un message le dit.
export function openDictatedNote({ returnTo = null } = {}) {
  if (!isOnline()) {
    toast(t('dictee.horsLigne'));
    return;
  }
  const pc = onPc();
  let text = '';
  const area = h('textarea', { class: 'input dictee-text', readonly: true, rows: '4', 'aria-label': t('dictee.note.texte') });
  const big = h('button', { class: 'dictee-big dictee-btn', type: 'button', onClick: () => toggle() }, icon('mic'));
  const status = h('p', { class: 'dictee-status', role: 'status' });
  const save = h('button', { class: 'btn btn--primary', type: 'button', disabled: true, onClick: () => saveNote() }, t('dictee.note.enregistrer'));
  const dictation = newDictation(({ state, text: said }) => {
    const value = said.slice(0, NOTE_BODY_MAX); // longueur d'une note (notes.js)
    text = value;
    area.value = value;
    area.scrollTop = area.scrollHeight;
    draw(state === 'listening');
  });

  function draw(listening) {
    big.setAttribute('aria-pressed', String(listening));
    big.setAttribute('aria-label', listening ? t('dictee.arreter') : t('dictee.note.reprendre'));
    replace(status, listening
      ? [h('span', { class: 'dictee-live__dot', 'aria-hidden': 'true' }), h('span', {}, h('b', {}, t('dictee.ecoute')), h('span', { class: 'dictee-live__sub' }, ` · ${t(pc ? 'dictee.ecoute.cliquer' : 'dictee.ecoute.toucher')}`))]
      : [h('span', { class: 'dictee-live__sub' }, t(pc ? 'dictee.note.reprendre.cliquer' : 'dictee.note.reprendre.toucher'))]);
    save.disabled = !saveAllowed({ listening, text });
  }

  function toggle() {
    if (dictation.listening) dictation.stop();
    else if (!isOnline()) toast(t('dictee.horsLigne'));
    else if (dictation.start({ lang: lang(), base: text })) draw(true);
  }

  async function saveNote() {
    if (!saveAllowed({ listening: dictation.listening, text })) return;
    const body = text;
    sheet.close();
    // Sans titre : les premiers mots servent de titre (notes.js, titleOf)
    const noteId = await actions.createNote({ title: '', body });
    toast(t('dictee.note.creee'), { action: t('notes.ouvrir'), onAction: () => navigate('note', { id: noteId }) });
  }

  const sheet = openSheet({
    title: t('dictee.note.titre'),
    content: [
      h('div', { class: 'dictee-sheet' }, big, status, area),
      h('div', { class: 'dialog__actions' },
        h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => sheet.close() }, t('fenetres.annuler')),
        save),
    ],
    // Fermée (« Annuler », croix, Retour) : l'écoute s'arrête, rien n'est gardé
    onClose: () => dictation.cancel(),
    returnTo,
    size: 'sm',
  });
  draw(false);
  if (dictation.start({ lang: lang(), base: '' })) draw(true);
  return sheet;
}

// « Enregistrer la note » permis ? Jamais pendant l'écoute, jamais vide
export const saveAllowed = ({ listening, text }) => !listening && String(text ?? '').trim() !== '';

// --- Activation (Réglages › Fonctions) ---
// Feuille de confirmation : où va la voix, ce que Listo garde, Internet, le
// micro. « votre téléphone » sur le téléphone, « votre navigateur » sur
// l'ordinateur. Renvoie une promesse : true si la personne active.
export function askDictationConsent() {
  const pc = onPc();
  return new Promise((resolve) => {
    let answer = false;
    const point = (name, text) => h('li', {}, icon(name, 'icon--sm'), h('span', {}, text));
    const sheet = openSheet({
      title: t('dictee.activer.titre'),
      content: [
        h('p', { class: 'sheet__sub' }, t(pc ? 'dictee.activer.texte.pc' : 'dictee.activer.texte.telephone')),
        h('ul', { class: 'dictee-points' },
          point('lock', t('dictee.activer.garde')),
          point('cloud-ok', t('dictee.activer.internet')),
          point('mic', t(pc ? 'dictee.activer.micro.pc' : 'dictee.activer.micro.telephone'))),
        h('div', { class: 'dialog__actions' },
          h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => sheet.close() }, t('fenetres.annuler')),
          h('button', {
            class: 'btn btn--primary',
            type: 'button',
            onClick: () => {
              answer = true;
              sheet.close();
            },
          }, t('dictee.activer.bouton'))),
      ],
      onClose: () => resolve(answer),
      size: 'sm',
    });
  });
}
