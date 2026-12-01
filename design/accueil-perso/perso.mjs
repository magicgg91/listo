// Maquettes « Accueil à la carte » : pages HTML statiques qui reprennent le
// balisage réel des écrans (screens/home.js, screens/home-settings.js), le
// kit (public/css/listo.css, app.css) et le sprite de public/index.html,
// plus perso.css (variables du kit seulement). Rien n'est changé dans le
// dépôt (captures dans captures/). Téléphone 390 × 844, échelle 2, clair et sombre.
// node perso.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright'; // Playwright, installé à part (pas une dépendance de Listo)

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SHOTS = path.join(HERE, 'captures');
const PAGES = path.join(os.tmpdir(), 'listo-accueil-perso'); // pages HTML de travail, hors du dépôt
const REPO = path.join(HERE, '..', '..');
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(PAGES, { recursive: true });

const index = fs.readFileSync(path.join(REPO, 'public/index.html'), 'utf8');
const SPRITE = index.slice(index.indexOf('<svg class="sprite"'), index.indexOf('</svg>', index.indexOf('<svg class="sprite"')) + 6);

// --- Petit h() en chaînes (textes échappés, éléments gardés tels quels) ---
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const raw = (html) => ({ html });
const h = (tag, attrs = {}, ...kids) => {
  const a = Object.entries(attrs).filter(([, v]) => v !== null && v !== undefined && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');
  const inner = kids.flat(9).filter((k) => k !== null && k !== undefined && k !== false)
    .map((k) => (typeof k === 'object' ? k.html : esc(k))).join('');
  return raw(`<${tag}${a}>${inner}</${tag}>`);
};
const icon = (name, cls = '') => raw(`<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`);

// =====================================================================
// Réglages › Accueil
// =====================================================================

const topbar = (title) => h('header', { class: 'topbar' },
  h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Retour' }, icon('chev-l')),
  h('div', { class: 'topbar__main' }, h('h1', { class: 'topbar__title' }, title)));

const sw = (on, { disabled = false, label } = {}) => h('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': label, disabled });

// Tuiles : icône, nom, résumé des choix
const TILES = {
  agenda: { icon: 'calendar', name: 'Agenda' },
  lists: { icon: 'tasks', name: 'Listes' },
  notes: { icon: 'note', name: 'Notes' },
  gifts: { icon: 'gift', name: 'À offrir' },
  account: { icon: 'user', name: 'Compte' },
  projects: { icon: 'kanban', name: 'Projets' },
};
const SETTINGS_ROWS = [
  ['agenda', 'Pleine largeur · Rendez-vous et tâches · 3 prochains'],
  ['lists', 'Moitié · Par type'],
  ['notes', 'Moitié · 2 notes'],
  ['gifts', 'Pleine largeur · 3 cadeaux'],
  ['account', 'Moitié'],
  ['projects', 'Pleine largeur · Mes cartes'],
];

// Texte en morceaux « a · b · c » : passage à la ligne entre les morceaux
const parts = (text) => text.split(' · ').map((part, i, all) => h('span', { class: 'nobr' }, i < all.length - 1 ? `${part} ·` : part)).flatMap((x, i, all) => (i < all.length - 1 ? [x, ' '] : [x]));

