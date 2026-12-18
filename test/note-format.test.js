// Mise en forme du texte des notes (décisions du 24 novembre 2026) :
// lecture des marques, texte sans marques, boutons de la barre, cases,
// liens (http et https seulement), affichage construit élément par élément
// (jamais de HTML), positions du texte retrouvées depuis l'affichage.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseNoteText, plainText, applyFormat, insertLink, toggleTask, formatsAt, renderNoteText,
  sourceOffset, linkAddress, lineInfo, linkAround, TOOLBAR, TOOLBAR_PC, taskCount, setTaskAt,
} from '../public/js/note-format.js';
import { noteTitle, noteExcerpt, linkParts, safeLink } from '../public/js/notes.js';
import { noteMatches } from '../public/js/labels.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

// Morceaux d'une ligne, en abrégé : [sorte, texte] ou [sorte, [morceaux]]
const brief = (parts) => parts.map((p) => (p.children ? [p.type, brief(p.children)] : p.type === 'link' ? ['link', p.text, p.href] : [p.type, p.text]));
const line = (source) => brief(parseNoteText(source)[0].parts);

test('marques de début de ligne : titres, puces, numéros, cases', () => {
  assert.equal(lineInfo('# Programme').kind, 'h1');
  assert.equal(lineInfo('## À emporter').kind, 'h2');
  assert.equal(lineInfo('### Trois').kind, 'text', 'seulement deux niveaux');
  assert.equal(lineInfo('#hashtag').kind, 'text', 'une espace après # est demandée');
  assert.equal(lineInfo('- pain').kind, 'bullet');
  assert.equal(lineInfo('* pain').kind, 'bullet');
  assert.deepEqual(lineInfo('12. pain'), { kind: 'number', prefix: 4, number: '12' });
  assert.deepEqual(lineInfo('- [ ] vélos'), { kind: 'task', prefix: 6, checked: false });
  assert.deepEqual(lineInfo('- [x] vélos'), { kind: 'task', prefix: 6, checked: true });
  assert.equal(lineInfo('- [X]').checked, true);
  assert.equal(lineInfo('- [x](https://a.fr)').kind, 'bullet', 'un lien n\'est pas une case');
  assert.equal(lineInfo('  - pain').kind, 'text', 'pas de retrait');
  assert.equal(lineInfo('**gras**').kind, 'text');
});

test('marques dans la ligne : chacune, combinées, non fermées', () => {
  assert.deepEqual(line('**gras**'), [['bold', [['text', 'gras']]]]);
  assert.deepEqual(line('*it* et _it_'), [['italic', [['text', 'it']]], ['text', ' et '], ['italic', [['text', 'it']]]]);
  assert.deepEqual(line('++souligné++'), [['underline', [['text', 'souligné']]]]);
  assert.deepEqual(line('==surligné=='), [['highlight', [['text', 'surligné']]]]);
  // Combinaisons simples
  assert.deepEqual(line('***a***'), [['bold', [['italic', [['text', 'a']]]]]]);
  assert.deepEqual(line('*a **b** c*'), [['italic', [['text', 'a '], ['bold', [['text', 'b']]], ['text', ' c']]]]);
  assert.deepEqual(brief(parseNoteText('- **pain** frais')[0].parts), [['bold', [['text', 'pain']]], ['text', ' frais']]);
  // Non fermées, mal placées : telles quelles
  for (const literal of ['**gras', 'a * b * c', 'a ** b **', '5*3', 'C++ et C++', 'snake_case_name', '== x ==', '**', '']) {
    assert.equal(plainText(literal), literal, literal);
  }
});

test('aucun HTML interprété : « <b> » reste du texte', () => {
  assert.deepEqual(line('<b>x</b> <img src=x onerror=alert(1)>'), [['text', '<b>x</b> <img src=x onerror=alert(1)>']]);
});

test('liens : [texte](https://…) et adresses nues ; javascript:, data:, ftp: jamais un lien', () => {
  assert.deepEqual(line('Marées : [horaires](https://maree.info/erquy)'), [['text', 'Marées : '], ['link', 'horaires', 'https://maree.info/erquy']]);
  assert.deepEqual(line('voir https://a.fr/x_y_z.'), [['text', 'voir '], ['link', 'https://a.fr/x_y_z', 'https://a.fr/x_y_z'], ['text', '.']]);
  for (const bad of ['[x](javascript:alert(1))', '[x](data:text/html,<b>)', '[x](ftp://a.fr)', '[x](//a.fr)', '[x](https://moi:secret@a.fr)', 'javascript:alert(1)']) {
    const parts = parseNoteText(bad)[0].parts;
    assert.ok(parts.every((p) => p.type !== 'link'), bad);
    assert.equal(plainText(bad), bad, `${bad} : affiché tel quel`);
  }
  // Une adresse collée à une lettre n'est pas reconnue (comme avant)
  assert.ok(parseNoteText('xhttps://a.fr')[0].parts.every((p) => p.type !== 'link'));
  // Les anciennes fonctions restent les mêmes (notes.js)
  assert.deepEqual(linkParts('a https://a.fr b'), [{ text: 'a ' }, { text: 'https://a.fr', href: 'https://a.fr/' }, { text: ' b' }]);
  assert.equal(safeLink('javascript:alert(1)'), null);
});

