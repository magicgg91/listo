// Administration › Suivi des prix (décision du propriétaire du 15 décembre
// 2026 : « pas de nouvelle variable, mets ce réglage dans l'administration ;
// et pas que pour Darty, ça doit fonctionner pour tout » ; idée reprise
// d'hexamus, appliquée à la façon de Listo).
//
// Un seul réglage : le nom de navigateur que Listo présente aux boutiques
// quand il lit la page d'un souhait (listes d'envies qui suivent les prix).
// Vide : le nom par défaut de Listo (un Chrome ordinaire). « Utiliser celui
// de cet appareil » recopie le nom du navigateur ouvert (rien n'est envoyé
// avant « Enregistrer »). Valable tout de suite, pour tous les sites.
// Depuis le 22 décembre 2026, un bloc repliable de l'accueil de
// l'Administration (admin-home.js) : son en-tête dit le nom envoyé (celui
// de Listo ou un nom choisi) ; « Enregistrer » au bas du bloc ; aucun texte
// d'explication (décision du propriétaire : « limiter »).
// Jamais de curseur automatique.

import { h, icon, field, replace } from '../dom.js';
import { get, put, errorMessage } from '../api.js';
import { toast } from '../ui.js';
import { t } from '../i18n.js';

const AGENT_MAX = 200;

// Même règle que le serveur (server/price-fetch.js, validUserAgent) : une
// ligne de 8 à 200 caractères simples, ou vide (le nom par défaut)
export function agentProblem(value) {
  const agent = String(value ?? '').trim();
  if (!agent) return null;
  return /^[\x20-\x7e]{8,200}$/.test(agent) ? null : 'administration.prix.navigateur.invalide';
}

// Nom envoyé en ce moment, en une ligne, pour l'en-tête du bloc
export const pricesSummary = ({ userAgent }) => t(userAgent ? 'administration.prix.resume.choisi' : 'administration.prix.resume.defaut');

// panel : contenu du bloc ; footer : son bas (Enregistrer) ; stateSub : la
// ligne d'état de l'en-tête du bloc
export async function loadPrices(panel, footer, alive, { stateSub }) {
  replace(panel, h('p', { class: 'empty muted', role: 'status' }, t('administration.chargement')));
  replace(footer);
  let data;
  try {
    data = await get('/api/admin/prices');
  } catch (err) {
    if (!alive()) return;
    replace(panel, h('div', { class: 'empty' },
      h('p', { class: 'empty__text' }, errorMessage(err)),
      h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => loadPrices(panel, footer, alive, { stateSub }) }, t('administration.reessayer'))));
    return;
  }
  if (!alive()) return;
  drawForm(panel, footer, data, stateSub);
}

function drawForm(panel, footer, data, stateSub) {
  let saved = data.userAgent;
  const input = h('textarea', {
    class: 'input input--area price-agent',
    rows: '3',
    maxlength: String(AGENT_MAX),
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    placeholder: data.defaultUserAgent,
  });
  input.value = saved;
  const agentField = field(t('administration.prix.navigateur'), input, { hint: t('administration.prix.navigateur.aide') });

  // Ce qui est envoyé en ce moment (enregistré), dans l'en-tête du bloc
  const paintState = () => {
    stateSub.textContent = pricesSummary({ userAgent: saved });
  };
  paintState();

  // Recopie le nom de ce navigateur (rien n'est enregistré avant « Enregistrer »)
  const mine = h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => {
    const agent = String(navigator.userAgent ?? '').trim();
    if (agentProblem(agent) || !agent) {
      toast(t('administration.prix.appareil.impossible'));
      return;
    }
    input.value = agent;
    agentField.setError(null);
  } }, icon('copy', 'icon--sm'), t('administration.prix.appareil'));
  const reset = h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => {
    input.value = '';
    agentField.setError(null);
  } }, icon('reset', 'icon--sm'), t('administration.prix.defaut'));

  const form = h('div', { class: 'form-body price-admin' },
    agentField.field,
    h('div', { class: 'price-admin__actions' }, mine, reset));

  const save = h('button', { class: 'btn btn--primary', type: 'button', onClick: () => saveChange() }, t('administration.prix.enregistrer'));
  replace(panel, form);
  replace(footer, save);

  async function saveChange() {
    agentField.setError(null);
    const value = input.value.trim();
    const problem = agentProblem(value);
    if (problem) {
      agentField.setError(t(problem));
      return;
    }
    if (value === saved) {
      toast(t('administration.prix.rienAChanger'), { low: true });
      return;
    }
    save.disabled = true;
    try {
      const done = await put('/api/admin/prices', { userAgent: value });
      saved = done.userAgent;
      input.value = saved;
      paintState();
      toast(t('administration.prix.enregistre'));
    } catch (err) {
      agentField.setError(errorMessage(err));
    }
    save.disabled = false;
  }
}
