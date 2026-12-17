// Point « mise à jour disponible » sur Réglages (décisions du propriétaire du
// 14 décembre 2026, maquettes design/maj-disponible) : un petit point bleu
// en haut à droite de l'icône « Réglages » (barre de menu du téléphone,
// bouton Réglages en bas du menu de gauche sur ordinateur) quand une
// nouvelle version de Listo existe.
//
// - L'Admin seulement : lui seul apprend qu'une version existe (GET
//   /api/admin/update-check, réservé à l'Admin, server/update-check.js) et
//   lui seul peut l'installer. Aucun autre compte ne demande rien.
// - Il reste tant que la nouvelle version n'est pas installée (pas
//   seulement vue) : après l'installation, la vérification répond « à
//   jour » et le point s'en va.
// - Rien pour « Quoi de neuf » (bandeau de l'Accueil et pastille d'« À
//   propos » suffisent).
// - Une demande au plus par heure depuis cet appareil (le serveur garde de
//   toute façon sa réponse une heure, et ne demande à GitHub qu'une fois par
//   heure) ; jamais hors ligne. Une vérification impossible ne change rien
//   à ce qui est montré.
// - Les écrans Réglages et « À propos » qui vérifient eux-mêmes (« Vérifier
//   maintenant ») donnent leur réponse ici : le point suit tout de suite.

import { get } from './api.js';
import { t } from './i18n.js';

const HOUR = 60 * 60 * 1000;
const isCommitSha = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);

// Règle pure : la réponse de /api/admin/update-check dit-elle qu'une version
// plus récente existe ? Vrai, faux, ou null quand elle ne dit rien
// (vérification impossible : on garde ce qui était montré).
export function updateAvailable(result) {
  if (!result || typeof result !== 'object') return null;
  if (result.state === 'ok') return result.upToDate === false && isCommitSha(result.latest);
  // Vérification désactivée sur le serveur, ou version de développement :
  // rien à installer
  if (result.state === 'desactive' || result.state === 'developpement') return false;
  return null;
}

const listeners = new Set();
let shown = false;
let askedAt = 0;

// Le point est-il montré ?
export const updateShown = () => shown;

// Prévenu à chaque changement (barre de menu, menu de gauche). Renvoie de
// quoi se désabonner.
export function onUpdateChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function set(next) {
  if (next === shown) return;
  shown = next;
  for (const listener of listeners) listener(shown);
}

// Réponse reçue d'une vérification (ici ou par un écran)
export function noteUpdateResult(result) {
  const next = updateAvailable(result);
  if (next !== null) set(next);
}

// Demande au serveur, au plus une fois par heure, pour l'Admin seulement.
// user : le compte connecté (app.user), ou null après la déconnexion.
export function checkUpdate(user, now = Date.now()) {
  if (user?.role !== 'admin') {
    askedAt = 0;
    set(false);
    return;
  }
  if (!navigator.onLine || now - askedAt < HOUR) return;
  askedAt = now;
  get('/api/admin/update-check').then(noteUpdateResult, () => {});
}

// Nom lu du bouton « Réglages » : il commence par le texte affiché
export const settingsName = () => (shown ? t('navigation.reglages.maj') : t('navigation.reglages'));