test('retours à la ligne Windows (CRLF) et texte vide', () => {
  const lines = parseNoteText('# A\r\n- [x] b\r\nc');
  assert.deepEqual(lines.map((l) => l.kind), ['h1', 'task', 'text']);
  assert.equal(plainText('# A\r\n- [x] b\r\nc'), 'A\nb\nc');
  assert.equal(plainText(''), '');
  assert.equal(plainText(null), '');
  assert.deepEqual(parseNoteText('').map((l) => l.kind), ['text']);
});

test('texte sans marques : cartes, titres, notifications, recherche', () => {
  const body = '# Programme\n**Du 11 au 18 juillet**, gîte.\n==Clés==\n- [x] Les vélos\n- Crème\n1. Un\nMarées : [horaires](https://maree.info)';
  assert.equal(plainText(body), 'Programme\nDu 11 au 18 juillet, gîte.\nClés\nLes vélos\nCrème\n1. Un\nMarées : horaires');
  // Titre affiché (sans titre : la première ligne, sans ses marques) et extrait
  assert.equal(noteTitle({ title: '', body }), 'Programme');
  assert.equal(noteTitle({ title: '**Titre** gardé', body }), '**Titre** gardé', 'le titre d\'une note n\'est jamais mis en forme');
  assert.equal(noteExcerpt({ title: '', body }), 'Du 11 au 18 juillet, gîte. Clés Les vélos Crème 1. Un Marées : horaires');
  // Recherche : le texte tel qu'il s'affiche, et tel qu'il est écrit
  assert.ok(noteMatches({ title: '', body: 'du **pain** frais' }, 'pain frais', []));
  assert.ok(noteMatches({ title: '', body: 'du **pain** frais' }, '**pain', []));
  assert.ok(!noteMatches({ title: '', body: 'du **pain** frais' }, 'beurre', []));
});

test('barre : dix boutons, dans l\'ordre décidé', () => {
  assert.deepEqual(TOOLBAR, ['h1', 'h2', 'bold', 'italic', 'underline', 'highlight', 'bullet', 'number', 'task', 'link']);
});

test('boutons gras, italique, souligné, surligné : entourer, retirer, sans sélection', () => {
  // Entourer : la sélection garde le texte marqué
  assert.deepEqual(applyFormat('du pain frais', 3, 7, 'bold'), { text: 'du **pain** frais', start: 5, end: 9 });
  assert.deepEqual(applyFormat('du pain frais', 3, 7, 'italic'), { text: 'du *pain* frais', start: 4, end: 8 });
  assert.deepEqual(applyFormat('du pain frais', 3, 7, 'underline'), { text: 'du ++pain++ frais', start: 5, end: 9 });
  assert.deepEqual(applyFormat('du pain frais', 3, 7, 'highlight'), { text: 'du ==pain== frais', start: 5, end: 9 });
  // Retirer (sélection dans les marques, ou marques comprises)
  assert.deepEqual(applyFormat('du **pain** frais', 5, 9, 'bold'), { text: 'du pain frais', start: 3, end: 7 });
  assert.deepEqual(applyFormat('du **pain** frais', 3, 11, 'bold'), { text: 'du pain frais', start: 3, end: 7 });
  assert.deepEqual(applyFormat('du *pain* frais', 4, 8, 'italic'), { text: 'du pain frais', start: 3, end: 7 });
  assert.deepEqual(applyFormat('du _pain_ frais', 4, 8, 'italic'), { text: 'du pain frais', start: 3, end: 7 });
  // Italique dans un gras : le gras reste
  assert.equal(applyFormat('**pain**', 2, 6, 'italic').text, '***pain***');
  assert.equal(applyFormat('***pain***', 3, 7, 'italic').text, '**pain**');
  assert.equal(applyFormat('***pain***', 3, 7, 'bold').text, '*pain*');
  // Espaces au bord de la sélection laissées dehors (sinon la marque ne marcherait pas)
  assert.equal(applyFormat('du pain frais', 2, 8, 'bold').text, 'du **pain** frais');
  // Sans sélection : la paire, curseur au milieu ; une paire vide se retire
  assert.deepEqual(applyFormat('ab', 1, 1, 'bold'), { text: 'a****b', start: 3, end: 3 });
  assert.deepEqual(applyFormat('a****b', 3, 3, 'bold'), { text: 'ab', start: 1, end: 1 });
  // Plusieurs lignes : chaque ligne à part, sans sa marque de début
  assert.equal(applyFormat('- pain\n- lait', 0, 13, 'bold').text, '- **pain**\n- **lait**');
  assert.equal(applyFormat('- **pain**\n- **lait**', 0, 21, 'bold').text, '- pain\n- lait');
  // Sélection à l'envers (fin avant début) : même résultat
  assert.equal(applyFormat('du pain frais', 7, 3, 'bold').text, 'du **pain** frais');
});

