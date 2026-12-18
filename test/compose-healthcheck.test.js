// Contrôle de santé (recommandation du propriétaire du 11 décembre 2026) :
// le HEALTHCHECK est dans le Dockerfile, pour qu'un compose qui l'oublie ne
// laisse pas Listo sans surveillance. Les fichiers compose ne le
// redéfinissent pas (le strict nécessaire, sans commentaire, depuis le
// 18 décembre 2026). Aucun curl ni wget : l'image n'en a pas, node fait la
// requête. Le guide (fr et en) l'explique, avec healthcheck: { disable: true }.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// Commande lancée par Docker
const COMMAND = "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/healthz').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))";

test('Dockerfile : HEALTHCHECK sur /healthz, avec node', () => {
  const dockerfile = read('Dockerfile');
  assert.ok(dockerfile.includes('HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3'));
  assert.ok(dockerfile.includes(`CMD ["node", "-e", "${COMMAND}"]`));
});

for (const file of ['docker-compose.yml', 'docker-compose.dev.yml']) {
  test(`${file} : pas de healthcheck redéfini`, () => {
    assert.ok(!/^ {4}healthcheck:/m.test(read(file)), 'healthcheck redéfini dans le compose');
  });
}

test('guide fr et en : le contrôle de santé est expliqué', () => {
  for (const file of ['public/js/help-fr/installation.js', 'public/js/help-en/installation.js']) {
    const text = read(file);
    assert.ok(text.includes('`healthcheck:`') && text.includes('disable: true'), file);
  }
});
