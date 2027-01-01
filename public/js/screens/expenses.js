// Écran « Dépenses » (#/depenses) : les groupes de dépenses à partager
// (cadrage des dépenses à partager, maquette validée le 1er janvier 2027,
// écran B ; ordinateur, écran K).
//
// Partie 1 (fonction et interrupteur) : l'écran existe, seulement quand la
// fonction « Dépenses » est utilisée (Réglages › Fonctions, et pour un
// invité la case de l'Admin ; sinon app.js mène au premier écran). Les
// groupes arrivent avec la partie 2 : l'écran montre pour l'instant son
// état vide.
//
// Téléphone : pas de bouton dans le bandeau du bas (question 1 du
// cadrage) : on y vient par l'Accueil, et « ‹ » y ramène (parents.js).
// Ordinateur : l'entrée « Dépenses » du menu de gauche (pc-side.js).

import { h, icon, iconButton, replace } from '../dom.js';
import { goParent, backLabelNow } from '../router.js';
import { app, onDataChange, refreshData, isDesktop } from '../app.js';
import { syncPill, drawWhenIdle, offlineBanner } from '../ui.js';
import { t } from '../i18n.js';

// État vide : aucun groupe
const empty = () => h('div', { class: 'empty' },
  h('div', { class: 'empty__icon' }, icon('euro', 'icon--lg')),
  h('h2', { class: 'empty__title' }, t('depenses.vide.titre')),
  h('p', { class: 'empty__text' }, t('depenses.vide.texte')));

export function renderExpenses(onLeave) {
  const pc = isDesktop();
  const content = h('div', { class: 'scroll' });

  const draw = () => {
    if (!app.data.loaded) {
      replace(content, h('p', { class: 'empty muted', role: 'status' }, t('depenses.chargement')));
      return;
    }
    replace(content, empty());
  };
  const idle = drawWhenIdle(content, draw);
  onLeave(onDataChange(idle.request));
  onLeave(idle.stop);
  draw();
  refreshData({ quiet: true });

  if (pc) {
    return h('div', { class: 'screen' },
      h('header', { class: 'pc-head' },
        h('div', { class: 'pc-head__main' }, h('h1', { class: 'pc-head__title' }, t('depenses.titre'))),
        h('div', { class: 'pc-head__tools' }, syncPill(() => refreshData({ full: true })))),
      offlineBanner(),
      content);
  }
  return h('div', { class: 'screen' },
    h('header', { class: 'topbar' },
      iconButton('chev-l', t(backLabelNow()), goParent),
      h('div', { class: 'topbar__main' }, h('h1', { class: 'topbar__title' }, t('depenses.titre')))),
    content);
}