test('boutons titre, sous-titre, puce, numéro, case : lignes sélectionnées, retirer, remplacer', () => {
  assert.deepEqual(applyFormat('Programme', 3, 3, 'h1'), { text: '# Programme', start: 5, end: 5 });
  assert.deepEqual(applyFormat('# Programme', 5, 5, 'h1'), { text: 'Programme', start: 3, end: 3 });
  // H1 → H2 : remplacé
  assert.deepEqual(applyFormat('# Programme', 5, 5, 'h2'), { text: '## Programme', start: 6, end: 6 });
  assert.equal(applyFormat('pain', 0, 0, 'bullet').text, '- pain');
  assert.equal(applyFormat('- pain', 3, 3, 'bullet').text, 'pain');
  assert.equal(applyFormat('- pain', 3, 3, 'task').text, '- [ ] pain', 'puce → case');
  assert.equal(applyFormat('- [x] pain', 7, 7, 'task').text, 'pain');
  assert.equal(applyFormat('- [x] pain', 7, 7, 'bullet').text, '- pain');
  // Plusieurs lignes ; lignes vides passées ; numéros 1, 2, 3
  assert.equal(applyFormat('pain\n\nlait\nbeurre', 0, 17, 'number').text, '1. pain\n\n2. lait\n3. beurre');
  assert.equal(applyFormat('a\nb', 0, 3, 'bullet').text, '- a\n- b');
  assert.equal(applyFormat('- a\n- b', 0, 7, 'bullet').text, 'a\nb', 'toutes déjà en puces : retirées');
  assert.equal(applyFormat('- a\nb', 0, 5, 'bullet').text, '- a\n- b', 'une sur deux : ajoutée à l\'autre');
  // Suite d'une liste numérotée au-dessus
  assert.equal(applyFormat('1. a\n2. b\nc', 10, 10, 'number').text, '1. a\n2. b\n3. c');
  // Sélection qui finit au début d'une ligne : cette ligne n'en fait pas partie
  assert.equal(applyFormat('a\nb\nc', 0, 2, 'bullet').text, '- a\nb\nc');
  // Ligne vide : la marque est posée, curseur après
  assert.deepEqual(applyFormat('a\n', 2, 2, 'task'), { text: 'a\n- [ ] ', start: 8, end: 8 });
});

test('case touchée : la bonne ligne, et elle seule', () => {
  const body = '- [ ] a\n- [x] b\n- c';
  assert.equal(toggleTask(body, 0), '- [x] a\n- [x] b\n- c');
  assert.equal(toggleTask(body, 8), '- [ ] a\n- [ ] b\n- c');
  assert.equal(toggleTask(body, 16), body, 'une puce n\'est pas une case');
  assert.equal(toggleTask(body, 3), body, 'pas un début de ligne');
  assert.equal(toggleTask('- [X] a', 0), '- [ ] a');
  assert.equal(toggleTask(body, 8).length, body.length, 'même longueur : les positions restent');
});

test('lien inséré : [texte](adresse) ; http et https seulement', () => {
  assert.deepEqual(insertLink('voir site', 5, 9, 'le site', 'https://club.fr'), { text: 'voir [le site](https://club.fr/)', start: 32, end: 32 });
  assert.equal(insertLink('voir ', 5, 5, '', 'https://club.fr').text, 'voir https://club.fr/');
  assert.equal(insertLink('voir', 4, 4, '', 'https://club.fr').text, 'voir https://club.fr/', 'adresse nue : jamais collée à une lettre');
  assert.equal(insertLink('', 0, 0, 'a]b[\nc', 'https://club.fr').text, '[ab c](https://club.fr/)', 'texte sur une ligne, sans crochets');
  assert.equal(insertLink('', 0, 0, 'x', 'https://a.fr/p(1)').text, '[x](https://a.fr/p%281%29)', 'parenthèses codées');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://a.fr', 'club.fr', '', 'https://moi:secret@a.fr']) {
    assert.equal(insertLink('a', 0, 1, 'x', bad), null, bad);
    assert.equal(linkAddress(bad), null, bad);
  }
  // Un lien inséré se relit comme un lien
  const out = insertLink('', 0, 0, 'Club', 'https://club.fr/a(b)').text;
  assert.deepEqual(line(out), [['link', 'Club', 'https://club.fr/a%28b%29']]);
});

test('lien dans un lien : jamais ; le lien déjà là est repris en entier', () => {
  const text = 'voir [le site](https://club.fr/) ici';
  assert.deepEqual(linkAround(text, 8, 10), { start: 5, end: 32, text: 'le site', href: 'https://club.fr/' });
  assert.equal(linkAround(text, 0, 3), null);
  assert.equal(linkAround('voir https://club.fr', 6, 8), null, 'adresse nue : pas un [texte](adresse)');
  const out = insertLink(text, 5, 32, 'le club', 'https://club.fr/');
  assert.equal(out.text, 'voir [le club](https://club.fr/) ici');
});

