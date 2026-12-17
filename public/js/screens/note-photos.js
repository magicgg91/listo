// Photos jointes à une note (16 décembre 2026, migration 73 ; maquettes
// design/notes-photos, version B ; kit 16.95).
//
// Bande fixe en bas de la note, « Photos (5/10) » puis les vignettes
// carrées à la suite, qui défilent de côté ; pour qui peut modifier la note
// (propriétaire et « Peut modifier »), une case « + » en pointillés au bout,
// tant qu'il reste de la place (10 photos). Téléphone : au-dessus de la
// barre de mise en forme, cachée pendant la saisie (place du clavier) ;
// ordinateur : en bas de la colonne de la note. Une note sans photo n'a pas
// de bande : la première s'ajoute par le menu ⋮, « Ajouter une photo ».
//
// Un appui sur une vignette ouvre la photo en plein écran (openGallery,
// ui.js) : « Photo 2 sur 3 », qui l'a ajoutée et quand, menu ⋮
// (« Enregistrer sur l'appareil » pour tous, « Retirer la photo » pour qui
// peut modifier la note, après confirmation).
//
// Une photo est réduite sur le téléphone (photo.js : 1 280 pixels, JPEG,
// métadonnées retirées par le dessin), puis gardée dans la file d'attente :
// sans réseau, elle s'affiche tout de suite avec « En attente » et part au
// retour du réseau (actions.js). Le serveur la contrôle encore.

import { h, icon, replace } from '../dom.js';
import { t } from '../i18n.js';
import { openGallery, confirmDialog } from '../ui.js';
import { errorMessage } from '../api.js';
import { relativeTime } from '../format.js';
import { shrinkPhoto, PhotoError, createImagePicker } from '../photo.js';
import { PHOTOS_PER_NOTE_MAX, noteTitle } from '../notes.js';
import { canEditNote } from '../store.js';
import * as actions from '../actions.js';

