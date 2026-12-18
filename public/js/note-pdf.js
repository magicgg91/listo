// Une note en PDF (carte « Notes : export en PDF », maquettes
// design/notes-pdf/, version A « sobre » validée le 16 décembre 2026) :
// la mise en page, au-dessus du petit écrivain pdf-writer.js.
//
// Page A4, marges de 57 points (2 cm). En haut de la première page : le
// titre (20 points, gras), « Modifiée le … par … » en gris, les étiquettes
// en pastilles de leur couleur, un trait fin. Puis le texte avec sa mise en
// forme, lu par note-format.js (parseNoteText, la même lecture que
// l'écran) : titres, gras, italique, souligné, surligné, puces, numéros,
// cases (cochées : carré bleu, texte barré et gris), liens en bleu,
// soulignés et cliquables, code en Courier sur fond gris (dans la ligne, et
// blocs de code, coupés en plusieurs lignes s'il le faut). En bas de chaque page : un trait, le petit logo
// Listo et « Page 1 sur 2 ». Pas de photos (décision du propriétaire).
//
// Module pur (aucune dépendance au navigateur) : les textes traduits sont
// passés par l'écran (screens/note-pdf.js). Testé par test/note-pdf.test.js.

import { createPdf, pdfText, textWidth, A4 } from './pdf-writer.js';
import { parseNoteText } from './note-format.js';

// Couleurs du kit (mode clair : un PDF s'imprime sur du blanc)
const INK = '#0F1B2D';       // --color-text
const INK_2 = '#5B6B82';     // --color-text-2
const BORDER = '#DCE4EF';    // --color-border
const ACCENT = '#2F6FED';    // --color-accent
const LINK = '#1F55C7';      // --color-accent-ink
const HIGHLIGHT = '#FEF3C7'; // --label-jaune-bg (surligné, comme à l'écran)
const CODE_BG = '#E9EEF6';   // --color-neutral-soft (code, comme à l'écran)
const LABEL_COLORS = {
  gris: ['#E5E7EB', '#374151'],
  rouge: ['#FDE2E1', '#B42318'],
  orange: ['#FFEAD5', '#B54708'],
  jaune: ['#FEF3C7', '#854A0E'],
  vert: ['#DCFCE7', '#166534'],
  bleu: ['#DBEAFE', '#1D4ED8'],
  violet: ['#EDE9FE', '#6D28D9'],
  rose: ['#FCE7F3', '#BE185D'],
};

// Mise en page (points)
export const PAGE = {
  margin: 57,
  bodyBottom: 70,  // le texte s'arrête à 70 points du bas
  footBase: 33,    // ligne de base du pied de page, depuis le bas
  footRule: 48,    // trait du pied de page, depuis le bas
};
const TITLE = { size: 20, leading: 24, after: 6 };
const META = { size: 9.5, leading: 12, after: 8 };
const LABEL = { size: 8.5, height: 15, padX: 7, gap: 5, after: 14 };
const RULE_AFTER = 14;
const TEXT = { size: 11, leading: 15.95 };
const HEADINGS = {
  h1: { size: 15, leading: 19, before: 10, after: 4 },
  h2: { size: 12.5, leading: 16, before: 8, after: 3 },
};
const CODE = { size: 9.5, leading: 14, pad: 6, around: 4 }; // bloc de code
const INDENT = 17;        // retrait des puces, numéros et cases
const TASK_GAP = 2;       // espace au-dessus et au-dessous d'une case
const BOX = 10;           // côté d'une case
const FOOT_SIZE = 8.5;

// Police d'un morceau
const fontOf = (style) => (style.code ? 'mono' : style.bold ? (style.italic ? 'boldItalic' : 'bold') : (style.italic ? 'italic' : 'regular'));

// Typographie française : jamais de « ou de » seul en bout ou en début de
// ligne, ni de « : » « ; » « ! » « ? » rejetés à la ligne suivante (espace
// insécable, même largeur qu'une espace)
const keepTogether = (text) => text.replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1');