test('boutons « enfoncés » : la mise en forme à l\'endroit du curseur', () => {
  assert.deepEqual([...formatsAt('- **ab** c', 5)].sort(), ['bold', 'bullet']);
  assert.deepEqual([...formatsAt('- **ab** c', 9)], ['bullet']);
  assert.deepEqual([...formatsAt('# T\n*x*', 5)], ['italic']);
  assert.deepEqual([...formatsAt('', 0)], []);
});

// --- Affichage, avec un faux document (aucun navigateur ici) ---

// Faux éléments : ce que renderNoteText et sourceOffset utilisent
function fakeH(tag, attrs = {}, ...children) {
  const el = {
    nodeType: 1, tagName: tag, attrs: {}, childNodes: [], parentNode: null,
    getAttribute: (name) => (name in el.attrs ? el.attrs[name] : null),
    append(...kids) {
      for (const kid of kids.flat(Infinity)) {
        if (kid === null || kid === undefined || kid === false) continue;
        const node = typeof kid === 'string' ? { nodeType: 3, data: kid, parentNode: null } : kid;
        node.parentNode = el;
        el.childNodes.push(node);
      }
    },
  };
  for (const [name, value] of Object.entries(attrs)) if (value !== null && value !== undefined) el.attrs[name] = String(value);
  el.append(...children);
  return el;
}
const fakeIcon = (name) => fakeH('svg', { 'data-icon': name });
const textOf = (node) => (node.nodeType === 3 ? node.data : node.childNodes.map(textOf).join(''));
const all = (nodes) => nodes.flatMap((node) => (node.nodeType === 1 ? [node, ...all(node.childNodes)] : []));
const texts = (nodes) => nodes.flatMap((node) => (node.nodeType === 3 ? [node] : texts(node.childNodes)));

const SAMPLE = '# Programme\n**Du 11 au 18 juillet**, gîte.\n==Clés==\n## À emporter\n- [x] Les vélos\n- [ ] Les cerfs-volants\n- Crème solaire\n1. Un\nMarées : [horaires](https://maree.info/erquy)\n\n<b>fin</b>';

test('affichage : éléments et textes seulement (h fournie), titres, listes, cases, lien', () => {
  const nodes = renderNoteText(SAMPLE, { h: fakeH, icon: fakeIcon, editable: true });
  const tags = nodes.map((n) => n.tagName);
  assert.deepEqual(tags, ['h2', 'div', 'div', 'h3', 'ul', 'ul', 'ol', 'div', 'div', 'div']);
  assert.equal(textOf(nodes[0]), 'Programme');
  // Le texte « <b>fin</b> » est un texte, pas un élément
  assert.equal(textOf(nodes.at(-1)), '<b>fin</b>');
  assert.ok(!all(nodes).some((el) => el.tagName === 'b'));
  // Cases : boutons (modifiable), cochée barrée par sa classe is-done
  const boxes = all(nodes).filter((el) => /nf-task__box/.test(el.attrs.class ?? ''));
  assert.deepEqual(boxes.map((b) => [b.tagName, b.attrs['aria-checked'], b.attrs.role]), [['button', 'true', 'checkbox'], ['button', 'false', 'checkbox']]);
  assert.equal(boxes[0].attrs['aria-label'], 'Les vélos');
  assert.match(boxes[0].parentNode.attrs.class, /is-done/);
  // Liste numérotée : numéro tel qu'écrit
  assert.equal(nodes[6].childNodes[0].attrs.value, '1');
  // Lien : http(s), nouvel onglet, rel
  const link = all(nodes).find((el) => el.tagName === 'a');
  assert.deepEqual([link.attrs.href, link.attrs.target, link.attrs.rel, textOf(link)], ['https://maree.info/erquy', '_blank', 'noopener noreferrer', 'horaires']);
  // Surligné : <mark>
  assert.ok(all(nodes).some((el) => el.tagName === 'mark' && textOf(el) === 'Clés'));
});

test('affichage en lecture seule (Lecture seule, page publique) : cases montrées, jamais cliquables', () => {
  const nodes = renderNoteText(SAMPLE, { h: fakeH, icon: fakeIcon, editable: false, rel: 'noopener noreferrer nofollow' });
  const boxes = all(nodes).filter((el) => /nf-task__box/.test(el.attrs.class ?? ''));
  assert.deepEqual(boxes.map((b) => [b.tagName, b.attrs['aria-disabled']]), [['span', 'true'], ['span', 'true']]);
  assert.ok(!all(nodes).some((el) => el.tagName === 'button'));
  assert.equal(all(nodes).find((el) => el.tagName === 'a').attrs.rel, 'noopener noreferrer nofollow');
});

