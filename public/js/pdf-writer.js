// Petit écrivain de fichiers PDF, fait maison, sans bibliothèque (carte
// « Notes : export en PDF », décisions du 16 décembre 2026) : le téléphone
// fabrique lui-même le fichier, hors ligne compris, sans rien envoyer au
// serveur.
//
// Ce qu'il sait faire, et seulement cela : des pages A4, du texte avec les
// cinq polices standard du PDF (Helvetica, gras, italique, gras
// italique, et Courier pour le code ; elles sont dans tous les lecteurs de
// PDF, rien à joindre), des
// rectangles (arrondis ou non), des traits, des chemins faits de traits
// droits, et des liens cliquables vers des adresses http ou https.
//
// Les polices standard ne connaissent que l'alphabet latin d'Europe de
// l'Ouest (« WinAnsiEncoding » : accents, €, œ, « », …). Tout autre
// caractère (emoji, écritures non latines) est remplacé par un « ? » :
// limite acceptée par le propriétaire. pdfText fait ce tri, une seule fois.
//
// Les positions sont données en points (1/72 de pouce), depuis le coin en
// haut à gauche de la page, comme à l'écran ; l'écrivain les retourne pour
// le PDF, dont l'origine est en bas à gauche.
//
// Module pur : aucune dépendance au navigateur (testé par test/note-pdf.test.js).

// Page A4 en points
export const A4 = { width: 595.28, height: 841.89 };

// --- Caractères ---

// Codes 128 à 159 de WinAnsiEncoding (0 : code inutilisé)
const HIGH = [
  0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017d, 0,
  0, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e, 0x0178,
];

// Caractère → son code dans le fichier (un octet)
const CODES = new Map();
for (let code = 32; code <= 126; code += 1) CODES.set(String.fromCharCode(code), code);
for (let code = 160; code <= 255; code += 1) CODES.set(String.fromCharCode(code), code);
HIGH.forEach((unicode, i) => {
  if (unicode) CODES.set(String.fromCharCode(unicode), 128 + i);
});
CODES.delete('\u00ad'); // trait d'union conditionnel : jamais imprimé

// Caractères proches remplacés par leur équivalent ('' : retirés)
const ALIASES = new Map([
  ['\t', ' '], ['\u2002', ' '], ['\u2003', ' '], ['\u2009', ' '], ['\u200a', ' '], ['\u205f', ' '], ['\u3000', ' '],
  ['\u202f', '\u00a0'], ['\u2007', '\u00a0'], ['\u2060', ''],
  ['\u2010', '-'], ['\u2011', '-'], ['\u2012', '-'], ['\u2212', '-'], ['\u2015', '\u2014'],
  ['\u2032', '\''], ['\u2033', '"'], ['\u201b', '\u2018'], ['\u201f', '\u201c'],
  ['\u00ad', ''], ['\u200b', ''], ['\u200c', ''], ['\u200d', ''], ['\ufe0e', ''], ['\ufe0f', ''], ['\ufeff', ''],
]);

const REPLACEMENT = '?';
const MARKS = /\p{M}/gu;

// Un caractère (ou un groupe : lettre et accents, emoji composé) écrit avec
// les caractères connus, ou null
function known(group) {
  let out = '';
  for (const char of group) {
    const alias = ALIASES.has(char) ? ALIASES.get(char) : char;
    if (alias === '') continue;
    if (!CODES.has(alias)) return null;
    out += alias;
  }
  return out;
}

// Groupes de caractères tels qu'on les lit (« é » écrit en deux morceaux,
// emoji composé) : un « ? » par groupe inconnu, jamais un par morceau
function groups(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return Array.from(new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

// Le texte écrit seulement avec les caractères des polices standard :
// caractères proches remplacés (« − » → « - »), accents retirés quand la
// lettre accentuée n'existe pas (« ā » → « a »), sinon « ? ». Les
// caractères de contrôle (retours à la ligne compris) sont retirés.
export function pdfText(value) {
  const text = String(value ?? '').normalize('NFC');
  let out = '';
  for (const group of groups(text)) {
    if (/^[\u0000-\u001f\u007f-\u009f]+$/u.test(group) && group !== '\t') continue; // eslint-disable-line no-control-regex
    const plain = known(group);
    if (plain !== null) {
      out += plain;
      continue;
    }
    const bare = known(group.normalize('NFD').replace(MARKS, '').normalize('NFC'));
    out += bare !== null && bare !== '' ? bare : REPLACEMENT;
  }
  return out;
}

// --- Largeurs ---

// Largeur de chaque caractère, codes 32 à 255, en millièmes de la taille de
// la police : chiffres des fichiers de métrique d'Adobe pour les polices
// standard (Helvetica et Helvetica-Bold ; l'italique a les mêmes largeurs
// que le droit)
const REGULAR = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 0, 556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500];
const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 0, 556, 0, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556];

