// Écran « Modifier la connexion » (#/reglages/assistants/<numéro>), ouvert
// par « Modifier » sur l'écran « Assistants IA » (4 décembre 2026,
// migration 59). Mêmes choix que l'écran d'autorisation (claude-consent.js) :
// - le niveau : « Lecture seule » ou « Lecture et écriture », l'écriture
//   seulement si l'application l'avait demandée ;
// - les listes : « Toutes mes listes, mes notes, mes projets et mon agenda »
//   ou « Certaines listes » (cases à cocher).
// Retirer des accès ne demande rien. En donner plus (passer en écriture,
// passer à « Toutes… », ajouter une liste) se confirme comme une nouvelle
// autorisation : mot de passe (et code 2FA), ou, connecté avec le
// fournisseur d'identité, un passage chez lui (/oidc/connexion?modifier=…) ;
// les choix faits avant ce passage sont gardés le temps de l'aller-retour
// (sessionStorage, propre à l'onglet). Le serveur décide toujours : cet
// écran ne fait que montrer ce qu'il faudra confirmer.
// Texte posé avec textContent (h()) ; aucun curseur mis tout seul.

import { h, icon, field, passwordInput, errorNote, replace } from '../dom.js';
import { get, patch, errorMessage } from '../api.js';
import { providerName } from '../app.js';
import { goParent } from '../router.js';
import { toast } from '../ui.js';
import { topbar } from './settings.js';
import { radioGroup, listTick, SCOPE_TEXTS, editWarningText } from './claude-consent.js';
import { t } from '../i18n.js';

const enc = encodeURIComponent;
// Choix gardés pendant le passage chez le fournisseur d'identité
const draftKey = (id) => `listo-connexion-${id}`;

function readDraft(id) {
  try {
    const raw = sessionStorage.getItem(draftKey(id));
    sessionStorage.removeItem(draftKey(id));
    const draft = raw ? JSON.parse(raw) : null;
    if (!draft || (draft.scope !== 'read' && draft.scope !== 'write') || !Array.isArray(draft.lists)) return null;
    return { scope: draft.scope, allLists: draft.allLists === true, lists: draft.lists.filter((one) => typeof one === 'string') };
  } catch {
    return null;
  }
}

function writeDraft(id, draft) {
  try {
    sessionStorage.setItem(draftKey(id), JSON.stringify(draft));
  } catch {
    // Stockage refusé : les choix seront à refaire au retour
  }
}

function message(title, text) {
  return h('div', { class: 'empty' },
    h('span', { class: 'empty__icon' }, icon('link', 'icon--lg')),
    h('p', { class: 'empty__title' }, title),
    h('p', { class: 'empty__text' }, text));
}

export function renderClaudeConnection(id) {
  const container = h('div', { class: 'screen claude-connection' },
    topbar(t('claude.modifier.titre'), goParent),
    h('div', { class: 'body' }, h('p', { class: 'muted' }, t('claude.chargement'))));
  load(id, container);
  return container;
}

async function load(id, container) {
  const show = (title, text) => replace(container, topbar(t('claude.modifier.titre'), goParent), h('div', { class: 'body' }, message(title, text)));
  if (!navigator.onLine) return show(t('claude.connexions.reseau'), t('claude.connexions.reseau.texte'));
  try {
    const data = await get(`/api/me/claude/${enc(id)}`);
    // Retour du fournisseur d'identité : #/reglages/assistants/<n>?authelia=confirme ou non-confirme
    const back = new URLSearchParams(String(location.hash).split('?')[1] ?? '').get('authelia');
    return replace(container, editForm(id, data, back));
  } catch (err) {
    if (err.status === 404) return show(t('claude.modifier.introuvable'), t('claude.modifier.introuvable.texte'));
    return show(t('claude.connexions.indisponibles'), errorMessage(err));
  }
}