test('une note sans marque s\'affiche ligne par ligne, texte identique', () => {
  const body = 'Portail : 4512B\n\nAlarme : 0815';
  const nodes = renderNoteText(body, { h: fakeH, icon: fakeIcon });
  assert.deepEqual(nodes.map((n) => [n.tagName, n.attrs.class]), [['div', 'nf-line'], ['div', 'nf-line'], ['div', 'nf-line']]);
  assert.deepEqual(nodes.map(textOf), ['Portail : 4512B', '', 'Alarme : 0815']);
  assert.equal(nodes[1].childNodes[0].tagName, 'br', 'ligne vide : garde sa hauteur');
});

test('sélection ou appui dans l\'affichage → position dans le texte (marques comprises)', () => {
  const nodes = renderNoteText(SAMPLE, { h: fakeH, icon: fakeIcon, editable: true });
  // Chaque texte affiché se retrouve à sa place dans le texte de la note
  for (const node of texts(nodes)) {
    const at = sourceOffset(node, 0);
    if (node.parentNode.attrs['data-at'] === undefined) continue; // (contenu d'un bouton : aucun)
    assert.equal(SAMPLE.slice(at, at + node.data.length), node.data, node.data);
  }
  const find = (text) => texts(nodes).find((n) => n.data === text);
  // « Programme » : après « # »
  assert.equal(sourceOffset(find('Programme'), 3), SAMPLE.indexOf('Programme') + 3);
  // Sélection de « 11 au » dans le gras, puis gras retiré sur cette partie : le texte source est visé
  const bold = find('Du 11 au 18 juillet');
  const a = sourceOffset(bold, 3);
  const b = sourceOffset(bold, 8);
  assert.equal(SAMPLE.slice(a, b), '11 au');
  assert.equal(applyFormat(SAMPLE, a, b, 'highlight').text.split('\n')[1], '**Du ==11 au== 18 juillet**, gîte.');
  // Texte du lien : dans les crochets
  const link = find('horaires');
  assert.equal(SAMPLE.slice(sourceOffset(link, 0), sourceOffset(link, 8)), 'horaires');
  // Endroit sur un élément (pas un texte) : le début ou la fin du texte de la ligne
  const li = all(nodes).find((el) => el.tagName === 'li');
  assert.equal(sourceOffset(li, 0), SAMPLE.indexOf('Les vélos'));
  assert.equal(sourceOffset(li, li.childNodes.length), SAMPLE.indexOf('Les vélos') + 'Les vélos'.length);
  // Ligne vide : sa position
  const empty = nodes.find((n) => n.tagName === 'div' && textOf(n) === '');
  assert.equal(sourceOffset(empty, 0), SAMPLE.indexOf('\n\n') + 1);
  assert.equal(sourceOffset(null, 0), null);
});

// --- Écrans (lecture du code, comme les autres tests d'écrans) ---


const ROOT = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const code = (file) => read(file).split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');

