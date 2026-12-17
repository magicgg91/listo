// « Nouvelle liste » et « Modifier la liste » sur le téléphone (décision du
// propriétaire du 2 décembre 2026 ; kit 16.61) : le formulaire s'ouvre dans
// une feuille du bas, par-dessus l'écran en cours (Accueil, Listes, la
// liste à modifier), à la hauteur de son contenu, jamais en plein écran.
// Adresses gardées (#/listes/nouvelle, …/modifier) ; la croix et Retour la
// ferment et ramènent à l'écran du dessous ; « Enregistrer » collé en bas ;
// aucun curseur dans le nom. Ordinateur inchangé (fenêtre centrée). Le
// rendu réel (clair, sombre, clavier simulé, feuilles empilées) est vérifié
// à part, dans Chromium.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const code = (file) => read(file).split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
const panelOf = (form) => form.slice(form.indexOf('export function openListFormPanel'), form.indexOf('export function renderListForm'));

test('routes : le formulaire n\'est plus monté en plein écran ; il s\'ouvre par-dessus l\'écran posé (téléphone et ordinateur)', () => {
  const app = code('public/js/app.js');
  assert.doesNotMatch(app, /renderListForm/, 'plus d\'écran entier « Nouvelle liste »');
  assert.match(app, /case 'newList':\s*if \(!\(isDesktop\(\) \? mountedOnPc : mountedOnPhone\)\) mount\(\(onLeave\) => renderLists\(onLeave\), \{ tabsOf: 'lists' \}\);\s*openListFormPanel\(null\);\s*break;/);
  assert.match(app, /case 'editList':\s*if \(mountedListId !== params\.id\) mount\(\(onLeave\) => renderList\(params\.id, onLeave\), \{ listId: params\.id \}\);\s*openListFormPanel\(params\.id\);\s*break;/);
  // Écran posé sur le téléphone : un écran de l'application (pas la connexion)
  assert.match(app, /mountedOnPc = pc;\s*mountedOnPhone = !pc && Boolean\(app\.user\) && withSide;\s*mountedListId = listId;/);
  // Adresse ouverte directement : « Listes » dessous, avec son bandeau du bas
  assert.match(app, /const tabs = tabsOf \?\? app\.route\?\.name;\s*const bar = !pc && Boolean\(app\.user\) && withSide && hasTabs\(tabs\);/);
  assert.match(app, /tabBar\(\)\.select\(tabOf\(tabs\)\);/);
  // Toutes les entrées passent par ces adresses (Listes, tuile, menu de gauche, menu ⋮)
  assert.match(code('public/js/screens/lists.js'), /iconButton\('plus', t\('listes\.nouvelle'\), \(\) => navigate\('newList'\), 'icon-btn--accent'\)/);
  assert.match(code('public/js/screens/home.js'), /quickButton\('lists', t\('accueil\.plus\.listes'\), \(\) => navigate\('newList'\)\)/);
  assert.match(code('public/js/screens/pc-side.js'), /onClick: \(\) => navigate\('newList'\) \}/);
  assert.match(code('public/js/screens/list-actions.js'), /onSelect: \(\) => navigate\('editList', \{ id: list\.id \}\)/);
});

test('feuille du bas : titre et croix dans son en-tête, défile quand elle est trop haute, sans entrée d\'historique ; sous-titre sur ordinateur seulement', () => {
  const form = code('public/js/screens/list-form.js');
  const panel = panelOf(form);
  assert.match(panel, /title: listId \? t\('formulaire\.titre\.modifier'\) : t\('formulaire\.titre\.nouvelle'\),/);
  assert.match(panel, /sub: listId \|\| !onPc\(\) \? null : t\('formulaire\.titre\.nouvelle\.detail'\),/);
  assert.match(panel, /scroll: true, \/\/[^\n]*\n\s*pc: 'modal',\s*size: 'lg',\s*history: false,/);
  // Le téléphone respecte « history: false » (l'adresse est déjà dans l'historique)
  const ui = code('public/js/ui.js');
  assert.match(ui, /content,\s*\), \{ onClose, returnTo, beforeClose, history \}\);\s*\}/);
});

