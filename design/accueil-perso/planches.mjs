// Planches « Accueil à la carte » : les six écrans côte à côte, un titre
// au-dessus de chacun ; une planche claire, une sombre (kit lu tel quel).
// node planches.mjs   (après node perso.mjs ; Playwright installé à part)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright'; // Playwright, installé à part (pas une dépendance de Listo)

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SHOTS = path.join(HERE, 'captures');
const OUT = HERE;
const REPO = path.join(HERE, '..', '..');
const SCREENS = [
  ['1-reglages-accueil', '1 · Réglages › Accueil : aperçu et tuiles'],
  ['2-tuile-agenda', '2 · Feuille « Tuile Agenda »'],
  ['3-tuile-listes', '3 · Feuille « Tuile Listes »'],
  ['4-accueil-compact', '4 · Accueil, exemple « compact »'],
  ['5-accueil-agenda-complet', '5 · Accueil, « Agenda complet »'],
  ['6-accueil-rendez-vous', '6 · Variante : « Rendez-vous » seulement'],
];
const INTRO = (t) => `Téléphone 390 × 844, ${t}. Chaque tuile se règle dans Réglages › Accueil : sa largeur (« Moitié » ou « Pleine largeur ») et son contenu, dans une feuille « Tuile … » appliquée tout de suite, comme « Tuile Projets » aujourd'hui. L'« Aperçu » montre la disposition : deux moitiés qui se suivent partagent une ligne ; une moitié seule sur sa ligne prend toute la largeur (pointillé). Écrans 1, 5 et 6 en entier (ils défilent sur le téléphone).`;

const browser = await chromium.launch();
for (const [theme, t] of [['light', 'clair'], ['dark', 'sombre']]) {
  const figs = SCREENS.map(([id, cap]) => `<figure><figcaption>${cap}</figcaption><img src="file://${path.join(SHOTS, `${id}-${t}.png`)}" width="390"></figure>`).join('');
  const html = `<!doctype html><html lang="fr" data-theme="${theme}"><head><meta charset="utf-8"><link rel="stylesheet" href="file://${REPO}/public/css/listo.css"><style>
    body{margin:0;padding:28px 40px 40px;background:var(--color-neutral-soft);color:var(--color-text);font-family:var(--font);width:max-content}
    h1{margin:0 0 6px;font-size:24px} p{margin:0 0 22px;color:var(--color-text-2);max-width:${6 * 430 - 40}px;line-height:1.45}
    .shots{display:grid;grid-template-columns:repeat(6,390px);gap:36px 40px;align-items:start} figure{margin:0} figcaption{margin-bottom:8px;font-size:15px;font-weight:600;color:var(--color-text-2)}
    img{display:block;border:1px solid var(--color-border);border-radius:28px;box-shadow:var(--shadow-1)}
  </style></head><body><h1>Accueil à la carte · téléphone</h1><p>${INTRO(t)}</p><div class="shots">${figs}</div></body></html>`;
  const file = path.join(os.tmpdir(), `listo-planche-${t}.html`);
  fs.writeFileSync(file, html);
  const p = await browser.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 2 });
  await p.goto(`file://${file}`);
  await p.waitForLoadState('load');
  const out = path.join(OUT, `planche-${t}.png`);
  await p.screenshot({ path: out, fullPage: true });
  await p.close();
  console.log(out);
}
await browser.close();
