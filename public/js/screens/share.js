// Contenu de la feuille « Partager par un lien temporaire » : les liens
// publics d'une liste (linkPart) ou d'une note (noteLinkPart, mêmes écrans
// et mêmes mots, seules quelques phrases disent « la note »). La feuille
// elle-même s'ouvre depuis le choix « Partager » du propriétaire
// (share-panel.js, décision du 24 novembre 2026).
//
// Plusieurs liens (décision du 14 décembre 2026, maquettes
// design/liens-publics) : 5 au plus par liste ou par note, chacun avec son
// nom (facultatif, « Lien du 14 déc. » sinon, vu du propriétaire seul), sa
// durée, son mot de passe et son nombre d'ouvertures ; arrêter un lien ne
// coupe pas les autres. Écrans :
// - la feuille des liens (B, E) : une ligne par lien (nom, cadenas,
//   expiration, ouvertures ; lien expiré grisé, qu'on peut prolonger),
//   « Nouveau lien », « 3 liens sur 5 » ; sans lien, le formulaire de
//   création directement (C, comme avant) ;
// - « Nouveau lien » (C) : nom du lien (jamais de curseur automatique),
//   durée, mot de passe ou non ;
// - un lien (D), par-dessus : nom et « Renommer », adresse et copie,
//   ouvertures, expiration et « Changer la durée », mot de passe (montré une
//   seule fois puis masqué), « Arrêter ce lien ».
// Tout passe par le serveur (GET, POST, PATCH, DELETE …/shares) : sans
// réseau, les feuilles sont grisées avec « Indisponible hors ligne ».

import { refreshData } from '../app.js';
import { get, post, patch, del, errorMessage, NetworkError } from '../api.js';
import { h, icon, replace, field } from '../dom.js';
import { confirmDialog, openSheet, toast } from '../ui.js';
import { dateTimeLabel, timeLeftLabel } from '../format.js';
import { isWishList } from '../list-types.js';
import { linksActive, linkName, linkExpiryLine, linkOpensLine, linkLastOpened, linkExpired } from '../sharing.js';
import { t } from '../i18n.js';

// Liste d'envies : ce que voient les visiteurs, et l'avertissement sur le
// destinataire (partie B : les visiteurs voient quels souhaits sont réservés)
export const wishShareNote = () => t('partage.envies.note');
export const wishShareWarning = () => t('partage.envies.avertissement');

// Durées proposées (fonction : les textes sont lus dans la langue choisie)
const durations = () => [
  { label: t('partage.duree.uneHeure'), hours: 1 },
  { label: t('partage.duree.vingtQuatreHeures'), hours: 24 },
  { label: t('partage.duree.septJours'), hours: 7 * 24 },
  { label: t('partage.duree.trenteJours'), hours: 30 * 24 },
  { label: t('partage.duree.personnalisee'), hours: 'custom' },
  { label: t('partage.duree.illimitee'), hours: null },
];
const DEFAULT_HOURS = 24;
const MAX_HOURS = 365 * 24;
const offlineText = () => t('partage.horsLigne');

