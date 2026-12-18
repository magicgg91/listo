// Export d'une note en PDF (carte « Notes : export en PDF », 16 décembre
// 2026, maquettes design/notes-pdf/) : l'écrivain fait maison
// (public/js/pdf-writer.js), la mise en page (public/js/note-pdf.js) et
// l'entrée « Exporter en PDF » du menu d'une note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pdfText, textWidth, createPdf, pdfLinkAddress, A4 } from '../public/js/pdf-writer.js';
import { notePdf, pdfFileName, wrapRuns, PAGE } from '../public/js/note-pdf.js';
import fr from '../public/js/i18n/fr.js';
import en from '../public/js/i18n/en.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const asText = (bytes) => Array.from(bytes, (code) => String.fromCharCode(code)).join('');

// Textes écrits dans les pages (chaînes des opérations Tj), décodés
function shownTexts(pdf) {
  const out = [];
  const re = /\((?:[^()\\]|\\.)*\) Tj/g;
  for (const m of pdf.matchAll(re)) {
    const raw = m[0].slice(1, -4).replace(/\\(.)/g, '$1');
    out.push(Array.from(raw, (char) => {
      const code = char.charCodeAt(0);
      // Octets 128 à 159 : quelques caractères utiles aux tests
      return { 0x80: '€', 0x85: '…', 0x95: '•', 0x96: '–', 0x97: '—', 0x9c: 'œ', 0x92: '’' }[code] ?? char;
    }).join(''));
  }
  return out;
}

test('caractères : alphabet latin gardé, le reste remplacé par « ? », un par caractère lu', () => {
  assert.equal(pdfText('Été à Noël : 1 299 € « œuvre » — Ça'), 'Été à Noël : 1 299 € « œuvre » — Ça');
  assert.equal(pdfText('Gâteau 🎂 fin'), 'Gâteau ? fin');
  assert.equal(pdfText('Famille 👨‍👩‍👧 ok'), 'Famille ? ok');   // emoji composé : un seul « ? »
  assert.equal(pdfText('❤️'), '?');                               // avec son sélecteur de variante
  assert.equal(pdfText('中文'), '??');
  assert.equal(pdfText('Āb ğ'), 'Ab g');                          // accent inconnu : la lettre seule
  assert.equal(pdfText('e\u0301t\u00e9'), 'été');                 // accent écrit à part
  assert.equal(pdfText('a\tb\u2212c\u202fd\u00ade\u200bf'), 'a b-c\u00a0def');
  assert.equal(pdfText('a\u0000b\u0007c\u0085d'), 'abcd');       // caractères de contrôle retirés
  assert.equal(pdfText(null), '');
});

test('largeurs : celles des polices standard (Helvetica), en points', () => {
  // H e l l o : 722 + 556 + 222 + 222 + 556 millièmes
  assert.equal(Math.round(textWidth('Hello', 'regular', 12) * 1000) / 1000, 27.336);
  assert.equal(textWidth('Hello', 'italic', 12), textWidth('Hello', 'regular', 12));
  assert.ok(textWidth('Hello', 'bold', 12) > textWidth('Hello', 'regular', 12));
  assert.equal(textWidth('é', 'regular', 10), 5.56);
  assert.equal(textWidth('€', 'bold', 10), 5.56);
});

