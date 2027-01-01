// Projets : pastille d'échéance d'une carte sur le tableau (maquette
// fait-court, 1er janvier 2027) : une seule forme, à venir, en retard ou
// faite : le signe, la date courte, l'heure ; sans jour de la semaine ni
// mot « Fait » ; l'année seulement à plus de 11 mois ; « … » plutôt que
// déborder ; le texte lu ne change pas

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compactDateLabel } from '../public/js/format.js';
import { setLocale } from '../public/js/i18n.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('date courte : jour et mois, l\'année seulement à plus de 11 mois d\'aujourd\'hui', () => {
  setLocale('fr');
  assert.equal(compactDateLabel('2026-12-17', '2027-01-01'), '17 déc.');
  assert.equal(compactDateLabel('2027-01-04', '2027-01-01'), '4 janv.');
  assert.equal(compactDateLabel('2026-02-01', '2027-01-01'), '1 févr.', '334 jours : sans année');
  assert.equal(compactDateLabel('2025-08-20', '2027-01-01'), '20 août 2025');
  assert.equal(compactDateLabel('2028-03-10', '2027-01-01'), '10 mars 2028', 'loin dans l\'avenir aussi');
  setLocale('en');
  assert.equal(compactDateLabel('2026-12-17', '2027-01-01'), 'Dec 17');
  setLocale('fr');
});

test('face de la carte : signe, date courte, heure ; jamais « Fait · » ; texte lu inchangé', () => {
  const source = read('public/js/screens/project.js');
  assert.match(source, /const shortDay = card\.dueDate === today \? day : compactDateLabel\(card\.dueDate, today\);/);
  assert.match(source, /const face = time \? t\('format\.echeance\.jourHeure', \{ day: shortDay, time \}\) : shortDay;/);
  assert.match(source, /h\('span', \{ class: `due due--\$\{due\.state\}` \}, icon\(due\.icon\), h\('span', \{ class: 'due__text' \}, due\.face\)\)/);
  // Le texte lu garde la date complète (jour de la semaine compris)
  assert.match(source, /const day = card\.dueDate === today \? t\('format\.echeance\.aujourdhui'\) : dueDateLabel\(card\.dueDate, today\);/);
  assert.match(source, /label: t\(label, \{ when: spoken \}\)/);
  assert.doesNotMatch(source, /projets\.echeance\.faitLe/);
  assert.equal(fr['projets.echeance.faitLe'], undefined);
  assert.equal(en['projets.echeance.faitLe'], undefined);
});

test('kit : la pastille de la face finit par « … » plutôt que déborder, identique dans les deux feuilles', () => {
  for (const file of ['public/css/listo.css', 'design/listo.css']) {
    const css = read(file);
    assert.match(css, /\.kcard__meta \.due \{ max-width: 100%; min-width: 0; \}/, file);
    assert.match(css, /\.due__text \{ overflow: hidden; text-overflow: ellipsis; \}/, file);
    assert.match(css, /\.due \{[^}]*white-space: nowrap;/, file);
  }
});
