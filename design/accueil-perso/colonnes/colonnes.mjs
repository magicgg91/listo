// Planches « Contenu des tuiles larges sur 2 ou 3 colonnes » (Accueil de
// l'ordinateur, 11 décembre 2026) : chaque sorte de tuile, dans chacun de
// ses réglages, en 2 colonnes (à gauche) et en 3 colonnes (à droite), avec
// le balisage réel des tuiles (public/js/screens/home.js) et le kit tel
// quel (public/css/listo.css), plus colonnes.css. Une planche claire et une
// sombre par sorte de tuile. Les prénoms, listes et projets sont des
// exemples.
// node colonnes.mjs   (Playwright installé à part, pas une dépendance de Listo)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.join(HERE, '..', '..', '..');
const SPRITE = fs.readFileSync(path.join(REPO, 'public', 'index.html'), 'utf8').match(/<svg class="sprite"[\s\S]*?<\/svg>/)[0];

// Largeurs réelles sur un écran de 1 440 px : grille de 990 px, trois
// colonnes de 319 px et 16 px entre elles
const WIDTH = { 2: 655, 3: 990 };

// --- La règle proposée ---
// Remplir : le nombre choisi arrondi au multiple supérieur du nombre de
// colonnes (5 en 2 colonnes = 6, en 3 colonnes = 6 ; 8 en 3 colonnes = 9)
const filled = (count, cols) => Math.ceil(count / cols) * cols;
// Disposition de n lignes en C colonnes : lignes par colonne, colonnes
// remplies (jamais une colonne vide)
function layout(n, cols) {
  const rows = Math.max(1, Math.ceil(n / cols));
  return { rows, cols: Math.max(1, Math.ceil(n / rows)) };
}