test('fichier : en-tête, objets, table des positions et fin justes', () => {
  const doc = createPdf();
  const page = doc.addPage();
  page.text(57, 100, pdfText('Bonjour (à) \\ toi'), { font: 'bold', size: 12, color: '#0F1B2D' });
  page.rect(57, 120, 100, 20, { fill: '#2F6FED', radius: 4 });
  page.line(57, 150, 200, 150, { color: '#DCE4EF' });
  page.link(57, 160, 100, 12, 'https://exemple.fr/é (x)');
  page.link(57, 180, 100, 12, 'javascript:alert(1)');
  doc.addPage();
  const pdf = asText(doc.bytes({ title: 'Vacances 🎂', date: new Date('2026-12-16T13:00:00Z') }));
  assert.ok(pdf.startsWith('%PDF-1.4\n'));
  assert.ok(pdf.endsWith('%%EOF\n'));
  // Chaque position de la table pointe sur son objet
  const xrefAt = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(pdf)[1]);
  assert.equal(pdf.slice(xrefAt, xrefAt + 4), 'xref');
  const table = pdf.slice(xrefAt).split('\n');
  const count = Number(table[1].split(' ')[1]);
  for (let n = 1; n < count; n += 1) {
    const offset = Number(table[2 + n].slice(0, 10));
    assert.equal(pdf.slice(offset, offset + `${n} 0 obj`.length), `${n} 0 obj`, `objet ${n}`);
  }
  assert.match(pdf, /\/Type \/Pages \/Count 2 /);
  // Longueur de chaque contenu exacte
  for (const m of pdf.matchAll(/<< \/Length (\d+) >>\nstream\n/g)) {
    const start = m.index + m[0].length;
    assert.equal(pdf.slice(start + Number(m[1]), start + Number(m[1]) + 10), '\nendstream');
  }
  // Polices standard, alphabet WinAnsi
  for (const name of ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique']) {
    assert.ok(pdf.includes(`/BaseFont /${name} /Encoding /WinAnsiEncoding`), name);
  }
  // Parenthèses et barre oblique protégées ; « à » sur un octet
  assert.ok(pdf.includes('(Bonjour \\(\u00e0\\) \\\\ toi) Tj'));
  // Titre du document en UTF-16 (l'emoji y reste)
  assert.match(pdf, /\/Title <FEFF0056006100630061006E0063006500730020D83CDF82>/);
  assert.match(pdf, /\/CreationDate \(D:20261216130000Z\)/);
  // Un seul lien : l'adresse http, encodée ; javascript: refusé
  assert.equal(pdf.match(/\/Subtype \/Link/g).length, 1);
  assert.ok(pdf.includes('/URI (https://exemple.fr/%C3%A9%20\\(x\\))'));
  assert.equal(pdfLinkAddress('javascript:alert(1)'), null);
  assert.equal(pdfLinkAddress('file:///etc/passwd'), null);
  assert.equal(pdfLinkAddress('pas une adresse'), null);
});

test('mise en page : titre, date, étiquettes, texte mis en forme, pied de page', () => {
  const body = [
    'Synthèse du 13/12/2026.',
    '',
    '# En bref',
    '- **Petit budget :** Ecovacs',
    '1. Le ==L40== est *plus haut* et ++moins cher++',
    '- [x] Hauteur sous le canapé',
    '- [ ] Bruit de la station',
    'Tests : [les numériques](https://www.lesnumeriques.com/robot) et https://exemple.fr/a',
    'Lien refusé : [clic](javascript:alert(1))',
  ].join('\n');
  const { bytes, pages } = notePdf({
    title: 'Robots aspirateurs',
    body,
    meta: 'Modifiée le 16 décembre 2026 à 14:00 par Léa',
    labels: [{ name: 'Maison', color: 'bleu' }, { name: 'Achats', color: 'vert' }, { name: 'Inconnue', color: 'xyz' }],
    pageLabel: (n, total) => `Page ${n} sur ${total}`,
  });
  assert.equal(pages, 1);
  const pdf = asText(bytes);
  const texts = shownTexts(pdf);
  for (const expected of ['Robots aspirateurs', 'Modifiée le 16 décembre 2026 à 14:00 par Léa', 'Maison', 'Achats', 'Inconnue', 'En bref', '•', '1.', 'Listo', 'Page 1 sur 1']) {
    assert.ok(texts.includes(expected), expected);
  }
  // Marques retirées, texte gardé
  const all = texts.join('|');
  assert.ok(!/\*\*|==|\+\+|\[x\]|# /.test(all), all);
  assert.ok(all.includes('Hauteur\u00a0sous') || all.includes('Hauteur sous'));
  // Polices : gras (titre, « Petit budget : »), italique
  assert.match(pdf, /\/F2 20 Tf [^\n]*\(Robots aspirateurs\) Tj/);
  assert.match(pdf, /\/F3 11 Tf [^\n]*\(plus haut\) Tj/);
  // Étiquette bleue : fond et encre du kit ; couleur inconnue = bleu
  assert.match(pdf, /0\.86 0\.92 1 rg/); // #DBEAFE
  // Liens : deux zones cliquables http(s), jamais javascript:
  const uris = [...pdf.matchAll(/\/URI \(([^)]*)\)/g)].map((m) => m[1]);
  assert.deepEqual(uris, ['https://www.lesnumeriques.com/robot', 'https://exemple.fr/a']);
  // Adresse refusée : écrite telle quelle, comme à l'écran, jamais cliquable
  assert.ok(!/\/URI \(javascript/.test(pdf));
  assert.ok(all.includes('[clic](javascript:alert(1))'));
  // Case cochée : carré bleu plein ; case vide : contour gris
  assert.match(pdf, /0\.18 0\.44 0\.93 rg/); // #2F6FED
  // Renseignements : titre du fichier
  assert.match(pdf, /\/Title <FEFF/);
});

test('mise en page : pages suivantes, rien sous la marge du bas, titre jamais seul en bas de page', () => {
  const lines = [];
  for (let i = 0; i < 120; i += 1) lines.push(i % 25 === 24 ? `# Partie ${i}` : `Ligne ${i} du texte de la note, assez longue pour remplir.`);
  const { bytes, pages } = notePdf({ title: 'Longue', body: lines.join('\n'), pageLabel: (n, total) => `Page ${n} sur ${total}` });
  assert.ok(pages >= 3);
  const pdf = asText(bytes);
  const texts = shownTexts(pdf);
  for (let n = 1; n <= pages; n += 1) assert.ok(texts.includes(`Page ${n} sur ${pages}`));
  assert.equal(texts.filter((text) => text === 'Listo').length, pages);
  // Lignes de base (depuis le bas) : le pied à 33, tout le reste au-dessus de 70
  const ys = [...pdf.matchAll(/ (\d+(?:\.\d+)?) Td /g)].map((m) => Number(m[1]));
  for (const y of ys) assert.ok(y === PAGE.footBase || y >= PAGE.bodyBottom, `y = ${y}`);
  assert.ok(ys.every((y) => y <= A4.height - PAGE.margin));
  // Le titre (seulement sur la première page) n'est écrit qu'une fois
  assert.equal(texts.filter((text) => text === 'Longue').length, 1);
  // Un titre de partie est toujours suivi d'une ligne sur la même page
  const streams = [...pdf.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m) => m[1]);
  for (const stream of streams) {
    const shown = shownTexts(stream).filter((text) => !/^Page |^Listo$/.test(text));
    assert.ok(!/^Partie/.test(shown[shown.length - 1] ?? ''), 'titre seul en bas de page');
  }
});

