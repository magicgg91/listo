// Garder l'écran allumé dans une liste de courses (décisions du
// propriétaire du 21 décembre 2026, carte « Courses : garder l'écran
// allumé ») : pendant les courses, le téléphone ne se met pas en veille.
//
// - jamais tout seul : la personne le demande (menu ⋮ de la liste) ; rien
//   n'est retenu d'une fois sur l'autre ;
// - ça s'arrête tout seul : en quittant la liste ou l'application (page
//   cachée), quand tout est coché (screens/list.js), après 30 minutes sans
//   toucher l'écran, ou quand le téléphone reprend la main (économie
//   d'énergie : événement « release ») ;
// - API Wake Lock du navigateur : rien sur le serveur, marche hors ligne ;
//   un navigateur qui ne la connaît pas ne propose rien.
//
// Les dépendances (navigator, document, minuteries) se passent en paramètre
// pour les tests (test/wake-lock.test.js).

export const WAKE_IDLE_MS = 30 * 60 * 1000;

export function wakeLockSupported(nav = globalThis.navigator) {
  return Boolean(nav?.wakeLock && typeof nav.wakeLock.request === 'function');
}

// onChange(on, reason) : appelé à chaque changement ; reason : 'on',
// 'off' (demandé), 'idle' (30 min sans toucher), 'hidden' (application
// quittée), 'done' (tout coché), 'released' (repris par le téléphone),
// 'refused' (le téléphone a refusé), 'leave' (liste quittée).
export function screenKeeper({ onChange, nav = globalThis.navigator, doc = globalThis.document,
  setTimer = setTimeout, clearTimer = clearTimeout, idleMs = WAKE_IDLE_MS } = {}) {
  let lock = null;
  let on = false;
  let timer = null;
  let ticket = 0; // une demande arrêtée avant la réponse du téléphone est abandonnée

  const arm = () => {
    clearTimer(timer);
    timer = setTimer(() => stop('idle'), idleMs);
  };
  // Chaque toucher ou touche du clavier repart pour 30 minutes
  const touched = () => {
    if (on) arm();
  };
  const visibility = () => {
    if (doc.visibilityState === 'hidden') stop('hidden');
  };
  const listen = (add) => {
    const method = add ? 'addEventListener' : 'removeEventListener';
    doc[method]('pointerdown', touched, true);
    doc[method]('keydown', touched, true);
    doc[method]('visibilitychange', visibility);
  };

  async function start() {
    if (on || !wakeLockSupported(nav)) return false;
    const mine = ++ticket;
    let got;
    try {
      got = await nav.wakeLock.request('screen');
    } catch {
      if (mine === ticket) onChange?.(false, 'refused');
      return false;
    }
    if (mine !== ticket) {
      release(got);
      return false;
    }
    lock = got;
    on = true;
    got.addEventListener?.('release', () => {
      // Page cachée : le navigateur rend le verrou de lui-même
      if (lock === got) stop(doc.visibilityState === 'hidden' ? 'hidden' : 'released');
    });
    listen(true);
    arm();
    onChange?.(true, 'on');
    return true;
  }

  function stop(reason = 'off') {
    ticket += 1;
    if (!on) return;
    on = false;
    const held = lock;
    lock = null;
    clearTimer(timer);
    timer = null;
    listen(false);
    release(held);
    onChange?.(false, reason);
  }

  return { start, stop, isOn: () => on };
}

function release(held) {
  try {
    Promise.resolve(held?.release?.()).catch(() => {});
  } catch {
    // déjà rendu : rien à faire
  }
}
