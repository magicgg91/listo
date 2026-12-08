// Relecture de sécurité complète (8 décembre 2026) : garde-fous des
// petits correctifs. Chaque test reprend un scénario trouvé pendant la
// relecture et vérifie qu'il est bien refusé.

import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, setupAdmin } from './helpers.js';

// Réglages des notifications : seuls les cinq noms connus sont acceptés,
// jamais un nom hérité du prototype des objets (constructor, toString…)
test('réglages des notifications : noms hérités du prototype refusés', async (t) => {
  const app = await startTestApp(t);
  const admin = await setupAdmin(app);
  for (const key of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) {
    const res = await admin.request('PUT', '/api/push/settings', JSON.parse(`{"${key}": true}`));
    assert.equal(res.status, 400, key);
  }
  const ok = await admin.request('PUT', '/api/push/settings', { detail: true });
  assert.equal(ok.status, 200);
  assert.deepEqual(Object.keys(ok.body.settings ?? ok.body).sort(), ['changes', 'detail', 'due', 'sharing', 'wishes']);
});
