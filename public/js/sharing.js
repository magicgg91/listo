// Partage d'une liste ou d'une note (décision du 24 novembre 2026, option
// « B » : un petit choix, puis deux feuilles). Règles pures, sans écran,
// testées automatiquement (test/share-flow.test.js) ; les écrans sont dans
// screens/share-panel.js (le choix et la vue « Personnes ») et
// screens/share-picker.js (la feuille des personnes).
//
// - shareEntry : l'entrée des menus (⋮ d'une liste, ⋯ d'une carte, ⋮ d'une
//   note) : « Partager » pour le propriétaire, « Personnes » pour les autres ;
// - peopleSummary : la ligne sous « Avec des personnes de Listo » ;
// - linkSummary : la ligne sous « Par un lien temporaire », tirée de ce que
//   le téléphone sait déjà (publicLink, envoyé au seul propriétaire) ;
// - linksActive : la liste ou la note a-t-elle un lien en cours (icône
//   « lien ») ;
// - linkName, linkExpiryLine, linkOpensLine, linkLastOpened : ce que la
//   feuille des liens écrit pour chaque lien (décision du 14 décembre 2026,
//   plusieurs liens, maquettes design/liens-publics) ;
// - membersPayload, membersChanged : ce que la feuille des personnes envoie
//   (PUT …/members), le destinataire d'une liste d'envies toujours en
//   « Peut modifier ».
// Le serveur revérifie tout à chaque requête (server/lists.js setMembers,
// server/notes.js) : ces règles ne servent qu'à l'affichage et à l'envoi.

import { t, compareText, formatDate, formatTime } from './i18n.js';
import { namesList } from './format.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Entrée des menus : propriétaire, « Partager » (le choix) ; les autres,
// « Personnes » (qui partage, en lecture). withPeople : faux quand l'écran a
// déjà son propre bouton « Personnes » (barre d'une note ouverte).
export function shareEntry({ owner, withPeople = true }) {
  if (owner) return { icon: 'users', label: t('partage.menu.partager') };
  return withPeople ? { icon: 'users', label: t('partage.menu.personnes') } : null;
}

// Personnes (comptes actifs) avec qui c'est partagé, hors moi : « Léa »,
// « Léa et Zoé », « Hugo, Léa et Zoé », puis « Hugo, Léa et 2 autres
// personnes » ;
// personne : « Seulement vous ».
export function peopleSummary(members, meId) {
  const names = (members ?? [])
    .filter((m) => m.id !== meId && m.active !== false)
    .map((m) => m.displayName)
    .sort((a, b) => compareText(a, b, { sensitivity: 'base' }));
  if (!names.length) return t('partage.choix.personnes.aucune');
  if (names.length <= 3) return namesList(names);
  return namesList([...names.slice(0, 2), t('partage.choix.personnes.autres', { count: names.length - 2 })]);
}

// Temps qui reste avant l'expiration : « expire dans 6 jours »,
// « expire dans 5 heures », « expire dans 12 minutes » (inLine :
// « Expire dans… », en début de ligne de la feuille des liens)
const SOON_TEXTS = {
  days: 'partage.choix.lien.jours', hours: 'partage.choix.lien.heures', minutes: 'partage.choix.lien.minutes', soon: 'partage.choix.lien.bientot',
};
const LINE_TEXTS = {
  days: 'partage.liens.expire.jours', hours: 'partage.liens.expire.heures', minutes: 'partage.liens.expire.minutes', soon: 'partage.liens.expire.bientot',
};
function expiresIn(left, texts = SOON_TEXTS) {
  if (left >= 48 * HOUR) return t(texts.days, { count: Math.round(left / DAY) });
  if (left >= 2 * HOUR) return t(texts.hours, { count: Math.round(left / HOUR) });
  if (left >= MINUTE) return t(texts.minutes, { count: Math.ceil(left / MINUTE) });
  return t(texts.soon);
}

// La liste ou la note a-t-elle au moins un lien en cours ? publicLink :
// { count, expiresAt, until } (server/shares.js linksBadge) ou null ;
// until : la fin du dernier lien, null si l'un d'eux est sans limite.
// L'heure du téléphone revérifie l'expiration (le serveur la contrôle de
// toute façon à chaque visite).
export function linksActive(publicLink, now = Date.now()) {
  if (!publicLink || !(publicLink.count > 0)) return false;
  return publicLink.until === null || Date.parse(publicLink.until) > now;
}

