// Pièces jointes d'une carte de projet : photos et liens réunis dans une
// seule section (maquette B du 9 décembre 2026, « carte plus compacte » ;
// kit 16.71 et 16.72). Photos : 8 décembre 2026, migration 60.
//
// Section « Pièces jointes · 5 » de la carte ouverte (téléphone et partie
// gauche de la fenêtre de l'ordinateur), juste après la description :
// - un seul bouton « + Ajouter » à côté du titre, pour qui peut modifier la
//   carte : un menu « Photo » (le choix d'image partagé, photo.js) et
//   « Lien », chacun tant que sa limite n'est pas atteinte (10 photos,
//   20 liens) ;
// - les vignettes des photos, carrées, à la suite ; un appui ouvre la photo
//   en plein écran (openGallery, ui.js) : « Photo 2 sur 3 », qui l'a
//   ajoutée et quand, menu ⋮ (« Enregistrer sur l'appareil », « Retirer la
//   photo » pour qui peut modifier la carte), glisser de côté ou flèches ;
// - les liens en pastilles (.kchip) : le titre (ou l'adresse courte) ouvre
//   le lien dans un nouvel onglet ; ⋮ : « Modifier le lien », « Copier
//   l'adresse », « Retirer ».
//
// Une photo est réduite sur le téléphone (photo.js : 1 280 pixels, JPEG,
// métadonnées retirées par le dessin), puis gardée dans la file d'attente :
// sans réseau, elle s'affiche tout de suite avec « En attente » et part au
// retour du réseau (project-actions.js). Le serveur la contrôle encore.
//
// Fichiers joints (29 décembre 2026, migration 78 ; kit 17.04) : tout type,
// 10 Mo et 20 par carte, entre les photos et les liens. « Fichier » dans
// « + Ajouter » (grisé hors ligne : un fichier part tout de suite, jamais
// dans la file d'attente) ; une ligne par fichier (nom, famille, taille,
// qui et quand) ; un appui l'ouvre : un texte ou un script dans une feuille
// (texte brut, textContent), un PDF dans le lecteur du navigateur, le reste
// est téléchargé ; ⋮ : « Voir », « Télécharger », « Retirer le fichier ».
//
// Rien n'est montré à quelqu'un qui ne peut pas modifier la carte et qui
// n'a ni photo, ni fichier, ni lien à voir : la section disparaît.

import { h, icon, iconButton, asMenuButton, replace } from '../dom.js';
import { t } from '../i18n.js';
import { app } from '../app.js';
import { openGallery, confirmDialog, openMenu, openSheet } from '../ui.js';
import { errorMessage, cardFileUrl, cardFilePdfUrl } from '../api.js';
import { relativeTime } from '../format.js';
import { shrinkPhoto, PhotoError, createImagePicker } from '../photo.js';
import {
  PHOTOS_PER_CARD_MAX, LINKS_PER_CARD_MAX, cleanLinkUrl, FILES_PER_CARD_MAX, CARD_FILE_MAX_BYTES, cleanFileName, fileExtension, fileFamily,
  canPreviewText, canOpenPdf,
} from '../projects.js';
import { sizeText } from '../export-summary.js';
import { myCardRights } from '../project-store.js';
import * as projectActions from '../project-actions.js';

