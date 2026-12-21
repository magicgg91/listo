// Image Docker publiée pour amd64 et arm64 (21 décembre 2026) : chaque
// architecture est construite sur un processeur de son type, essayée
// (/healthz) avant d'être publiée, et publiée seulement depuis main ; les
// étiquettes latest et sha-xxxxxxx réunissent les deux.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('image : amd64 et arm64, essayées avant publication, publiées depuis main seulement', () => {
  const workflow = read('.github/workflows/docker.yml');
  assert.match(workflow, /- arch: amd64\n {12}runner: ubuntu-latest\n {10}- arch: arm64\n {12}runner: ubuntu-24\.04-arm\n/);
  assert.match(workflow, /platforms: linux\/\$\{\{ matrix\.arch \}\}/);
  assert.doesNotMatch(workflow, /qemu/i, 'pas d\'émulation');
  // Essai avant la publication
  const build = workflow.slice(workflow.indexOf('  build:'), workflow.indexOf('  publish:'));
  assert.ok(build.indexOf('/healthz') < build.indexOf('push: true'), 'essai avant publication');
  assert.equal((build.match(/if: github\.ref == 'refs\/heads\/main'/g) || []).length, 2, 'connexion et publication : main seulement');
  // Réunion sous latest et sha-xxxxxxx, main seulement, après les deux
  const publish = workflow.slice(workflow.indexOf('  publish:'));
  assert.match(publish, /needs: build\n {4}if: github\.ref == 'refs\/heads\/main'\n/);
  assert.match(publish, /type=raw,value=latest\n {12}type=sha,format=short\n/);
  assert.match(publish, /docker buildx imagetools create "\$\{args\[@\]\}" "\$\{sha_tag\}-amd64" "\$\{sha_tag\}-arm64"/);
  // better-sqlite3 : moteur précompilé, aucune compilation dans l'image
  assert.match(read('Dockerfile'), /npm ci --omit=dev --ignore-scripts/);
});

test('guide et README : les machines prises en charge', () => {
  assert.match(read('public/js/help-fr/installation.js'), /Intel ou AMD \(64 bits\) ou ARM 64 bits/);
  assert.match(read('public/js/help-en/installation.js'), /Intel or AMD \(64-bit\) or 64-bit ARM/);
  assert.match(read('README.md'), /64-bit ARM/);
  assert.match(read('README.fr.md'), /ARM 64 bits/);
});