// Les cinq polices : nom dans le PDF et largeurs
export const FONTS = {
  regular: { name: 'Helvetica', widths: REGULAR },
  bold: { name: 'Helvetica-Bold', widths: BOLD },
  italic: { name: 'Helvetica-Oblique', widths: REGULAR },
  boldItalic: { name: 'Helvetica-BoldOblique', widths: BOLD },
  // Chasse fixe, pour le code : chaque caractère fait 600 millièmes
  mono: { name: 'Courier', widths: REGULAR.map(() => 600) },
};
const FONT_KEYS = Object.keys(FONTS);

// Largeur d'un texte déjà passé par pdfText, en points
export function textWidth(text, font = 'regular', size = 12) {
  const widths = (FONTS[font] ?? FONTS.regular).widths;
  let total = 0;
  for (const char of text) {
    const code = CODES.get(char);
    total += code === undefined ? widths[REPLACEMENT.charCodeAt(0) - 32] : widths[code - 32];
  }
  return (total * size) / 1000;
}

// --- Écriture ---

const num = (value) => {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

// « #2F6FED » → « 0.18 0.44 0.93 »
function rgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex));
  if (!m) return '0 0 0';
  return [m[1], m[2], m[3]].map((part) => num(parseInt(part, 16) / 255)).join(' ');
}

// Texte d'une chaîne du PDF : un octet par caractère, « \ », « ( » et « ) »
// protégés
function pdfString(text) {
  let out = '(';
  for (const char of text) {
    const code = CODES.get(char) ?? REPLACEMENT.charCodeAt(0);
    if (code === 0x5c || code === 0x28 || code === 0x29) out += '\\';
    out += String.fromCharCode(code);
  }
  return `${out})`;
}

// Texte libre (titre du document) : UTF-16, tous les caractères permis
function unicodeString(text) {
  let hex = 'FEFF';
  for (let i = 0; i < text.length; i += 1) hex += text.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return `<${hex}>`;
}