test('lignes coupées : jamais plus larges que la place, mot trop long coupé, guillemets gardés avec leur mot', () => {
  const width = 200;
  const runs = [{ text: 'Un texte ordinaire avec des mots, puis une adresse https://exemple.fr/un/chemin/vraiment/tres/long/qui/ne/tient/pas et la fin.' }];
  const lines = wrapRuns(runs, width, 11);
  assert.ok(lines.length > 3);
  for (const line of lines) assert.ok(line.reduce((sum, token) => sum + token.w, 0) <= width + 0.01);
  // Aucune ligne ne commence par une espace
  for (const line of lines) assert.ok(!line[0]?.space);
  assert.deepEqual(wrapRuns([{ text: '' }], width, 11), [[]]);
  // « Maison » : jamais « en bout de ligne seul (espace insécable, note-pdf.js)
  const { bytes } = notePdf({ body: `${'mot '.repeat(18)}dans le dossier « Maison » : voilà ; fin !` });
  const texts = shownTexts(asText(bytes)).join('\n');
  assert.ok(texts.includes('«\u00a0Maison\u00a0»\u00a0:'));
});

test('note vide, sans titre ni étiquette : une page avec le pied seulement', () => {
  const { bytes, pages } = notePdf({ title: '', body: '', meta: '', labels: [] });
  assert.equal(pages, 1);
  const texts = shownTexts(asText(bytes));
  assert.deepEqual(texts, ['Listo', '1 / 1']);
});

test('nom du fichier : le titre, sans caractères refusés, 80 caractères au plus', () => {
  assert.equal(pdfFileName('Robots aspirateurs'), 'Robots aspirateurs.pdf');
  assert.equal(pdfFileName('a/b\\c:d*e?f"g<h>i|j'), 'a b c d e f g h i j.pdf');
  assert.equal(pdfFileName('..\u0000.secret'), 'secret.pdf');
  assert.equal(pdfFileName('   ', 'Note'), 'Note.pdf');
  assert.equal(pdfFileName('x'.repeat(200)).length, 84);
  assert.equal(pdfFileName('Été 🎂'), 'Été 🎂.pdf');
});

