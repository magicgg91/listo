// Écran allumé dans une liste de courses (public/js/wake-lock.js ; décisions
// du 21 décembre 2026) : demandé seulement par la personne, arrêté tout seul
// après 30 minutes sans toucher, en quittant l'application, quand le
// téléphone reprend la main ; branché sur les seules listes de courses.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { screenKeeper, wakeLockSupported, WAKE_IDLE_MS } from '../public/js/wake-lock.js';

// Faux navigateur : verrou, document (écouteurs), minuterie manuelle
function fakes({ refuse = false } = {}) {
  const locks = [];
  const nav = { wakeLock: { request: async (type) => {
    assert.equal(type, 'screen');
    if (refuse) throw new Error('NotAllowedError');
    const listeners = [];
    const lock = { released: false, addEventListener: (name, fn) => listeners.push([name, fn]),
      release: async () => {
        if (lock.released) return;
        lock.released = true;
        for (const [name, fn] of listeners) if (name === 'release') fn();
      } };
    locks.push(lock);
    return lock;
  } } };
  const handlers = new Map();
  const doc = { visibilityState: 'visible',
    addEventListener: (type, fn) => handlers.set(type, [...(handlers.get(type) ?? []), fn]),
    removeEventListener: (type, fn) => handlers.set(type, (handlers.get(type) ?? []).filter((f) => f !== fn)),
    fire: (type) => (handlers.get(type) ?? []).forEach((fn) => fn()),
    count: () => [...handlers.values()].reduce((n, list) => n + list.length, 0) };
  let timer = null;
  const clock = { setTimer: (fn, ms) => (timer = { fn, ms }), clearTimer: (t) => { if (t === timer) timer = null; },
    pending: () => timer, run: () => { const t = timer; timer = null; t?.fn(); } };
  const changes = [];
  const keeper = screenKeeper({ nav, doc, setTimer: clock.setTimer, clearTimer: clock.clearTimer, onChange: (on, reason) => changes.push([on, reason]) });
  return { keeper, locks, doc, clock, changes };
}

test('écran allumé : rien sans l\'API du navigateur', async () => {
  assert.equal(wakeLockSupported({}), false);
  assert.equal(wakeLockSupported(undefined), false);
  assert.equal(wakeLockSupported({ wakeLock: { request: () => {} } }), true);
  const keeper = screenKeeper({ nav: {}, doc: {} });
  assert.equal(await keeper.start(), false);
  assert.equal(keeper.isOn(), false);
});

test('écran allumé : demandé, puis coupé à la demande', async () => {
  const { keeper, locks, doc, clock, changes } = fakes();
  assert.equal(await keeper.start(), true);
  assert.equal(keeper.isOn(), true);
  assert.equal(locks.length, 1);
  assert.equal(clock.pending().ms, WAKE_IDLE_MS);
  assert.equal(WAKE_IDLE_MS, 30 * 60 * 1000);
  assert.equal(await keeper.start(), false, 'déjà allumé : pas de second verrou');
  keeper.stop('off');
  assert.equal(keeper.isOn(), false);
  assert.equal(locks[0].released, true);
  assert.equal(clock.pending(), null);
  assert.equal(doc.count(), 0, 'plus aucun écouteur');
  assert.deepEqual(changes, [[true, 'on'], [false, 'off']]);
});

test('écran allumé : 30 minutes sans toucher, la veille revient ; un toucher repart à zéro', async () => {
  const { keeper, locks, doc, clock, changes } = fakes();
  await keeper.start();
  const first = clock.pending();
  doc.fire('pointerdown');
  assert.notEqual(clock.pending(), first, 'un toucher relance les 30 minutes');
  doc.fire('keydown');
  clock.run();
  assert.equal(keeper.isOn(), false);
  assert.equal(locks[0].released, true);
  assert.deepEqual(changes.at(-1), [false, 'idle']);
});

test('écran allumé : application quittée ou verrou repris par le téléphone', async () => {
  const a = fakes();
  await a.keeper.start();
  a.doc.visibilityState = 'hidden';
  a.doc.fire('visibilitychange');
  assert.equal(a.keeper.isOn(), false);
  assert.deepEqual(a.changes.at(-1), [false, 'hidden']);

  const b = fakes();
  await b.keeper.start();
  await b.locks[0].release(); // économie d'énergie
  assert.equal(b.keeper.isOn(), false);
  assert.deepEqual(b.changes, [[true, 'on'], [false, 'released']]);
  assert.equal(b.clock.pending(), null);
});

test('écran allumé : refus du téléphone, et arrêt avant sa réponse', async () => {
  const a = fakes({ refuse: true });
  assert.equal(await a.keeper.start(), false);
  assert.deepEqual(a.changes, [[false, 'refused']]);

  const b = fakes();
  const pending = b.keeper.start();
  b.keeper.stop('leave'); // liste quittée pendant la demande
  assert.equal(await pending, false);
  assert.equal(b.keeper.isOn(), false);
  assert.equal(b.locks[0].released, true, 'le verrou arrivé trop tard est rendu');
  assert.deepEqual(b.changes, []);
});

test('écran allumé : seulement dans une liste de courses, jamais tout seul', () => {
  const list = fs.readFileSync(new URL('../public/js/screens/list.js', import.meta.url), 'utf8');
  assert.match(list, /const offersWake = \(list\) => Boolean\(list\) && isShoppingList\(list\) && !isArchivedList\(list\) && wakeLockSupported\(\);/);
  // Démarré par le menu ⋮ seulement
  assert.equal((list.match(/keeper\.start\(\)/g) ?? []).length, 1);
  assert.match(list, /onSelect: \(\) => keeper\.start\(\)/);
  // Quitter la liste l'arrête ; tout coché aussi
  assert.match(list, /onLeave\(\(\) => keeper\.stop\('leave'\)\);/);
  assert.match(list, /if \(total > 0 && remaining === 0\) keeper\.stop\('done'\);/);
  // Pas de réglage gardé : ni localStorage ni base
  const module = fs.readFileSync(new URL('../public/js/wake-lock.js', import.meta.url), 'utf8');
  assert.doesNotMatch(module, /localStorage|indexedDB|fetch\(/);
});