// État des liens temporaires : { active, text }. Un seul lien : le texte
// d'avant (« Lien actif · expire dans 6 jours », avec « protégé par mot de
// passe » si l'on sait, feuille du lien ouverte pendant cette visite, qu'il
// en demande un ; inconnu : rien n'est dit). Plusieurs : « 3 liens actifs ·
// le premier expire dans 23 heures ».
export function linkSummary(publicLink, { isProtected = false, now = Date.now() } = {}) {
  if (!linksActive(publicLink, now)) return { active: false, text: t('partage.choix.lien.aucun') };
  const left = publicLink.expiresAt ? Date.parse(publicLink.expiresAt) - now : null;
  if (publicLink.count > 1) {
    if (left !== null && left > 0) return { active: true, text: t('partage.choix.liens.premier', { count: publicLink.count, expiry: expiresIn(left) }) };
    return { active: true, text: t('partage.choix.liens.actifs', { count: publicLink.count }) };
  }
  if (left === null) {
    return { active: true, text: isProtected ? t('partage.choix.lien.illimite.motDePasse') : t('partage.choix.lien.illimite') };
  }
  const expiry = expiresIn(left);
  return { active: true, text: isProtected ? t('partage.choix.lien.actif.motDePasse', { expiry }) : t('partage.choix.lien.actif', { expiry }) };
}

// Le lien est-il expiré (heure du téléphone) ?
export const linkExpired = (link, now = Date.now()) => link.expiresAt !== null && Date.parse(link.expiresAt) <= now;

// Jour court : « 8 déc. » (« 8 déc. 2025 » une autre année)
function shortDay(date, now) {
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return formatDate(date, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

// Nom d'un lien : celui choisi, sinon « Lien du 14 déc. » (jour de création)
export function linkName(link, now = Date.now()) {
  if (link.name) return link.name;
  return t('partage.liens.sansNom', { date: shortDay(new Date(link.createdAt), now) });
}

// Deuxième ligne d'un lien : « Expire dans 7 jours · mot de passe »,
// « Sans limite », « Expiré le 10 déc. »
export function linkExpiryLine(link, now = Date.now()) {
  let text;
  if (link.expiresAt === null) text = t('partage.liens.sansLimite');
  else if (linkExpired(link, now)) text = t('partage.liens.expireLe', { date: shortDay(new Date(link.expiresAt), now) });
  else text = expiresIn(Date.parse(link.expiresAt) - now, LINE_TEXTS);
  return link.protected ? t('partage.liens.avecMotDePasse', { text }) : text;
}

// Moment de la dernière ouverture : « à 09:05 » (aujourd'hui ; « aujourd'hui
// à 09:05 » en long), « hier à 18:42 », « le 8 déc. »
export function linkLastOpened(iso, now = Date.now(), { long = false } = {}) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = formatTime(date, { twoDigits: true });
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (date >= today) return long ? t('partage.liens.quand.aujourdhui', { time }) : t('partage.liens.quand.a', { time });
  if (date >= new Date(today.getTime() - DAY)) return t('partage.liens.quand.hier', { time });
  return t('partage.liens.quand.le', { date: shortDay(date, now) });
}

// Troisième ligne d'un lien : « Ouvert 12 fois · hier à 18:42 », « Jamais ouvert »
export function linkOpensLine(link, now = Date.now()) {
  if (!link.opens) return t('partage.liens.jamaisOuvert');
  const opened = t('partage.liens.ouvert', { count: link.opens });
  return link.lastOpenedAt ? `${opened} · ${linkLastOpened(link.lastOpenedAt, now)}` : opened;
}

// Ce que la feuille des personnes envoie : guests, les comptes cochés (hors
// propriétaire) ; rights, le droit choisi pour chacun ; beneficiaryId, le
// compte destinataire d'une liste d'envies (toujours « Peut modifier »).
// Une personne cochée sans droit choisi : « Lecture seule ».
export function membersPayload({ guests, rights, beneficiaryId = null }) {
  const userIds = [...guests];
  const access = Object.fromEntries(userIds.map((id) => [id, id === beneficiaryId ? 'modification' : rights.get(id) ?? 'lecture']));
  return { userIds, access };
}

// Le partage voulu diffère-t-il de l'actuel (members : les personnes reçues
// du serveur, propriétaire compris) ?
export function membersChanged(members, { userIds, access }) {
  const before = new Map((members ?? []).filter((m) => !m.isOwner).map((m) => [m.id, m.access ?? 'modification']));
  return before.size !== userIds.length || userIds.some((id) => before.get(id) !== access[id]);
}
