// « Dictée vocale » (décision du propriétaire du 1er décembre 2026,
// maquettes validées ; migration 53). Règles et « machine à états » du
// micro, sans aucune page touchée : testées automatiquement avec une fausse
// reconnaissance vocale (test/dictee.test.js). Les écrans sont dans
// screens/dictation.js.
//
// - Seule la reconnaissance vocale du navigateur sert (Web Speech API :
//   SpeechRecognition, ou webkitSpeechRecognition sur Safari et Chrome).
//   C'est le navigateur qui envoie la voix au service d'Apple (iPhone,
//   Safari), de Google (Android, Chrome) ou de Microsoft (Edge) et reçoit
//   le texte : Listo n'enregistre rien, n'envoie rien, et ne reçoit que le
//   texte, quand la personne l'ajoute ou l'enregistre.
// - Une seule phrase à la fois (continuous = false) ; le texte provisoire
//   s'affiche pendant qu'on parle (interimResults = true) ; l'écoute
//   s'arrête toute seule après un silence, ou d'un appui.
// - À la fin, seul le texte final reste (le texte provisoire est retiré
//   s'il n'a jamais été confirmé, sauf quand le navigateur s'arrête sans
//   erreur ni texte final : c'est alors ce qui a été affiché).
// - Une erreur donne un message court (errorKey) ; jamais de nouvel essai
//   tout seul.
// - Langue : celle du compte (« fr » → fr-FR, « en » → en-US), ou la
//   variante du navigateur dans cette langue (fr-CA, en-GB…).

import { baseLanguage, intlTag } from './i18n.js';

// Le constructeur de la reconnaissance vocale du navigateur, ou null
export function recognitionOf(win = globalThis) {
  return win?.SpeechRecognition ?? win?.webkitSpeechRecognition ?? null;
}

// Le navigateur sait-il reconnaître la voix ? (sinon : ni micro, et la
// ligne de Réglages › Fonctions est grisée, « Non disponible sur ce
// navigateur »)
export const dictationSupported = (win = globalThis) => Boolean(recognitionOf(win));

// Balise de langue de la reconnaissance : la variante préférée du
// navigateur si elle est dans la langue du compte (« fr-CA » pour un compte
// en français), sinon la variante de Listo (intlTag : fr-FR, en-US)
const TAG = /^[a-z]{2,3}-[a-z]{2}$/i;
export function recognitionLang(locale, languages = []) {
  for (const tag of languages ?? []) {
    const value = String(tag ?? '').replace('_', '-');
    if (TAG.test(value) && baseLanguage(value) === locale) {
      const [lang, region] = value.split('-');
      return `${lang.toLowerCase()}-${region.toUpperCase()}`;
    }
  }
  return intlTag(locale);
}

// Message court de chaque erreur du navigateur (nom du texte, i18n/…/
// dictee.js) ; « aborted » (arrêt voulu : écran quitté, « Annuler ») : rien
const ERRORS = {
  'not-allowed': 'dictee.erreur.micro',
  'service-not-allowed': 'dictee.erreur.micro',
  'audio-capture': 'dictee.erreur.micro',
  'no-speech': 'dictee.erreur.silence',
  network: 'dictee.erreur.reseau',
  'language-not-supported': 'dictee.erreur.langue',
};
export function errorKey(code) {
  if (code === 'aborted') return null;
  return ERRORS[code] ?? 'dictee.erreur.autre';
}

// Espaces en trop retirés
const tidy = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

// Texte du champ après la dictée : ce qui y était déjà, puis ce qui a été
// dit (séparés par une espace)
export function joinDictated(base, spoken) {
  const before = tidy(base);
  const said = tidy(spoken);
  if (!said) return before;
  return before ? `${before} ${said}` : said;
}

// Texte reconnu jusqu'ici : { final, interim } (résultats confirmés, et
// provisoires). results : la liste du navigateur (event.results)
export function transcriptOf(results) {
  const final = [];
  const interim = [];
  for (const result of Array.from(results ?? [])) {
    const text = result?.[0]?.transcript ?? '';
    (result?.isFinal ? final : interim).push(text);
  }
  return { final: tidy(final.join(' ')), interim: tidy(interim.join(' ')) };
}

// État du bouton micro : 'listening' (disque rouge, « Arrêter la dictée »),
// 'offline' (grisé, micro barré, aria-disabled : un appui explique
// pourquoi), sinon 'idle' (« Dicter »)
export function micState({ listening = false, online = true } = {}) {
  if (listening) return 'listening';
  return online ? 'idle' : 'offline';
}