// Morceaux d'une ligne (arbre de note-format) → suite de bouts de texte
// avec leur style { text, bold, italic, underline, highlight, href }
function runsOf(parts, style = {}) {
  const out = [];
  for (const part of parts) {
    if (part.children) out.push(...runsOf(part.children, { ...style, [part.type]: true }));
    else if (part.type === 'link') out.push({ ...style, text: keepTogether(pdfText(part.text)), href: part.href });
    else if (part.type === 'code') out.push({ ...style, text: pdfText(part.text), code: true });
    else out.push({ ...style, text: keepTogether(pdfText(part.text)) });
  }
  return out.filter((run) => run.text);
}

// Bouts → mots et espaces (chacun garde son style)
function tokensOf(runs) {
  const tokens = [];
  for (const run of runs) {
    for (const piece of run.text.split(/( +)/)) {
      if (piece) tokens.push({ ...run, text: piece, space: piece.startsWith(' ') });
    }
  }
  return tokens;
}

// Coupe un mot trop long pour la ligne, lettre par lettre
function splitLong(token, width, size, base) {
  const pieces = [];
  let current = '';
  for (const char of token.text) {
    const font = fontOf({ ...base, ...token });
    if (current && textWidth(current + char, font, size) > width) {
      pieces.push({ ...token, text: current });
      current = '';
    }
    current += char;
  }
  if (current) pieces.push({ ...token, text: current });
  return pieces;
}

// Lignes d'un paragraphe dans une largeur donnée : [[bout, …], …] (chaque
// bout a sa largeur w). Une ligne vide : [[]].
export function wrapRuns(runs, width, size, base = {}) {
  const lines = [];
  let line = [];
  let used = 0;
  const measure = (token) => textWidth(token.text, fontOf({ ...base, ...token }), size);
  const push = () => {
    // Espaces de fin de ligne : sans place ni trait
    while (line.length && line[line.length - 1].space) line.pop();
    lines.push(line);
    line = [];
    used = 0;
  };
  for (const token of tokensOf(runs)) {
    const w = measure(token);
    if (token.space) {
      if (!line.length && lines.length) continue; // pas d'espace en début de ligne coupée
      line.push({ ...token, w });
      used += w;
      continue;
    }
    if (w > width) {
      // Mot plus long qu'une ligne entière (adresse…) : coupé, sur des
      // lignes à lui
      if (line.length) push();
      for (const piece of splitLong(token, width, size, base)) {
        if (line.length) push();
        const pw = measure(piece);
        line.push({ ...piece, w: pw });
        used = pw;
      }
      continue;
    }
    if (used + w > width) push();
    line.push({ ...token, w });
    used += w;
  }
  push();
  return lines;
}

// Bouts voisins du même style : un seul morceau (fichier plus petit)
const STYLE_KEYS = ['bold', 'italic', 'underline', 'highlight', 'href', 'strike', 'color', 'code'];
function mergeTokens(tokens) {
  const out = [];
  for (const token of tokens) {
    const last = out[out.length - 1];
    if (last && STYLE_KEYS.every((key) => last[key] === token[key])) {
      last.text += token.text;
      last.w += token.w;
      last.space = false;
    } else out.push({ ...token });
  }
  return out;
}

// Dessine une ligne de bouts à partir de x, ligne de base y
function drawLine(page, tokens, x, y, size, base) {
  let at = x;
  for (const token of mergeTokens(tokens)) {
    const style = { ...base, ...token };
    const color = style.href ? LINK : style.color ?? INK;
    if (style.highlight) page.rect(at - 0.5, y - size * 0.82, token.w + 1, size * 1.08, { fill: HIGHLIGHT });
    if (style.code && !base.block) page.rect(at - 1, y - size * 0.82, token.w + 2, size * 1.08, { fill: CODE_BG, radius: 1.5 });
    page.text(at, y, token.text, { font: fontOf(style), size, color });
    if (style.underline || style.href) page.line(at, y + size * 0.12, at + token.w, y + size * 0.12, { color, lineWidth: size * 0.06 });
    if (style.strike) page.line(at, y - size * 0.3, at + token.w, y - size * 0.3, { color, lineWidth: size * 0.06 });
    if (style.href && !token.space) page.link(at, y - size * 0.85, token.w, size * 1.15, style.href);
    at += token.w;
  }
}