// getNote() : la note à jour, ou null (nouvelle note pas encore créée,
// disparue)
export function notePhotosPart({ getNote }) {
  let busy = false;
  let gallery = null;
  const label = h('p', { class: 'note-photos__label' });
  const strip = h('div', { class: 'note-photos__strip' });
  const status = h('p', { class: 'field__hint', role: 'status', hidden: true });
  const error = h('p', { class: 'field__error', role: 'alert', hidden: true });
  const picker = createImagePicker((file) => sendPhoto(file), { title: t('notes.photo.choisir') });
  const add = h('button', {
    class: 'kphoto note-photos__add', type: 'button', 'aria-label': t('notes.photo.ajouter'),
    onClick: () => openPicker(),
  }, icon('plus'));
  const el = h('section', { class: 'note-photos', 'aria-label': t('notes.photos') }, label, strip, status, error, picker.input);

  const photosOf = (n) => n?.photos ?? [];
  // Peut ajouter ou retirer : propriétaire ou « Peut modifier », note pas
  // dans la corbeille
  const canEdit = (n) => Boolean(n) && !n.deletedAt && canEditNote(n);
  const canAdd = (n) => canEdit(n) && photosOf(n).length < PHOTOS_PER_NOTE_MAX && !busy;

  function draw() {
    const n = getNote();
    const photos = photosOf(n);
    el.hidden = !n || n.deletedAt || (!photos.length && !busy && error.hidden);
    label.textContent = t('notes.photos.nombre', { n: photos.length, max: PHOTOS_PER_NOTE_MAX });
    const tiles = photos.map((photo, index) => {
      const waiting = Boolean(photo.localSeq);
      return h('button', {
        class: `kphoto${waiting ? ' is-waiting' : ''}`,
        type: 'button',
        'aria-label': waiting ? t('notes.photo.ouvrir.attente', { n: index + 1 }) : t('notes.photo.ouvrir', { n: index + 1 }),
        onClick: () => openViewer(index),
      },
      h('img', { class: 'photo', src: actions.notePhotoSrc(n.id, photo), alt: '', loading: 'lazy' }),
      waiting ? h('span', { class: 'kphoto__wait', 'aria-hidden': 'true' }, icon('cloud-off'), t('notes.photo.enAttente')) : null);
    });
    add.hidden = !canAdd(n);
    replace(strip, tiles, add);
    status.textContent = busy ? t('notes.photo.preparation') : '';
    status.hidden = !busy;
    gallery?.redraw();
  }

  // « Ajouter une photo » (menu ⋮ ou case « + ») : le choix d'image partagé
  // (photo.js ; sur Android, il propose lui-même de prendre une photo ou
  // d'en choisir une)
  function openPicker() {
    if (canAdd(getNote())) picker.open();
  }

  // Photo prise ou choisie : réduite ici, puis mise en file d'attente
  async function sendPhoto(file) {
    const n = getNote();
    if (!canEdit(n) || busy) return;
    error.hidden = true;
    busy = true;
    draw();
    try {
      const jpeg = await shrinkPhoto(file);
      const now = getNote();
      if (!canEdit(now) || photosOf(now).length >= PHOTOS_PER_NOTE_MAX) throw new PhotoError(t('ops.photosNoteLimite', { max: PHOTOS_PER_NOTE_MAX }));
      await actions.addNotePhoto(now.id, jpeg);
    } catch (err) {
      error.textContent = err instanceof PhotoError ? err.message : errorMessage(err);
      error.hidden = false;
    }
    busy = false;
    draw();
    // Bande à peine apparue ou déjà longue : la nouvelle photo, au bout, se voit
    strip.scrollLeft = strip.scrollWidth;
  }

  // --- Plein écran ---
  function openViewer(index) {
    const noteId = getNote()?.id;
    if (!noteId) return;
    const described = () => {
      const n = getNote();
      if (!n || n.id !== noteId) return [];
      return photosOf(n).map((photo) => ({
        id: photo.id,
        photo,
        src: actions.notePhotoSrc(noteId, photo),
        alt: t('notes.photo.alt', { title: noteTitle(n) || t('notes.sansTitre') }),
        caption: captionOf(photo),
      }));
    };
    gallery = openGallery({
      photos: described,
      index,
      menuFor: (shown) => [
        { icon: 'arrow-down', label: t('notes.photo.enregistrer'), onSelect: () => saveToDevice(shown.src) },
        canEdit(getNote()) ? { icon: 'trash', label: t('notes.photo.retirer'), danger: true, separated: true, onSelect: () => removePhoto(noteId, shown.id) } : null,
      ].filter(Boolean),
      onClose: () => { gallery = null; },
    });
  }

  async function removePhoto(noteId, photoId) {
    const ok = await confirmDialog({ title: t('notes.photo.retirer.question'), text: t('notes.photo.retirer.texte'), confirmLabel: t('notes.photo.retirer.ok') });
    if (!ok) return;
    try {
      await actions.removeNotePhoto(noteId, photoId);
    } catch (err) {
      error.textContent = errorMessage(err);
      error.hidden = false;
    }
    draw();
  }

  draw();
  // canAddNow : le menu ⋮ propose « Ajouter une photo » ? ; open : l'ouvre
  return { el, draw, canAddNow: () => canAdd(getNote()), open: openPicker };
}

// « Ajoutée par Léa · il y a 5 min » ; une photo pas encore envoyée : « En
// attente d'envoi »
function captionOf(photo) {
  if (photo.localSeq) return t('notes.photo.legende.attente');
  const when = photo.at ? relativeTime(photo.at) : '';
  if (photo.byName) return t('notes.photo.legende', { name: photo.byName, when });
  return t('notes.photo.legende.anonyme', { when });
}

// « Enregistrer sur l'appareil » : un lien de téléchargement de la même
// adresse (même site), ouvert dans l'appui
function saveToDevice(src) {
  const link = h('a', { href: src, download: t('notes.photo.nomFichier'), hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
}
