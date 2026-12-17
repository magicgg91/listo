// Vérification de mise à jour (Réglages › À propos, Admin seulement).
//
// Question posée : « une image Docker plus récente que celle installée
// existe-t-elle ? ». Le serveur (jamais le téléphone) demande à l'API publique
// de GitHub le dernier passage réussi du workflow « Image Docker »
// (.github/workflows/docker.yml) sur la branche main, et compare son commit
// (head_sha) à celui de l'image installée (LISTO_COMMIT).
//
// Garde-fous :
// - aucune clé ni jeton : l'API publique suffit (60 demandes par heure et par
//   adresse IP permises par GitHub ; Listo en fait au plus une par heure) ;
// - délai de 5 secondes, réponse de 256 ko au plus, aucune redirection
//   suivie (la réponse doit venir de api.github.com, rien d'autre) ;
// - résultat gardé une heure (une seule demande à GitHub par heure, quel que
//   soit le nombre de visites dans Réglages) ; « Vérifier maintenant » force
//   une nouvelle demande, une fois par minute au plus ;
// - une panne (réseau, GitHub, réponse inattendue) donne « indisponible » :
//   jamais d'erreur, jamais de nouvelle tentative automatique, une ligne
//   discrète dans les journaux ;
// - LISTO_UPDATE_CHECK=off : aucune demande, jamais ;
// - Listo ne se met jamais à jour tout seul : il affiche seulement l'info.
//
// « Quoi de neuf » de la version suivante (10 décembre 2026) : quand une
// version plus récente existe, le serveur lit aussi son journal
// (public/changelog.json de ce commit, par l'API « contents » de GitHub,
// même site, mêmes garde-fous, dans la même heure) et donne à l'Admin les
// mises à jour qu'elle apporte (« upcoming »), contrôlées par la même règle
// que le journal installé (cleanChangelog : rien d'autre que les champs
// attendus, du texte simple, des longueurs bornées). Un journal introuvable
// ou abîmé : upcoming vaut null, sans erreur.

import { validCommit, consoleLocale } from './config.js';
import { translate, DEFAULT_LOCALE } from '../public/js/i18n.js';
import { readJson } from './http-json.js';
import { cleanChangelog, upcomingEntries } from '../public/js/changelog.js';

// Projet sur GitHub : défini ici seulement (côté serveur)
export const GITHUB_OWNER = 'magicgg91';
export const GITHUB_REPO = 'listo';
const API_ORIGIN = 'https://api.github.com';
export const RUNS_PATH = `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/docker.yml/runs?branch=main&status=success&per_page=1`;

// Journal d'un commit (chemin de l'API « contents » de GitHub)
export const changelogPath = (commit) => `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/public/changelog.json?ref=${commit}`;
const CHANGELOG_MAX_BYTES = 1024 * 1024; // le journal, en base64, dans la réponse
export const UPCOMING_MAX = 10;          // mises à jour montrées au plus

export const CACHE_MS = 60 * 60 * 1000;  // résultat gardé une heure
export const FORCE_MS = 60 * 1000;       // « Vérifier maintenant » : une fois par minute
const TIMEOUT_MS = 5000;
const MAX_BYTES = 256 * 1024;

// Demande à GitHub et renvoie le JSON reçu. Toute réponse autre que 200
// (redirection comprise : elle n'est jamais suivie) est une erreur.
// fetchImpl : la fonction fetch (les tests la remplacent : aucun vrai réseau)
// locale : langue de la raison d'un échec (écrite dans la console)
export async function fetchGithub(path, { fetchImpl = fetch, timeoutMs = TIMEOUT_MS, maxBytes = MAX_BYTES, locale = DEFAULT_LOCALE } = {}) {
  const url = new URL(path, API_ORIGIN);
  // Délai : la demande (lecture de la réponse comprise) est abandonnée après
  // 5 secondes
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(translate(locale, 'demarrage.raison.delai'))), timeoutMs);
  try {
    return await download(url, { fetchImpl, signal: controller.signal, maxBytes, locale });
  } finally {
    clearTimeout(timer);
  }
}