// Ligne à deux zones (comme la ligne « Projets » d'aujourd'hui) : la partie
// gauche ouvre la feuille « Tuile … », l'interrupteur reste à part
const tileRow = ([key, summary]) => {
  const tile = TILES[key];
  const always = key === 'account';
  return h('div', { class: 'row row--split' },
    h('button', { class: 'row__open', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Tuile ${tile.name} : ${summary}` },
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(tile.icon)),
      h('span', { class: 'row__body' },
        h('span', { class: 'row__title' }, tile.name),
        h('span', { class: 'row__sub' }, parts(summary))),
      icon('chev-r', 'icon--sm')),
    h('span', { class: 'row__sep', 'aria-hidden': 'true' }),
    sw(true, { disabled: always, label: always ? 'Tuile Compte, toujours affichée' : `Afficher la tuile ${tile.name}` }));
};

// « Aperçu » : schéma de l'Accueil (moitié : deux par ligne ; pleine :
// toute la ligne ; moitié seule sur sa ligne : toute la ligne, pointillé)
const PREVIEW = [['agenda', 'wide'], ['lists', 'half'], ['notes', 'half'], ['gifts', 'wide'], ['account', 'alone'], ['projects', 'wide']];
const preview = () => h('div', { class: 'group apercu', role: 'img', 'aria-label': 'Aperçu de l\'Accueil : Agenda sur toute la largeur ; Listes et Notes côte à côte ; À offrir sur toute la largeur ; Compte, seule sur sa ligne, prend toute la largeur ; Projets sur toute la largeur.' },
  h('div', { class: 'apercu__grid', 'aria-hidden': 'true' }, PREVIEW.map(([key, size]) => h('div', { class: `apercu__tile${size === 'half' ? '' : ` apercu__tile--${size}`}` }, icon(TILES[key].icon), h('span', {}, TILES[key].name)))),
  h('p', { class: 'apercu__hint', 'aria-hidden': 'true' }, h('span', { class: 'apercu__swatch' }), 'Seule sur sa ligne : prend toute la largeur'));

const settingsScreen = () => h('div', { class: 'screen' },
  topbar('Accueil'),
  h('div', { class: 'body' },
    h('h2', { class: 'section-title' }, 'Écran d\'accueil'),
    h('div', { class: 'group list-options' },
      h('div', { class: 'toggle-row' },
        h('div', { class: 'grow' },
          h('span', { class: 'row__title' }, 'Afficher l\'Accueil'),
          h('span', { class: 'row__sub' }, 'Le premier écran à l\'ouverture, avec ses tuiles.')),
        sw(true, { label: 'Afficher l\'Accueil' }))),
    h('h2', { class: 'section-title' }, 'Aperçu'),
    preview(),
    h('div', { class: 'section-head' },
      h('h2', { class: 'section-title' }, 'Tuiles affichées'),
      h('button', { class: 'btn btn--sm btn--secondary', type: 'button' }, icon('menu-lines', 'icon--sm'), 'Réordonner')),
    h('div', { class: 'group' }, SETTINGS_ROWS.map(tileRow)),
    h('div', { class: 'group-after' }, h('p', { class: 'muted' }, 'Vaut pour tous vos appareils.'))));

// --- Feuilles ---
const sheet = (title, content) => [
  h('div', { class: 'scrim' }),
  h('div', { class: 'sheet sheet--scroll', role: 'dialog', 'aria-label': title },
    h('div', { class: 'sheet__grab', 'aria-hidden': 'true' }),
    h('div', { class: 'sheet__head' },
      h('h2', { class: 'sheet__title' }, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fermer' }, icon('close'))),
    content),
];
const sec = (title, ...kids) => h('div', { class: 'perso-sec' }, h('h3', { class: 'sheet__section' }, title), kids);
const hint = (text) => h('p', { class: 'perso-hint' }, text);
const segOpt = (label, on) => h('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String(on) }, on ? icon('check', 'icon--sm icon--check') : null, label);
const width = (full) => sec('Largeur', h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Largeur' }, segOpt('Moitié', !full), segOpt('Pleine largeur', full)));
const tick = (label, on, iconName = null) => h('button', { class: 'tick-row', type: 'button', role: 'checkbox', 'aria-checked': String(on) },
  h('span', { class: `tick${on ? ' is-on' : ''}`, 'aria-hidden': 'true' }, on ? icon('check') : null),
  iconName ? icon(iconName, 'icon--sm') : null,
  h('span', { class: 'grow' }, label));
const radioRow = (title, on, sub = null) => h('button', { class: `radio-row${sub ? ' radio-row--two' : ''}${on ? ' is-on' : ''}`, type: 'button', role: 'radio', 'aria-checked': String(on) },
  h('span', { class: `radio${on ? ' is-on' : ''}`, 'aria-hidden': 'true' }),
  h('span', { class: 'radio-row__body' }, h('span', { class: 'radio-row__title' }, title), sub ? h('span', { class: 'radio-row__sub' }, sub) : null));

const agendaSheet = () => sheet('Tuile Agenda', [
  width(true),
  sec('Afficher',
    h('div', { class: 'group', role: 'group', 'aria-label': 'Afficher' }, tick('Rendez-vous', true, 'calendar-clock'), tick('Tâches et cartes', true, 'tasks')),
    hint('Au moins un des deux.')),
  sec('Les trois nombres',
    h('div', { class: 'group list-options' },
      h('div', { class: 'toggle-row' },
        h('div', { class: 'grow' }, h('span', { class: 'row__title' }, parts('En retard · Aujourd\'hui · Plus tard'))),
        sw(true, { label: 'Les trois nombres' })))),
  sec('En dessous',
    h('div', { class: 'group', role: 'radiogroup', 'aria-label': 'En dessous' },
      radioRow('Rien', false),
      radioRow('Les rendez-vous du jour', false),
      // Une ligne : le rond et le nom (un bouton), puis 2 | 3 | 5 (à part)
      h('div', { class: 'radio-row radio-row--with is-on' },
        h('button', { class: 'radio-row__pick', type: 'button', role: 'radio', 'aria-checked': 'true' },
          h('span', { class: 'radio is-on', 'aria-hidden': 'true' }),
          h('span', { class: 'radio-row__body' }, h('span', { class: 'radio-row__title' }, 'Les prochains'))),
        h('div', { class: 'segmented segmented--mini', role: 'radiogroup', 'aria-label': 'Combien de prochains' },
          ['2', '3', '5'].map((n) => h('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String(n === '3') }, n)))))),
]);

const listsSheet = () => sheet('Tuile Listes', [
  width(false),
  sec('Contenu',
    h('div', { class: 'group', role: 'radiogroup', 'aria-label': 'Contenu' },
      radioRow('Par type', false, 'Courses, Tâches, Envies'),
      radioRow('Des listes choisies', true, 'Une ligne par liste, avec son nombre'))),
  sec('Listes',
    h('div', { class: 'group', role: 'group', 'aria-label': 'Listes choisies' },
      tick('Courses', true, 'cart'), tick('Bricolage', true, 'hammer'), tick('Tâches', false, 'tasks'), tick('Envies', true, 'gift')),
    hint('4 au plus, dans l\'ordre de vos listes.')),
]);

// =====================================================================
// Accueil
// =====================================================================

const tile = (name, iconName, rows, { count = null, dot = false, aside = null, wide = false, spoken = null } = {}) => h('section', { class: `card tile${wide ? ' tile--wide' : ''}`, 'aria-label': name },
  h('button', { class: 'tile__head', type: 'button', 'aria-label': spoken }, icon(iconName), h('span', { class: 'tile__name' }, name),
    dot ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null,
    aside ? h('span', { class: 'tile__aside' }, aside) : null,
    count ? h('span', { class: 'count', 'aria-hidden': 'true' }, String(count)) : null),
  rows);
const rowsOf = (rows) => h('ul', { class: 'tile__rows' }, rows.map((r) => h('li', {}, r)));
const row = ({ label, count = null, tone = '', dot = false, lead = null, spoken = null }) => h('button', { class: 'tile__row', type: 'button', 'aria-label': spoken },
  lead ? icon(lead, 'icon--sm tile__lead') : null,
  h('span', { class: 'tile__label' }, label),
  dot ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null,
  count === null ? icon('chev-r', 'icon--sm') : h('span', { class: `count${tone ? ` count--${tone}` : ''}`, 'aria-hidden': 'true' }, String(count)));
const addRow = (label) => h('button', { class: 'tile__row tile__row--add', type: 'button' }, icon('plus', 'icon--sm'), h('span', { class: 'tile__label' }, label));
const twoRow = (strong, sub, { late = false, lead = null } = {}) => h('button', { class: 'tile__row tile__row--two', type: 'button' },
  lead,
  h('span', { class: 'tile__label' }, h('span', { class: 'tile__strong' }, strong), h('span', { class: `tile__sub${late ? ' tile__sub--late' : ''}` }, sub)),
  icon('chev-r', 'icon--sm'));

// Les trois nombres côte à côte (variante B d'aujourd'hui)
const stats = (lines) => h('ul', { class: 'rdv-tile__stats' }, lines.map(([label, count, tone, spoken]) => h('li', {},
  h('button', { class: 'tile__row rdv-tile__stat', type: 'button', 'aria-label': spoken },
    h('span', { class: `count${count && tone ? ` count--${tone}` : ''}`, 'aria-hidden': 'true' }, String(count)),
    h('span', { class: 'tile__label' }, label)))));
// Ligne d'un rendez-vous (heure de début, de fin ; titre ; sous-ligne)
const rdvRow = ({ start, end, title, sub, repeat = false, spoken }) => h('button', { class: 'tile__row tile__row--two', type: 'button', 'aria-label': spoken },
  h('span', { class: 'rdv-tile__when', 'aria-hidden': 'true' }, h('b', {}, start), end ? h('span', {}, end) : null),
  h('span', { class: 'tile__label' },
    h('span', { class: 'tile__strong rdv-tile__strong' }, title, repeat ? icon('repeat') : null),
    h('span', { class: 'tile__sub' }, sub)),
  icon('chev-r', 'icon--sm'));
// Ligne d'une tâche : carré gris à la place de l'heure
const taskRow = ({ title, sub, spoken }) => h('button', { class: 'tile__row tile__row--two', type: 'button', 'aria-label': spoken },
  h('span', { class: 'perso-task', 'aria-hidden': 'true' }, h('i', {})),
  h('span', { class: 'tile__label' }, h('span', { class: 'tile__strong' }, title), h('span', { class: 'tile__sub' }, sub)),
  icon('chev-r', 'icon--sm'));
const caption = (text) => h('p', { class: 'rdv-tile__caption', 'aria-hidden': 'true' }, text);

const DENTISTE = { start: '14:30', end: '15:00', title: 'Dentiste Zoé', sub: 'Aujourd\'hui · Cabinet Dr Martin', spoken: 'Rendez-vous aujourd\'hui de 14:30 à 15:00, Dentiste Zoé, Cabinet Dr Martin, avec Léa' };
const JUDO = { start: '18:30', end: '19:30', title: 'Judo de Hugo', sub: 'Aujourd\'hui · Gymnase Jean-Moulin', repeat: true, spoken: 'Rendez-vous aujourd\'hui de 18:30 à 19:30, Judo de Hugo, chaque semaine, Gymnase Jean-Moulin' };
const REUNION = { start: '18:00', title: 'Réunion parents-profs', sub: 'Jeu. 26 nov. · École Jules-Ferry', spoken: 'Rendez-vous jeudi 26 novembre à 18:00, Réunion parents-profs, École Jules-Ferry, avec Léa' };
const JOINT = { title: 'Changer le joint de la douche', sub: 'Aujourd\'hui · Tâches', spoken: 'Tâche pour aujourd\'hui, Changer le joint de la douche, liste Tâches' };

// Agenda complet (pleine largeur) : ce qui est compté, les trois nombres,
// puis « Les 3 prochains »
const agendaFull = (only) => {
  const lines = only === 'rdv'
    // Rendez-vous seulement : un rendez-vous n'est jamais « En retard »
    ? [['Aujourd\'hui', 2, 'success', 'Aujourd\'hui, 2 rendez-vous'], ['Demain', 0, '', 'Demain, aucun rendez-vous'], ['Plus tard', 3, '', 'Plus tard, 3 rendez-vous']]
    : [['En retard', 2, 'danger', 'En retard, 2 tâches ou cartes'], ['Aujourd\'hui', 4, 'success', 'Aujourd\'hui, 4'], ['Plus tard', 14, '', 'Plus tard, 14']];
  const next = only === 'rdv' ? [rdvRow(DENTISTE), rdvRow(JUDO), rdvRow(REUNION)] : [rdvRow(DENTISTE), taskRow(JOINT), rdvRow(JUDO)];
  return tile('Agenda', 'calendar', [stats(lines), caption('Les 3 prochains'), rowsOf(next)],
    { wide: true, aside: only === 'rdv' ? 'Rendez-vous' : 'Rendez-vous et tâches' });
};
// Agenda en moitié, compact : les trois nombres l'un sous l'autre
const agendaCompact = () => tile('Agenda', 'calendar', rowsOf([
  row({ label: 'En retard', count: 2, tone: 'danger', spoken: 'En retard, 2' }),
  row({ label: 'Aujourd\'hui', count: 4, tone: 'success', spoken: 'Aujourd\'hui, 4' }),
  row({ label: 'Plus tard', count: 14, spoken: 'Plus tard, 14' }),
]));
const notesTile = () => tile('Notes', 'note', rowsOf([
  h('button', { class: 'tile__row', type: 'button', 'aria-label': 'Vacances en Bretagne, modifiée par quelqu\'un d\'autre' }, h('span', { class: 'tile__label' }, 'Vacances en Bretagne'), h('span', { class: 'tile__dot', 'aria-hidden': 'true' })),
  h('button', { class: 'tile__row', type: 'button' }, h('span', { class: 'tile__label' }, 'Recette crêpes')),
  addRow('Nouvelle note'),
]), { count: 5, spoken: 'Notes, 5 notes' });
const listsByType = () => tile('Listes', 'tasks', rowsOf([
  row({ label: 'Courses', count: 1, dot: true, spoken: 'Courses, 1 liste, nouveautés' }),
  row({ label: 'Tâches', count: 3, spoken: 'Tâches, 3 listes' }),
  row({ label: 'Envies', count: 3, spoken: 'Envies, 3 listes' }),
]));
const listsChosen = () => tile('Listes', 'tasks', rowsOf([
  row({ label: 'Courses', count: 11, dot: true, lead: 'cart', spoken: 'Courses, 11 articles à prendre, nouveautés' }),
  row({ label: 'Bricolage', count: 4, lead: 'hammer', spoken: 'Bricolage, 4 tâches à faire' }),
  row({ label: 'Envies', count: 6, lead: 'gift', spoken: 'Envies, 6 envies' }),
]), { wide: true });
const giftsTile = () => tile('À offrir', 'gift', rowsOf([
  twoRow('Vélo 20 pouces', 'Pour Zoé · vous participez (3 personnes)'),
  twoRow('Plaid douillet', 'Pour Mamie · réservé'),
  twoRow('Puzzle 500 pièces', 'Pour Zoé · réservé'),
]), { count: 3, wide: true, spoken: 'À offrir, 3 cadeaux à acheter' });
const accountTile = (wide) => tile('Compte', 'user', rowsOf([row({ label: 'Mon compte' }), row({ label: 'Notifications' }), row({ label: 'Réglages' })]), { wide });
const projectsHalf = () => tile('Projets', 'kanban', rowsOf([
  twoRow('Devis toiture', 'En retard', { late: true }),
  twoRow('Gouttières', 'Ven. 27 nov.'),
]), { count: 4, spoken: 'Projets, 4 cartes pour vous' });

const homeScreen = (tiles) => h('div', { class: 'screen' },
  h('header', { class: 'home-head' },
    h('h1', { class: 'home-head__hello' }, 'Bonjour Guillaume'),
    h('div', { class: 'home-head__line' },
      h('p', { class: 'home-head__date' }, 'Lundi 23 novembre'),
      h('div', { class: 'home-head__tools' },
        h('button', { class: 'sync sync--ok', type: 'button', 'aria-label': 'Synchronisation : À jour' }, icon('cloud-ok', 'icon--sm'), h('span', { class: 'sync__text' }, 'À jour')),
        h('button', { class: 'icon-btn icon-btn--badge', type: 'button', 'aria-label': 'Notifications, 3 non lues' }, icon('bell'), h('span', { class: 'icon-btn__badge', 'aria-hidden': 'true' }, '3'))))),
  h('div', { class: 'scroll home-scroll' }, h('div', { class: 'tiles' }, tiles)));

// =====================================================================
// Écrans, pages, captures
// =====================================================================

const SCREENS = [
  ['1-reglages-accueil', () => [settingsScreen()], { full: true }],
  ['2-tuile-agenda', () => [settingsScreen(), agendaSheet()]],
  ['3-tuile-listes', () => [settingsScreen(), listsSheet()]],
  ['4-accueil-compact', () => [homeScreen([agendaCompact(), notesTile(), listsChosen(), accountTile(false), projectsHalf()])]],
  ['5-accueil-agenda-complet', () => [homeScreen([agendaFull('all'), listsByType(), notesTile(), giftsTile(), accountTile(true)])], { full: true }],
  ['6-accueil-rendez-vous', () => [homeScreen([agendaFull('rdv'), listsByType(), notesTile(), giftsTile(), accountTile(true)])], { full: true }],
];

const page = (theme, body) => `<!doctype html>
<html lang="fr" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="file://${REPO}/public/css/listo.css">
<link rel="stylesheet" href="file://${REPO}/public/css/app.css">
<link rel="stylesheet" href="file://${HERE}/perso.css">
<title>Maquette</title></head>
<body>
${SPRITE}
<div class="app" id="app">${body.flat(9).map((x) => x.html).join('')}</div>
</body></html>`;

const browser = await chromium.launch();
for (const [theme, t] of [['light', 'clair'], ['dark', 'sombre']]) {
  for (const [id, build, opts = {}] of SCREENS) {
    const file = path.join(PAGES, `${id}-${t}.html`);
    fs.writeFileSync(file, page(theme, build()));
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.goto(`file://${file}`);
    await p.waitForLoadState('load');
    // Contrôles : rien ne déborde en largeur ; texte coupé signalé
    const report = await p.evaluate(() => {
      const out = [];
      if (document.documentElement.scrollWidth > 390) out.push(`page trop large : ${document.documentElement.scrollWidth}`);
      for (const el of document.querySelectorAll('.tile__label, .tile__strong, .tile__sub, .tile__name, .row__title, .radio-row__title, .apercu__tile span')) {
        if (el.scrollWidth > el.clientWidth + 1) out.push(`coupé : ${el.textContent.trim()}`);
      }
      for (const el of document.querySelectorAll('button')) {
        const r = el.getBoundingClientRect();
        if (r.height && r.height < 44 && !el.closest('.apercu') && !el.classList.contains('tile__head')) out.push(`bouton < 44 px : ${el.className} ${el.textContent.trim().slice(0, 30)} (${Math.round(r.height)})`);
      }
      const head = document.querySelector('.tile__head');
      if (head) out.push(`titre de tuile : ${Math.round(head.getBoundingClientRect().height)} px`);
      return out;
    });
    if (opts.full) {
      // Écran entier, sans défilement (la page des Réglages est plus haute)
      const need = await p.evaluate(() => {
        // Tête de l'écran, puis toute la zone qui défile
        const screen = document.querySelector('.screen');
        return [...screen.children].reduce((sum, el) => sum + el.scrollHeight, 0);
      });
      await p.setViewportSize({ width: 390, height: Math.max(844, need) });
    }
    const out = path.join(SHOTS, `${id}-${t}.png`);
    await p.screenshot({ path: out });
    console.log(out, report.length ? `\n  ${report.join('\n  ')}` : '');
    await p.close();
  }
}
await browser.close();