function editForm(id, { connection, lists, listsUsed = true, twoFactor, confirmWith = 'password', confirmed: confirmedAtStart = false }, back) {
  let confirmed = confirmedAtStart;
  const viaProvider = confirmWith === 'authelia';
  const draft = back ? readDraft(id) : null;
  let scope = draft?.scope ?? connection.access;
  if (scope === 'write' && !connection.askedWrite) scope = connection.access;
  let allLists = draft ? draft.allLists : connection.allLists;
  const mine = new Set(lists.map((list) => list.id));
  const chosen = new Set((draft ? draft.lists : connection.listIds).filter((listId) => mine.has(listId)));
  const current = new Set(connection.listIds);

  // Donne-t-on plus d'accès qu'aujourd'hui ? (même règle que le serveur, widensGrant)
  const widens = () => {
    if (scope === 'write' && connection.access !== 'write') return true;
    if (!listsUsed || connection.allLists) return false;
    if (allLists) return true;
    return [...chosen].some((listId) => !current.has(listId));
  };

  // Qui : l'application et où va la réponse (comme sur l'écran d'autorisation)
  const named = connection.app.nameFromApp ? t('claude.application.nonVerifie') : t('claude.application.fourni');
  const appSub = connection.app.name ? t('claude.application.nom', { name: connection.app.name, detail: named }) : t('claude.autoriser.application');
  const who = h('div', { class: 'card card--clip' },
    h('div', { class: 'row' },
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('shield')),
      h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, connection.app.host), h('span', { class: 'row__sub' }, appSub))),
    h('div', { class: 'row' },
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('link')),
      h('span', { class: 'row__body' },
        h('span', { class: 'row__title' }, connection.redirect.local ? t('claude.local') : connection.redirect.host),
        h('span', { class: 'row__sub' }, t('claude.autoriser.retour')))));

  // Accès
  const scopeHint = h('p', { class: 'field__hint' });
  const editWarning = h('div', { class: 'note note--danger', hidden: true }, icon('alert'), h('p', {}, editWarningText()));
  const paintScope = () => {
    scopeHint.textContent = SCOPE_TEXTS[scope];
    editWarning.hidden = scope !== 'write';
  };
  const levels = [['read', t('claude.acces.lecture')], ['write', t('claude.acces.ecriture')]];
  const scopeField = h('div', { class: 'field' },
    h('span', { class: 'field__label', id: 'connection-scope' }, t('claude.autoriser.niveau')),
    connection.askedWrite
      ? radioGroup('connection-scope', levels, scope, (value) => {
        scope = value;
        paintScope();
        paintConfirm();
      })
      : [h('p', {}, t('claude.acces.lecture')), h('p', { class: 'muted' }, t('claude.modifier.lectureSeulement'))],
    scopeHint,
    editWarning);

  // Listes
  const picker = h('div', { class: 'card card--clip', hidden: allLists },
    lists.length ? lists.map((list) => listTick(list, chosen)) : h('p', { class: 'muted' }, t('claude.autoriser.aucuneListe')));
  picker.addEventListener('click', () => paintConfirm());
  const listsField = !listsUsed ? h('div', { class: 'field' },
    h('span', { class: 'field__label' }, t('claude.autoriser.listes')),
    h('p', {}, t('claude.autoriser.sansListes'))) : h('div', { class: 'field' },
    h('span', { class: 'field__label', id: 'connection-lists' }, t('claude.autoriser.listes')),
    radioGroup('connection-lists', [['all', t('claude.toutesMesListes')], ['some', t('claude.autoriser.certainesListes')]], allLists ? 'all' : 'some', (value) => {
      allLists = value === 'all';
      picker.hidden = allLists;
      paintConfirm();
    }),
    picker);

  // Confirmation, montrée seulement quand on donne plus d'accès
  const password = viaProvider ? null : passwordInput({ autocomplete: 'current-password' });
  const passwordField = password ? field(t('claude.autoriser.motDePasse'), password.wrap) : null;
  const code = twoFactor && !viaProvider ? h('input', { class: 'input input--mono', type: 'text', autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false' }) : null;
  const codeField = code ? field(t('claude.autoriser.code'), code, { hint: t('claude.autoriser.code.aide') }) : null;
  const confirmBox = h('div', { class: 'claude-connection__confirm' });
  const paintConfirm = () => {
    if (!widens()) {
      replace(confirmBox);
      return;
    }
    if (viaProvider) {
      replace(confirmBox, confirmed
        ? h('div', { class: 'note' }, icon('check'), h('p', {}, t('claude.modifier.reprendre', { provider: providerName() })))
        : h('div', { class: 'note' }, icon('shield'), h('p', {}, t('claude.modifier.elargir.fournisseur', { provider: providerName() }))));
      return;
    }
    replace(confirmBox, h('p', { class: 'muted' }, t('claude.modifier.elargir')), passwordField.field, codeField?.field ?? null);
  };
  paintScope();
  paintConfirm();

  const error = errorNote();
  if (back === 'non-confirme') error.show(t('claude.autoriser.fournisseur.echec', { provider: providerName() }));
  const save = h('button', { class: 'btn btn--primary btn--block', type: 'submit' }, t('claude.modifier.enregistrer'));
  const cancel = h('button', { class: 'btn btn--secondary btn--block', type: 'button', onClick: () => goParent() }, t('fenetres.annuler'));

  const form = h('form', { class: 'claude-connection__form', novalidate: true },
    topbar(t('claude.modifier.titre'), goParent),
    h('div', { class: 'body' }, h('div', { class: 'form-body' },
      h('p', {}, t('claude.modifier.intro')),
      who,
      scopeField,
      listsField,
      confirmBox,
      error.note)),
    h('div', { class: 'footer' }, save, cancel));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (save.disabled) return undefined;
    error.show('');
    passwordField?.setError(null);
    codeField?.setError(null);
    if (listsUsed && !allLists && !chosen.size) return error.show(t('claude.autoriser.choisirListe'));
    const widened = widens();
    const choice = { scope, lists: allLists ? 'all' : [...chosen] };
    // Connecté avec le fournisseur d'identité, pas encore confirmé : passage chez lui d'abord
    if (widened && viaProvider && !confirmed) {
      writeDraft(id, { scope, allLists, lists: [...chosen] });
      location.assign(`/oidc/connexion?modifier=${enc(id)}`);
      return undefined;
    }
    if (widened && password && !password.input.value) return passwordField.setError(t('claude.autoriser.motDePasse.manquant'));
    if (widened && code && !code.value.trim()) return codeField.setError(t('claude.autoriser.code.manquant'));
    save.disabled = true;
    try {
      await patch(`/api/me/claude/${enc(id)}`, {
        ...choice,
        password: widened && password ? password.input.value : undefined,
        code: widened && code ? code.value.trim() : undefined,
      });
      toast(t('claude.modifier.fait'), { low: true });
      goParent();
    } catch (err) {
      save.disabled = false;
      // Confirmation du fournisseur d'identité expirée (5 minutes) : à refaire
      if (err.data?.confirm) {
        confirmed = false;
        paintConfirm();
      }
      error.show(errorMessage(err), password?.input, code);
    }
    return undefined;
  });
  return form;
}
