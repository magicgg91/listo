// Administration › Clés d'API (#/administration/cles-api ; maquette
// design/cles-api validée le 22 décembre 2026). Réservé à l'Admin.
// - l'interrupteur : clés d'API activées ou non (désactivé au départ ;
//   enregistré tout de suite ; désactivées, l'adresse /v1 répond 404 et
//   les clés déjà créées remarchent si on les réactive) ;
// - les clés de chaque compte : nom, accès, portée (un nombre : jamais le
//   nom d'une liste ou d'un projet d'un autre compte), dernière
//   utilisation, expiration, et « Révoquer » (avec confirmation). Jamais
//   la clé elle-même : le serveur ne la garde pas.
// La case « Clés d'API » de chaque compte est sur la page du compte
// (admin.js, « Fonctions autorisées »). Jamais de curseur automatique.

import { h, icon, replace } from '../dom.js';
import { get, put, del, errorMessage } from '../api.js';
import { confirmDialog, toast } from '../ui.js';
import { app } from '../app.js';
import { t } from '../i18n.js';
import { keyRow } from './api-keys.js';

const API = '/api/admin/cles-api';

// Résumé de la ligne de l'accueil de l'Administration
export const apiKeysSummary = (data) => (data.enabled
  ? t('cles.admin.ligne.activees', { keys: data.keys.length ? t('cles.nombre', { count: data.keys.length }) : t('cles.nombre.aucune') })
  : t('cles.admin.ligne.desactivees'));

export function loadApiKeys(panel, alive) {
  replace(panel, h('p', { class: 'empty muted', role: 'status' }, t('cles.chargement')));
  get(API).then((data) => {
    if (alive()) paint(panel, data, alive);
  }, (err) => {
    if (alive()) replace(panel, h('p', { class: 'empty muted' }, errorMessage(err)));
  });
}

function paint(panel, data, alive) {
  const sub = h('span', { class: 'row__sub', id: 'cles-api-etat' }, t(data.enabled ? 'cles.admin.etat.activees' : 'cles.admin.etat.desactivees'));
  const switchBtn = h('button', {
    class: 'switch', type: 'button', role: 'switch', 'aria-checked': String(data.enabled),
    'aria-labelledby': 'cles-api-titre', 'aria-describedby': 'cles-api-etat',
  });
  switchBtn.addEventListener('click', async () => {
    switchBtn.disabled = true;
    try {
      const next = await put(API, { enabled: !data.enabled });
      // L'Admin (qui a toutes les fonctions) voit tout de suite « Clés
      // d'API » dans son compte
      if (app.user) app.user.apiUrl = next.enabled ? `${location.origin}/v1` : null;
      toast(t(next.enabled ? 'cles.admin.activees' : 'cles.admin.desactivees'));
      if (alive()) paint(panel, next, alive);
    } catch (err) {
      toast(errorMessage(err));
      switchBtn.disabled = false;
    }
  });

  // Les clés, par compte
  const byOwner = new Map();
  for (const key of data.keys) {
    if (!byOwner.has(key.user.id)) byOwner.set(key.user.id, { name: key.user.displayName, keys: [] });
    byOwner.get(key.user.id).keys.push(key);
  }
  const revoke = async (key) => {
    const ok = await confirmDialog({
      title: t('cles.admin.revoquer.question', { name: key.name, owner: key.user.displayName }),
      text: t('cles.revoquer.texte'),
      confirmLabel: t('cles.revoquer.bouton'),
    });
    if (!ok) return;
    try {
      const next = await del(`${API}/${key.id}`);
      toast(t('cles.revoquee'));
      if (alive()) paint(panel, next, alive);
    } catch (err) {
      toast(errorMessage(err));
    }
  };
  const owners = [...byOwner.values()].flatMap((owner) => [
    h('h2', { class: 'section-title' }, owner.name),
    h('div', { class: 'group' }, owner.keys.map((key) => keyRow(key, () => revoke(key)))),
  ]);

  replace(panel, h('div', { class: 'admin-home' },
    h('div', { class: 'group' },
      h('div', { class: 'row' },
        h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('plug')),
        h('span', { class: 'row__body' }, h('span', { class: 'row__title', id: 'cles-api-titre' }, t('cles.titre')), sub),
        switchBtn)),
    owners.length ? owners : h('p', { class: 'muted keys-empty' }, t('cles.admin.aucune'))));
}
