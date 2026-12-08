// Photos d'une carte de projet (8 décembre 2026, migration 60 ; kit 16.71).
//
// Section « Photos · 3 » de la carte ouverte (téléphone et fenêtre de
// l'ordinateur), juste après la description : les vignettes carrées, trois
// par ligne sur le téléphone, quatre sur l'ordinateur, puis la case
// « Ajouter » en pointillés (pour qui peut modifier la carte, tant qu'il y a
// moins de 10 photos ; ensuite une phrase le dit). Un appui sur une vignette
// ouvre la photo en plein écran (openGallery, ui.js) : « Photo 2 sur 3 »,
// qui l'a ajoutée et quand, menu ⋮ (« Enregistrer sur l'appareil »,
// « Retirer la photo » pour qui peut modifier la carte), glisser de côté
// ou flèches pour passer à la suivante.
//
// Une photo est réduite sur le téléphone (photo.js : 1 280 pixels, JPEG,
// métadonnées retirées par le dessin), puis gardée dans la file d'attente :
// sans réseau, elle s'affiche tout de suite avec « En attente » et part au
// retour du réseau (project-actions.js). Le serveur la contrôle encore.
//
// Rien n'est montré à quelqu'un qui ne peut pas modifier la carte et qui
// n'a aucune photo à voir : la section disparaît.

import { h, icon, replace } from '../dom.js';
import { t } from '../i18n.js';
import { app } from '../app.js';
import { openGallery, confirmDialog } from '../ui.js';
import { errorMessage } from '../api.js';
import { relativeTime } from '../format.js';
import { shrinkPhoto, PhotoError, createImagePicker } from '../photo.js';
import { PHOTOS_PER_CARD_MAX } from '../projects.js';
import { myCardRights } from '../project-store.js';
import * as projectActions from '../project-actions.js';

// getFound() : { card, project } à jour, ou null (carte disparue)
export function cardPhotosPart({ getFound }) {
  let busy = false;
  let gallery = null;
  const grid = h('div', { class: 'kphotos' });
  const status = h('p', { class: 'field__hint', role: 'status', hidden: true });
  const error = h('p', { class: 'field__error', role: 'alert', hidden: true });
  const full = h('p', { class: 'kphotos__full', hidden: true });
  const count = h('span', { class: 'kcount', hidden: true });
  const picker = createImagePicker((file) => sendPhoto(file), { title: t('projets.photo.choisir') });
  const el = h('section', { class: 'kc__block kc__photos', 'aria-label': t('projets.photos') },
    h('h2', { class: 'kc__section' }, t('projets.photos'), count),
    grid, full, status, error, picker.input);

  const canEdit = (found) => Boolean(found) && myCardRights(app.data, found.card, app.user).edit;
  const photosOf = (found) => found?.card.photos ?? [];

  function draw() {
    const found = getFound();
    const photos = photosOf(found);
    const can = canEdit(found);
    el.hidden = !found || (!photos.length && !can);
    count.textContent = String(photos.length);
    count.hidden = !photos.length;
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
    const room = photos.length < PHOTOS_PER_CARD_MAX;
    const add = can && room
      ? picker.button({ class: 'kphoto kphoto--add', 'aria-label': t('projets.photo.ajouter.label'), disabled: busy }, icon('camera'), t('projets.photo.ajouter'))
      : null;
    replace(grid, tiles, add);
    grid.hidden = !tiles.length && !add;
    full.textContent = t('projets.photo.limite', { max: PHOTOS_PER_CARD_MAX });
    full.hidden = !can || room;
    status.textContent = busy ? t('projets.photo.preparation') : '';
    status.hidden = !busy;
    gallery?.redraw();
  }

  // Photo prise ou choisie : réduite ici, puis mise en file d'attente
  async function sendPhoto(file) {
    const found = getFound();
    if (!canEdit(found) || busy) return;
    error.hidden = true;
    busy = true;
    draw();
    try {
      const jpeg = await shrinkPhoto(file);
      const now = getFound();
      if (!canEdit(now) || photosOf(now).length >= PHOTOS_PER_CARD_MAX) throw new PhotoError(t('ops.photosCarteLimite', { max: PHOTOS_PER_CARD_MAX }));
      await projectActions.addCardPhoto(now.card.id, jpeg);
    } catch (err) {
      error.textContent = err instanceof PhotoError ? err.message : errorMessage(err);
      error.hidden = false;
    }
    busy = false;
    draw();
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
  return { el, draw };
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
