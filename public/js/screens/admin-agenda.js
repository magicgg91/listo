// Administration › Agenda (décision du propriétaire du 21 décembre 2026 :
// « pas de variable d'environnement, mets ça dans les réglages »).
//
// Un seul réglage : l'Agenda en abonnement (une adresse secrète par compte,
// relue par le calendrier du téléphone ou de l'ordinateur ;
// screens/agenda-feed.js). Désactivé au départ. L'interrupteur enregistre
// tout de suite (pas de bouton « Enregistrer ») ; désactivé, les adresses
// déjà créées cessent de répondre, et remarchent si on le réactive.
// L'interrupteur seul, sans texte d'explication (décision du propriétaire
// du même jour : « limiter »). Depuis le 22 décembre 2026, une ligne de
// l'accueil de l'Administration (admin-home.js, groupe « Serveur »), son
// interrupteur au bout. Jamais de curseur automatique.

import { h, icon } from '../dom.js';
import { get, put, errorMessage } from '../api.js';
import { toast } from '../ui.js';
import { t } from '../i18n.js';
import { app } from '../app.js';

const API = '/api/admin/agenda';

// La ligne, interrupteur au bout ; il se règle à l'arrivée de la réponse
// (grisé d'ici là, ou si elle échoue). alive : l'écran est encore affiché.
export function agendaRow(alive) {
  let enabled = false;
  let busy = true;
  const sub = h('span', { class: 'row__sub', id: 'agenda-abonnement-etat' });
  const switchBtn = h('button', {
    class: 'switch',
    type: 'button',
    role: 'switch',
    'aria-checked': 'false',
    'aria-labelledby': 'agenda-abonnement-titre',
    'aria-describedby': 'agenda-abonnement-etat',
    disabled: true,
    onClick: () => change(!enabled),
  });
  const paint = () => {
    switchBtn.setAttribute('aria-checked', String(enabled));
    sub.textContent = t(enabled ? 'administration.agenda.etat.active' : 'administration.agenda.etat.desactive');
  };

  get(API).then((data) => {
    if (!alive()) return;
    enabled = data.feedsEnabled === true;
    busy = false;
    switchBtn.disabled = false;
    paint();
  }, (err) => {
    if (alive()) sub.textContent = errorMessage(err);
  });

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

  return h('div', { class: 'row' },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('sync')),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title', id: 'agenda-abonnement-titre' }, t('administration.agenda.titre')), sub),
    switchBtn);
}