// Petit logo Listo (carré bleu arrondi, deux coches et deux traits blancs),
// x, y : coin en haut à gauche ; s : côté
function drawLogo(page, x, y, s) {
  page.rect(x, y, s, s, { fill: ACCENT, radius: s / 4 });
  const k = (s * 0.75) / 24;          // le symbole du kit fait 24 unités
  const o = (s - s * 0.75) / 2;
  const p = (px, py) => [x + o + px * k, y + o + py * k];
  page.strokes([
    [p(4, 7), p(6, 9), p(9.5, 5)],
    [p(4, 16), p(6, 18), p(9.5, 14)],
    [p(13.5, 7.5), p(20, 7.5)],
    [p(13.5, 16.5), p(20, 16.5)],
  ], { color: '#FFFFFF', lineWidth: 2.6 * k });
}

// La note en PDF :
//   title : titre de la note ('' : pas de titre en haut, le texte commence)
//   body : texte de la note (marques de note-format)
//   meta : « Modifiée le … par … » ('' : rien)
//   labels : [{ name, color }] (couleurs de labels.js)
//   pageLabel(n, total) : « Page 1 sur 2 »
//   docTitle : titre du fichier (renseignements du PDF)
// Renvoie { bytes (Uint8Array), pages (nombre) }
export function notePdf({ title = '', body = '', meta = '', labels = [], pageLabel = (n, total) => `${n} / ${total}`, docTitle = '', date = new Date() } = {}) {
  const doc = createPdf();
  const { width, height } = A4;
  const left = PAGE.margin;
  const right = width - PAGE.margin;
  const full = right - left;
  const bottom = height - PAGE.bodyBottom;
  let page = doc.addPage();
  let y = PAGE.margin; // haut de la prochaine ligne
  let atTop = true;    // rien encore sur cette page (pas d'espace avant)

  const newPage = () => {
    page = doc.addPage();
    y = PAGE.margin;
    atTop = true;
  };
  const fits = (h) => y + h <= bottom;
  const space = (h) => {
    if (!atTop) y += h;
  };
  // Une ligne de texte de hauteur leading : ligne de base
  const baseline = (leading, size) => y + (leading - size) / 2 + size * 0.8;

  // --- En-tête (première page seulement) ---
  const cleanTitle = pdfText(title).trim();
  if (cleanTitle) {
    for (const line of wrapRuns([{ text: cleanTitle }], full, TITLE.size, { bold: true })) {
      drawLine(page, line, left, baseline(TITLE.leading, TITLE.size), TITLE.size, { bold: true });
      y += TITLE.leading;
    }
    y += TITLE.after;
    atTop = false;
  }
  const cleanMeta = pdfText(meta).trim();
  if (cleanMeta) {
    for (const line of wrapRuns([{ text: cleanMeta }], full, META.size)) {
      drawLine(page, line, left, baseline(META.leading, META.size), META.size, { color: INK_2 });
      y += META.leading;
    }
    y += META.after;
    atTop = false;
  }
  const pills = labels.map((label) => {
    const name = pdfText(label.name).trim();
    const maxText = full - 2 * LABEL.padX;
    let text = name;
    // Nom trop long pour une ligne entière : raccourci avec « … »
    while (text && textWidth(text, 'bold', LABEL.size) > maxText) text = `${text.slice(0, -2)}\u2026`;
    return { text, colors: LABEL_COLORS[label.color] ?? LABEL_COLORS.bleu };
  }).filter((pill) => pill.text);
  if (pills.length) {
    let x = left;
    for (const pill of pills) {
      const w = textWidth(pill.text, 'bold', LABEL.size) + 2 * LABEL.padX;
      if (x > left && x + w > right) {
        x = left;
        y += LABEL.height + LABEL.gap;
      }
      page.rect(x, y, w, LABEL.height, { fill: pill.colors[0], radius: LABEL.height / 2 });
      page.text(x + LABEL.padX, y + LABEL.height / 2 + LABEL.size * 0.35, pill.text, { font: 'bold', size: LABEL.size, color: pill.colors[1] });
      x += w + LABEL.gap;
    }
    y += LABEL.height + LABEL.after;
    atTop = false;
  }
  if (!atTop) {
    page.line(left, y, right, y, { color: BORDER, lineWidth: 0.8 });
    y += RULE_AFTER;
    atTop = true; // le texte commence sans espace en plus sous le trait
  }

  // --- Texte ---
  const lines = String(body ?? '').trim() ? parseNoteText(body) : [];
  // Lignes vides de la fin : rien à imprimer
  while (lines.length && lines[lines.length - 1].kind === 'text' && !lines[lines.length - 1].parts.length) lines.pop();
  lines.forEach((line, index) => {
    // Bloc de code : ses lignes « ``` » ne s'impriment pas (un peu d'espace
    // seulement) ; chaque ligne de code, en Courier, sur une bande grise
    if (line.kind === 'fence') {
      space(CODE.around);
      return;
    }
    if (line.kind === 'code') {
      const base = { code: true, block: true };
      const wrapped = wrapRuns(runsOf(line.parts, { code: true }), full - 2 * CODE.pad, CODE.size, base);
      for (const tokens of wrapped) {
        if (!fits(CODE.leading)) newPage();
        page.rect(left, y, full, CODE.leading, { fill: CODE_BG });
        drawLine(page, tokens, left + CODE.pad, baseline(CODE.leading, CODE.size), CODE.size, base);
        y += CODE.leading;
        atTop = false;
      }
      return;
    }
    const heading = HEADINGS[line.kind];
    const size = heading ? heading.size : TEXT.size;
    const leading = heading ? heading.leading : TEXT.leading;
    const listed = line.kind === 'bullet' || line.kind === 'number' || line.kind === 'task';
    const x = listed ? left + INDENT : left;
    const base = { bold: Boolean(heading), ...(line.kind === 'task' && line.checked ? { strike: true, color: INK_2 } : {}) };
    const wrapped = wrapRuns(runsOf(line.parts), right - x, size, base);
    const before = heading ? heading.before : line.kind === 'task' ? TASK_GAP : 0;
    const after = heading ? heading.after : line.kind === 'task' ? TASK_GAP : 0;
    // Un titre reste avec la ligne qui le suit
    const next = lines[index + 1];
    const keep = heading && next ? TEXT.leading : 0;
    if (!fits(before + leading + keep)) newPage();
    space(before);
    wrapped.forEach((tokens, i) => {
      if (!fits(leading)) newPage();
      const by = baseline(leading, size);
      if (i === 0 && line.kind === 'bullet') page.text(left + 4, by, '\u2022', { size, color: INK_2 });
      if (i === 0 && line.kind === 'number') {
        const label = pdfText(`${line.number}.`);
        page.text(left + INDENT - 4 - textWidth(label, 'regular', size), by, label, { size, color: INK_2 });
      }
      if (i === 0 && line.kind === 'task') {
        const top = by - size * 0.8;
        if (line.checked) {
          page.rect(left, top, BOX, BOX, { fill: ACCENT, radius: 2 });
          page.strokes([[[left + 2.6, top + 5.2], [left + 4.3, top + 6.9], [left + 7.6, top + 3.4]]], { color: '#FFFFFF', lineWidth: 1.3 });
        } else {
          page.rect(left + 0.45, top + 0.45, BOX - 0.9, BOX - 0.9, { stroke: INK_2, lineWidth: 0.9, radius: 2 });
        }
      }
      drawLine(page, tokens, x, by, size, base);
      y += leading;
      atTop = false;
    });
    y += after;
  });

  // --- Pied de chaque page ---
  const total = doc.pages.length;
  doc.pages.forEach((p, i) => {
    const ruleY = height - PAGE.footRule;
    const baseY = height - PAGE.footBase;
    p.line(left, ruleY, right, ruleY, { color: BORDER, lineWidth: 0.6 });
    drawLogo(p, left, baseY - 9.5, 12);
    p.text(left + 17, baseY, 'Listo', { font: 'bold', size: FOOT_SIZE, color: INK_2 });
    const label = pdfText(pageLabel(i + 1, total));
    p.text(right - textWidth(label, 'regular', FOOT_SIZE), baseY, label, { size: FOOT_SIZE, color: INK_2 });
  });

  return { bytes: doc.bytes({ title: docTitle || title, date }), pages: total };
}

// Nom du fichier : le titre de la note, sans les caractères refusés par
// les systèmes de fichiers, 80 caractères au plus ; « fallback » sinon
export function pdfFileName(title, fallback = 'Note') {
  const clean = String(title ?? '')
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, ' ') // eslint-disable-line no-control-regex
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.\s]+/, '')
    .slice(0, 80)
    .trim();
  return `${clean || fallback}.pdf`;
}
