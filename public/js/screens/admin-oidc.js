// Administration › Connexion (décisions du propriétaire du 9 décembre 2026,
// maquettes validées) : la connexion par un fournisseur d'identité (Authelia,
// Authentik, Pocket ID…) réglée depuis l'interface. Depuis le 22 décembre
// 2026, un bloc repliable de l'accueil de l'Administration (admin-home.js) :
// son en-tête dit l'état, « Tester » et « Enregistrer » sont au bas du bloc.
//
// - Un interrupteur « Activer » ; désactivé, les champs sont masqués (demande du
//   propriétaire). Activé : adresse du fournisseur, identifiant du client,
//   clé secrète (jamais réaffichée : « Remplacer »), nom du bouton, adresse
//   de retour à copier chez le fournisseur.
// - Une valeur écrite dans le compose est grisée, avec « Réglé dans le
//   compose (VARIABLE) » ; LISTO_LOCAL_LOGIN ne se règle que là.
// - « Enregistrer » redemande le mot de passe et le code (feuille
//   « Confirmer le changement »), ou, pour une session ouverte avec le
//   fournisseur, sa confirmation (/oidc/connexion?administration) ; le
//   serveur applique sans redémarrer.
// - « Tester » : le fournisseur répond-il ? (rien n'est enregistré)
// La clé secrète tapée n'est jamais gardée sur l'appareil (ni brouillon, ni
// stockage) : seulement envoyée au serveur.

import { h, icon, field, passwordInput, errorNote, replace } from '../dom.js';
import { get, post, put, errorMessage } from '../api.js';
import { app } from '../app.js';
import { openSheet, toast } from '../ui.js';
import { t, formatDate } from '../i18n.js';

const DRAFT_KEY = 'listo-admin-connexion';
// Variables du compose, montrées à côté du verrou
const COMPOSE_VARS = { enabled: 'LISTO_OIDC', issuer: 'LISTO_OIDC_ISSUER', clientId: 'LISTO_OIDC_CLIENT_ID', name: 'LISTO_OIDC_NAME' };

// Brouillon gardé le temps de la confirmation chez le fournisseur (sans la
// clé secrète, jamais)
function readDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    const draft = raw ? JSON.parse(raw) : null;
    if (!draft || typeof draft !== 'object') return null;
    const text = (value) => (typeof value === 'string' ? value.slice(0, 300) : undefined);
    return { enabled: typeof draft.enabled === 'boolean' ? draft.enabled : undefined, issuer: text(draft.issuer), clientId: text(draft.clientId), name: text(draft.name), secretTyped: draft.secretTyped === true };
  } catch {
    return null;
  }
}

function writeDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Stockage refusé : les choix seront à refaire au retour
  }
}

// Nom du site d'une adresse (« auth.exemple.fr »), pour les messages du test
function hostOf(address) {
  try {
    return new URL(address).host;
  } catch {
    return address;
  }
}

// Problème de la connexion activée (serveur, oidc-settings.js) et réponse du
// bouton « Tester » (oidc.js, probeProvider) : un texte chacun
const PROBLEMS = {
  adresse: () => t('administration.connexion.probleme.adresse'),
  https: () => t('administration.connexion.probleme.https'),
  simple: () => t('administration.connexion.probleme.simple'),
  client: () => t('administration.connexion.probleme.client'),
  secret: () => t('administration.connexion.probleme.secret'),
};
const TEST_RESULTS = {
  unreachable: (host) => t('administration.connexion.test.unreachable', { host }),
  issuer: (host) => t('administration.connexion.test.issuer', { host }),
  addresses: (host) => t('administration.connexion.test.addresses', { host }),
  keys: (host) => t('administration.connexion.test.keys', { host }),
};

// Petit verrou « Réglé dans le compose (VARIABLE) »
const lockHint = (variable) => h('p', { class: 'field__hint oidc-lock' }, icon('lock', 'icon--xs'), t('administration.connexion.compose.verrou', { variable }));

// État en une ligne, pour l'en-tête du bloc (réglages enregistrés)
export function oidcSummary({ settings }) {
  if (!settings.enabled) return t('administration.connexion.etat.desactivee');
  if (settings.active) return t('administration.connexion.etat.activee', { name: settings.name });
  return t('administration.connexion.etat.empechee');
}

