// Administration › Agenda (décision du propriétaire du 21 décembre 2026 :
// « pas de variable d'environnement, mets ça dans les réglages »).
//
// Un seul réglage : l'Agenda en abonnement (une adresse secrète par compte,
// relue par le calendrier du téléphone ou de l'ordinateur ;
// screens/agenda-feed.js). Désactivé au départ. L'interrupteur enregistre
// tout de suite (pas de bouton « Enregistrer ») ; désactivé, les adresses
// déjà créées cessent de répondre, et remarchent si on le réactive.
// L'interrupteur seul, sans texte d'explication (décision du propriétaire
// du même jour : « limiter »). Jamais de curseur automatique.

import { h, icon, replace } from '../dom.js';
import { get, put, errorMessage } from '../api.js';
import { toast } from '../ui.js';
import { t } from '../i18n.js';
import { app } from '../app.js';

const API = '/api/admin/agenda';

// panel : zone de l'onglet
export async function loadAgendaAdmin(panel, alive) {
  replace(panel, h('p', { class: 'empty muted', role: 'status' }, t('administration.chargement')));
  let data;
  try {
    data = await get(API);
  } catch (err) {
    if (!alive()) return;
    replace(panel, h('div', { class: 'empty' },
      h('p', { class: 'empty__text' }, errorMessage(err)),
      h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => loadAgendaAdmin(panel, alive) }, t('administration.reessayer'))));
    return;
  }
  if (!alive()) return;
  draw(panel, data.feedsEnabled === true);
}

function draw(panel, initial) {
  let enabled = initial;
  let busy = false;
  const sub = h('span', { class: 'row__sub', id: 'agenda-abonnement-etat' });
  const switchBtn = h('button', {
    class: 'switch',
    type: 'button',
    role: 'switch',
    'aria-labelledby': 'agenda-abonnement-titre',
    'aria-describedby': 'agenda-abonnement-etat',
    onClick: () => change(!enabled),
  });
  const paint = () => {
    switchBtn.setAttribute('aria-checked', String(enabled));
    sub.textContent = t(enabled ? 'administration.agenda.etat.active' : 'administration.agenda.etat.desactive');
  };
  paint();

  async function change(next) {
    if (busy) return;
    busy = true;
    switchBtn.disabled = true;
    try {
      const done = await put(API, { feedsEnabled: next });
      enabled = done.feedsEnabled === true;
      // L'Admin voit tout de suite le bouton dans son Agenda
      if (app.user) app.user.agendaFeed = enabled;
      paint();
      toast(t(enabled ? 'administration.agenda.active' : 'administration.agenda.desactive'));
    } catch (err) {
      toast(errorMessage(err));
    }
    busy = false;
    switchBtn.disabled = false;
  }

  replace(panel, h('div', { class: 'form-body agenda-admin' },
    h('div', { class: 'card' }, h('div', { class: 'toggle-row' },
      h('span', { class: 'row__icon' }, icon('sync')),
      h('div', { class: 'grow' }, h('span', { class: 'row__title', id: 'agenda-abonnement-titre' }, t('administration.agenda.titre')), sub),
      switchBtn))));
}