// Choix de la durée (grille de six boutons + durée personnalisée).
// Renvoie { element, value } ; value() donne le nombre d'heures, null pour
// « illimitée », ou undefined si la durée personnalisée est invalide.
function durationPicker({ disabled }) {
  let chosen = DEFAULT_HOURS;
  let unit = 'days';
  const number = h('input', { class: 'input', type: 'number', inputmode: 'numeric', autocomplete: 'off', min: '1', step: '1', value: '3', 'aria-label': t('partage.duree.nombre'), disabled });
  const units = [['hours', t('partage.duree.heures')], ['days', t('partage.duree.jours')]].map(([value, label]) => {
    const option = h('button', { class: 'segmented__opt', type: 'button', role: 'radio', disabled }, label);
    option.addEventListener('click', () => {
      unit = value;
      paint();
    });
    return { value, option };
  });
  const custom = field(t('partage.duree.choixPersonnalise'), h('div', { class: 'duration-custom' },
    number, h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': t('partage.duree.unite') }, units.map((u) => u.option))));
  const options = durations().map((duration) => {
    const option = h('button', { class: 'duration__opt', type: 'button', role: 'radio', disabled });
    option.addEventListener('click', () => {
      chosen = duration.hours;
      paint();
    });
    return { duration, option };
  });

  function paint() {
    for (const { duration, option } of options) {
      const on = duration.hours === chosen;
      option.setAttribute('aria-checked', String(on));
      replace(option, on ? icon('check', 'icon--sm') : null, duration.label);
    }
    for (const u of units) u.option.setAttribute('aria-checked', String(u.value === unit));
    custom.field.hidden = chosen !== 'custom';
    custom.setError(null);
  }
  paint();

  return {
    element: [
      h('div', { class: 'field' }, h('span', { class: 'field__label' }, t('partage.duree.titre')),
        h('div', { class: 'duration', role: 'radiogroup', 'aria-label': t('partage.duree.titre') }, options.map((o) => o.option))),
      custom.field,
    ],
    value() {
      if (chosen !== 'custom') return chosen;
      const count = Number(number.value);
      const hours = unit === 'days' ? count * 24 : count;
      if (!Number.isInteger(count) || count < 1 || hours > MAX_HOURS) {
        custom.setError(unit === 'days' ? t('partage.duree.erreur.jours') : t('partage.duree.erreur.heures', { max: MAX_HOURS }));
        return undefined;
      }
      return hours;
    },
  };
}

// Copie un texte ; message si le navigateur refuse (adresse non HTTPS…)
async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast(t('partage.copie.impossible'));
  }
}

// Dernier état connu des liens de chaque liste ou note (sans mot de passe),
// pour montrer les feuilles grisées si le réseau disparaît. Gardé en mémoire
// seulement, le temps de la visite.
const lastKnown = new Map();

// Derniers liens connus (sans mot de passe), ou undefined : le choix
// « Partager » y lit si l'unique lien est protégé par un mot de passe (le
// serveur ne l'envoie pas avec la liste ni la note)
export const knownLinks = (key) => lastKnown.get(key);

// Phrases qui nomment ce qui est partagé : la liste (par défaut) ou la note
const LIST_TEXTS = {
  active: 'partage.lienActif',
  intro: 'partage.liens.intro',
  create: 'partage.liens.nouveau.texte',
  removePassword: 'partage.motDePasse.retirer.texte',
  open: 'partage.sansMotDePasse',
};
const NOTE_TEXTS = {
  active: 'notes.partage.lienActif',
  intro: 'notes.partage.liens.intro',
  create: 'notes.partage.liens.nouveau.texte',
  removePassword: 'notes.partage.motDePasse.retirer.texte',
  open: 'notes.partage.sansMotDePasse',
};

const EXPENSE_TEXTS = {
  active: 'depenses.lien.actif',
  intro: 'depenses.lien.intro',
  create: 'depenses.lien.nouveau.texte',
  removePassword: 'depenses.lien.motDePasse.retirer.texte',
  open: 'depenses.lien.sansMotDePasse',
};

// Liens publics d'un groupe de dépenses : adresse
// /api/expense-groups/<id>/shares, propriétaire seulement
export function expenseLinkPart(group, close) {
  return linkPart({ id: group.id, publicLink: group.publicLink ?? null }, close, {
    url: `/api/expense-groups/${encodeURIComponent(group.id)}/shares`,
    texts: EXPENSE_TEXTS,
    key: `expense:${group.id}`,
    name: group.name,
  });
}