// Adresse courte d'un lien : sans « https:// » ni « / » final
export const shortUrl = (url) => url.replace(/^https?:\/\//i, '').replace(/\/$/, '');

// getFound() : { card, project } à jour, ou null (carte disparue)
// links : gestes des liens, fournis par project-card.js (feuille d'un lien,
// copie de l'adresse, retrait) : add(cardId), edit(cardId, link),
// copy(url), remove(cardId, linkId)
export function cardAttachmentsPart({ getFound, links: linkActions }) {
  let busy = false;
  let gallery = null;
  const grid = h('div', { class: 'kphotos' });
  const chips = h('div', { class: 'kchips' });
  const status = h('p', { class: 'field__hint', role: 'status', hidden: true });
  const error = h('p', { class: 'field__error', role: 'alert', hidden: true });
  const full = h('p', { class: 'kphotos__full', hidden: true });
  const count = h('span', { class: 'kcount', hidden: true });
  const picker = createImagePicker((file) => sendPhoto(file), { title: t('projets.photo.choisir') });
  // Fichiers joints : la liste, l'envoi en cours ({ name, progress }), le choix
  const filesBox = h('div', { class: 'kfiles' });
  let sending = null;
  const fileInput = h('input', { type: 'file', class: 'visually-hidden', tabindex: '-1', 'aria-hidden': 'true', onChange: () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) sendFile(file);
  } });
  const addLabel = t('projets.piecesJointes.ajouter.label');
  const add = h('button', { class: 'kadd', type: 'button', 'aria-label': addLabel, 'aria-haspopup': 'menu', 'aria-expanded': 'false', onClick: () => openAddMenu() },
    icon('plus'), t('projets.piecesJointes.ajouter'));
  const el = h('section', { class: 'kc__block kc__attach', 'aria-label': t('projets.piecesJointes') },
    h('div', { class: 'kc__sectionbar' }, h('h2', { class: 'kc__section' }, t('projets.piecesJointes'), count), add),
    grid, filesBox, chips, full, status, error, picker.input, fileInput);

  const canEdit = (found) => Boolean(found) && myCardRights(app.data, found.card, app.user).edit;
  const photosOf = (found) => found?.card.photos ?? [];
  const linksOf = (found) => found?.card.links ?? [];
  const filesOf = (found) => found?.card.files ?? [];

  // Ce que « + Ajouter » propose : une photo, un lien (selon les limites)
  function addChoices(found) {
    if (!canEdit(found) || busy) return [];
    const choices = [];
    // Photo : le composant partagé (photo.js) ; sur Android, il propose
    // lui-même de prendre une photo ou d'en choisir une
    if (photosOf(found).length < PHOTOS_PER_CARD_MAX) {
      choices.push({ icon: 'camera', label: t('projets.piecesJointes.photo'), onSelect: () => picker.open() });
    }
    // Fichier : réseau nécessaire (grisé hors ligne)
    if (filesOf(found).length < FILES_PER_CARD_MAX) {
      const offline = !navigator.onLine;
      choices.push({
        icon: 'file',
        label: t('projets.piecesJointes.fichier'),
        disabled: offline,
        after: offline ? h('span', { class: 'menu__hint' }, t('projets.fichier.horsLigne')) : null,
        onSelect: () => fileInput.click(),
      });
    }
    if (linksOf(found).length < LINKS_PER_CARD_MAX) {
      choices.push({ icon: 'link', label: t('projets.piecesJointes.lien'), onSelect: () => linkActions.add(found.card.id) });
    }
    return choices;
  }

  function openAddMenu() {
    const choices = addChoices(getFound());
    if (choices.length) openMenu(choices, { label: addLabel, anchor: add });
  }

  // Une pastille par lien : le titre ouvre le lien, ⋮ ses actions
  function linkChip(found, link, can) {
    const url = cleanLinkUrl(link.url); // revérifiée avant d'en faire un lien
    const shown = link.title || shortUrl(link.url);
    const menuLabel = t('projets.lien.actions', { name: shown });
    const menu = iconButton('more', menuLabel, () => openMenu([
      can ? { icon: 'pencil', label: t('projets.lien.modifier'), onSelect: () => linkActions.edit(found.card.id, link) } : null,
      { icon: 'copy', label: t('projets.lien.copier'), onSelect: () => linkActions.copy(link.url) },
      can ? { icon: 'trash', label: t('projets.lien.retirer'), danger: true, separated: true, onSelect: () => linkActions.remove(found.card.id, link.id) } : null,
    ].filter(Boolean), { label: menuLabel, anchor: menu }), 'kchip__more');
    asMenuButton(menu);
    const text = h('span', { class: 'kchip__text' }, shown);
    return h('span', { class: 'kchip' },
      url
        ? h('a', { class: 'kchip__link', href: url, target: '_blank', rel: 'noopener noreferrer', title: shortUrl(link.url) }, icon('link'), text)
        : h('span', { class: 'kchip__link' }, icon('link'), text),
      menu);
  }

  // --- Fichiers joints ---

  // Une ligne par fichier : l'ouvrir (feuille, lecteur PDF ou
  // téléchargement), ⋮ ses actions
  function fileRow(found, file, can) {
    const ext = fileExtension(file.name);
    const menuLabel = t('projets.fichier.actions', { name: file.name });
    const menu = iconButton('more', menuLabel, () => openMenu([
      canPreviewText(file) || canOpenPdf(file) ? { icon: 'eye', label: t('projets.fichier.voir'), onSelect: () => openFile(found.card.id, file) } : null,
      { icon: 'download', label: t('projets.fichier.telecharger'), onSelect: () => download(found.card.id, file) },
      can ? { icon: 'trash', label: t('projets.fichier.retirer'), danger: true, separated: true, onSelect: () => removeFile(found.card.id, file) } : null,
    ].filter(Boolean), { label: menuLabel, anchor: menu }), 'kfile__more');
    asMenuButton(menu);
    return h('div', { class: 'kfile' },
      h('button', { class: 'kfile__open', type: 'button', onClick: () => openFile(found.card.id, file) },
        fileIcon(ext),
        h('span', { class: 'kfile__body' },
          h('span', { class: 'kfile__name' }, file.name),
          h('span', { class: 'kfile__sub' }, fileSub(file)))),
      menu);
  }

  // Ligne de l'envoi en cours : « Envoi… 45 % » et une barre
  function sendingRow() {
    const percent = Math.round((sending.progress ?? 0) * 100);
    const fill = h('span');
    fill.style.width = `${percent}%`; // (propriété, jamais d'attribut style : CSP)
    return h('div', { class: 'kfile is-sending', role: 'status' },
      h('span', { class: 'kfile__open' },
        fileIcon(fileExtension(sending.name)),
        h('span', { class: 'kfile__body' },
          h('span', { class: 'kfile__name' }, sending.name),
          h('span', { class: 'kfile__sub' }, t('projets.fichier.envoi', { percent })),
          h('span', { class: 'kfile__bar', 'aria-hidden': 'true' }, fill))));
  }

  // Un appui : un texte (1 Mo au plus) dans une feuille, un PDF dans le
  // lecteur du navigateur, sinon le téléchargement
  function openFile(cardId, file) {
    if (canPreviewText(file)) return previewText(cardId, file);
    if (canOpenPdf(file)) return window.open(cardFilePdfUrl(cardId, file.id), '_blank', 'noopener');
    return download(cardId, file);
  }

  async function previewText(cardId, file) {
    const text = h('pre', { class: 'kfile-text', tabindex: '0', 'aria-label': file.name }, t('projets.fichier.chargement'));
    openSheet({
      title: file.name,
      sub: fileSub(file),
      content: [text],
      scroll: true,
      size: 'lg',
      tools: [iconButton('download', t('projets.fichier.telecharger'), () => download(cardId, file))],
    });
    try {
      const response = await fetch(cardFileUrl(cardId, file.id), { credentials: 'same-origin' });
      if (!response.ok) throw new Error(String(response.status));
      text.textContent = new TextDecoder('utf-8').decode(await response.arrayBuffer()).replace(/^\uFEFF/, '');
    } catch {
      text.textContent = navigator.onLine ? t('projets.fichier.illisible') : t('projets.fichier.horsLigne.voir');
    }
  }

  function download(cardId, file) {
    const link = h('a', { href: cardFileUrl(cardId, file.id), download: file.name, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
  }

  async function removeFile(cardId, file) {
    const ok = await confirmDialog({ title: t('projets.fichier.retirer.question', { name: file.name }), text: t('projets.fichier.retirer.texte'), confirmLabel: t('projets.fichier.retirer.ok') });
    if (!ok) return;
    try {
      await projectActions.removeCardFile(cardId, file.id);
    } catch (err) {
      error.textContent = errorMessage(err);
      error.hidden = false;
    }
    draw();
  }

  // Fichier choisi : refusé ici s'il dépasse 10 Mo, sinon envoyé tout de suite
  async function sendFile(file) {
    const found = getFound();
    if (!canEdit(found) || sending) return;
    error.hidden = true;
    const name = cleanFileName(file.name) ?? t('projets.fichier.sansNom');
    if (file.size > CARD_FILE_MAX_BYTES) {
      error.textContent = t('projets.fichier.tropLourd', { name });
      error.hidden = false;
      return;
    }
    if (file.size === 0) {
      error.textContent = t('ops.fichierVide');
      error.hidden = false;
      return;
    }
    if (!navigator.onLine) {
      error.textContent = t('projets.fichier.horsLigne.envoi');
      error.hidden = false;
      return;
    }
    sending = { name, progress: 0 };
    draw();
    try {
      await projectActions.addCardFile(found.card.id, file, name, (progress) => {
        if (!sending) return;
        sending.progress = progress;
        draw();
      });
    } catch (err) {
      error.textContent = errorMessage(err);
      error.hidden = false;
    }
    sending = null;
    draw();
  }

  function draw() {
    const found = getFound();
    const photos = photosOf(found);
    const links = linksOf(found);
    const files = filesOf(found);
    const can = canEdit(found);
    el.hidden = !found || (!photos.length && !links.length && !files.length && !can && !sending);
    const rows = found ? files.map((file) => fileRow(found, file, can)) : [];
    if (sending) rows.push(sendingRow());
    replace(filesBox, rows);
    filesBox.hidden = !rows.length;
    const total = photos.length + files.length + links.length;
    count.textContent = String(total);
    count.hidden = !total;
    add.hidden = !addChoices(found).length;
    add.disabled = busy || Boolean(sending);
    const tiles = photos.map((photo, index) => {
      const waiting = Boolean(photo.localSeq);
      return h('button', {
        class: `kphoto${waiting ? ' is-waiting' : ''}`,
        type: 'button',
        'aria-label': waiting ? t('projets.photo.ouvrir.attente', { n: index + 1 }) : t('projets.photo.ouvrir', { n: index + 1 }),
        onClick: () => openViewer(index),
      },
      h('img', { class: 'photo', src: projectActions.cardPhotoSrc(found.card.id, photo), alt: '', loading: 'lazy' }),
      waiting ? h('span', { class: 'kphoto__wait', 'aria-hidden': 'true' }, icon('cloud-off'), t('projets.photo.enAttente')) : null);
    });
    replace(grid, tiles);
    grid.hidden = !tiles.length;
    replace(chips, found ? links.map((link) => linkChip(found, link, can)) : null);
    chips.hidden = !links.length;
    full.textContent = t('projets.photo.limite', { max: PHOTOS_PER_CARD_MAX });
    full.hidden = !can || photos.length < PHOTOS_PER_CARD_MAX;
    status.textContent = busy ? t('projets.photo.preparation') : '';
    status.hidden = !busy;
    gallery?.redraw();
  }

  // Photo prise, choisie ou collée : réduite ici, puis mise en file
  // d'attente. Renvoie l'identifiant de la photo ajoutée, ou null (erreur
  // écrite sous les pièces jointes).
  async function sendPhoto(file) {
    const found = getFound();
    if (!canEdit(found) || busy) return null;
    error.hidden = true;
    busy = true;
    draw();
    let photoId = null;
    try {
      const jpeg = await shrinkPhoto(file);
      const now = getFound();
      if (!canEdit(now) || photosOf(now).length >= PHOTOS_PER_CARD_MAX) throw new PhotoError(t('ops.photosCarteLimite', { max: PHOTOS_PER_CARD_MAX }));
      photoId = await projectActions.addCardPhoto(now.card.id, jpeg);
    } catch (err) {
      error.textContent = err instanceof PhotoError ? err.message : errorMessage(err);
      error.hidden = false;
    }
    busy = false;
    draw();
    return photoId;
  }

  // --- Plein écran ---
  function openViewer(index) {
    const cardId = getFound()?.card.id;
    if (!cardId) return;
    const described = () => {
      const found = getFound();
      if (!found || found.card.id !== cardId) return [];
      return photosOf(found).map((photo) => ({
        id: photo.id,
        photo,
        src: projectActions.cardPhotoSrc(cardId, photo),
        alt: t('projets.photo.alt', { title: found.card.title }),
        caption: captionOf(photo),
      }));
    };
    gallery = openGallery({
      photos: described,
      index,
      menuFor: (shown) => {
        const found = getFound();
        return [
          { icon: 'arrow-down', label: t('projets.photo.enregistrer'), onSelect: () => saveToDevice(shown.src) },
          canEdit(found) ? { icon: 'trash', label: t('projets.photo.retirer'), danger: true, separated: true, onSelect: () => removePhoto(cardId, shown.id) } : null,
        ].filter(Boolean);
      },
      onClose: () => { gallery = null; },
    });
  }

  async function removePhoto(cardId, photoId) {
    const ok = await confirmDialog({ title: t('projets.photo.retirer.question'), text: t('projets.photo.retirer.texte'), confirmLabel: t('projets.photo.retirer.ok') });
    if (!ok) return;
    try {
      await projectActions.removeCardPhoto(cardId, photoId);
    } catch (err) {
      error.textContent = errorMessage(err);
      error.hidden = false;
    }
    draw();
  }

  draw();
  // addPhoto : une image collée dans la carte ouverte (ordinateur)
  return { el, draw, addPhoto: (file) => sendPhoto(file) };
}

// Pictogramme d'un fichier : la feuille et son extension (« PDF », « SH »…)
function fileIcon(ext) {
  return h('span', { class: 'kfile__icon', 'aria-hidden': 'true' }, icon('file'), ext ? h('span', { class: 'kfile__ext' }, ext.slice(0, 4).toUpperCase()) : null);
}

// « PDF · 1,2 Mo · Gabriel, il y a 2 h »
const FAMILY_KEYS = { pdf: 'projets.fichier.famille.pdf', script: 'projets.fichier.famille.script', text: 'projets.fichier.famille.texte', other: 'projets.fichier.famille.autre' };
function fileSub(file) {
  const family = t(FAMILY_KEYS[fileFamily(file)]);
  const size = sizeText(file.bytes);
  const when = file.at ? relativeTime(file.at) : '';
  if (file.byName) return t('projets.fichier.sous', { family, size, name: file.byName, when });
  return t('projets.fichier.sous.anonyme', { family, size, when });
}

// « Ajoutée par Léa · il y a 5 min » ; une photo pas encore envoyée : « En
// attente d'envoi »
function captionOf(photo) {
  if (photo.localSeq) return t('projets.photo.legende.attente');
  const when = photo.at ? relativeTime(photo.at) : '';
  if (photo.byName) return t('projets.photo.legende', { name: photo.byName, when });
  return t('projets.photo.legende.anonyme', { when });
}

// « Enregistrer sur l'appareil » : un lien de téléchargement de la même
// adresse (même site), ouvert dans l'appui
function saveToDevice(src) {
  const link = h('a', { href: src, download: t('projets.photo.nomFichier'), hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
}