test('fermeture : la croix (ou un appui à côté) ramène à l\'écran du dessous ; Retour ferme la feuille et montre l\'écran précédent', () => {
  const panel = panelOf(code('public/js/screens/list-form.js'));
  assert.match(panel, /setTimeout\(\(\) => \{\s*if \(location\.hash === hash\) goBack\(listId \? 'list' : 'lists', listId \? \{ id: listId \} : \{\}\);\s*\}, 0\);/);
  // Retour : autre adresse que celle de la feuille, donc fenêtres fermées et
  // écran précédent (router.js)
  const router = code('public/js/router.js');
  assert.match(router, /const top = overlays\.at\(-1\);\s*if \(top && top\.hash === location\.hash\) \{/);
  assert.match(router, /closeAllOverlays\(\);\s*renderRoute\(matchRoute\(location\.hash\)\);\s*\}\);/);
  // « Enregistrer » : nouvelle liste ouverte, modification : retour à la liste (inchangé)
  const form = code('public/js/screens/list-form.js');
  assert.match(form, /if \(!list\) \{\s*navigate\('list', \{ id \}, \{ replace: true \}\);/);
  assert.match(form, /\} else \{\s*goBack\('list', \{ id \}\);\s*\}/);
});

test('aucun curseur dans le nom : la feuille prend le focus sur elle-même', () => {
  const form = code('public/js/screens/list-form.js');
  assert.doesNotMatch(panelOf(form), /data-initial-focus|\.focus\(/);
  assert.doesNotMatch(form, /name\.focus\(|autofocus/);
  // overlay (ui.js) : un champ de saisie ne reçoit jamais le focus d'office
  assert.match(code('public/js/ui.js'), /if \(start && !isTextField\(start\)\) start\.focus\(\{ preventScroll: true \}\);\s*else panel\.focus\(\{ preventScroll: true \}\);/);
});

test('feuilles empilées : choix de l\'icône et du magasin par-dessus le formulaire, au-dessus de son fond grisé', () => {
  const form = code('public/js/screens/list-form.js');
  assert.match(form, /const sheet = openSheet\(\{\s*title: t\('formulaire\.icone\.choisir'\),/);
  assert.match(form, /const sheet = openSheet\(\{ title: t\('formulaire\.magasin'\), content: \[content, confirm\] \}\);/);
  const ui = code('public/js/ui.js');
  assert.match(ui, /const below = target\.querySelectorAll\(':scope > \.scrim'\)\.length - 1;/);
});

test('kit 16.61 (identique dans les deux feuilles) et clavier ouvert (app.css) : hauteur du contenu, barre du haut remplacée, pied collé en bas', () => {
  const section = (css) => {
    const start = css.indexOf('/* 16.61');
    return css.slice(start, css.indexOf('\n\n', css.indexOf('.sheet > .screen > form > .footer', start)));
  };
  const app = read('public/css/listo.css');
  assert.ok(app.includes('/* 16.61'));
  assert.equal(section(app), section(read('design/listo.css')));
  const css = section(app);
  assert.match(css, /\.sheet:has\(> \.screen\) \{ padding-bottom: 0; scroll-padding-bottom: 104px; \}/);
  assert.match(css, /\.sheet > \.screen, \.sheet > \.screen > form, \.sheet > \.screen > form > \.body \{ flex: none; min-height: auto; \}/);
  assert.match(css, /\.sheet > \.screen > form > \.topbar \{ display: none; \}/);
  assert.match(css, /\.sheet > \.screen > form > \.body \{ overflow: visible; padding: 0 0 var\(--space-2\); \}/);
  assert.match(css, /\.sheet > \.screen > form > \.footer \{ position: sticky; bottom: 0; z-index: 2; margin: 0 calc\(-1 \* var\(--space-2\)\); padding: 12px var\(--space-2\) calc\(12px \+ var\(--space-2\) \+ env\(safe-area-inset-bottom, 0px\)\); \}/);
  // Hauteur au plus : celle de la feuille du kit (94 %), qui suit la zone
  // visible au-dessus du clavier (--app-h, app-height.js)
  assert.match(app, /\.sheet \{ position: absolute;[^}]*max-height: 94%;/);
  const appCss = read('public/css/app.css');
  assert.match(appCss, /html\[data-keyboard\] \.sheet:has\(> \.screen\) \{ padding-bottom: 0; \}/);
  assert.match(appCss, /html\[data-keyboard\] \.sheet > \.screen > form > \.footer \{ padding-bottom: calc\(12px \+ var\(--space-2\)\); \}/);
  // Ordinateur inchangé : la fenêtre centrée cache la barre du haut du formulaire
  assert.match(app, /\.pc-panel__body > \.screen > form > \.topbar \{ display: none; \}/);
});
