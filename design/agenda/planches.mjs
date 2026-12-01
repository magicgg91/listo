// Planches : téléphone clair, téléphone sombre, ordinateur (kit lu tel quel)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const SHOTS = path.join(HERE, '..', 'shots');
const OUT = path.join(HERE, '..');
const REPO = '/home/user/listo';
const PHONE = [
  ['1-liste', '1 · Agenda, vue Liste : rendez-vous mêlés aux tâches'],
  ['1b-liste-semaine', '1b · Vue Liste, « Cette semaine »'],
  ['2-calendrier-aujourdhui', '2 · Vue Calendrier, aujourd\'hui choisi'],
  ['3-calendrier-jeudi', '3 · Vue Calendrier, jeudi 26 choisi'],
  ['3b-calendrier-jour-vide', '3b · Un jour sans rien : « Rien ce jour-là »'],
  ['4-nouveau', '4 · Nouveau rendez-vous (qui se répète)'],
  ['4b-nouveau-suite', '4b · Suite : fin de la répétition, Personnes'],
  ['5-toute-la-journee', '5 · « Toute la journée » : pas d\'heures'],
  ['6-fiche', '6 · Fiche d\'un rendez-vous (propriétaire)'],
  ['6b-fiche-lecture-seule', '6b · Fiche en « Lecture seule »'],
  ['6c-fiche-repetition', '6c · Fiche d\'un rendez-vous qui se répète'],
  ['6d-repetition-choix', '6d · « Modifier » : lequel ?'],
  ['7-accueil-a', '7 · Accueil, tuile Agenda (variante A)'],
  ['7b-accueil-b', '7b · Accueil, tuile Agenda (variante B)'],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const sheet = async (file, theme, title, intro, shots, w, h, scale, perRow) => {
  const p = await browser.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 2 });
  const figs = shots.map(([src, cap]) => `<figure><figcaption>${cap}</figcaption><img src="file://${src}" width="${w * scale}" height="${h * scale}"></figure>`).join('');
  const html = `<!doctype html><html lang="fr" data-theme="${theme}"><head><meta charset="utf-8"><link rel="stylesheet" href="file://${REPO}/public/css/listo.css"><style>
    body{margin:0;padding:28px 40px 40px;background:var(--color-neutral-soft);color:var(--color-text);font-family:var(--font);width:max-content}
    h1{margin:0 0 6px;font-size:24px} p{margin:0 0 22px;color:var(--color-text-2);max-width:${perRow * (w * scale + 40) - 40}px;line-height:1.45}
    .shots{display:grid;grid-template-columns:repeat(${perRow},${w * scale}px);gap:36px 40px} figure{margin:0} figcaption{margin-bottom:8px;font-size:15px;font-weight:600;color:var(--color-text-2)}
    img{display:block;border:1px solid var(--color-border);border-radius:${scale < 1 ? 10 : 28}px;box-shadow:var(--shadow-1)}
  </style></head><body><h1>${title}</h1><p>${intro}</p><div class="shots">${figs}</div></body></html>`;
  const f = path.join(HERE, `${path.basename(file, '.png')}.html`);
  fs.writeFileSync(f, html);
  await p.goto(`file://${f}`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: file, fullPage: true });
  await p.close();
  console.log(file);
};
const intro = (t) => `Téléphone 390 × 844, ${t}. L'écran « Échéances » devient « Agenda » : deux vues, « Liste » (l'écran d'aujourd'hui, avec les rendez-vous mêlés aux tâches et aux cartes, rangés par heure) et « Calendrier » (le mois, des points sous les jours, l'agenda du jour choisi dessous). Un rendez-vous n'est lié à aucune liste et ne se coche pas : barre d'accent à gauche et icône calendrier-horloge à la place de la case. Le « + » en haut ouvre « Nouveau rendez-vous » (dans le Calendrier, à la date du jour choisi). Partage comme les listes (« Modifier | Lire »), répétition dès la première version.`;
for (const [theme, t] of [['light', 'clair'], ['dark', 'sombre']]) {
  await sheet(path.join(OUT, `planche-${t}.png`), theme, 'Agenda · rendez-vous et calendrier · téléphone', intro(t),
    PHONE.map(([id, cap]) => [path.join(SHOTS, `${id}-${t}.png`), cap]), 390, 844, 1, 7);
}
await sheet(path.join(OUT, 'planche-pc.png'), 'light', 'Agenda · ordinateur',
  'Ordinateur 1440 × 900, clair. Vue Calendrier : le mois dans une carte à gauche (cases de 54 px), l\'agenda du jour choisi à droite, avec « Nouveau rendez-vous » en bas. « Liste | Calendrier » et « Toutes | Les miennes » côte à côte sous le titre ; « Nouveau rendez-vous » dans l\'en-tête. La fiche s\'ouvre en fenêtre au centre.',
  [[path.join(SHOTS, 'pc-calendrier-clair.png'), 'Vue Calendrier, aujourd\'hui choisi'], [path.join(SHOTS, 'pc-liste-clair.png'), 'Vue Liste'], [path.join(SHOTS, 'pc-nouveau-clair.png'), '« Nouveau rendez-vous » (fenêtre au centre)']], 1440, 900, 0.6, 2);
await browser.close();
