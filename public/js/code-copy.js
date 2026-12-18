// Bouton « Copier » d'un bloc de code (décision du propriétaire du 18
// décembre 2026 : sur le téléphone, choisir tout un bloc au doigt est
// fastidieux). Commun à la note, à la description d'une carte de projet et
// à la page publique d'une note ; le bouton lui-même est dessiné par
// renderNoteText (note-format.js, option copy).
//
// Le code est copié tel qu'il est écrit (sans les lignes « ``` »). Le
// bouton affiche « Copié » un instant, et la même chose est annoncée aux
// lecteurs d'écran ; si le navigateur refuse (adresse non HTTPS, droit
// refusé), un message dit de copier à la main.

import { t } from './i18n.js';
import { announce } from './announce.js';

const DONE_MS = 2000;

// Option copy de renderNoteText
export const codeCopy = () => ({ label: t('notes.code.copier'), speak: t('notes.code.copier.lu'), onCopy: copyCode });

async function copyCode(text, button) {
  const label = button.querySelector('.nf-codeblock__copy-text');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    announce(t('notes.code.copie.impossible'), { urgent: true });
    return;
  }
  announce(t('notes.code.copie'));
  if (!label) return;
  label.textContent = t('notes.code.copie');
  button.classList.add('is-done');
  clearTimeout(button.copyTimer);
  button.copyTimer = setTimeout(() => {
    label.textContent = t('notes.code.copier');
    button.classList.remove('is-done');
  }, DONE_MS);
}