// Liens publics d'une note : adresse /api/notes/<id>/shares, propriétaire
// seulement. name : le titre affiché de la note.
export function noteLinkPart(note, close, name) {
  return linkPart({ id: note.id, publicLink: note.publicLink ?? null }, close, {
    url: `/api/notes/${encodeURIComponent(note.id)}/shares`,
    texts: NOTE_TEXTS,
    key: `note:${note.id}`,
    name,
  });
}

// Grise (ou rend actifs) les boutons et champs d'un morceau d'écran
function setDisabled(element, off) {
  for (const control of element.querySelectorAll('button, input')) control.disabled = off;
}

// Un lien tel qu'on le garde en mémoire : jamais son mot de passe
const withoutPassword = ({ password, ...link }) => link;

// Liens publics d'une liste (feuille « Partager par un lien temporaire »,
// téléphone et ordinateur). close() ferme la feuille qui le contient.
// Renvoie { body, start(), dispose() }. Pour une note : url, texts et key
// (mémoire du dernier état) donnés par noteLinkPart ; name : le nom de ce
// qui est partagé (sous-titre « Lien temporaire de « … » »).
export function linkPart(list, close, { url = `/api/lists/${encodeURIComponent(list.id)}/shares`, texts = LIST_TEXTS, key = list.id, name = list.name } = {}) {
  const body = h('div', { class: 'stack' }, h('p', { class: 'muted' }, t('partage.chargement')));
  let links = lastKnown.get(key) ?? null; // liens selon le serveur (sans mot de passe)
  let loaded = lastKnown.has(key);         // liens déjà reçus du serveur
  let max = 5;                             // plafond donné par le serveur
  let busy = false;
  let closed = false;
  let inlineForm = null;                   // formulaire de création (aucun lien)
  const watchers = new Set();              // feuilles ouvertes par-dessus, redessinées avec celle-ci
  const children = new Set();              // … et fermées avec elle

  const linkUrl = (id) => `${url}/${encodeURIComponent(id)}`;
  const remember = () => lastKnown.set(key, links.map(withoutPassword));
  const redraw = () => {
    draw();
    for (const watcher of watchers) watcher();
  };

  const onOnline = () => load();
  const onOffline = () => redraw();
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  const dispose = () => {
    closed = true;
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    for (const sheet of [...children]) sheet.forceClose();
  };

  // Les liens, relus sur le serveur. quiet : sans message (ce qui était
  // ouvert vient de disparaître, la feuille se ferme seulement)
  async function load({ quiet = false } = {}) {
    if (!navigator.onLine) return redraw();
    try {
      const result = await get(url);
      links = result.shares;
      max = result.max ?? max;
      loaded = true;
      remember();
    } catch (error) {
      if (!(error instanceof NetworkError)) {
        if (!quiet) toast(errorMessage(error));
        close();
        return;
      }
    }
    redraw();
  }

  // Envoie une demande au serveur ; apply(result) met à jour les liens
  // gardés ; renvoie la réponse, ou null en cas d'échec (message montré)
  async function act(request, { done, apply } = {}) {
    if (busy) return null;
    busy = true;
    redraw();
    try {
      const result = await request();
      apply?.(result);
      if (links) remember();
      if (done) toast(done);
      refreshData({ quiet: true }); // icône « lien » de Listes et des notes
      return result;
    } catch (error) {
      toast(errorMessage(error));
      // Lien arrêté ailleurs, liste ou note supprimée : on relit
      if (error.status === 404 || error.status === 409) load({ quiet: true });
      return null;
    } finally {
      busy = false;
      redraw();
    }
  }
  const replaceLink = (share) => {
    links = links.map((link) => (link.id === share.id ? withoutPassword(share) : link));
  };

  const offlineNote = () => h('p', { class: 'note', role: 'status' }, icon('cloud-off', 'icon--sm'), h('span', {}, offlineText()));
  // Liste d'envies : la phrase d'information, puis l'avertissement sur le
  // destinataire qui ouvrirait le lien sans être connecté
  const wishNotes = () => (isWishList(list)
    ? [h('p', { class: 'note', id: 'share-wish-note' }, icon('gift', 'icon--sm'), h('span', {}, wishShareNote())),
      h('p', { class: 'note note--danger', id: 'share-wish-warning', role: 'note' }, icon('alert', 'icon--sm'), h('span', {}, wishShareWarning()))]
    : null);

  function draw() {
    if (closed) return;
    const offline = !navigator.onLine;
    if (!loaded && !offline) return; // chargement en cours
    // Hors ligne sans état connu, mais la liste a un lien : on le dit seulement
    if (!loaded && linksActive(list.publicLink)) {
      replace(body, offlineNote(), h('p', { class: 'muted' }, t(texts.active)));
      return;
    }
    if (loaded && links.length) {
      inlineForm = null;
      replace(body, listView(offline));
      return;
    }
    // Aucun lien : le formulaire de création, directement (gardé d'un
    // dessin à l'autre : ce qui est tapé ne se perd pas)
    inlineForm ??= createForm((share) => openLink(share.id, share.password));
    inlineForm.paint(offline);
    if (!body.contains(inlineForm.element)) replace(body, inlineForm.element);
  }

  // --- Les liens (maquettes B et E) ---
  function listView(offline) {
    const off = offline || busy;
    const full = links.length >= max;
    const rows = links.map((link) => {
      const expired = linkExpired(link);
      return h('button', { class: `row tap share-link${expired ? ' share-link--expired' : ''}`, type: 'button', 'aria-haspopup': 'dialog', onClick: () => openLink(link.id) },
        h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(expired ? 'link-off' : 'link')),
        h('span', { class: 'row__body' },
          h('span', { class: 'row__title' }, linkName(link), link.protected ? [' ', icon('lock', 'icon--xs')] : null),
          h('span', { class: 'row__sub' }, linkExpiryLine(link)),
          h('span', { class: 'row__sub share-link__opens' }, icon('eye', 'icon--xs'), h('span', {}, linkOpensLine(link)))),
        icon('chev-r', 'icon--sm'));
    });
    const create = h('button', { class: 'btn btn--primary btn--block', type: 'button', disabled: off || full, onClick: () => openCreate() },
      icon('plus', 'icon--sm'), t('partage.liens.nouveau'));
    return [
      offline ? offlineNote() : null,
      h('p', { class: 'muted' }, t(isWishList(list) ? 'partage.liens.intro.envies' : texts.intro)),
      h('div', { class: 'group share-links' }, rows),
      full ? h('p', { class: 'note', role: 'status' }, icon('alert', 'icon--sm'), h('span', {}, t('partage.liens.plein', { max }))) : null,
      create,
      full ? null : h('p', { class: 'muted share-links__count' }, t('partage.liens.compte', { count: links.length, max })),
    ];
  }

  // --- Création d'un lien (maquette C) : nom, durée, mot de passe ---
  // Renvoie { element, paint(offline) } ; onCreated(share) reçoit le lien
  // créé, avec son mot de passe s'il en a un (montré une seule fois)
  function createForm(onCreated) {
    const nameInput = h('input', { class: 'input', type: 'text', maxlength: '40', autocomplete: 'off', enterkeyhint: 'done', placeholder: t('partage.liens.nom.exemple') });
    const nameField = field(t('partage.liens.nom'), nameInput, { hint: t('partage.liens.nom.aide') });
    const picker = durationPicker({ disabled: false });
    let protect = false;
    const toggle = h('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': 'false', 'aria-label': t('partage.protection') });
    toggle.addEventListener('click', () => {
      protect = !protect;
      toggle.setAttribute('aria-checked', String(protect));
    });
    const create = h('button', { class: 'btn btn--primary btn--block', type: 'button' }, icon('link', 'icon--sm'), t('partage.creer'));
    const submit = async () => {
      const durationHours = picker.value();
      if (durationHours === undefined) return;
      const result = await act(() => post(url, { name: nameInput.value.trim() || null, durationHours, protect }), {
        done: t('partage.cree'),
        apply: (res) => {
          links = [...(links ?? []), withoutPassword(res.share)];
        },
      });
      if (result) onCreated(result.share);
    };
    create.addEventListener('click', submit);
    nameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    });
    const offline = offlineNote();
    const intro = h('p', { class: 'muted' }, t(texts.create));
    const element = h('div', { class: 'stack' },
      offline, intro, wishNotes(), nameField.field, picker.element,
      h('div', { class: 'card' }, h('div', { class: 'row' },
        h('span', { class: 'row__icon' }, icon('lock', 'icon--sm')),
        h('div', { class: 'row__body' },
          h('span', { class: 'row__title' }, t('partage.protection')),
          h('span', { class: 'row__sub' }, t('partage.protection.detail'))),
        toggle)),
      create);
    return {
      element,
      paint(isOffline) {
        offline.hidden = !isOffline;
        intro.hidden = isOffline;
        setDisabled(element, isOffline || busy);
      },
    };
  }

  // Feuille « Nouveau lien », par-dessus les liens
  function openCreate() {
    if (busy || !navigator.onLine) return;
    const form = createForm((share) => {
      sheet.forceClose();
      openLink(share.id, share.password);
    });
    const watcher = () => form.paint(!navigator.onLine);
    const sheet = openSheet({
      title: t('partage.liens.nouveau'),
      sub: name,
      content: form.element,
      scroll: true,
      pc: 'modal',
      size: 'sm',
      onClose: () => {
        watchers.delete(watcher);
        children.delete(sheet);
      },
    });
    watchers.add(watcher);
    children.add(sheet);
    watcher();
  }

  // --- Un lien (maquette D), par-dessus les liens ---
  // password : le mot de passe tout juste créé, montré une seule fois
  function openLink(id, password = null) {
    let shown = password;
    let editingDuration = false;
    const content = h('div', { class: 'stack' });
    const start = links?.find((link) => link.id === id);
    if (!start) return;

    function paint() {
      const link = links?.find((one) => one.id === id);
      if (!link) {
        sheet.forceClose(); // arrêté (ici ou ailleurs)
        return;
      }
      sheet.panel.querySelector('.sheet__title, .pc-panel__title').textContent = linkName(link);
      replace(content, detailView(link));
    }

    function detailView(link) {
      const offline = !navigator.onLine;
      const off = offline || busy;
      const shareUrl = linkUrl(link.id);
      const button = (iconName, label, onClick, kind = 'btn--secondary') => {
        const el = h('button', { class: `btn ${kind} btn--block`, type: 'button', disabled: off }, icon(iconName, 'icon--sm'), label);
        el.addEventListener('click', onClick);
        return el;
      };
      const shownUrl = link.url?.replace(/^https?:\/\//, '') ?? '';

      // Nom du lien et « Renommer »
      const rename = h('button', { class: 'btn btn--secondary btn--sm', type: 'button', disabled: off, onClick: () => openRename(link) },
        icon('pencil', 'icon--sm'), t('partage.liens.renommer'));
      const nameCard = h('div', { class: 'card' }, h('div', { class: 'row share-link__name' },
        h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('tag', 'icon--sm')),
        h('span', { class: 'row__body' },
          h('span', { class: 'row__sub' }, t('partage.liens.nom')),
          h('span', { class: 'row__title' }, linkName(link))),
        rename));

      // Ouvertures : « Ouvert 12 fois », « Dernière ouverture hier à 18:42 »
      const opens = h('p', { class: 'expiry' }, icon('eye', 'icon--sm'), h('span', {},
        h('span', { class: 'expiry__title' }, link.opens ? t('partage.liens.ouvert', { count: link.opens }) : t('partage.liens.jamaisOuvert')),
        link.lastOpenedAt
          ? h('span', { class: 'expiry__sub' }, t('partage.liens.derniere', { when: linkLastOpened(link.lastOpenedAt, Date.now(), { long: true }) }))
          : null));

      // Expiration (un lien expiré peut être prolongé : « Changer la durée »)
      let expiry;
      if (link.expiresAt === null) {
        expiry = h('p', { class: 'expiry' }, icon('clock', 'icon--sm'), h('span', {},
          h('span', { class: 'expiry__title' }, t('partage.expiration.aucune')),
          h('span', { class: 'expiry__sub' }, t('partage.expiration.aucune.detail'))));
      } else if (linkExpired(link)) {
        expiry = h('p', { class: 'expiry share-link__ended' }, icon('link-off', 'icon--sm'), h('span', {},
          h('span', { class: 'expiry__title' }, t('partage.liens.expiration.passee', { date: dateTimeLabel(link.expiresAt) })),
          h('span', { class: 'expiry__sub' }, t('partage.liens.expiration.passee.detail'))));
      } else {
        expiry = h('p', { class: 'expiry' }, icon('clock', 'icon--sm'), h('span', {},
          h('span', { class: 'expiry__title' }, t('partage.expiration.date', { date: dateTimeLabel(link.expiresAt) })),
          h('span', { class: 'expiry__sub' }, timeLeftLabel(link.expiresAt))));
      }

      // Changer la durée : la grille s'ouvre sous l'expiration
      let durationPart;
      if (editingDuration) {
        const picker = durationPicker({ disabled: off });
        durationPart = [
          picker.element,
          h('div', { class: 'dialog__actions' },
            button('close', t('partage.annuler'), () => {
              editingDuration = false;
              paint();
            }),
            button('check', t('partage.enregistrer'), async () => {
              const durationHours = picker.value();
              if (durationHours === undefined) return;
              const result = await act(() => patch(shareUrl, { durationHours }), { done: t('partage.duree.changee'), apply: (res) => replaceLink(res.share) });
              if (result) {
                editingDuration = false;
                paint();
              }
            }, 'btn--primary')),
        ];
      } else {
        durationPart = button('clock', t('partage.duree.changer'), () => {
          editingDuration = true;
          paint();
        });
      }

      // Mot de passe : montré une seule fois, puis masqué
      const newPassword = async () => {
        const result = await act(() => patch(shareUrl, { password: 'new' }), { apply: (res) => replaceLink(res.share) });
        if (result) {
          shown = result.share.password ?? null;
          paint();
        }
      };
      let passwordPart;
      if (link.protected) {
        const value = shown
          ? h('div', { class: 'secret__row' },
            h('span', { class: 'secret__value', translate: 'no' }, shown),
            h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => copy(shown, t('partage.motDePasse.copie')) }, icon('copy', 'icon--sm'), t('partage.copier')))
          : h('div', { class: 'secret__row' },
            h('span', { class: 'secret__value secret__value--masked', role: 'img', 'aria-label': t('partage.motDePasse.masque') }, '••••••••••••••••'));
        passwordPart = [
          h('div', { class: 'secret' }, h('p', { class: 'secret__label' }, icon('lock', 'icon--xs'), t('partage.motDePasse')), value),
          shown ? h('p', { class: 'note', role: 'status' }, icon('alert', 'icon--sm'), h('span', {}, t('partage.motDePasse.uneFois'))) : null,
          button('reset', t('partage.motDePasse.nouveau'), async () => {
            const ok = await confirmDialog({
              title: t('partage.motDePasse.nouveau.question'),
              text: t('partage.motDePasse.nouveau.texte'),
              confirmLabel: t('partage.motDePasse.nouveau.confirmer'),
              danger: false,
            });
            if (ok) newPassword();
          }),
          button('lock', t('partage.motDePasse.retirer'), async () => {
            const ok = await confirmDialog({
              title: t('partage.motDePasse.retirer.question'),
              text: t(texts.removePassword),
              confirmLabel: t('partage.motDePasse.retirer.confirmer'),
            });
            if (!ok) return;
            const result = await act(() => patch(shareUrl, { password: 'none' }), { done: t('partage.motDePasse.retire'), apply: (res) => replaceLink(res.share) });
            if (result) {
              shown = null;
              paint();
            }
          }),
        ];
      } else {
        passwordPart = [
          h('p', { class: 'note', role: 'status' }, icon('eye', 'icon--sm'), h('span', {}, t(texts.open))),
          button('lock', t('partage.motDePasse.ajouter'), () => newPassword()),
        ];
      }

      return [
        offline ? offlineNote() : null,
        wishNotes(),
        nameCard,
        // Adresse illisible (clé de Listo changée) : il faut recréer le lien
        link.url
          ? [h('div', { class: 'field' }, h('span', { class: 'field__label' }, t('partage.lien')),
            h('div', { class: 'link-box' }, icon('link', 'icon--sm'), h('span', { class: 'link-box__url', translate: 'no' }, shownUrl))),
          h('button', { class: 'btn btn--primary btn--block', type: 'button', onClick: () => copy(link.url, t('partage.lien.copie')) }, icon('copy', 'icon--sm'), t('partage.lien.copier'))]
          : h('p', { class: 'note note--danger', role: 'status' }, icon('alert', 'icon--sm'), h('span', {}, t('partage.lien.illisible'))),
        opens,
        expiry,
        durationPart,
        passwordPart,
        button('link-off', t('partage.liens.arreter'), async () => {
          const ok = await confirmDialog({
            title: t('partage.liens.arreter.question'),
            text: t('partage.liens.arreter.texte'),
            confirmLabel: t('partage.arreter.confirmer'),
          });
          if (!ok) return;
          await act(() => del(shareUrl), {
            done: t('partage.liens.arrete'),
            apply: () => {
              links = links.filter((one) => one.id !== link.id);
            },
          });
        }, 'btn--danger-outline'),
      ];
    }

    const sheet = openSheet({
      title: linkName(start),
      sub: t('partage.liens.de', { name }),
      content,
      scroll: true,
      pc: 'modal',
      size: 'sm',
      onClose: () => {
        shown = null; // le mot de passe n'est gardé nulle part
        watchers.delete(paint);
        children.delete(sheet);
      },
    });
    watchers.add(paint);
    children.add(sheet);
    paint();
  }

  // « Renommer le lien » : petit formulaire par-dessus le lien (jamais de
  // curseur automatique ; vide = « Lien du … »)
  function openRename(link) {
    const input = h('input', { class: 'input', type: 'text', maxlength: '40', autocomplete: 'off', enterkeyhint: 'done', value: link.name ?? '', placeholder: t('partage.liens.nom.exemple') });
    const nameField = field(t('partage.liens.nom'), input, { hint: t('partage.liens.nom.aide') });
    const save = h('button', { class: 'btn btn--primary', type: 'button' }, t('partage.enregistrer'));
    const submit = async () => {
      if (!navigator.onLine) return toast(offlineText());
      const result = await act(() => patch(linkUrl(link.id), { name: input.value.trim() || null }), { done: t('partage.liens.renomme'), apply: (res) => replaceLink(res.share) });
      if (result) sheet.forceClose();
    };
    save.addEventListener('click', submit);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      }
    });
    const sheet = openSheet({
      title: t('partage.liens.renommer.titre'),
      sub: linkName(link),
      content: [nameField.field, h('div', { class: 'dialog__actions' },
        h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => sheet.close() }, t('partage.annuler')), save)],
      pc: 'modal',
      size: 'sm',
      onClose: () => children.delete(sheet),
    });
    children.add(sheet);
  }

  // load() : premier affichage, une fois la fenêtre ouverte
  return { body, start: () => load(), dispose };
}
