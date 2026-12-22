// Écran « Clés d'API » (#/reglages/cles-api ; carte « API publique pour les
// scripts (clés révocables) », maquette design/cles-api validée le 22
// décembre 2026). Ouvert depuis Mon compte, seulement si l'Admin a activé
// les clés d'API et que ce compte a la case « Clés d'API »
// (app.user.apiUrl, server/auth.js).
// - « Adresse de l'API » : l'adresse /v1, avec un bouton « Copier » ;
// - « Mes clés » : nom, accès et portée, dernière utilisation et
//   expiration, « Révoquer » (avec confirmation) ; « Nouvelle clé » ;
// - « Aide » : « Référence de l'API » (aide, section api).
// « Nouvelle clé » (feuille ; fenêtre au centre sur ordinateur) : nom,
// Accès, Portée (tout le compte, ou des listes et des projets choisis),
// Expiration ; puis « Clé créée » montre la clé une seule fois.
// Composants du kit seulement (.row, .group, .segmented, .toggle-row,
// .note, .btn ; 17.03) ; texte posé avec textContent (h()) ; aucun curseur
// mis tout seul.

import { h, icon, iconButton, replace } from '../dom.js';
import { get, post, del, errorMessage } from '../api.js';
import { app } from '../app.js';
import { navigate, goParent } from '../router.js';
import { confirmDialog, openSheet, toast } from '../ui.js';
import { topbar } from './settings.js';
import { relativeTime } from '../format.js';
import { t, formatDate } from '../i18n.js';

const API = '/api/cles-api';
const NAME_MAX = 40;
const EXPIRIES = ['never', '30', '90', '365'];
const EXPIRY_LABELS = { never: 'cles.expiration.jamais', 30: 'cles.expiration.30', 90: 'cles.expiration.90', 365: 'cles.expiration.365' };

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t(done), { low: true });
  } catch {
    toast(t('cles.copieImpossible'));
  }
}

const day = (iso) => formatDate(new Date(iso), { day: 'numeric', month: 'long', year: 'numeric' });

// Les deux lignes d'une clé : « Lecture seule · Tout le compte » et
// « Utilisée il y a 3 min · Sans expiration » (aussi pour l'Administration,
// où la portée n'est qu'un nombre)
export function keyLines(key) {
  const access = t(key.access === 'write' ? 'cles.acces.ecriture' : 'cles.acces.lecture');
  const count = key.all ? 0 : (key.lists?.length ?? key.listCount ?? 0) + (key.projects?.length ?? key.projectCount ?? 0);
  const names = key.lists && key.projects ? [...key.lists, ...key.projects].map((item) => item.name) : null;
  const scope = key.all ? t('cles.portee.tout') : names && names.length <= 3 ? names.join(', ') : t('cles.portee.nombre', { count });
  const used = key.lastUsedAt ? t('cles.utilisee', { when: relativeTime(key.lastUsedAt) }) : t('cles.jamaisUtilisee');
  const expiry = !key.expiresAt ? t('cles.sansExpiration') : t(key.expired ? 'cles.expiree' : 'cles.expire', { date: day(key.expiresAt) });
  return [t('cles.ligne', { access, scope }), t('cles.dates', { used, expiry })];
}

// Ligne d'une clé, avec « Révoquer » au bout
export function keyRow(key, onRevoke) {
  const [first, second] = keyLines(key);
  return h('div', { class: 'row key-row' },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('plug')),
    h('span', { class: 'row__body' },
      h('span', { class: 'row__title' }, key.name),
      h('span', { class: 'row__sub' }, first),
      h('span', { class: `row__sub${key.expired ? ' key-row__expired' : ''}` }, second)),
    iconButton('trash', t('cles.revoquer', { name: key.name }), onRevoke));
}

export function renderApiKeys() {
  const url = app.user?.apiUrl ?? '';
  const keys = h('div', {}, h('p', { class: 'muted' }, t('cles.chargement')));
  let state = null; // { keys, choices }
  const reload = () => load(keys, (data) => { state = data; }, reload);
  const screen = h('div', { class: 'screen api-keys' },
    topbar(t('cles.titre'), goParent),
    h('div', { class: 'body' },
      h('h2', { class: 'section-title' }, t('cles.adresse')),
      h('div', { class: 'group' },
        h('div', { class: 'row' },
          h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('link')),
          h('span', { class: 'row__body' }, h('span', { class: 'row__title key-secret' }, url)),
          iconButton('copy', t('cles.adresse.copier'), () => copy(url, 'cles.adresse.copiee')))),
      h('h2', { class: 'section-title' }, t('cles.mesCles')),
      keys,
      h('button', {
        class: 'btn btn--primary btn--block keys-new', type: 'button',
        onClick: () => { if (state) openNewKey(state.choices, reload); },
      }, icon('plus', 'icon--sm'), t('cles.nouvelle')),
      h('h2', { class: 'section-title' }, t('cles.aide')),
      h('div', { class: 'group' },
        h('button', { class: 'row', type: 'button', onClick: () => navigate('helpSection', { section: 'api' }) },
          h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('book')),
          h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, t('cles.reference')), h('span', { class: 'row__sub' }, t('cles.reference.detail'))),
          icon('chev-r')))));
  reload();
  return screen;
}

