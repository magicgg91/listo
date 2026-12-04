// Listes de choix sur ordinateur (signalé le 4 décembre 2026) : choisir une
// option envoie un nouveau clic sur la liste ; si ce clic appelait
// showPicker(), la liste se rouvrait aussitôt et restait ouverte.
// Règle : un seul endroit appelle showPicker (openPickerOnClick, dom.js),
// et jamais pour une liste de choix (<select>).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openPickerOnClick } from '../public/js/dom.js';

// Faux champ : retient ses écouteurs et compte les ouvertures
function fakeControl(tagName) {
  const listeners = {};
  return {
    tagName,
    opened: 0,
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    click() { for (const fn of listeners.click ?? []) fn(); },
    showPicker() { this.opened += 1; },
  };
}

test('un clic sur une date ou une heure ouvre son sélecteur', () => {
  const input = fakeControl('INPUT');
  assert.equal(openPickerOnClick(input), input);
  input.click();
  assert.equal(input.opened, 1);
});

test('une liste de choix ne reçoit jamais showPicker (elle resterait ouverte)', () => {
  const select = fakeControl('SELECT');
  assert.equal(openPickerOnClick(select), select);
  select.click();
  select.click();
  assert.equal(select.opened, 0);
});

test('garde-fou : showPicker n\'est appelé que dans dom.js', () => {
  const root = path.join(import.meta.dirname, '..', 'public', 'js');
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js') && fs.readFileSync(full, 'utf8').includes('showPicker')) {
        found.push(path.relative(root, full));
      }
    }
  };
  walk(root);
  assert.deepEqual(found, ['dom.js']);
});