// panel : contenu du bloc ; footer : son bas (Tester, Enregistrer) ;
// stateSub : la ligne d'état de l'en-tête du bloc (id « oidc-etat »)
export async function loadOidc(panel, footer, alive, { stateSub }) {
  replace(panel, h('p', { class: 'empty muted', role: 'status' }, t('administration.chargement')));
  replace(footer);
  let data;
  try {
    data = await get('/api/admin/oidc');
  } catch (err) {
    if (!alive()) return;
    replace(panel, h('div', { class: 'empty' },
      h('p', { class: 'empty__text' }, errorMessage(err)),
      h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => loadOidc(panel, footer, alive, { stateSub }) }, t('administration.reessayer'))));
    return;
  }
  if (!alive()) return;
  // Retour du fournisseur : #/administration/connexion?authelia=confirme ou non-confirme
  const back = new URLSearchParams(String(location.hash).split('?')[1] ?? '').get('authelia');
  drawForm(panel, footer, data, { back, draft: back ? readDraft() : null, stateSub });
}

function drawForm(panel, footer, data, { back = null, draft = null, stateSub }) {
  const { settings, twoFactor } = data;
  const viaProvider = data.confirmWith === 'provider';
  const confirmed = viaProvider && data.confirmed;
  const locked = settings.locked;
  const composeAll = locked.enabled && locked.issuer && locked.clientId && locked.name;
  let enabled = draft?.enabled ?? settings.enabled;
  let replacing = !settings.secretSet || draft?.secretTyped === true;

  const error = errorNote();
  if (back === 'non-confirme') error.show(t('administration.connexion.fournisseur.echec', { provider: app.oidc?.name ?? settings.name }));

  // --- Champs ---
  const textInput = (key, value, attrs = {}) => h('input', {
    class: `input${attrs.mono ? ' input--mono' : ''}`,
    type: 'text',
    value: draft?.[key] ?? value,
    disabled: locked[key],
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    ...attrs.html,
  });
  const issuer = textInput('issuer', settings.issuer, { html: { type: 'url', inputmode: 'url', placeholder: 'https://auth.exemple.fr', maxlength: 300 } });
  const clientId = textInput('clientId', settings.clientId, { mono: true, html: { maxlength: 100 } });
  const name = textInput('name', settings.name, { html: { maxlength: 30, autocapitalize: 'words' } });
  const issuerField = field(t('administration.connexion.adresse'), issuer, { hint: locked.issuer ? null : t('administration.connexion.adresse.aide') });
  const clientField = field(t('administration.connexion.client'), clientId, { hint: locked.clientId ? null : t('administration.connexion.client.aide') });
  const nameField = field(t('administration.connexion.nom'), name, { hint: locked.name ? null : t('administration.connexion.nom.aide') });
  if (locked.issuer) issuerField.field.append(lockHint(COMPOSE_VARS.issuer));
  if (locked.clientId) clientField.field.append(lockHint(COMPOSE_VARS.clientId));
  if (locked.name) nameField.field.append(lockHint(COMPOSE_VARS.name));

  // Clé secrète : jamais réaffichée. Enregistrée : masquée, « Remplacer »
  // (sauf connexion réglée dans le compose : la clé est celle du fichier)
  const secret = passwordInput({ autocomplete: 'off', placeholder: t('administration.connexion.cle.exemple') });
  secret.input.classList.add('input--mono');
  secret.input.maxLength = 500;
  const secretBox = h('div', {});
  const paintSecret = () => {
    if (replacing) {
      const secretField = field(t('administration.connexion.cle'), secret.wrap, {
        hint: draft?.secretTyped ? t('administration.connexion.cle.retaper') : t('administration.connexion.cle.aide'),
      });
      replace(secretBox, secretField.field);
      return;
    }
    const at = settings.secretAt ? formatDate(new Date(settings.secretAt), { day: 'numeric', month: 'short', year: 'numeric' }) : null;
    replace(secretBox, h('div', { class: 'field' },
      h('span', { class: 'field__label' }, t('administration.connexion.cle')),
      h('div', { class: 'secret' }, h('div', { class: 'secret__row' },
        h('span', { class: 'secret__value secret__value--masked', role: 'img', 'aria-label': t('administration.connexion.cle.masquee') }, '••••••••••••'),
        locked.enabled ? null : h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => { replacing = true; paintSecret(); } }, t('administration.connexion.cle.remplacer')))),
      locked.enabled
        ? h('p', { class: 'field__hint oidc-lock' }, icon('lock', 'icon--xs'), t('administration.connexion.cle.fichier'))
        : h('p', { class: 'field__hint' }, at ? t('administration.connexion.cle.enregistree', { date: at }) : t('administration.connexion.cle.jamais'))));
  };
  paintSecret();

  // Adresse de retour, à recopier chez le fournisseur
  const copy = h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: async () => {
    try {
      await navigator.clipboard.writeText(settings.returnUrl);
      toast(t('administration.connexion.retour.copiee'), { low: true });
    } catch {
      toast(t('administration.connexion.retour.copieImpossible'));
    }
  } }, icon('copy', 'icon--sm'), t('administration.connexion.retour.copier'));
  const returnBlock = h('div', { class: 'field' },
    h('span', { class: 'field__label' }, t('administration.connexion.retour')),
    h('div', { class: 'secret' }, h('div', { class: 'secret__row' }, h('span', { class: 'secret__value oidc-url' }, settings.returnUrl), copy)),
    h('p', { class: 'field__hint' }, t('administration.connexion.retour.aide')));

  // Résultat du test, problème actuel, connexion par mot de passe
  const testBox = h('div', {});
  const problemNote = settings.enabled && settings.problem
    ? h('div', { class: 'note note--danger', role: 'status' }, icon('alert'), h('p', {}, (PROBLEMS[settings.problem] ?? PROBLEMS.adresse)()))
    : null;
  const localNote = h('div', { class: 'note' }, icon('lock'), h('p', {}, settings.localLogin ? t('administration.connexion.motDePasse.active') : t('administration.connexion.motDePasse.desactivee')));
  const confirmNote = viaProvider && confirmed
    ? h('div', { class: 'note', role: 'status' }, icon('check'), h('p', {}, t('administration.connexion.fournisseur.reprendre', { provider: app.oidc?.name ?? settings.name })))
    : null;

  // --- Interrupteur (son état : dans l'en-tête du bloc) ---
  const sub = stateSub;
  const paintSub = () => {
    if (!enabled) sub.textContent = t('administration.connexion.etat.desactivee');
    else if (settings.enabled && settings.active) sub.textContent = t('administration.connexion.etat.activee', { name: settings.name });
    else if (settings.enabled) sub.textContent = t('administration.connexion.etat.empechee');
    else sub.textContent = t('administration.connexion.etat.aEnregistrer');
  };
  const switchBtn = h('button', {
    class: 'switch',
    type: 'button',
    role: 'switch',
    'aria-checked': String(enabled),
    'aria-labelledby': 'oidc-titre',
    'aria-describedby': 'oidc-etat',
    disabled: locked.enabled,
    onClick: () => {
      enabled = !enabled;
      switchBtn.setAttribute('aria-checked', String(enabled));
      paint();
    },
  });
  const switchCard = h('div', { class: 'admin-fold__switch' },
    h('span', { id: 'oidc-titre' }, t('administration.connexion.activer')),
    switchBtn);

  const fields = h('div', { class: 'oidc-col' }, issuerField.field, clientField.field, secretBox, nameField.field);
  const side = h('div', { class: 'oidc-col oidc-col--side' }, returnBlock, testBox, problemNote, localNote);
  const main = h('div', { class: 'oidc-col' },
    switchCard,
    locked.enabled ? lockHint(COMPOSE_VARS.enabled) : null,
    confirmNote,
    error.note,
    fields);
  const form = h('div', { class: 'form-body oidc-form' }, main, side);

  // --- Boutons du bas ---
  const save = h('button', { class: 'btn btn--primary', type: 'button', onClick: () => saveChanges() }, t('administration.connexion.enregistrer'));
  const test = h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => runTest() }, t('administration.connexion.tester'));

  // Champs masqués quand la connexion est désactivée (décision du propriétaire)
  function paint() {
    paintSub();
    fields.hidden = !enabled;
    side.hidden = !enabled;
    form.classList.toggle('oidc-form--off', !enabled);
    test.hidden = !enabled;
    save.hidden = composeAll;
  }
  replace(panel, form);
  replace(footer, test, save);
  paint();

  // Ce qui change par rapport aux réglages enregistrés (les champs du
  // compose ne partent jamais)
  function changes() {
    const change = {};
    if (!locked.enabled && enabled !== settings.enabled) change.enabled = enabled;
    if (enabled) {
      if (!locked.issuer && issuer.value.trim().replace(/\/+$/, '') !== settings.issuer) change.issuer = issuer.value.trim();
      if (!locked.clientId && clientId.value.trim() !== settings.clientId) change.clientId = clientId.value.trim();
      if (!locked.name && name.value.trim() !== settings.name) change.name = name.value.trim();
      if (replacing && secret.input.value.trim()) change.secret = secret.input.value.trim();
    }
    return change;
  }

  async function saveChanges() {
    error.show('');
    for (const one of [issuerField, clientField, nameField]) one.setError(null);
    const change = changes();
    if (!Object.keys(change).length) return toast(t('administration.connexion.rienAChanger'), { low: true });
    if (change.enabled && !change.secret && !settings.secretSet) return error.show(t('administration.connexion.cle.manquante'), secret.input);
    // Session ouverte avec le fournisseur, pas encore confirmée : passage chez lui
    if (viaProvider && !confirmed) {
      const { secret: typed, ...kept } = change;
      writeDraft({ ...kept, secretTyped: Boolean(typed) });
      location.assign('/oidc/connexion?administration');
      return undefined;
    }
    if (viaProvider) return send(change, {});
    return askPassword(change);
  }

  // Envoi au serveur ; extra : mot de passe et code
  async function send(change, extra) {
    const done = await put('/api/admin/oidc', { ...change, ...extra });
    app.oidc = done.settings.active ? { name: done.settings.name } : null;
    toast(done.settings.enabled && !done.settings.active ? t('administration.connexion.enregistreEmpeche') : t('administration.connexion.enregistre'));
    drawForm(panel, footer, done, { stateSub });
    return done;
  }

  // Feuille « Confirmer le changement » : mot de passe (et code)
  function askPassword(change) {
    const password = passwordInput({ autocomplete: 'current-password' });
    const passwordField = field(t('administration.connexion.confirmer.motDePasse'), password.wrap);
    const code = twoFactor ? h('input', { class: 'input input--mono', type: 'text', autocomplete: 'one-time-code', inputmode: 'numeric', autocapitalize: 'characters', spellcheck: 'false' }) : null;
    const codeField = code ? field(t('administration.connexion.confirmer.code'), code, { hint: t('administration.connexion.confirmer.code.aide') }) : null;
    const sheetError = errorNote();
    const ok = h('button', { class: 'btn btn--primary', type: 'submit' }, t('administration.connexion.enregistrer'));
    let sheet = null;
    const content = h('form', { class: 'form-body', novalidate: true },
      passwordField.field, codeField?.field ?? null, sheetError.note,
      h('div', { class: 'dialog__actions' },
        h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => sheet?.close() }, t('fenetres.annuler')),
        ok));
    content.addEventListener('submit', async (event) => {
      event.preventDefault();
      sheetError.show('');
      if (!password.input.value) return passwordField.setError(t('administration.connexion.confirmer.motDePasse.manquant'));
      if (code && !code.value.trim()) return codeField.setError(t('administration.connexion.confirmer.code.manquant'));
      ok.disabled = true;
      try {
        await send(change, { password: password.input.value, code: code ? code.value.trim() : undefined });
        sheet?.close();
      } catch (err) {
        ok.disabled = false;
        sheetError.show(errorMessage(err), password.input, code);
      }
      return undefined;
    });
    sheet = openSheet({ title: t('administration.connexion.confirmer.titre'), sub: t('administration.connexion.confirmer.sous'), content, size: 'sm' });
  }

  async function runTest() {
    test.disabled = true;
    const address = issuer.value.trim();
    try {
      const result = await post('/api/admin/oidc/test', { issuer: address });
      const host = hostOf(address);
      const note = result.ok
        ? h('div', { class: 'note', role: 'status' }, icon('check'), h('p', {}, t('administration.connexion.test.ok', { host })))
        : h('div', { class: 'note note--danger', role: 'status' }, icon('alert'), h('p', {}, (TEST_RESULTS[result.problem] ?? TEST_RESULTS.unreachable)(host)));
      replace(testBox, note);
    } catch (err) {
      replace(testBox, h('div', { class: 'note note--danger', role: 'status' }, icon('alert'), h('p', {}, errorMessage(err))));
      test.disabled = false;
      return;
    }
    test.disabled = false;
  }
}