// Délai de secours après « arrêter » : si le navigateur ne dit jamais que
// l'écoute est finie, elle se termine quand même (jamais bloquée)
export const STOP_FALLBACK_MS = 3000;

// La machine à états d'une dictée : 'idle' ↔ 'listening'.
// - Recognition : le constructeur du navigateur (recognitionOf) ;
// - onChange({ state, text, done }) : à chaque changement (texte affiché
//   pendant l'écoute ; done : la dictée est finie, text est le texte final) ;
// - onError(nom du texte) : message court à montrer.
// start({ lang, base }) : écoute (base : le texte déjà là, gardé devant) ;
// stop() : arrête l'écoute (le navigateur donne le texte final) ;
// commit() : finit tout de suite en gardant le texte affiché (« + » touché
// pendant l'écoute) et le renvoie ; cancel() : abandonne sans rien garder
// ni prévenir (écran quitté, « Annuler »).
// Minuteries du navigateur. Appelées par une petite fonction, jamais comme
// « timers.set(…) » : un navigateur refuse setTimeout appelé comme méthode
// d'un autre objet (« Illegal invocation ») ; c'est ce qui empêchait le
// micro rouge et la fermeture de « Note dictée » d'arrêter l'écoute
// (corrigé le 1er décembre 2026, test/dictee.test.js).
const BROWSER_TIMERS = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id),
};

export function createDictation({ Recognition = recognitionOf(), onChange = () => {}, onError = () => {}, timers = BROWSER_TIMERS } = {}) {
  let recognition = null;
  let state = 'idle';
  let session = 0; // chaque dictée a son numéro : les événements d'une ancienne sont ignorés
  let base = '';
  let finalText = '';
  let interimText = '';
  let failed = false;
  let fallback = null;

  const shown = () => joinDictated(base, joinDictated(finalText, interimText));

  function end(text) {
    timers.clear(fallback);
    fallback = null;
    session++;
    recognition = null;
    state = 'idle';
    onChange({ state, text, done: true });
  }
  // Fin normale (après un silence, un appui, une erreur)
  const finish = () => end(joinDictated(base, finalText || (failed ? '' : interimText)));

  function start({ lang, base: before = '' } = {}) {
    if (state === 'listening') return false;
    if (!Recognition) {
      onError('dictee.erreur.indisponible');
      return false;
    }
    const id = ++session;
    base = tidy(before);
    finalText = '';
    interimText = '';
    failed = false;
    try {
      recognition = new Recognition();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        if (id !== session) return;
        ({ final: finalText, interim: interimText } = transcriptOf(event?.results));
        onChange({ state, text: shown(), done: false });
      };
      recognition.onerror = (event) => {
        if (id !== session) return;
        failed = true;
        const key = errorKey(event?.error);
        if (key) onError(key);
      };
      recognition.onend = () => {
        if (id === session) finish();
      };
      state = 'listening';
      recognition.start();
    } catch {
      // (micro déjà pris, appel refusé par le navigateur…)
      session++;
      recognition = null;
      state = 'idle';
      onError('dictee.erreur.autre');
      return false;
    }
    onChange({ state, text: shown(), done: false });
    return true;
  }

  function stop() {
    if (state !== 'listening') return;
    const id = session;
    try {
      recognition.stop();
    } catch {
      finish();
      return;
    }
    timers.clear(fallback);
    // Le navigateur n'a pas fini à temps (certains ignorent stop()) : la
    // reconnaissance est coupée, le texte affiché est gardé
    fallback = timers.set(() => {
      if (id !== session || state !== 'listening') return;
      const current = recognition;
      finish();
      try {
        current?.abort();
      } catch {
        // déjà arrêtée : rien à faire
      }
    }, STOP_FALLBACK_MS);
  }

  function commit() {
    if (state !== 'listening') return null;
    const text = shown();
    const current = recognition;
    end(text);
    try {
      current?.abort();
    } catch {
      // déjà arrêtée : rien à faire
    }
    return text;
  }

  function cancel() {
    if (state !== 'listening') return;
    const current = recognition;
    timers.clear(fallback);
    fallback = null;
    session++;
    recognition = null;
    state = 'idle';
    try {
      current?.abort();
    } catch {
      // déjà arrêtée : rien à faire
    }
  }

  return {
    start,
    stop,
    commit,
    cancel,
    // Appui sur le micro : écoute, ou arrêt pendant l'écoute
    toggle(options) {
      if (state === 'listening') stop();
      else start(options);
    },
    get state() { return state; },
    get listening() { return state === 'listening'; },
  };
}