test('écran d\'une note : barre pour qui peut modifier, cases cochables seulement pour lui, même enregistrement qu\'une frappe', () => {
  const note = code('public/js/screens/note.js');
  // Barre cachée en « Lecture seule » et pour une note supprimée
  assert.match(note, /tools\.el\.hidden = readOnly\(\) \|\| \(!isNew && \(!n \|\| Boolean\(n\.deletedAt\)\)\);/);
  // Rien ne change en « Lecture seule » (bouton, case, lien)
  assert.match(note, /function pick\(kind\) \{\s*if \(readOnly\(\)\) return;/);
  assert.match(note, /function tick\(box\) \{\s*if \(readOnly\(\)\) return;/);
  assert.match(note, /onInsert: \(text, address\) => \{\s*if \(readOnly\(\)\) return;/);
  // Cases : boutons seulement si la note est modifiable
  assert.match(note, /renderNoteText\(body, \{ h, icon, editable: !readOnly\(\), copy: codeCopy\(\) \}\)/);
  // Chaque changement passe par changed() : enregistrement automatique (version, file hors ligne, conflits)
  for (const fn of ['pick', 'tick']) {
    const start = note.indexOf(`function ${fn}(`);
    assert.ok(note.slice(start, note.indexOf('\n  }\n', start)).includes('changed();'), fn);
  }
  // Téléphone : la barre en bas (posée sur le clavier) ; ordinateur : en haut du texte
  assert.match(note, /tools\.el\.classList\.add\(pc \? 'note-tools--top' : 'note-tools--dock'\);/);
  assert.match(note, /h\('div', \{ class: 'note-edit' \}, titleInput, pc \? null : dateLine, labelsRow, pc \? tools\.el : null, view, input\)/);
  // Le champ garde data-fit-keyboard : l'application se cale sur le clavier, la barre avec
  assert.match(note, /class: 'note-edit__body note-edit__body--input', maxlength: String\(NOTE_BODY_MAX\), 'data-fit-keyboard': ''/);
  // Ni innerHTML ni rien d'équivalent dans les fichiers de la mise en forme
  for (const file of ['public/js/note-format.js', 'public/js/screens/note-toolbar.js', 'public/js/screens/note.js', 'public/js/public.js']) {
    assert.doesNotMatch(code(file), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser|createContextualFragment|srcdoc/, file);
  }
});

test('barre : role="toolbar", noms lus en français et en anglais, flèches, aria-pressed', () => {
  const bar = code('public/js/screens/note-toolbar.js');
  assert.match(bar, /role: 'toolbar', 'aria-label': t\('notes\.format\.barre'\)/);
  assert.match(bar, /bar\.addEventListener\('mousedown', \(event\) => event\.preventDefault\(\)\);/);
  for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.ok(bar.includes(key), key);
  assert.match(bar, /'aria-pressed': kind === 'link' \? null : 'false'/);
  for (const key of ['h1', 'h2', 'gras', 'italique', 'souligne', 'surligne', 'puces', 'numeros', 'case', 'lien']) {
    assert.ok(fr[`notes.format.${key}`] && en[`notes.format.${key}`], key);
  }
  assert.equal(fr['notes.format.gras.court'], 'G');
  assert.equal(en['notes.format.gras.court'], 'B');
  assert.equal(fr['notes.lien.aide'], 'Adresses en http ou https seulement.');
  // Adresse vérifiée avant l'insertion (http et https seulement)
  assert.match(bar, /if \(!linkAddress\(address\.value\)\) \{\s*error\.show\(t\('notes\.lien\.invalide'\), address\);\s*return;\s*\}/);
});

test('page publique d\'une note : mise en forme, cases jamais cochables, liens nofollow', () => {
  const pub = code('public/js/public.js');
  assert.match(pub, /renderNoteText\(note\.body, \{ h, icon, editable: false, rel: 'noopener noreferrer nofollow', copy: codeCopy\(\) \}\)/);
  assert.ok(!pub.includes('nf-task__box'), 'aucun écouteur de case sur la page publique');
});

test('kit : section 16.33 identique dans design/ et public/, fichiers gardés hors ligne', () => {
  const kit = read('public/css/listo.css');
  const section = kit.slice(kit.indexOf('/* 16.33 '));
  assert.ok(section.length > 500);
  assert.ok(read('design/listo.css').includes(section.trim()), 'même section dans design/listo.css');
  // Cochée : barrée ET grisée (jamais la couleur seule)
  assert.match(section, /\.nf-task\.is-done \.nf-task__text \{ color: var\(--color-text-2\); text-decoration: line-through; \}/);
  // Couleurs du kit seulement (aucune couleur écrite en dur)
  assert.doesNotMatch(section.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-fA-F]{3,8}\b|rgb\(/);
  const sw = read('public/sw.js');
  for (const file of ['/js/note-format.js', '/js/screens/note-toolbar.js']) assert.ok(sw.includes(`'${file}'`), file);
});

// Retours du propriétaire (24 novembre 2026) : le texte reste choisi après
// un bouton, et plusieurs mises en forme s'ajoutent puis se retirent une à
// une sans jamais laisser de marque visible
test('mises en forme empilées : ajoutées puis retirées une à une, la sélection reste sur le texte', () => {
  let text = 'Du samedi 11 au';
  let start = 3;
  let end = 12;
  const steps = ['bold', 'underline', 'italic', 'highlight', 'bold', 'italic', 'underline', 'highlight'];
  for (const kind of steps) {
    ({ text, start, end } = applyFormat(text, start, end, kind));
    assert.equal(text.slice(start, end), 'samedi 11', `${kind} : la sélection reste sur le texte`);
    assert.equal(plainText(text), 'Du samedi 11 au', `${kind} : aucune marque visible`);
  }
  assert.equal(text, 'Du samedi 11 au');
  // Gras, italique, surligné puis retrait du gras : italique et surligné restent
  let t = 'Du samedi 11 au';
  let s = 3;
  let e = 12;
  for (const kind of ['bold', 'italic', 'highlight', 'bold']) ({ text: t, start: s, end: e } = applyFormat(t, s, e, kind));
  assert.equal(t, 'Du *==samedi 11==* au');
  const kinds = [];
  const walk = (parts) => parts.forEach((p) => { if (p.type !== 'text') kinds.push(p.type); if (p.children) walk(p.children); });
  walk(parseNoteText(t)[0].parts);
  assert.deepEqual(kinds, ['italic', 'highlight']);
});

test('domPoint : retrouve dans l\'affichage l\'endroit d\'une position du texte (pour garder la sélection)', () => {
  const code = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../public/js/screens/note.js'), 'utf8');
  assert.match(code, /drawView\(\);\s*\/\/ Le texte mis en forme reste choisi[^\n]*\n\s*selectInView\(out\.start, out\.end\);/);
  assert.match(code, /function selectInView\(start, end\) \{/);
});

// --- Code (décision du 18 décembre 2026) : `code` dans la ligne et blocs
// entre deux lignes « ``` » ; rien n'est interprété dedans ---

test('code dans la ligne : rien d\'interprété dedans, jamais vide, une marque autour reste une marque', () => {
  assert.deepEqual(line('a `**x** [t](https://a.fr) <b>` b'), [['text', 'a '], ['code', '**x** [t](https://a.fr) <b>'], ['text', ' b']]);
  assert.deepEqual(line('**a `b` c**'), [['bold', [['text', 'a '], ['code', 'b'], ['text', ' c']]]]);
  assert.deepEqual(line('*a `*` b*'), [['italic', [['text', 'a '], ['code', '*'], ['text', ' b']]]], 'une marque dans du code ne ferme rien');
  for (const literal of ['a ` b', '``', 'x `` y', '`']) assert.equal(plainText(literal), literal, literal);
  assert.equal(plainText('lancer `npm test`'), 'lancer npm test');
});

test('bloc de code : lignes « ``` » non affichées, rien d\'interprété, bloc non fermé tel quel', () => {
  const lines = parseNoteText('avant\n```js\n- [ ] pas une case\n# pas un titre\n\n**x** https://a.fr\n```\naprès');
  assert.deepEqual(lines.map((l) => l.kind), ['text', 'fence', 'code', 'code', 'code', 'code', 'fence', 'text']);
  assert.deepEqual(brief(lines[5].parts), [['text', '**x** https://a.fr']]);
  assert.equal(plainText('a\n```\n  b `c`\n```\nd'), 'a\n  b `c`\nd');
  // Sans fermeture, ou fermeture avec du texte : du texte ordinaire
  assert.deepEqual(parseNoteText('```\n- [ ] case\nfin').map((l) => l.kind), ['text', 'task', 'text']);
  assert.deepEqual(parseNoteText('```\nx\n```js').map((l) => l.kind), ['text', 'text', 'text']);
  assert.deepEqual(parseNoteText('``` js x\ny\n```').map((l) => l.kind), ['text', 'text', 'text'], 'langage : un seul mot');
});

test('bloc de code : ses cases ne comptent pas (description d\'une carte) et ne se cochent pas', () => {
  const source = '- [ ] vraie\n```\n- [x] exemple\n```\n- [x] faite';
  assert.deepEqual(taskCount(source), { done: 1, total: 2 });
  assert.equal(toggleTask(source, source.indexOf('- [x] exemple')), source);
  assert.equal(setTaskAt(source, 1, 'faite', false), '- [ ] vraie\n```\n- [x] exemple\n```\n- [ ] faite');
});

test('affichage du code : code.nf-code, bloc div.nf-codeblock d\'une ligne par div, texte tel quel', () => {
  const nodes = renderNoteText('a `b`\n- x\n```\n  if (a) {\n\n<i>\n```\n- y', { h: fakeH, icon: fakeIcon });
  assert.deepEqual(nodes.map((n) => n.tagName), ['div', 'ul', 'div', 'ul'], 'le bloc coupe la liste');
  const code = nodes[0].childNodes[1];
  assert.deepEqual([code.tagName, code.attrs, textOf(code)], ['code', { class: 'nf-code', 'data-at': '3' }, 'b']);
  assert.equal(nodes[2].attrs.class, 'nf-codeblock');
  assert.deepEqual(nodes[2].childNodes.map((n) => n.attrs.class), ['nf-codeblock__code'], 'sans copy : pas de barre');
  const block = nodes[2].childNodes[0];
  assert.deepEqual(block.childNodes.map((n) => n.attrs.class), ['nf-codeblock__line', 'nf-codeblock__line', 'nf-codeblock__line']);
  assert.equal(textOf(block.childNodes[0]), '  if (a) {', 'espaces gardés');
  assert.equal(block.childNodes[1].childNodes[0].tagName, 'br', 'ligne vide');
  assert.equal(textOf(block.childNodes[2]), '<i>', 'jamais de HTML');
  assert.equal(all(nodes).filter((n) => n.attrs.role === 'checkbox').length, 0, 'aucune case');
});

test('bouton « Copier » d\'un bloc : le code tel qu\'il est écrit, sans les lignes « ``` »', () => {
  const copied = [];
  // Faux h qui garde les écouteurs (onClick)
  const withEvents = (tag, attrs = {}, ...children) => {
    const el = fakeH(tag, attrs, ...children);
    if (typeof attrs.onClick === 'function') el.click = () => attrs.onClick({ currentTarget: el });
    return el;
  };
  const copy = { label: 'Copier', speak: 'Copier le code', onCopy: (text, button) => copied.push([text, button.attrs.class]) };
  const nodes = renderNoteText('avant\n```sh\n  docker compose up -d\n\n**pas gras**\n```\n```\nb\n```', { h: withEvents, icon: fakeIcon, copy });
  const buttons = all(nodes).filter((n) => n.attrs.class === 'nf-codeblock__copy');
  assert.equal(buttons.length, 2, 'un bouton par bloc');
  assert.equal(buttons[0].attrs.type, 'button');
  assert.equal(textOf(buttons[0]), 'Copier');
  buttons[0].click();
  buttons[1].click();
  assert.deepEqual(copied, [['  docker compose up -d\n\n**pas gras**', 'nf-codeblock__copy'], ['b', 'nf-codeblock__copy']]);
  // Le bouton n'a pas de position dans le texte : toucher « Copier » ne
  // place jamais le curseur
  assert.equal(all([buttons[0]]).some((n) => n.attrs['data-at'] !== undefined), false);
  for (const file of ['public/js/screens/note.js', 'public/js/screens/card-description.js']) {
    const code = fs.readFileSync(path.join(import.meta.dirname, '..', file), 'utf8');
    assert.match(code, /copy: codeCopy\(\)/, file);
    assert.match(code, /if \(event\.target\.closest\('\.nf-codeblock__copy'\)\) return;/, `${file} : pas de saisie`);
  }
  assert.match(fs.readFileSync(path.join(import.meta.dirname, '..', 'public/js/public.js'), 'utf8'), /copy: codeCopy\(\)/);
  for (const key of ['notes.code.copier', 'notes.code.copier.lu', 'notes.code.copie', 'notes.code.copie.impossible']) assert.ok(fr[key] && en[key], key);
});

test('barre : sur ordinateur, Code et Bloc de code en plus ; le téléphone garde ses dix boutons', () => {
  assert.deepEqual(TOOLBAR_PC, ['h1', 'h2', 'bold', 'italic', 'underline', 'highlight', 'code', 'bullet', 'number', 'task', 'codeblock', 'link']);
  assert.equal(TOOLBAR.length, 10);
  assert.ok(!TOOLBAR.includes('code') && !TOOLBAR.includes('codeblock'));
  const toolbar = fs.readFileSync(path.join(import.meta.dirname, '..', 'public/js/screens/note-toolbar.js'), 'utf8');
  assert.match(toolbar, /\(pc \? TOOLBAR_PC : TOOLBAR\)/);
  for (const file of ['public/js/screens/note.js', 'public/js/screens/card-description.js']) {
    assert.match(fs.readFileSync(path.join(import.meta.dirname, '..', file), 'utf8'), /noteToolbar\(pick, \{ pc \}\)/, file);
  }
  for (const key of ['notes.format.code', 'notes.format.code.court', 'notes.format.blocCode', 'notes.format.blocCode.court']) {
    assert.ok(fr[key] && en[key], key);
  }
});

// Texte | sélection | suite
const shown = (out) => `${out.text.slice(0, out.start)}|${out.text.slice(out.start, out.end)}|${out.text.slice(out.end)}`;

test('bouton Code : entoure, retire (curseur dans le code), paire vide, jamais dans un bloc', () => {
  assert.equal(shown(applyFormat('abc def', 4, 7, 'code')), 'abc `|def|`');
  assert.equal(shown(applyFormat('abc `def`', 6, 6, 'code')), 'abc d||ef');
  assert.equal(shown(applyFormat('abc `def`', 4, 9, 'code')), 'abc |def|');
  assert.equal(shown(applyFormat('abc ', 4, 4, 'code')), 'abc `||`');
  assert.equal(shown(applyFormat('abc ``', 5, 5, 'code')), 'abc ||');
  assert.equal(shown(applyFormat('- un\n- deux', 0, 11, 'code')), '|- `un`\n- `deux|`');
  assert.equal(shown(applyFormat('a `b` c', 0, 7, 'code')), '|a `b` c|', 'un accent grave déjà là : rien');
  assert.equal(shown(applyFormat('```\nx\n```', 4, 5, 'code')), '```\n|x|\n```');
  assert.deepEqual([...formatsAt('**a `b` c**', 5)].sort(), ['bold', 'code']);
});

test('bouton Bloc de code : entoure les lignes choisies, bloc vide, retire le bloc touché', () => {
  assert.equal(shown(applyFormat('l1\nl2', 0, 5, 'codeblock')), '```\n|l1\nl2|\n```');
  assert.equal(shown(applyFormat('a\nb\nc', 2, 2, 'codeblock')), 'a\n```\n||b\n```\nc');
  assert.equal(shown(applyFormat('', 0, 0, 'codeblock')), '```\n||\n```');
  assert.equal(shown(applyFormat('a\n```\nx\ny\n```\nb', 7, 7, 'codeblock')), 'a\nx||\ny\nb');
  assert.equal(shown(applyFormat('a\n```\n```\nb', 3, 3, 'codeblock')), 'a\n||\nb');
  assert.deepEqual([...formatsAt('a\n```\nx\n```', 6)], ['codeblock']);
  // Les autres boutons n'écrivent rien dans un bloc de code
  for (const kind of ['bold', 'h1', 'task']) assert.equal(applyFormat('```\nx\n```', 4, 5, kind).text, '```\nx\n```', kind);
  assert.equal(applyFormat('a\n```\nx\n```', 0, 9, 'bullet').text, '- a\n```\nx\n```', 'seulement les lignes hors du bloc');
});