async function download(url, { fetchImpl, signal, maxBytes, locale }) {
  const res = await fetchImpl(url.href, {
    redirect: 'manual',
    signal,
    headers: { 'User-Agent': 'Listo', Accept: 'application/vnd.github+json' },
  });
  if (res.status !== 200) throw new Error(translate(locale, 'demarrage.raison.http', { status: res.status }));
  if (res.url && new URL(res.url).origin !== API_ORIGIN) throw new Error(translate(locale, 'demarrage.raison.autreSite'));
  // Lecture limitée en taille (voir http-json.js)
  return readJson(res, maxBytes);
}

// Commit du dernier passage réussi, lu dans la réponse de GitHub, ou null si
// la réponse n'a pas la forme attendue (40 caractères hexadécimaux exigés)
export function latestCommitFrom(data) {
  const run = Array.isArray(data?.workflow_runs) ? data.workflow_runs[0] : null;
  if (!run || run.conclusion !== 'success' || run.head_branch !== 'main') return null;
  return validCommit(run.head_sha);
}

// Mises à jour de la version suivante, lues dans la réponse de l'API
// « contents » (fichier en base64) : celles plus récentes que la version
// installée (« installed », numéro de sa dernière mise à jour), dix au
// plus ; null si la réponse n'a pas la forme attendue
export function upcomingFrom(data, installed) {
  if (!data || data.type !== 'file' || data.encoding !== 'base64' || typeof data.content !== 'string') return null;
  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(data.content, 'base64').toString('utf8'));
  } catch {
    return null;
  }
  const entries = cleanChangelog(parsed);
  return entries ? upcomingEntries(entries, installed).slice(0, UPCOMING_MAX) : null;
}

// Options :
// - config : commit installé (config.commit) et interrupteur (config.updateCheck)
// - now : horloge
// - request : fonction qui demande le chemin à GitHub (par défaut fetchGithub)
// - log : ligne discrète en cas d'échec
// - installed : numéro de la dernière mise à jour du journal installé
//   (« Quoi de neuf » ; 0 : rien à comparer)
export function createUpdateCheck({ config, now = Date.now, request = fetchGithub, log = (line) => console.warn(line), installed = 0 }) {
  let last = null;      // dernier résultat : { latest, state, at }
  let running = null;   // demande en cours (partagée par les appels simultanés)
  const lang = consoleLocale(config); // langue de la ligne écrite en cas d'échec

  async function ask() {
    const at = now();
    try {
      const latest = latestCommitFrom(await request(RUNS_PATH, { locale: lang }));
      if (!latest) throw new Error(translate(lang, 'demarrage.raison.inattendue'));
      const upcoming = latest !== config.commit ? await readUpcoming(latest) : null;
      return { latest, state: 'ok', at, upcoming };
    } catch (err) {
      log(translate(lang, 'demarrage.majImpossible', { reason: err?.message ?? err }));
      return { latest: null, state: 'indisponible', at };
    }
  }

  // Journal de la version suivante (sans erreur : null en cas de panne)
  async function readUpcoming(commit) {
    try {
      return upcomingFrom(await request(changelogPath(commit), { locale: lang, maxBytes: CHANGELOG_MAX_BYTES }), installed);
    } catch {
      return null;
    }
  }

  // Réponse envoyée au téléphone : ces champs, et rien d'autre
  const answer = (current, state, result = null) => ({
    current,
    latest: result?.latest ?? null,
    upToDate: state === 'ok' ? result.latest === current : null,
    checkedAt: result ? new Date(result.at).toISOString() : null,
    state,
    // Ce qu'apporte la version suivante (« Quoi de neuf »), ou null
    upcoming: state === 'ok' && result.latest !== current ? result.upcoming ?? null : null,
  });

  // force : « Vérifier maintenant » (une fois par minute au plus)
  async function status({ force = false } = {}) {
    const current = config.commit ?? null;
    if (config.updateCheck === false) return answer(current, 'desactive');
    if (!current) return answer(current, 'developpement'); // rien à comparer
    const age = last ? now() - last.at : Infinity;
    const stale = age >= CACHE_MS || (force && age >= FORCE_MS);
    if (stale && !running) {
      running = ask().then((result) => {
        last = result;
        running = null;
        return result;
      });
    }
    const result = running ? await running : last;
    return answer(current, result.state, result);
  }

  return { status };
}