test('écran : « Exporter en PDF » pour tous ceux qui voient la note, jamais dans la corbeille ; rien d\'envoyé au serveur', () => {
  const notes = read('public/js/screens/notes.js');
  const menu = notes.slice(notes.indexOf('export function noteMenuItems'), notes.indexOf('function newsMuteItem'));
  // Après « Dupliquer », avant les sourdines et « Supprimer » ; aucune condition de droit
  assert.match(menu, /!note\.deletedAt \? \{ icon: 'download', label: t\('notes\.menu\.pdf'\), onSelect: \(\) => exportNotePdf\(note, pdfSource\?\.\(\)\) \} : null,/);
  assert.ok(menu.indexOf("t('notes.menu.dupliquer')") < menu.indexOf("t('notes.menu.pdf')"));
  assert.ok(menu.indexOf("t('notes.menu.pdf')") < menu.indexOf('newsMuteItem(note)'));
  // Note ouverte : le texte affiché
  assert.match(read('public/js/screens/note.js'), /const pdfSource = \(\) => \(\{ title: titleInput\.value, body: input\.hidden \? body : input\.value \}\);/);
  // Partage sur le téléphone seulement quand le navigateur sait partager un fichier
  const screen = read('public/js/screens/note-pdf.js');
  assert.match(screen, /if \(!isDesktop\(\) && typeof navigator\.canShare === 'function' && navigator\.canShare\(\{ files: \[file\] \}\)\)/);
  assert.match(screen, /if \(error\?\.name === 'AbortError'\) return;/);
  assert.match(screen, /link\.download = file\.name;/);
  // Aucun appel au serveur, aucune écriture de HTML
  for (const file of ['public/js/pdf-writer.js', 'public/js/note-pdf.js', 'public/js/screens/note-pdf.js']) {
    const code = read(file);
    assert.ok(!/fetch\(|api\.js|innerHTML|XMLHttpRequest|sendBeacon/.test(code), file);
  }
  // Ni photos dans le PDF (décision du propriétaire), ni lien public
  assert.ok(!/photo/i.test(read('public/js/note-pdf.js').replace(/Pas de photos|pas de photos/g, '')));
  assert.ok(!read('public/js/public.js').includes('note-pdf'));
});

test('textes : français et anglais', () => {
  for (const key of ['notes.menu.pdf', 'notes.pdf.modifiee', 'notes.pdf.modifiee.par', 'notes.pdf.page', 'notes.pdf.fichier', 'notes.pdf.telecharge', 'notes.pdf.erreur']) {
    assert.ok(fr[key], key);
    assert.ok(en[key], key);
  }
  assert.equal(fr['notes.menu.pdf'], 'Exporter en PDF');
  assert.equal(en['notes.menu.pdf'], 'Export as PDF');
  assert.equal(fr['notes.pdf.page'], 'Page {n} sur {total}');
  // Le service worker garde les trois fichiers pour le hors ligne
  const sw = read('public/sw.js');
  for (const file of ['/js/pdf-writer.js', '/js/note-pdf.js', '/js/screens/note-pdf.js']) assert.ok(sw.includes(`'${file}'`), file);
});

test('code : en Courier (/F5) sur fond gris ; lignes « ``` » jamais imprimées ; rien d\'interprété dans un bloc', () => {
  const body = 'Lancer `npm test` puis :\n```sh\n  **docker** compose up -d\n- [ ] pas une case\n```\nFin';
  const pdf = asText(notePdf({ title: 'Code', body }).bytes);
  assert.ok(pdf.includes('/BaseFont /Courier /Encoding /WinAnsiEncoding'));
  assert.match(pdf, /\/F5 11 Tf [^\n]*\(npm test\) Tj/);
  assert.match(pdf, /\/F5 9\.5 Tf [^\n]*\(  \*\*docker\*\* compose up -d\) Tj/, 'espaces et marques gardés');
  assert.match(pdf, /\/F5 9\.5 Tf [^\n]*\(- \[ \] pas une case\) Tj/);
  assert.ok(!shownTexts(pdf).some((text) => text.includes('```')));
  assert.match(pdf, /0\.91 0\.93 0\.96 rg/); // #E9EEF6, fond du code
});
