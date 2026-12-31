// Fenêtre « Numéros d'allée » d'un magasin simple (tri par allée, maquette
// design/allees) : la même depuis une liste de courses (menu ⋮, « Modifier
// la liste ») et depuis Administration › Magasins.
//
// - Une ligne par rayon proposé dans ce magasin (rayons communs et rayons
//   propres au magasin, signalés « Propre à ce magasin ») ; un champ de 1 à
//   999, ou vide (pas de numéro). Les numérotés d'abord, dans l'ordre, puis
//   les autres par ordre alphabétique (l'ordre de la liste triée par allée).
// - Seuls les rayons changés sont envoyés ; le serveur vérifie le droit, le
//   magasin et chaque valeur (server/routes/lanes.js).
// - En ligne seulement : hors ligne, un message, rien n'est ouvert.
// - Aucun champ ne prend le curseur tout seul (règle du projet).

import { h, errorNote } from './dom.js';
import { put, errorMessage } from './api.js';
import { openSheet, toast, onPc } from './ui.js';
import { t } from './i18n.js';
import { compareNames } from './sorting.js';
import { laneOf, cleanLane, aisleStoreOf, offeredAisles } from './aisles.js';
import { app, refreshData } from './app.js';

// Rayons numérotés d'un magasin, sur les rayons proposés : { count, total }
export function laneCount(aisles, storeId) {
  const offered = offeredAisles(aisles, storeId);
  return { count: offered.filter((aisle) => laneOf(aisle, storeId) !== null).length, total: offered.length };
}

// Depuis une liste de courses à magasin simple (membre qui peut la
// modifier) ; done : appelé après l'enregistrement
export function openListLanes(list, done = null) {
  const store = list?.store;
  if (!store || store.isMulti) return;
  openLanesSheet({
    store,
    aisles: app.data.aisles,
    path: `/api/lists/${encodeURIComponent(list.id)}/lanes`,
    onSaved: async () => {
      await refreshData({ quiet: true });
      done?.();
    },
  });
}

// store : { id, name } ; aisles : tous les rayons connus ({ id, name,
// active, storeId, lanes }) ; path : adresse d'enregistrement ; onSaved :
// appelé après l'enregistrement (copie locale à rafraîchir).
export function openLanesSheet({ store, aisles, path, onSaved = null, returnTo = null }) {
  if (!navigator.onLine) {
    toast(t('allees.horsLigne'));
    return;
  }
  const rows = offeredAisles(aisles, store.id)
    .map((aisle) => ({ aisle, lane: laneOf(aisle, store.id) }))
    .sort((a, b) => ((a.lane ?? Infinity) - (b.lane ?? Infinity) || 0) || compareNames(a.aisle.name, b.aisle.name));
  const inputs = rows.map(({ aisle, lane }) => h('input', {
    class: 'input',
    type: 'text',
    inputmode: 'numeric',
    autocomplete: 'off',
    enterkeyhint: 'done',
    maxlength: '3',
    value: lane === null ? '' : String(lane),
    placeholder: '–',
    'aria-label': t('allees.champ', { name: aisle.name }),
  }));
  const error = errorNote();
  const content = h('div', { class: 'lanes-sheet' },
    rows.length
      ? h('div', { class: 'lanes' }, rows.map(({ aisle }, index) => h('label', { class: 'lane' },
        h('span', { class: 'lane__name' }, aisle.name, aisleStoreOf(aisle) !== null ? h('span', { class: 'lane__sub' }, t('allees.propre')) : null),
        h('span', { class: 'lane__label', 'aria-hidden': 'true' }, t('allees.allee')),
        inputs[index])))
      : h('p', { class: 'row__sub' }, t('allees.aucunRayon')),
    error.note);
  const save = h('button', { class: 'btn btn--primary btn--block', type: 'button', disabled: rows.length ? null : true }, t('allees.enregistrer'));
  // Ordinateur : « Enregistrer » en pied de fenêtre ; téléphone : sous les rayons
  const sheet = onPc()
    ? openSheet({ title: t('allees.titre'), sub: store.name, content, scroll: true, footer: save, returnTo })
    : openSheet({ title: t('allees.titre'), sub: store.name, content: [content, save], scroll: true, returnTo });
  save.addEventListener('click', async () => {
    error.show('');
    const lanes = {};
    for (const [index, { aisle, lane }] of rows.entries()) {
      const wanted = cleanLane(inputs[index].value);
      inputs[index].removeAttribute('aria-invalid');
      if (wanted === undefined) {
        inputs[index].setAttribute('aria-invalid', 'true');
        error.show(t('allees.invalide', { name: aisle.name }));
        return;
      }
      if (wanted !== lane) lanes[aisle.id] = wanted;
    }
    if (!Object.keys(lanes).length) {
      sheet.close();
      return;
    }
    if (!navigator.onLine) {
      error.show(t('allees.horsLigne'));
      return;
    }
    save.disabled = true;
    try {
      await put(path, { lanes });
      if (onSaved) await onSaved();
      sheet.close();
      toast(t('allees.enregistres'), { duration: 2000 });
    } catch (err) {
      save.disabled = false;
      error.show(errorMessage(err));
    }
  });
}