// --- Balisage des tuiles (le même que home.js) ---
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ic = (name, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const chev = ic('chev-r', 'icon icon--sm');
function head(name, iconName, { count = null, aside = null, quick = false, dot = false } = {}) {
  const inner = `<button class="tile__head" type="button">${ic(iconName)}<span class="tile__name">${esc(name)}</span>${dot ? '<span class="tile__dot"></span>' : ''}${count !== null ? `<span class="count">${count}</span>` : ''}${aside ? `<span class="tile__aside">${esc(aside)}</span>` : ''}</button>`;
  return quick ? `<div class="tile__top">${inner}<button class="tile__quick" type="button"><span class="tile__disc">${ic('plus')}</span></button></div>` : inner;
}
const simple = (label, { count = null, lead = null, dot = false } = {}) => `<button class="tile__row" type="button">${lead ? ic(lead, 'icon icon--sm tile__lead') : ''}<span class="tile__label">${esc(label)}</span>${dot ? '<span class="tile__dot"></span>' : ''}${count === null ? chev : `<span class="count">${count}</span>`}</button>`;
const two = (strong, sub, { lead = null, late = false } = {}) => `<button class="tile__row tile__row--two" type="button">${lead ? ic(lead, 'icon icon--sm tile__lead') : ''}<span class="tile__label"><span class="tile__strong">${esc(strong)}</span><span class="tile__sub${late ? ' tile__sub--late' : ''}">${esc(sub)}</span></span>${chev}</button>`;
const check = (label) => `<button class="tile__row tile__row--check" type="button"><span class="check__box"></span><span class="tile__label">${esc(label)}</span></button>`;
const rdv = ([start, end, title, sub]) => `<button class="tile__row tile__row--two" type="button"><span class="rdv-tile__when"><b>${start}</b>${end ? `<span>${end}</span>` : ''}</span><span class="tile__label"><span class="tile__strong rdv-tile__strong">${esc(title)}</span><span class="tile__sub">${esc(sub)}</span></span>${chev}</button>`;
const task = ([title, sub]) => `<button class="tile__row tile__row--two" type="button"><span class="agenda-tile__task"><i></i></span><span class="tile__label"><span class="tile__strong">${esc(title)}</span><span class="tile__sub">${esc(sub)}</span></span>${chev}</button>`;
const entry = (e) => (e.length === 2 ? task(e) : rdv(e));
const caption = (text) => `<p class="rdv-tile__caption">${esc(text)}</p>`;

// Lignes : aujourd'hui (cols = 0, l'une sous l'autre) ou en colonnes
function rows(list, cols) {
  const items = list.map((r) => `<li>${r}</li>`).join('');
  if (!cols || cols < 2) return `<ul class="tile__rows">${items}</ul>`;
  const { rows: r, cols: c } = layout(list.length, cols);
  return `<ul class="tile__rows tile__rows--cols" style="--rows:${r};--cols:${c}">${items}</ul>`;
}
const foot = (row) => `<ul class="tile__rows tile__rows--foot"><li>${row}</li></ul>`;
const tile = (span, label, body) => `<section class="card tile tile--span${span}" aria-label="${esc(label)}">${body}</section>`;

// --- Exemples ---
const COURSES = ['Café', 'Lait', 'Pain', 'Pâtes', 'Tomates', 'Beurre', 'Yaourts', 'Pommes', 'Riz', 'Fromage râpé', 'Jambon', 'Lessive', 'Œufs', 'Farine'];
const RDV = [
  ['17:30', '18:00', 'Dentiste de Zoé', "Aujourd'hui · Cabinet Dr Martin"],
  ['18:30', '19:30', 'Réunion parents-profs', "Aujourd'hui · École Jules-Ferry"],
  ['20:30', '21:00', 'Appel avec Mamie', "Aujourd'hui"],
  ['18:30', '19:30', 'Judo de Hugo', 'Demain · Gymnase'],
  ['12:00', '15:00', 'Repas chez Mamie', 'dim. 13 déc.'],
  ['09:00', '10:00', 'Contrôle technique', 'mar. 15 déc. · Garage du centre'],
  ['20:00', '22:00', 'Concert de Noël', 'jeu. 17 déc. · Église Saint-Paul'],
];
const TODAY = RDV.slice(0, 3).map(([s, e, t, sub]) => [s, e, t, sub.replace(/^Aujourd'hui( · )?/, '')]);
const MIXED = [
  ['Payer la cantine', "Aujourd'hui · Tâches de la maison"],
  RDV[0], RDV[1],
  ['Choisir le carrelage', 'Demain · 10:00 · Travaux cuisine'],
  RDV[3],
  ['Sortir les poubelles', 'lun. 14 déc. · Tâches de la maison'],
  RDV[5],
];
const CARDS = [
  ['Choisir le carrelage', 'Travaux cuisine · À faire · Demain'],
  ['Devis électricien', 'Travaux cuisine · En cours'],
  ['Réserver le gîte', "Vacances d'été · À faire · En retard", true],
  ['Comparer les vols', "Vacances d'été · À faire"],
  ['Peindre les placards', 'Travaux cuisine · À faire'],
  ['Liste des invités', 'Anniversaire de Lucas · En cours'],
];
const PROJECTS = [
  ['Anniversaire de Lucas', '4 cartes · 1 pour vous'],
  ['Jardin', '7 cartes'],
  ['Travaux cuisine', '6 cartes · 2 pour vous'],
  ["Vacances d'été", '5 cartes · 2 pour vous'],
  ['Déménagement de Léa', '12 cartes · Lecture seule'],
];
const NOTES = ['Recette des crêpes', "Vacances d'été", 'Idées cadeaux de Noël', 'Codes du portail', 'Livres à lire', 'Mesures du salon', 'Films à voir', 'Plantes du balcon', 'Numéros utiles', 'Menus de la semaine', 'Taille des enfants'];
const GIFTS = [
  ['Ballon de foot', 'Pour Lucas · réservé'], ['Feutres', 'Pour Lucas · réservé'], ['Lampe de chevet', 'Pour Lucas · réservé'],
  ['Puzzle 1000 pièces', 'Pour Mamie · réservé'], ['Écharpe', 'Pour Papy · participation'], ['Livre de cuisine', 'Pour Léa · réservé'],
];
const NOTE_TEXT = `250 g de farine, 4 œufs, 50 cl de lait, une pincée de sel, 50 g de beurre fondu.
Mettre la farine dans un saladier, creuser un puits, y casser les œufs.
Mélanger en ajoutant le lait petit à petit pour éviter les grumeaux.
Ajouter le beurre fondu et le sel. Laisser reposer une heure au frais.
Chauffer la poêle, la graisser légèrement avec un papier essuie-tout.
Verser une petite louche de pâte, faire tourner la poêle pour l'étaler.
Retourner quand les bords se décollent, environ une minute de chaque côté.
Garder au chaud sous un torchon. Pour 15 crêpes environ.
Variante : remplacer 10 cl de lait par de la bière pour des crêpes plus légères.
Garnitures : sucre et citron, confiture de fraises, pâte à tartiner, banane.
Pour les galettes : farine de sarrasin, eau, sel, et un œuf pour lier.
Ne pas oublier d'acheter du cidre pour le soir de la Chandeleur.
Les enfants préfèrent les crêpes fines : mettre un peu plus de lait.
Recette de Mamie, notée le 2 février 2025.
Bon appétit !`;

// --- Les tuiles, réglage par réglage ---
// Chaque fonction reçoit cols (2 ou 3 : proposé ; today = true : comme
// aujourd'hui, l'une sous l'autre) et rend la tuile ; elle dit aussi ce
// qu'elle montre (légende).
function listTile(cols, { count, todo = COURSES.length, today = false }) {
  const shown = Math.min(todo, today ? count : filled(count, cols));
  const more = todo - shown;
  const body = head('Courses', 'cart', { count: todo, quick: true })
    + (todo === 0 ? '<p class="tile__empty">Rien à faire</p>'
      : rows(COURSES.slice(0, shown).map(check), today ? 0 : cols) + (more > 0 ? (today ? '' : foot(simple(`${more} autre${more > 1 ? 's' : ''}`))) : ''));
  // Aujourd'hui, « N autres » est la dernière ligne de la liste
  const html = today && more > 0
    ? body.replace(/<\/ul>$/, `<li>${simple(`${more} autre${more > 1 ? 's' : ''}`)}</li></ul>`)
    : body;
  return { html: tile(cols, 'Courses', html), note: shown === 0 ? 'rien à faire' : `${shown} élément${shown > 1 ? 's' : ''}${more > 0 ? ` + « ${more} autre${more > 1 ? 's' : ''} »` : ''}` };
}

function agendaTile(cols, { below, next = 3, counts = true, mixed = false, today = false }) {
  const stats = mixed
    ? [['En retard', 1, 'danger'], ["Aujourd'hui", 3, 'success'], ['Plus tard', 6, '']]
    : [["Aujourd'hui", 3, 'success'], ['Demain', 1, ''], ['Plus tard', 3, '']];
  const statsHtml = counts ? `<ul class="rdv-tile__stats">${stats.map(([l, n, tone]) => `<li><button class="tile__row rdv-tile__stat" type="button"><span class="count${tone ? ` count--${tone}` : ''}">${n}</span><span class="tile__label">${l}</span></button></li>`).join('')}</ul>` : '';
  let body = '';
  let n = 0;
  if (below === 'today') {
    n = today ? 2 : Math.min(TODAY.length, filled(2, cols));
    body = caption('Rendez-vous du jour') + rows(TODAY.slice(0, n).map(rdv), today ? 0 : cols);
  } else if (below === 'next') {
    const source = mixed ? MIXED : RDV;
    n = Math.min(source.length, today ? next : filled(next, cols));
    body = caption(n === 1 ? 'Le prochain' : `Les ${n} prochains`) + rows(source.slice(0, n).map(entry), today ? 0 : cols);
  }
  const aside = mixed ? (below === 'next' ? 'Rendez-vous et tâches' : null) : 'Rendez-vous';
  const html = head('Agenda', 'calendar', { aside, quick: true }) + statsHtml + body;
  return { html: tile(cols, 'Agenda', html), note: below === 'none' ? 'les nombres seulement' : `${n} ligne${n > 1 ? 's' : ''}` };
}

function cardsTile(cols, { today = false }) {
  const n = today ? 3 : filled(3, cols);
  return { html: tile(cols, 'Projets', head('Projets', 'kanban', { count: 6, dot: true }) + rows(CARDS.slice(0, n).map(([a, b, late]) => two(a, b, { late })), today ? 0 : cols)), note: `${n} cartes` };
}

function projectsTile(cols, { today = false, total = 5 }) {
  // Aujourd'hui : trois lignes (trois projets, ou deux et « Tous les
  // projets ») ; proposé : la tuile remplie (4 en 2 colonnes, 3 ou 6 en 3)
  const lines = today ? 3 : filled(3, cols);
  const more = total > lines;
  const shown = more ? lines - 1 : Math.min(lines, total);
  const list = PROJECTS.slice(0, shown).map(([a, b]) => two(a, b, { lead: 'kanban' }));
  const html = head('Projets', 'kanban')
    + (today ? rows([...list, ...(more ? [simple('Tous les projets')] : [])], 0)
      : rows(PROJECTS.slice(0, more ? lines : shown).map(([a, b]) => two(a, b, { lead: 'kanban' })), cols) + (total > lines ? foot(simple('Tous les projets')) : ''));
  const count = today ? shown : Math.min(lines, total);
  return { html: tile(cols, 'Projets', html), note: `${count} projet${count > 1 ? 's' : ''}${(today ? more : total > lines) ? ' + « Tous les projets »' : ''}` };
}

function oneProjectTile(cols, { today = false, columns = 3 }) {
  const COLS = [['c-gris', 'À faire', 3], ['c-bleu', 'En cours', 2], ['c-vert', 'Fait', 4], ['c-orange', 'À commander', 1], ['c-violet', 'Attente artisan', 2], ['c-rouge', 'Bloqué', 1]].slice(0, columns);
  const chips = `<div class="tile__cols">${COLS.map(([c, name, n]) => `<button class="colchip ${c}" type="button"><span class="coldot"></span>${name} <b>${n}</b></button>`).join('')}</div>`;
  const n = today ? 2 : filled(2, cols);
  const cards = [['Choisir le carrelage', 'À faire · Demain'], ['Devis électricien', 'En cours'], ['Peindre les placards', 'À faire'], ['Commander le plan de travail', 'À commander']];
  return { html: tile(cols, 'Travaux cuisine', head('Travaux cuisine', 'kanban', { count: 2, quick: true }) + chips + rows(cards.slice(0, n).map(([a, b]) => two(a, b)), today ? 0 : cols)), note: `${columns} colonnes du projet, ${n} cartes` };
}

function notesTile(cols, { count, today = false }) {
  const pc = count + 2; // deux de plus sur l'ordinateur (NOTES_PC_EXTRA)
  const n = today ? pc : filled(pc, cols);
  return { html: tile(cols, 'Notes', head('Notes', 'note', { count: 11, quick: true }) + rows(NOTES.slice(0, n).map((x) => simple(x)).map((r) => r.replace(chev, '')), today ? 0 : cols)), note: `${n} notes (réglage « ${count} », ${pc} sur l'ordinateur)` };
}

function giftsTile(cols, { count, today = false }) {
  const n = today ? count : filled(count, cols);
  return { html: tile(cols, 'À offrir', head('À offrir', 'gift', { count: 6 }) + rows(GIFTS.slice(0, n).map(([a, b]) => two(a, b)), today ? 0 : cols)), note: `${n} cadeau${n > 1 ? 'x' : ''}` };
}

function listsTile(cols, { chosen = 0, today = false }) {
  const LISTS = [['Courses', 'cart', 7, true], ['Tâches de la maison', 'tasks', 4, false], ['Envies de Zoé', 'gift', 9, false], ['Pharmacie', 'cart', 2, true]];
  const list = chosen
    ? LISTS.slice(0, chosen).map(([l, lead, n, dot]) => simple(l, { lead, count: n, dot }))
    : [['Courses', 1, true], ['Tâches', 2, false], ['Envies', 1, false]].map(([l, n, dot]) => simple(l, { count: n, dot }));
  return { html: tile(cols, 'Listes', head('Listes', 'tasks', { quick: true }) + rows(list, today ? 0 : cols)), note: chosen ? `${chosen} listes choisies` : 'par type : 3 lignes' };
}

function accountTile(cols, { admin = false, today = false }) {
  const list = [simple('Mon compte'), simple('Notifications'), simple('Réglages'), ...(admin ? [simple('Demandes de compte', { count: 2 })] : [])];
  return { html: tile(cols, 'Compte', head('Compte', 'user') + rows(list, today ? 0 : cols)), note: admin ? '4 lignes (Admin, demandes de compte)' : '3 lignes' };
}

function noteTile(cols, { today = false }) {
  const text = esc(NOTE_TEXT);
  return { html: tile(cols, 'Recette des crêpes', head('Recette des crêpes', 'note') + (today ? `<button class="tile__note" type="button">${text}</button>` : `<button class="tile__note tile__note--cols" type="button" style="--cols:${cols}">${text}</button>`)), note: today ? '5 lignes' : `${cols} × 5 lignes` };
}

// --- Les planches ---
// [titre de la ligne, fonction, réglage] ; today: true = la ligne
// « Aujourd'hui » (en haut de chaque planche, pour comparer)
const PLANCHES = [
  ['1-une-liste', 'Tuile « Une liste »', "Les éléments à faire, cochés depuis l'Accueil. Le réglage (3, 5 ou 8 éléments) est rempli jusqu'au bout de la dernière ligne ; « N autres » reste sous les colonnes.", [
    ["5 éléments", listTile, { count: 5, today: true }],
    ['3 éléments', listTile, { count: 3 }],
    ['5 éléments (au départ)', listTile, { count: 5 }],
    ['8 éléments', listTile, { count: 8 }],
    ['Peu à faire : 2 éléments, rien de plus', listTile, { count: 5, todo: 2 }],
    ['Rien à faire', listTile, { count: 5, todo: 0 }],
  ]],
  ['2-agenda', 'Tuile « Agenda »', 'Les trois nombres sont déjà côte à côte : rien ne change. Ce qui est dessous (rendez-vous du jour, les prochains) passe en colonnes et se remplit.', [
    ["« Les 5 prochains »", agendaTile, { below: 'next', next: 5, today: true }],
    ['Rendez-vous du jour (2 au départ)', agendaTile, { below: 'today' }],
    ['Les 2 prochains', agendaTile, { below: 'next', next: 2 }],
    ['Les 3 prochains', agendaTile, { below: 'next', next: 3 }],
    ['Les 5 prochains', agendaTile, { below: 'next', next: 5 }],
    ['Rendez-vous et tâches, les 5 prochains', agendaTile, { below: 'next', next: 5, mixed: true }],
    ['Sans les nombres, les 3 prochains', agendaTile, { below: 'next', next: 3, counts: false }],
    ['Les nombres seulement (rien dessous)', agendaTile, { below: 'none' }],
  ]],
  ['3-projets', 'Tuiles « Projets »', '« Mes cartes », « Mes projets » et « Un projet » : les lignes passent en colonnes et se remplissent ; « Tous les projets » reste sous les colonnes. Les colonnes d\'un projet (pastilles) tiennent déjà sur la largeur.', [
    ["Mes cartes", cardsTile, { today: true }],
    ['Mes cartes', cardsTile, {}],
    ["Mes projets", projectsTile, { today: true }],
    ['Mes projets (5 projets)', projectsTile, {}],
    ['Mes projets (3 projets seulement)', projectsTile, { total: 3 }],
    ["Un projet", oneProjectTile, { today: true }],
    ['Un projet (3 colonnes du projet)', oneProjectTile, {}],
    ['Un projet (6 colonnes du projet)', oneProjectTile, { columns: 6 }],
  ]],
  ['4-notes-a-offrir', 'Tuiles « Notes » et « À offrir »', 'Les dernières notes et les derniers cadeaux réservés : en colonnes, remplies.', [
    ["Notes, 3 (5 sur l'ordinateur)", notesTile, { count: 3, today: true }],
    ['Notes, réglage 2', notesTile, { count: 2 }],
    ['Notes, réglage 3 (au départ)', notesTile, { count: 3 }],
    ['Notes, réglage 5', notesTile, { count: 5 }],
    ["À offrir, 3", giftsTile, { count: 3, today: true }],
    ['À offrir, 2', giftsTile, { count: 2 }],
    ['À offrir, 3 (au départ)', giftsTile, { count: 3 }],
    ['À offrir, 5', giftsTile, { count: 5 }],
  ]],
  ['5-listes-compte-note', 'Tuiles « Listes », « Compte » et « Une note »', 'Contenu fixe (Listes, Compte) : rien à remplir, les lignes se partagent les colonnes, jamais de colonne vide. « Une note » : le texte continue de colonne en colonne, cinq lignes chacune.', [
    ["Listes par type", listsTile, { today: true }],
    ['Listes par type (3 lignes)', listsTile, {}],
    ['Listes choisies : 3', listsTile, { chosen: 3 }],
    ['Listes choisies : 4', listsTile, { chosen: 4 }],
    ["Compte", accountTile, { today: true }],
    ['Compte', accountTile, {}],
    ['Compte, Admin avec des demandes de compte', accountTile, { admin: true }],
    ["Une note", noteTile, { today: true }],
    ['Une note', noteTile, {}],
  ]],
];

const browser = await chromium.launch();
for (const [id, title, intro, lines] of PLANCHES) {
  for (const [theme, t] of [['light', 'clair'], ['dark', 'sombre']]) {
    const body = lines.map(([label, fn, opts]) => {
      const fig = (cols) => {
        const { html, note } = fn(cols, opts);
        return `<figure><figcaption><b>${cols} colonnes</b> · ${esc(note)}</figcaption><div class="app app--pc"><div class="tiles" style="width:${WIDTH[cols]}px;grid-template-columns:repeat(${cols},minmax(0,1fr))">${html}</div></div></figure>`;
      };
      return `<section class="cfg${opts.today ? ' cfg--today' : ''}"><h2>${esc(label)}</h2><div class="pair">${fig(2)}${fig(3)}</div></section>`;
    }).join('');
    const html = `<!doctype html><html lang="fr" data-theme="${theme}"><head><meta charset="utf-8">
<link rel="stylesheet" href="file://${REPO}/public/css/listo.css"><link rel="stylesheet" href="file://${HERE}/colonnes.css"><style>
  html, body { height: auto; }
  body { margin: 0; padding: 28px 40px 40px; background: var(--color-neutral-soft); color: var(--color-text); font-family: var(--font); width: max-content; }
  h1 { margin: 0 0 6px; font-size: 26px; }
  .intro { margin: 0 0 20px; max-width: 1640px; color: var(--color-text-2); font-size: 16px; line-height: 1.45; }
  .cfg { margin: 0 0 22px; padding: 14px 0 0; border-top: 1px solid var(--color-border); }
  .cfg h2 { margin: 0 0 10px; font-size: 18px; }
  .cfg--today h2::before { content: "Aujourd'hui"; display: inline-block; margin-right: 10px; padding: 2px 8px; border-radius: 999px; background: var(--color-surface); border: 1px solid var(--color-border); color: var(--color-text-2); font-size: 13px; font-weight: 600; vertical-align: 2px; }
  .cfg--today h2 { font-weight: 600; color: var(--color-text-2); }
  .pair { display: flex; gap: 48px; align-items: flex-start; }
  figure { margin: 0; }
  figcaption { margin: 0 0 8px; font-size: 14px; color: var(--color-text-2); }
  figcaption b { color: var(--color-text); }
  .app { height: auto; background: var(--color-bg); border-radius: 16px; padding: 12px 0; }
  .app--pc .tiles { padding: 0 12px; box-sizing: content-box; }
</style></head><body>${SPRITE}<h1>${esc(title)} · contenu sur 2 et 3 colonnes (ordinateur)</h1>
<p class="intro">${esc(intro)} Ordre de lecture colonne par colonne. Écran de 1 440 px : tuile de 2 colonnes à 655 px, de 3 colonnes à 990 px. Thème ${t}. La ligne marquée « Aujourd'hui » montre l'écran actuel pour comparer. Le téléphone et les tuiles d'une colonne ne changent pas.</p>${body}</body></html>`;
    const file = path.join(os.tmpdir(), `listo-colonnes-${id}-${t}.html`);
    fs.writeFileSync(file, html);
    const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 2 });
    await page.goto(`file://${file}`);
    await page.waitForLoadState('load');
    const out = path.join(HERE, `planche-${id}-${t}.png`);
    await page.screenshot({ path: out, fullPage: true });
    await page.close();
    console.log(out);
  }
}
await browser.close();
