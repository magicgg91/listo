// « Exporter en PDF » (menu ⋮ d'une note, carte « Notes : export en PDF »,
// maquettes design/notes-pdf/) : le PDF est fait ici, sur l'appareil, par
// note-pdf.js ; rien n'est envoyé au serveur, hors ligne compris.
//
// Téléphone : la feuille de partage du système (« Enregistrer dans
// Fichiers », envoyer…), quand le navigateur sait partager un fichier ;
// ordinateur (ou navigateur sans partage de fichier) : le fichier est
// téléchargé. Pour tous ceux qui voient la note (« Lecture seule »
// comprise) ; jamais pour une note dans la corbeille ni sur le lien public.

import { notePdf, pdfFileName } from '../note-pdf.js';
import { noteTitle } from '../notes.js';
import { t, formatDate, formatTime } from '../i18n.js';
import { isDesktop } from '../app.js';
import { toast } from '../ui.js';
import { labelsOfNote } from './note-labels.js';

// « Modifiée le 16 décembre 2026 à 14:00 par Léa » (langue du compte)
function metaLine(note) {
  const when = new Date(note.updatedAt ?? note.createdAt ?? '');
  if (Number.isNaN(when.getTime())) return '';
  const date = formatDate(when, { day: 'numeric', month: 'long', year: 'numeric' });
  const time = formatTime(when, { twoDigits: true });
  return note.updatedByName
    ? t('notes.pdf.modifiee.par', { date, time, name: note.updatedByName })
    : t('notes.pdf.modifiee', { date, time });
}

// Le fichier : partagé (téléphone) ou téléchargé
async function deliver(file) {
  if (!isDesktop() && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name.replace(/\.pdf$/, '') });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return; // la personne a fermé la feuille
      // Partage impossible : le téléchargement prend le relais
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  toast(t('notes.pdf.telecharge', { name: file.name }), { low: true });
}

// La note en PDF. current : le titre et le texte affichés par la note
// ouverte ({ title, body }), pas encore enregistrés peut-être ; sinon ceux
// de la note.
export async function exportNotePdf(note, current = null) {
  try {
    const title = current?.title ?? note.title ?? '';
    const body = current?.body ?? note.body ?? '';
    const shown = noteTitle({ title, body }) || t('notes.sansTitre');
    const { bytes } = notePdf({
      title: title.trim(),
      body,
      meta: metaLine(note),
      labels: labelsOfNote(note).map((label) => ({ name: label.name, color: label.color })),
      pageLabel: (n, total) => t('notes.pdf.page', { n, total }),
      docTitle: shown,
    });
    const file = new File([bytes], pdfFileName(shown, t('notes.pdf.fichier')), { type: 'application/pdf' });
    await deliver(file);
  } catch {
    toast(t('notes.pdf.erreur'));
  }
}
