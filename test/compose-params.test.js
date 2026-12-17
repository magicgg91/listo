// Paramètres de Listo : chaque variable documentée dans le guide (tableau
// « Les réglages (variables) ») figure dans tous les exemples de fichier
// compose (docker-compose.yml, docker-compose.dev.yml, l'exemple du chapitre
// Installation du guide), et inversement. LISTO_PUSH (en commentaire, avec son
// explication courte) et TZ=Europe/Paris partout.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUIDE } from '../public/js/help-content.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const variables = GUIDE.find((c) => c.id === 'installation').sections.find((s) => s.id === 'variables');

// Variables du tableau du guide
const documented = variables.blocks.find((b) => b.table).table.rows.map((row) => row[0].replace(/`/g, ''));
// Posée par l'image elle-même (Dockerfile), jamais dans un fichier compose
const FROM_IMAGE = ['LISTO_COMMIT'];
// Variables d'un exemple de compose (LISTO_DEV_* : réglages de l'ordinateur
// pour docker-compose.dev.yml, pas des variables lues par Listo)
const namesIn = (text) => new Set([...text.matchAll(/\b(NODE_ENV|PORT|TZ|LISTO_[A-Z_]+)\b/g)].map((m) => m[1]).filter((n) => !n.startsWith('LISTO_DEV_')));

const EXAMPLES = {
  'docker-compose.yml': read('docker-compose.yml'),
  'docker-compose.dev.yml': read('docker-compose.dev.yml'),
  'guide, chapitre Installation (exemple)': variables.blocks.find((b) => b.code).code,
};

test('paramètres : chaque variable documentée est dans chaque exemple de compose, et inversement', () => {
  const row = (v) => variables.blocks.find((b) => b.table).table.rows.find((r) => r[0] === `\`${v}\``);
  assert.ok(documented.includes('LISTO_PUSH') && documented.includes('LISTO_MCP') && documented.includes('TZ'));
  // LISTO_MCP_SITES (facultative, avec LISTO_MCP) juste après elle, puis LISTO_PUSH
  assert.equal(documented.indexOf('LISTO_MCP_SITES'), documented.indexOf('LISTO_MCP') + 1, 'LISTO_MCP_SITES après LISTO_MCP');
  assert.equal(documented.indexOf('LISTO_PUSH'), documented.indexOf('LISTO_MCP') + 2, 'LISTO_PUSH à côté de LISTO_MCP');
  assert.equal(row('LISTO_MCP_SITES')[1], 'absente : tous les assistants IA');
  for (const [name, text] of Object.entries(EXAMPLES)) {
    const found = namesIn(text);
    for (const variable of documented.filter((v) => !FROM_IMAGE.includes(v))) assert.ok(found.has(variable), `${variable} absent de ${name}`);
    for (const variable of found) assert.ok(documented.includes(variable), `${variable} (${name}) absent du tableau du guide`);
  }
  // Valeurs par défaut écrites dans le tableau
  assert.equal(row('LISTO_PUSH')[1], 'absente : désactivées');
  assert.equal(row('LISTO_MCP')[1], 'absente : désactivé');
});

test('LISTO_PUSH : en commentaire, avec la même explication courte, dans tous les exemples ; TZ=Europe/Paris partout', () => {
  const pushLine = /# - LISTO_PUSH=on/;
  // Explication en français (guide) ou en anglais (fichiers compose,
  // commentés en anglais depuis le 20 novembre 2026 ; guide anglais)
  const EXPLANATIONS = [
    ['DÉSACTIVÉES par défaut', 'Apple', 'Google', 'Mozilla', 'Microsoft', 'secrets/vapid.json', 'secret.key'],
    ['OFF by default', 'Apple', 'Google', 'Mozilla', 'Microsoft', 'secrets/vapid.json', 'secret.key'],
  ];
  const explained = (text) => EXPLANATIONS.some((words) => words.every((word) => text.includes(word)));
  const examples = { ...EXAMPLES, 'docs/guide.md': read('docs/guide.md'), 'site/index.html': read('site/index.html'), 'docs/exploitation.md': read('docs/exploitation.md') };
  for (const [name, text] of Object.entries(examples)) {
    assert.match(text, pushLine, name);
    assert.ok(explained(text), `explication de LISTO_PUSH dans ${name}`);
    assert.doesNotMatch(text, /^\s*- LISTO_PUSH=on/m, `${name} : jamais activé dans un exemple`);
    assert.match(text, /TZ=Europe\/Paris/, `TZ dans ${name}`);
  }
  // LISTO_MCP : nommé, jamais avec « =on » dans docker-compose.yml (décision du 31 octobre 2026)
  assert.doesNotMatch(read('docker-compose.yml'), /LISTO_MCP=on/);
  // README : la variable est citée
  assert.match(read('README.md'), /`LISTO_PUSH=on`/);
  // Guide : le résumé des échéances suit le fuseau du serveur, donc TZ
  const server = JSON.stringify(GUIDE.find((c) => c.id === 'notifications').sections.find((s) => s.id === 'notif-serveur'));
  assert.match(server, /8 h dans le fuseau du serveur : réglez `TZ`/);
  assert.match(JSON.stringify(variables), /résumé des échéances \(8 h\)/);
});

// Relecture de sécurité du 8 décembre 2026 (décision du propriétaire) :
// journaux du conteneur plafonnés à 3 fichiers de 10 Mo, en production
// comme en essai local
test('compose : journaux du conteneur plafonnés (3 fichiers de 10 Mo)', () => {
  for (const file of ['docker-compose.yml', 'docker-compose.dev.yml']) {
    assert.match(read(file), /\n {4}logging:\n {6}driver: json-file\n {6}options:\n {8}max-size: "10m"\n {8}max-file: "3"\n/, file);
  }
});
