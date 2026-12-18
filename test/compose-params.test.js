// Fichiers compose : le strict nécessaire, sans aucun commentaire (décision
// du propriétaire du 18 décembre 2026). Les réglages facultatifs ont une
// valeur par défaut (image ou serveur) et sont décrits dans le tableau du
// guide (« Les réglages (variables) ») : on les ajoute sous environment: au
// besoin. Une variable d'un fichier compose figure donc toujours dans ce
// tableau, et aucune fonction facultative n'y est activée.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUIDE, helpFor } from '../public/js/help-content.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const variables = GUIDE.find((c) => c.id === 'installation').sections.find((s) => s.id === 'variables');

// Variables du tableau du guide
const documented = variables.blocks.find((b) => b.table).table.rows.map((row) => row[0].replace(/`/g, ''));
const row = (v) => variables.blocks.find((b) => b.table).table.rows.find((r) => r[0] === `\`${v}\``);
// Variables d'un exemple (LISTO_DEV_* : réglages de l'ordinateur pour
// docker-compose.dev.yml, pas des variables lues par Listo)
const namesIn = (text) => new Set([...text.matchAll(/\b(NODE_ENV|PORT|TZ|LISTO_[A-Z_]+)\b/g)].map((m) => m[1]).filter((n) => !n.startsWith('LISTO_DEV_')));

const COMPOSE = ['docker-compose.yml', 'docker-compose.dev.yml'];
const GUIDES = { fr: helpFor('fr').GUIDE, en: helpFor('en').GUIDE };

test('compose : aucun commentaire, TZ et LISTO_PUBLIC_URL seulement', () => {
  for (const file of COMPOSE) {
    const text = read(file);
    assert.doesNotMatch(text, /#/, `${file} : aucun commentaire`);
    assert.match(text, /\n {6}- TZ=Europe\/Paris\n/, `TZ dans ${file}`);
    assert.match(text, /\n {6}- LISTO_PUBLIC_URL=/, `LISTO_PUBLIC_URL dans ${file}`);
    for (const variable of namesIn(text)) assert.ok(documented.includes(variable), `${variable} (${file}) absent du tableau du guide`);
  }
  const prod = read('docker-compose.yml');
  assert.deepEqual([...namesIn(prod)].sort(), ['LISTO_PUBLIC_URL', 'TZ']);
  assert.match(prod, /\n {4}image: ghcr\.io\/magicgg91\/listo:latest\n/);
  assert.match(prod, /\n {6}- "IP_LOCALE:13300:3000"\n/);
  assert.doesNotMatch(prod, /\bbuild:/);
});

test('guide : le tableau des variables et l\'exemple de la partie environment:', () => {
  assert.ok(documented.includes('LISTO_PUSH') && documented.includes('LISTO_MCP') && documented.includes('TZ'));
  // LISTO_MCP_SITES (facultative, avec LISTO_MCP) juste après elle, puis LISTO_PUSH
  assert.equal(documented.indexOf('LISTO_MCP_SITES'), documented.indexOf('LISTO_MCP') + 1, 'LISTO_MCP_SITES après LISTO_MCP');
  assert.equal(documented.indexOf('LISTO_PUSH'), documented.indexOf('LISTO_MCP') + 2, 'LISTO_PUSH à côté de LISTO_MCP');
  assert.equal(row('LISTO_MCP_SITES')[1], 'absente : tous les assistants IA');
  assert.equal(row('LISTO_PUSH')[1], 'absente : désactivées');
  assert.equal(row('LISTO_MCP')[1], 'absente : désactivé');
  // Valeurs posées par l'image (Dockerfile)
  assert.equal(row('PORT')[1], '`3000`');
  assert.match(read('Dockerfile'), /ENV PORT=3000/);
  // L'exemple du guide : une ligne ajoutée sous environment:, sans commentaire
  const example = variables.blocks.find((b) => b.code).code;
  assert.doesNotMatch(example, /#/);
  for (const variable of namesIn(example)) assert.ok(documented.includes(variable), variable);
  assert.match(JSON.stringify(variables), /ajoutez une ligne `- NOM=valeur` sous `environment:`/);
  // Guide : le résumé des échéances suit le fuseau du serveur, donc TZ
  const server = JSON.stringify(GUIDE.find((c) => c.id === 'notifications').sections.find((s) => s.id === 'notif-serveur'));
  assert.match(server, /8 h dans le fuseau du serveur : réglez `TZ`/);
  assert.match(JSON.stringify(variables), /résumé des échéances \(8 h\)/);
  // README : la variable est citée
  assert.match(read('README.md'), /`LISTO_PUSH=on`/);
  // Plus aucune consigne « décommentez » dans le guide ni l'exploitation
  for (const file of ['docs/guide.md', 'docs/guide.en.md', 'docs/exploitation.md']) {
    assert.doesNotMatch(read(file), /décomment|uncomment|en commentaire\)|commented out\)/i, file);
  }
});

// Journaux du conteneur : plafond à 3 fichiers de 10 Mo, facultatif depuis
// le 18 décembre 2026 (décision du propriétaire) : absent des fichiers
// compose, donné en exemple dans le guide (fr et en)
test('compose : plafond des journaux facultatif, donné par le guide', () => {
  for (const file of COMPOSE) assert.doesNotMatch(read(file), /logging:/, file);
  const LOGGING = '    logging:\n      driver: json-file\n      options:\n        max-size: "10m"\n        max-file: "3"';
  for (const lang of ['fr', 'en']) {
    const guide = GUIDES[lang].find((c) => c.id === 'installation').sections.find((s) => s.id === 'dossier');
    assert.ok(guide.blocks.some((b) => b.code === LOGGING), `bloc logging: dans le guide ${lang}`);
  }
});