// Mes clés (relues après chaque création et chaque révocation)
async function load(container, keep, reload) {
  if (!navigator.onLine) {
    replace(container, h('div', { class: 'empty' }, h('h2', { class: 'empty__title' }, t('cles.reseau')), h('p', { class: 'empty__text' }, t('cles.reseau.texte'))));
    return;
  }
  let data;
  try {
    data = await get(API);
  } catch (err) {
    replace(container, h('p', { class: 'empty muted' }, errorMessage(err)));
    return;
  }
  keep(data);
  if (!data.keys.length) {
    replace(container, h('p', { class: 'muted keys-empty' }, t('cles.aucune')));
    return;
  }
  replace(container, h('div', { class: 'group' }, data.keys.map((key) => keyRow(key, async () => {
    const ok = await confirmDialog({ title: t('cles.revoquer.question', { name: key.name }), text: t('cles.revoquer.texte'), confirmLabel: t('cles.revoquer.bouton') });
    if (!ok) return;
    try {
      await del(`${API}/${key.id}`);
      toast(t('cles.revoquee'));
    } catch (err) {
      toast(errorMessage(err));
    }
    reload();
  }))));
}

// Choix à boutons (.segmented) : renvoie { node, value() }
function segmented(id, label, options, initial, onChange = () => {}) {
  let value = initial;
  const buttons = options.map(([key, text]) => {
    const button = h('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String(key === value) }, text);
    button.addEventListener('click', () => {
      value = key;
      for (const [i, [other]] of options.entries()) buttons[i].setAttribute('aria-checked', String(other === value));
      onChange(value);
    });
    return button;
  });
  return {
    node: h('div', { class: 'field' },
      h('span', { class: 'field__label', id }, label),
      h('div', { class: 'segmented', role: 'radiogroup', 'aria-labelledby': id }, buttons)),
    value: () => value,
  };
}

// Feuille « Nouvelle clé »
function openNewKey(choices, reload) {
  const name = h('input', { class: 'input', id: 'cle-nom', type: 'text', maxlength: String(NAME_MAX), autocomplete: 'off' });
  const access = segmented('cle-acces', t('cles.acces'), [['read', t('cles.acces.lecture')], ['write', t('cles.acces.ecriture')]], 'read');
  const picked = new Set();
  const error = h('p', { class: 'field__error', role: 'alert', hidden: true });
  const toggles = [
    ...choices.lists.map((list) => ({ key: `l:${list.id}`, title: list.name })),
    ...choices.projects.map((project) => ({ key: `p:${project.id}`, title: t('cles.projet', { name: project.name }) })),
  ].map(({ key, title }, i) => {
    const titleId = `cle-choix-${i}`;
    const button = h('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': 'false', 'aria-labelledby': titleId });
    button.addEventListener('click', () => {
      if (picked.has(key)) picked.delete(key);
      else picked.add(key);
      button.setAttribute('aria-checked', String(picked.has(key)));
      error.hidden = true;
    });
    return h('div', { class: 'toggle-row' }, h('div', { class: 'grow' }, h('span', { class: 'row__title', id: titleId }, title)), button);
  });
  const chosen = h('div', { class: 'group', hidden: true },
    toggles.length ? toggles : h('p', { class: 'muted keys-empty' }, t('cles.rienAChoisir')));
  const scope = segmented('cle-portee', t('cles.portee'), [['all', t('cles.portee.tout')], ['some', t('cles.portee.choisir')]], 'all', (value) => {
    chosen.hidden = value !== 'some';
  });
  const expires = segmented('cle-expiration', t('cles.expiration'), EXPIRIES.map((key) => [key, t(EXPIRY_LABELS[key])]), 'never');
  const createBtn = h('button', { class: 'btn btn--primary btn--block', type: 'button' }, icon('plus', 'icon--sm'), t('cles.creer'));
  const content = h('div', { class: 'keys-sheet' },
    h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'cle-nom' }, t('cles.nom')), name),
    access.node, scope.node, chosen, expires.node, error, createBtn);
  const sheet = openSheet({ title: t('cles.nouvelle'), content, scroll: true });

  createBtn.addEventListener('click', async () => {
    const all = scope.value() === 'all';
    const body = {
      name: name.value.trim(),
      access: access.value(),
      all,
      lists: all ? [] : [...picked].filter((key) => key.startsWith('l:')).map((key) => key.slice(2)),
      projects: all ? [] : [...picked].filter((key) => key.startsWith('p:')).map((key) => key.slice(2)),
      expires: expires.value(),
    };
    createBtn.disabled = true;
    try {
      const made = await post(API, body);
      sheet.close();
      showCreated(made);
      reload();
    } catch (err) {
      error.textContent = errorMessage(err);
      error.hidden = false;
      createBtn.disabled = false;
    }
  });
}

// Feuille « Clé créée » : la clé, montrée cette fois seulement
function showCreated({ key, token }) {
  const field = h('input', { class: 'input key-secret', type: 'text', readonly: true, value: token, 'aria-label': t('cles.cle') });
  let sheet = null;
  const content = h('div', { class: 'keys-sheet' },
    h('div', { class: 'note', role: 'status' }, icon('alert', 'icon--sm'), h('p', {}, t('cles.creee.note'))),
    field,
    h('button', { class: 'btn btn--primary btn--block', type: 'button', onClick: () => copy(token, 'cles.copiee') }, icon('copy', 'icon--sm'), t('cles.copier')),
    h('button', { class: 'btn btn--secondary btn--block', type: 'button', onClick: () => sheet?.close() }, t('cles.termine')));
  sheet = openSheet({ title: t('cles.creee'), sub: key.name, content, scroll: true });
}
