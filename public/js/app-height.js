// Hauteur de l'application = hauteur VISIBLE de l'écran, remesurée.
//
// Pourquoi : la hauteur venait seulement du CSS (« 100dvh »). Sur Android,
// application installée, après avoir réduit Listo puis l'avoir rouvert, le
// navigateur garde parfois une ancienne hauteur : le bas de la page (bouton
// « Nouvelle liste », barre d'ajout) passe sous la barre de navigation.
//
// Ce que fait ce script : il mesure la hauteur visible
// (window.visualViewport.height, sinon window.innerHeight) et l'écrit dans
// la variable CSS --app-h de <html> ; app.css s'en sert (.app { height:
// var(--app-h, 100dvh) }). Il remesure à chaque changement de taille, au
// retour au premier plan (visibilitychange, pageshow, focus), à la rotation,
// puis relit un peu plus tard (image suivante, ~100 ms, ~300 ms, ~1 s) : au
// retour, Android donne parfois la bonne hauteur en retard. Une valeur
// identique n'est pas réécrite. Aucune marque, aucun modèle, aucune hauteur
// de barre écrite à l'avance : seulement ce que le navigateur mesure.
//
// Clavier ouvert (curseur dans un champ), deux cas, mesurés (aucune marque
// ni modèle) :
// - la zone visible n'est PAS décalée (visualViewport.offsetTop = 0 et la
//   page n'a pas défilé ; cas d'Android aujourd'hui) : comme avant ce script.
//   Le plus souvent (Chrome, Brave, Samsung Internet…), le clavier recouvre
//   la page sans la rétrécir : la hauteur ne change pas. Dans un navigateur
//   où le clavier rétrécit la page elle-même (window.innerHeight plus petit,
//   par exemple Firefox), elle suit, comme 100dvh ;
// - la zone visible EST décalée (visualViewport.offsetTop > 0 ou
//   window.scrollY > 0 ; cas de l'iPhone, qui fait remonter la zone visible
//   pour garder le champ au-dessus du clavier) : l'application recouvre
//   exactement la zone visible. --app-top = offsetTop (position verticale de
//   .app), --app-h = visualViewport.height. La barre du haut reste donc
//   visible, la liste se raccourcit, le champ reste juste au-dessus du
//   clavier, sans bande vide. Dans ce cas seulement, l'attribut
//   data-keyboard="open" est posé sur <html> : le bas de l'application
//   touche alors le clavier, et le trait de l'iPhone (marge de sécurité du
//   bas, env(safe-area-inset-bottom)) est caché derrière lui. app.css retire
//   donc cette marge des barres du bas (barre d'ajout, feuilles, boutons
//   « Enregistrer »…) ; elle revient quand le clavier se ferme.
// Le décalage est relu pendant que le clavier s'anime (visualViewport
// « scroll » et « resize »), à l'entrée et à la sortie d'un champ (focusin,
// focusout), puis un peu plus tard (mêmes relectures décalées). Clavier
// fermé : décalage à zéro, hauteur de base, et la page revient tout en haut
// si elle avait défilé. La hauteur est aussi relue si la largeur change
// (rotation).
//
// Appui en cours (doigt posé, ou bouton de la souris enfoncé) : la page ne
// bouge jamais pendant un appui. Une nouvelle mesure demandée pendant ce
// temps attend la FIN de l'appui, puis s'applique une seule fois. La fin de
// l'appui, c'est le click qui suit le relâchement (et pas le relâchement
// lui-même) : au toucher d'un bouton, le navigateur envoie pointerup, puis
// mousedown (c'est là que le champ perd le curseur et que le clavier se
// replie), mouseup et click. Si la page bougeait au mousedown, le click
// tombait à côté du bouton (deux appuis nécessaires : disquette, croix,
// « Ajouter une photo » d'une fiche, avec un champ actif). Donc :
// - pointerdown : appui en cours ;
// - click (juste après qu'il a été traité) : fin de l'appui ;
// - pointerup sans click (doigt glissé hors du bouton…) : fin de l'appui
//   au bout de 400 ms ;
// - pointercancel (le doigt fait défiler la page) : fin de l'appui aussitôt ;
// - délai de sécurité : un appui ne bloque jamais plus de 2 s.
//
// iPhone, champ d'une ligne en bas de l'écran (barre d'ajout d'une liste) :
// la place du clavier est faite au relâchement du doigt, AVANT que le champ
// prenne le curseur, pour que l'iPhone ne fasse pas glisser la page (voir
// « Place faite avant le curseur » plus bas).
//
// Script classique (pas un module), fichier à part, chargé tout en haut de
// la page juste après viewport.js : la Content-Security-Policy reste stricte
// (une variable CSS posée par JavaScript n'est pas un style écrit dans la
// page). Sans ce script, ou s'il échoue, 100dvh s'applique comme avant.
(function () {
  var LATER_MS = [100, 300, 1000]; // relectures décalées après un retour

  // Champ de saisie (le clavier du téléphone est alors ouvert). Même règle
  // que isTextField de ui.js.
  function isTextField(element) {
    if (!element || !element.matches) return false;
    if (element.isContentEditable || element.matches('textarea')) return true;
    return element.matches('input') && ['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'range', 'color', 'image', 'hidden'].indexOf(element.type) === -1;
  }

  // Champ qui ouvre le clavier. Une date ou une heure ouvre une roue sur
  // l'iPhone, jamais le clavier (30 décembre 2026, vidéo du propriétaire :
  // la feuille « Échéance » se coupait et du noir apparaissait dessous tant
  // que la roue de l'heure était ouverte, l'application ayant fait la place
  // d'un clavier qui ne venait pas)
  var PICKER_INPUTS = ['date', 'time', 'datetime-local', 'month', 'week'];
  function opensKeyboard(element) {
    if (!isTextField(element)) return false;
    return !(element.matches('input') && PICKER_INPUTS.indexOf(String(element.type || '').toLowerCase()) !== -1);
  }

  // Hauteur visible en pixels CSS. Zoom avec deux doigts : la zone visible
  // rétrécit (visualViewport.height), pas l'écran ; on remultiplie par le zoom.
  function visibleHeight(win) {
    var vv = win.visualViewport;
    if (vv && vv.height > 0) return vv.height * (vv.scale > 0 ? vv.scale : 1);
    return win.innerHeight;
  }

  // Compensation du clavier de l'iPhone, isolée ici : quand un champ a le
  // curseur et que la zone visible est décalée, renvoie la zone visible
  // { top, height } que l'application doit recouvrir ; sinon null (comportement
  // d'avant). Pour la retirer, il suffit que cette fonction renvoie null.
  // fit : suivre le clavier même sans décalage (iPhone, tous les champs ;
  // ailleurs, attribut data-fit-keyboard : texte d'une note ; 23 novembre
  // 2026, « le haut de l'écran saute » à l'ouverture du clavier). La
  // zone visible rétrécit dès que le clavier s'ouvre (visualViewport.height
  // plus petit) : l'application la recouvre tout de suite, le haut reste en
  // place et le texte défile dans la zone au-dessus du clavier, au lieu que
  // l'iPhone fasse remonter toute la page quand le curseur descend.
  function keyboardShift(win, typing, fit) {
    var vv = win.visualViewport;
    if (!typing || !vv || !(vv.height > 0)) return null;
    var offsetTop = vv.offsetTop > 0 ? vv.offsetTop : 0;
    if (offsetTop > 0 || win.scrollY > 0) return { top: offsetTop, height: vv.height };
    if (fit && vv.height < win.innerHeight) return { top: 0, height: vv.height };
    return null;
  }

  // Champ d'une ligne où l'on écrit du texte (pas une date, une heure ni un
  // choix) : ceux pour lesquels on peut donner le curseur nous-mêmes au
  // relâchement du doigt (voir « Place faite avant le curseur » plus bas)
  var TYPED_INPUTS = ['', 'text', 'search', 'email', 'url', 'tel', 'number', 'password'];
  function isTypedInput(element) {
    if (!element || !element.matches || !element.matches('input')) return false;
    if (element.disabled || element.readOnly) return false;
    return TYPED_INPUTS.indexOf((element.getAttribute('type') || '').toLowerCase()) !== -1;
  }

  // Champ visé par un toucher : le champ lui-même, ou celui de l'étiquette
  // (<label>) touchée autour de lui (barre d'ajout d'une liste)
  function touchedField(target) {
    if (!target || !target.closest) return null;
    if (isTypedInput(target)) return target;
    var label = target.closest('label');
    var control = label && label.control;
    return isTypedInput(control) ? control : null;
  }

  // La zone visible a-t-elle glissé (iPhone, clavier qui s'ouvre) ?
  function isPanned(win) {
    var vv = win.visualViewport;
    return Boolean(vv && vv.offsetTop > 0.5) || win.scrollY > 0.5;
  }

  // Hauteur du clavier gardée sur l'appareil (localStorage, peut manquer :
  // navigation privée), pour la prochaine ouverture
  var KEYBOARD_KEY = 'listo.clavier';
  function readKeyboard(win) {
    try {
      var value = Number(win.localStorage && win.localStorage.getItem(KEYBOARD_KEY));
      return value > 100 ? value : 0;
    } catch (error) {
      return 0;
    }
  }
  function saveKeyboard(win, value) {
    try {
      if (win.localStorage) win.localStorage.setItem(KEYBOARD_KEY, String(Math.round(value)));
    } catch (error) {
      // rien : la hauteur sera remesurée à la prochaine ouverture
    }
  }

  // win, doc : la fenêtre et la page (de faux objets dans les tests)
  function start(win, doc) {
    var root = doc.documentElement;
    // iPhone et iPad : seul Safari d'Apple a navigator.standalone (aucune
    // marque ni modèle lus : une propriété que lui seul connaît)
    var ios = Boolean(win.navigator) && typeof win.navigator.standalone === 'boolean';
    // Hauteur du clavier déjà vue (iPhone) : à l'entrée dans un champ,
    // l'application se cale tout de suite au-dessus de l'endroit où le
    // clavier va s'ouvrir ; le champ y est déjà visible, l'iPhone ne fait
    // donc pas remonter toute la page et le haut de l'écran ne saute pas.
    // Première ouverture sur l'appareil : comportement d'avant, puis la
    // hauteur est retenue.
    var keyboardHeight = ios ? readKeyboard(win) : 0;
    var preparing = false; // un champ vient de prendre le curseur, clavier attendu
    var last = null;      // dernière hauteur écrite (« 803.5px »)
    var baseHeight = 0;   // hauteur hors décalage, en nombre (celle d'avant le clavier)
    var lastWidth = null; // largeur au moment de cette mesure
    var lastTop = '0px';  // dernier décalage écrit (0 au départ, sans rien écrire)
    var keyboardOpen = false; // data-keyboard posé sur <html>
    var panTries = 0;     // glissements de l'iPhone annulés pour ce champ (2 au plus)

    var held = false;     // un appui est en cours : rien ne bouge
    var heldAt = 0;       // depuis quand (un appui ne bloque pas plus de 2 s)
    var waiting = false;  // une mesure attend la fin de l'appui
    var tap = 0;          // numéro de l'appui (les fins prévues d'un ancien appui sont ignorées)
    var HOLD_MAX_MS = 2000;
    var CLICK_WAIT_MS = 400; // après le relâchement, attente du click

    var px = function (value) { return Math.round(value * 100) / 100 + 'px'; };

    function measure() {
      if (doc.visibilityState === 'hidden') return; // en arrière-plan : mesure peu fiable
      if (held && Date.now() - heldAt < HOLD_MAX_MS) { // jamais pendant un appui : à sa fin
        waiting = true;
        return;
      }
      var typing = isTextField(doc.activeElement);
      // iPhone, clavier qui s'ouvre (3 décembre 2026, vidéo du propriétaire :
      // l'écran descendait d'un coup puis remontait, et à la fermeture
      // montait un instant) : l'iPhone fait glisser la page pour montrer le
      // champ, et l'application suivait ce glissement avec un temps de
      // retard. L'application est déjà calée au-dessus du clavier (hauteur
      // retenue) : le glissement ne sert à rien, on l'annule (retour tout en
      // haut) au lieu de le suivre, et rien ne bouge pour cette mesure ; la
      // suivante (image suivante) voit la zone visible remise en place. Si
      // l'iPhone fait glisser de nouveau malgré deux annulations pour ce
      // champ, on suit le glissement comme avant (keyboardShift).
      if (ios && typing && panTries < 2 && isPanned(win)) {
        panTries += 1;
        win.scrollTo(0, 0);
        if (win.requestAnimationFrame) win.requestAnimationFrame(measure);
        else win.setTimeout(measure, 16);
        return;
      }
      var scrolled = win.scrollY > 0;
      var width = win.innerWidth;
      var top = 0;
      var height;
      var fit = typing && (ios || Boolean(doc.activeElement.hasAttribute && doc.activeElement.hasAttribute('data-fit-keyboard')));
      var shift = keyboardShift(win, typing, fit);
      if (!typing) preparing = false;
      if (shift) {
        // Zone visible décalée ou rétrécie par le clavier : la recouvrir
        // exactement
        top = shift.top;
        height = shift.height;
        preparing = false;
        // iPhone : hauteur du clavier retenue pour la prochaine fois
        if (ios && baseHeight > 0 && baseHeight - shift.height > 100 && Math.abs(baseHeight - shift.height - keyboardHeight) > 1) {
          keyboardHeight = baseHeight - shift.height;
          saveKeyboard(win, keyboardHeight);
        }
      } else if (ios && typing && preparing && keyboardHeight > 0 && baseHeight > keyboardHeight) {
        // Clavier attendu (iPhone) : place faite tout de suite
        shift = { top: 0, height: baseHeight - keyboardHeight };
        height = shift.height;
      } else {
        height = visibleHeight(win);
        // Clavier ouvert sans décalage (même largeur) : la hauteur reste,
        // sauf si la page elle-même rétrécit
        if (last !== null && typing && width === lastWidth) {
          height = Math.min(baseHeight, win.innerHeight);
        }
        // Clavier fermé : la page revient tout en haut si elle avait défilé
        if (!typing && scrolled && win.scrollTo) win.scrollTo(0, 0);
      }
      if (!(height > 0)) return;
      lastWidth = width;
      if (top === 0 && !shift) baseHeight = height;
      write(top, height, Boolean(shift));
    }

    // Écrit la position (--app-top), la hauteur (--app-h) et la marque
    // « clavier ouvert » (data-keyboard) ; une valeur identique n'est pas
    // réécrite
    function write(top, height, open) {
      var topValue = px(top);
      if (topValue !== lastTop) { // valeur identique : rien à réécrire
        lastTop = topValue;
        root.style.setProperty('--app-top', topValue);
      }
      // Clavier ouvert, bas de l'application contre le clavier : marge de
      // sécurité du bas retirée (app.css)
      if (open !== keyboardOpen) {
        keyboardOpen = open;
        if (keyboardOpen) root.setAttribute('data-keyboard', 'open');
        else root.removeAttribute('data-keyboard');
      }
      var value = px(height);
      if (value === last) return; // valeur identique : rien à réécrire
      last = value;
      root.style.setProperty('--app-h', value);
    }

    // Mesure tout de suite, puis relit un peu plus tard
    function measureSoon() {
      measure();
      if (win.requestAnimationFrame) win.requestAnimationFrame(measure);
      for (var i = 0; i < LATER_MS.length; i += 1) win.setTimeout(measure, LATER_MS[i]);
    }

    // Fin de l'appui : la mesure en attente s'applique, une seule fois
    function release() {
      held = false;
      tap += 1;
      if (waiting) {
        waiting = false;
        measure();
      }
    }
    // Fin de l'appui en cours dans ms millisecondes (sauf si un autre appui
    // a commencé entre-temps)
    function releaseLater(ms) {
      var id = tap;
      win.setTimeout(function () {
        if (id === tap && held) release();
      }, ms);
    }

    // Début et fin d'un appui (avant tout autre écouteur : phase de capture)
    doc.addEventListener('pointerdown', function () {
      tap += 1;
      held = true;
      heldAt = Date.now();
      releaseLater(HOLD_MAX_MS); // délai de sécurité
    }, true);
    doc.addEventListener('pointerup', function () {
      if (held) releaseLater(CLICK_WAIT_MS); // si aucun click ne suit
    }, true);
    doc.addEventListener('click', function () {
      if (held) releaseLater(0); // juste après le traitement du click
    }, true);
    doc.addEventListener('pointercancel', function () {
      if (held) release();
    }, true);

    // --- Place faite avant le curseur (iPhone, 3 décembre 2026) ---
    // Vidéo du propriétaire : en touchant « Ajouter un article » (en bas
    // d'une liste), la page descendait d'un coup puis remontait collée au
    // clavier. Au moment où le champ prend le curseur, l'iPhone voit le champ
    // sous l'endroit où arrive le clavier et lance l'animation qui fait
    // glisser toute la page ; l'annuler ensuite (scrollTo plus haut) ne fait
    // que montrer ce glissement à l'envers.
    // Donc, pour un champ d'une ligne que le clavier va recouvrir, touché
    // sans glisser, clavier encore fermé et sa hauteur connue : au
    // relâchement du doigt, l'application est d'abord raccourcie à la place
    // laissée par le clavier (le champ remonte juste au-dessus), PUIS on
    // donne nous-mêmes le curseur au champ (le toucher ne le fait pas : son
    // action par défaut est annulée). L'iPhone trouve le champ déjà
    // au-dessus du clavier : rien à faire glisser. Le clavier s'ouvre bien :
    // le curseur est donné pendant le geste du doigt. Les grands champs
    // (texte d'une note, description : on y touche un endroit précis du
    // texte), les dates, heures et choix gardent le toucher habituel.
    var touchX = 0;
    var touchY = 0;
    var touchMoved = true; // vrai : ce toucher n'est pas un simple appui
    // Écouteurs en phase de capture (true). Posés sur le document, touchstart
    // et touchmove restent passifs (le défilement n'attend jamais) ;
    // touchend ne l'est jamais : son action par défaut peut être annulée.
    function fieldToPrepare(target) {
      if (!ios || keyboardOpen || !(keyboardHeight > 0) || !(baseHeight > keyboardHeight)) return null;
      if (isTextField(doc.activeElement)) return null; // clavier déjà ouvert
      var field = touchedField(target);
      if (!field || !field.getBoundingClientRect) return null;
      // Seulement si le clavier va le recouvrir (sinon rien ne glisse)
      return field.getBoundingClientRect().bottom > baseHeight - keyboardHeight ? field : null;
    }
    doc.addEventListener('touchstart', function (event) {
      var point = event.touches && event.touches[0];
      touchMoved = !point || event.touches.length > 1;
      if (point) {
        touchX = point.clientX;
        touchY = point.clientY;
      }
    }, true);
    doc.addEventListener('touchmove', function (event) {
      var point = event.touches && event.touches[0];
      if (!point || Math.abs(point.clientX - touchX) > 10 || Math.abs(point.clientY - touchY) > 10) touchMoved = true;
    }, true);
    doc.addEventListener('touchend', function (event) {
      if (touchMoved || !event.cancelable) return;
      var field = fieldToPrepare(event.target);
      if (!field) return;
      event.preventDefault(); // ni click ni curseur donné par le toucher
      held = false;           // l'appui est fini : rien n'attend plus
      waiting = false;
      tap += 1;
      preparing = true;
      write(0, baseHeight - keyboardHeight, true);
      field.getBoundingClientRect(); // nouvelle place calculée avant le curseur
      // Curseur donné normalement : une zone qui défile (feuille du bas) se
      // place encore sur le champ ; la page entière n'a plus de raison de
      // glisser, le champ étant déjà au-dessus du clavier
      field.focus();
      // Curseur refusé (cas imprévu) : hauteur remise comme avant
      if (doc.activeElement !== field) {
        preparing = false;
        measureSoon();
      }
    }, true);

    win.addEventListener('resize', measure);
    // Le décalage change pendant que le clavier s'anime
    if (win.visualViewport) {
      win.visualViewport.addEventListener('resize', measure);
      win.visualViewport.addEventListener('scroll', measure);
    }
    doc.addEventListener('visibilitychange', function () {
      held = false; // l'application a été quittée : aucun doigt ne reste posé
      if (doc.visibilityState !== 'hidden') measureSoon();
    });
    win.addEventListener('pageshow', measureSoon);
    win.addEventListener('focus', measureSoon);
    win.addEventListener('orientationchange', measureSoon);
    // Champ touché ou quitté : le clavier s'ouvre ou se ferme (en s'animant),
    // on relit tout de suite puis un peu plus tard
    doc.addEventListener('focusin', function () {
      panTries = 0; // nouveau champ : on peut de nouveau annuler le glissement
      if (opensKeyboard(doc.activeElement)) preparing = true;
      measureSoon();
    });
    doc.addEventListener('focusout', measureSoon);
    measureSoon();
    return { measure: measure, measureSoon: measureSoon };
  }

  try {
    start(window, document);
  } catch (error) {
    // en cas de souci, 100dvh s'applique comme avant
  }
}());