// Adresse d'un lien : seulement http et https, en caractères simples
export function pdfLinkAddress(value) {
  let url;
  try {
    url = new URL(String(value ?? ''));
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  // Le reste des caractères non simples : encodé (« é » → « %C3%A9 »)
  return url.href.replace(/[^\x21-\x7e]/g, (char) => encodeURIComponent(char));
}
const uriString = (address) => `(${address.replace(/[\\()]/g, (char) => `\\${char}`)})`;

// Rectangle arrondi : chemin du PDF (x, y : coin en bas à gauche)
function roundedPath(x, y, w, h, r) {
  const k = 0.5523 * r; // courbe de Bézier qui imite un quart de cercle
  return [
    `${num(x + r)} ${num(y)} m`,
    `${num(x + w - r)} ${num(y)} l`,
    `${num(x + w - r + k)} ${num(y)} ${num(x + w)} ${num(y + r - k)} ${num(x + w)} ${num(y + r)} c`,
    `${num(x + w)} ${num(y + h - r)} l`,
    `${num(x + w)} ${num(y + h - r + k)} ${num(x + w - r + k)} ${num(y + h)} ${num(x + w - r)} ${num(y + h)} c`,
    `${num(x + r)} ${num(y + h)} l`,
    `${num(x + r - k)} ${num(y + h)} ${num(x)} ${num(y + h - r + k)} ${num(x)} ${num(y + h - r)} c`,
    `${num(x)} ${num(y + r)} l`,
    `${num(x)} ${num(y + r - k)} ${num(x + r - k)} ${num(y)} ${num(x + r)} ${num(y)} c`,
    'h',
  ].join('\n');
}

// Une page : on y dessine, puis le document l'écrit
function makePage(width, height) {
  const ops = [];
  const links = [];
  const Y = (top) => height - top; // position depuis le haut → depuis le bas
  return {
    width,
    height,
    ops,
    links,
    // Texte (déjà passé par pdfText) ; y : sa ligne de base, depuis le haut
    text(x, y, text, { font = 'regular', size = 12, color = '#000000' } = {}) {
      if (!text) return;
      const key = FONT_KEYS.includes(font) ? font : 'regular';
      ops.push(`BT /F${FONT_KEYS.indexOf(key) + 1} ${num(size)} Tf ${rgb(color)} rg ${num(x)} ${num(Y(y))} Td ${pdfString(text)} Tj ET`);
    },
    // Rectangle : fill et (ou) stroke ; radius pour des coins arrondis
    rect(x, y, w, h, { fill = null, stroke = null, lineWidth = 1, radius = 0 } = {}) {
      const r = Math.min(radius, w / 2, h / 2);
      const path = r > 0 ? roundedPath(x, Y(y + h), w, h, r) : `${num(x)} ${num(Y(y + h))} ${num(w)} ${num(h)} re`;
      const paint = fill && stroke ? 'B' : fill ? 'f' : 'S';
      ops.push(`q ${fill ? `${rgb(fill)} rg ` : ''}${stroke ? `${rgb(stroke)} RG ${num(lineWidth)} w ` : ''}\n${path}\n${paint} Q`);
    },
    // Trait droit
    line(x1, y1, x2, y2, { color = '#000000', lineWidth = 1 } = {}) {
      ops.push(`q ${rgb(color)} RG ${num(lineWidth)} w ${num(x1)} ${num(Y(y1))} m ${num(x2)} ${num(Y(y2))} l S Q`);
    },
    // Suite de traits : points [[x, y], …] par morceau, bouts arrondis
    strokes(pieces, { color = '#000000', lineWidth = 1 } = {}) {
      const path = pieces.map((points) => points.map(([x, y], i) => `${num(x)} ${num(Y(y))} ${i ? 'l' : 'm'}`).join(' ')).join(' ');
      ops.push(`q ${rgb(color)} RG ${num(lineWidth)} w 1 J 1 j ${path} S Q`);
    },
    // Zone cliquable vers une adresse http ou https (sinon rien)
    link(x, y, w, h, href) {
      const address = pdfLinkAddress(href);
      if (address) links.push({ rect: [x, Y(y + h), x + w, Y(y)], address });
    },
  };
}

// Un document : addPage() puis bytes({ title, date }) → Uint8Array
export function createPdf({ width = A4.width, height = A4.height } = {}) {
  const pages = [];
  return {
    pages,
    addPage() {
      const page = makePage(width, height);
      pages.push(page);
      return page;
    },
    bytes({ title = '', date = new Date() } = {}) {
      if (!pages.length) this.addPage();
      // Numéros des objets : 1 catalogue, 2 pages, 3 renseignements,
      // 4 à 7 polices, puis chaque page, son contenu et ses liens
      const objects = [];
      const fontsStart = 4;
      let next = fontsStart + FONT_KEYS.length;
      const pageRefs = pages.map((page) => {
        const ref = { page: next, content: next + 1, links: page.links.map((_, i) => next + 2 + i) };
        next += 2 + page.links.length;
        return ref;
      });
      objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
      objects[2] = `<< /Type /Pages /Count ${pages.length} /Kids [${pageRefs.map((ref) => `${ref.page} 0 R`).join(' ')}] >>`;
      const d = new Date(date);
      const stamp = Number.isNaN(d.getTime()) ? '' : `D:${d.toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z`;
      objects[3] = `<< /Producer (Listo)${title ? ` /Title ${unicodeString(title)}` : ''}${stamp ? ` /CreationDate (${stamp})` : ''} >>`;
      FONT_KEYS.forEach((key, i) => {
        objects[fontsStart + i] = `<< /Type /Font /Subtype /Type1 /BaseFont /${FONTS[key].name} /Encoding /WinAnsiEncoding >>`;
      });
      const fontRes = FONT_KEYS.map((_, i) => `/F${i + 1} ${fontsStart + i} 0 R`).join(' ');
      pages.forEach((page, i) => {
        const ref = pageRefs[i];
        const annots = ref.links.length ? ` /Annots [${ref.links.map((n) => `${n} 0 R`).join(' ')}]` : '';
        objects[ref.page] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(width)} ${num(height)}] /Resources << /Font << ${fontRes} >> >> /Contents ${ref.content} 0 R${annots} >>`;
        const stream = page.ops.join('\n');
        objects[ref.content] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
        page.links.forEach((link, j) => {
          objects[ref.links[j]] = `<< /Type /Annot /Subtype /Link /Rect [${link.rect.map(num).join(' ')}] /Border [0 0 0] /A << /S /URI /URI ${uriString(link.address)} >> >>`;
        });
      });
      // Le fichier : un caractère = un octet (codes 0 à 255)
      let out = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
      const offsets = [];
      for (let n = 1; n < objects.length; n += 1) {
        offsets[n] = out.length;
        out += `${n} 0 obj\n${objects[n]}\nendobj\n`;
      }
      const xref = out.length;
      out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
      for (let n = 1; n < objects.length; n += 1) out += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
      out += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      const bytes = new Uint8Array(out.length);
      for (let i = 0; i < out.length; i += 1) bytes[i] = out.charCodeAt(i);
      return bytes;
    },
  };
}
