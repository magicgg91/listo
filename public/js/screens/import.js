// Page « Importer mes données » (Mon compte › Mes données,
// #/reglages/compte/import ; maquettes design/import-donnees/, décisions
// du propriétaire du 14 décembre 2026).
//
// 1. Ce qui est repris, puis « Choisir le fichier .zip » (le sélecteur de
//    fichiers du téléphone ou de l'ordinateur) ;
// 2. le fichier est envoyé au serveur, qui le lit sans rien écrire
//    (POST /api/me/import/fichier) : l'aperçu montre ce qui sera ajouté, ce
//    qui est déjà là, ce qui est laissé de côté ;
// 3. « Importer » (POST /api/me/import) ; les nouveautés arrivent par la
//    synchronisation habituelle ;
// 4. « Annuler l'import », pendant 15 minutes (POST /api/me/import/annuler).
// Erreurs (pas un export de Listo, fichier abîmé ou trop gros) : message et
// « Choisir un autre fichier ». Hors ligne : bouton grisé.
// Les textes affichés viennent du fichier : textContent seulement (h()).

import { h, icon, replace } from '../dom.js';
import { request, post, errorMessage } from '../api.js';
import { goParent } from '../router.js';
import { onPc } from '../ui.js';
import { t, formatDate } from '../i18n.js';
import { namesText, countsText, projectsText } from '../import-summary.js';
import { sizeText } from '../export-summary.js';
import { topbar, row } from './settings.js';

const KEEP_MS = 15 * 60 * 1000; // « Annuler l'import » : 15 minutes

export function renderImport() {
  const container = h('div', { class: 'screen import' }, topbar(t('import.titre'), goParent));
  const body = h('div', { class: 'body' });
  container.append(body);
  const page = createPage(body);
  page.start();
  return container;
}

// Petites aides d'affichage
const intro = () => h('p', { class: 'page-intro' }, t('import.intro'));
const section = (key) => h('h2', { class: 'section-title' }, t(key));
const note = (iconName, text, { danger = false } = {}) => h('div', { class: danger ? 'note note--danger' : 'note', role: danger ? 'alert' : 'status' },
  icon(iconName, 'icon--sm'), h('p', {}, text));
const action = (...children) => h('div', { class: 'import__action' }, ...children);
// Ligne du fichier, en tête de l'aperçu
const noteFile = (iconName, text) => h('div', { class: 'note import__file', role: 'status' }, icon(iconName, 'icon--sm'), h('p', {}, text));
const hint = (text) => h('p', { class: 'muted import__hint' }, text);

function createPage(body) {
  let file = null;      // le fichier choisi
  let preview = null;   // la réponse du serveur (aperçu, ticket)
  let input = null;

  // Mise en page : une colonne sur le téléphone, deux sur l'ordinateur
  const paint = (left, right = null) => {
    const content = onPc() && right
      ? [intro(), h('div', { class: 'account__cols' }, h('div', { class: 'account__col' }, left), h('div', { class: 'account__col' }, right))]
      : [intro(), left, right];
    replace(body, ...content);
    body.scrollTop = 0;
  };

  // Le sélecteur de fichiers (geste de la personne)
  const choose = () => {
    if (!navigator.onLine) return start();
    input?.remove();
    input = h('input', { class: 'visually-hidden', type: 'file', accept: '.zip,application/zip', tabindex: '-1', 'aria-hidden': 'true' });
    input.addEventListener('change', () => {
      const chosen = input.files?.[0];
      input.remove();
      input = null;
      if (chosen) read(chosen);
    });
    document.body.append(input);
    input.click();
    return undefined;
  };

  // Ce qui est repris (page de départ, erreurs, hors ligne)
  const whatsTaken = () => [
    section('import.repris.titre'),
    h('div', { class: 'group' },
      row({ iconName: 'tasks', title: t('export.contenu.listes.titre'), sub: t('import.repris.listes') }),
      row({ iconName: 'note', title: t('export.contenu.notes.titre'), sub: t('import.repris.notes') }),
      row({ iconName: 'kanban', title: t('export.contenu.projets.titre'), sub: t('import.repris.projets') }),
      row({ iconName: 'calendar', title: t('export.contenu.agenda.titre'), sub: t('import.repris.agenda') }),
      row({ iconName: 'image', title: t('import.repris.photos.titre'), sub: t('import.repris.photos') })),
    h('div', { class: 'group-after' }, h('p', { class: 'muted' }, t('import.pasRepris'))),
  ];

  const chooseButton = (key = 'import.choisir', { disabled = false } = {}) => h('button', { class: 'btn btn--primary btn--block', type: 'button', disabled, onClick: choose },
    icon('upload', 'icon--sm'), t(key));

  // 1. Départ (ou hors ligne)
  function start({ error = null } = {}) {
    file = null;
    preview = null;
    if (!navigator.onLine) {
      paint(whatsTaken(), action(note('cloud-off', t('import.horsLigne')), chooseButton('import.choisir', { disabled: true })));
      window.addEventListener('online', () => {
        if (body.isConnected) start();
      }, { once: true });
      return;
    }
    if (error) paint(whatsTaken(), action(note('alert', error, { danger: true }), chooseButton('import.choisir.autre')));
    else paint(whatsTaken(), action(chooseButton(), hint(t('import.choisir.aide'))));
  }

  // 2. Envoi et lecture du fichier
  async function read(chosen) {
    file = chosen;
    paint(whatsTaken(), action(
      h('button', { class: 'btn btn--primary btn--block', type: 'button', disabled: true, 'aria-busy': 'true' }, icon('sync', 'icon--sm'), t('import.lecture')),
      hint(t('import.lecture.detail', { name: file.name, size: sizeText(file.size) }))));
    try {
      preview = await request('POST', '/api/me/import/fichier', undefined, { raw: file, rawType: 'application/zip' });
    } catch (err) {
      return start({ error: errorMessage(err) });
    }
    return showPreview();
  }

  // 3. L'aperçu
  function showPreview() {
    const { add, already, shared, unused } = preview;
    const date = preview.exportedAt ? formatDate(new Date(preview.exportedAt), { day: 'numeric', month: 'short', year: 'numeric' }) : null;
    const fileLine = date
      ? noteFile('download', preview.exportedBy ? t('import.fichier', { name: file.name, date, person: preview.exportedBy }) : t('import.fichier.sansNom', { name: file.name, date }))
      : null;
    const nothing = !add.lists && !add.notes && !add.projects && !add.appointments && !add.expenseGroups;

    const toAdd = [];
    if (add.lists) toAdd.push(row({ iconName: 'tasks', title: t('export.contenu.listes.titre'), sub: add.archived ? t('export.contenu.listes.archives', { count: add.archived, lists: t('export.contenu.listes', { count: add.lists }) }) : t('export.contenu.listes', { count: add.lists }) }));
    if (add.notes) toAdd.push(row({ iconName: 'note', title: t('export.contenu.notes.titre'), sub: t('export.contenu.notes', { count: add.notes }) }));
    if (add.projects) {
      toAdd.push(row({ iconName: 'kanban', title: t('export.contenu.projets.titre'), sub: projectsText(add) }));
    }
    if (add.appointments) toAdd.push(row({ iconName: 'calendar', title: t('export.contenu.agenda.titre'), sub: t('export.contenu.agenda', { count: add.appointments }) }));
    if (add.expenseGroups) toAdd.push(row({ iconName: 'euro', title: t('export.contenu.depenses.titre'), sub: t('export.contenu.depenses', { count: add.expenseGroups }) }));
    if (add.photos) toAdd.push(row({ iconName: 'image', title: t('import.repris.photos.titre'), sub: t('import.ajout.photos', { count: add.photos }) }));

    const here = [];
    if (already.lists.count) here.push(row({ iconName: 'check-double', title: t('export.contenu.listes', { count: already.lists.count }), sub: namesText(already.lists) }));
    if (already.notes.count) here.push(row({ iconName: 'check-double', title: t('export.contenu.notes', { count: already.notes.count }), sub: namesText(already.notes) }));
    if (already.projects.count) here.push(row({ iconName: 'check-double', title: t('import.deja.projets', { count: already.projects.count }), sub: namesText(already.projects) }));
    if (already.appointments) here.push(row({ iconName: 'check-double', title: t('export.contenu.agenda', { count: already.appointments }), sub: t('import.deja.agenda') }));
    if (already.expenseGroups?.count) here.push(row({ iconName: 'check-double', title: t('import.deja.depenses', { count: already.expenseGroups.count }), sub: namesText(already.expenseGroups) }));

    const aside = [];
    const sharedText = countsText(shared);
    if (sharedText) aside.push(row({ iconName: 'users', title: t('import.cote.partages'), sub: t('import.cote.partages.sous', { counts: sharedText }) }));
    const unusedText = countsText(unused);
    if (unusedText) aside.push(row({ iconName: 'sliders', title: t('import.cote.fonctions'), sub: unusedText }));
    aside.push(row({ iconName: 'user', title: t('import.cote.personnes'), sub: t('import.cote.personnes.sous') }));

    const left = [
      fileLine,
      toAdd.length ? [section('import.ajouter.titre'), h('div', { class: 'group' }, toAdd)] : null,
      here.length ? [section('import.deja.titre'), h('div', { class: 'group' }, here)] : null,
    ];
    const buttons = nothing
      ? action(note('check-double', t('import.rien')), h('button', { class: 'btn btn--secondary btn--block', type: 'button', onClick: choose }, icon('upload', 'icon--sm'), t('import.choisir.autre')))
      : action(h('div', { class: 'import__buttons' },
        h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => start() }, t('fenetres.annuler')),
        h('button', { class: 'btn btn--primary import__go', type: 'button', onClick: run }, icon('upload', 'icon--sm'), t('import.bouton'))));
    const right = [
      section('import.cote.titre'),
      h('div', { class: 'group' }, aside),
      nothing ? null : h('div', { class: 'group-after' }, h('p', { class: 'muted' }, t('import.apres'))),
      buttons,
    ];
    paint(left, right);
  }

  // 4. L'import
  async function run(event) {
    const button = event.currentTarget;
    if (!navigator.onLine) return start();
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    replace(button, icon('sync', 'icon--sm'), t('import.encours'));
    let result;
    try {
      result = await post('/api/me/import', { ticket: preview.ticket });
    } catch (err) {
      return start({ error: errorMessage(err) });
    }
    return showDone(result);
  }

  // 5. Fini : « Annuler l'import » pendant 15 minutes
  function showDone(result) {
    const { created } = result;
    const what = countsText(created);
    const until = Date.now() + KEEP_MS;
    const undoNote = h('div', {});
    const undoButton = h('button', { class: 'btn btn--secondary btn--block', type: 'button' }, icon('undo', 'icon--sm'), t('import.annuler'));
    const again = h('button', { class: 'btn btn--secondary btn--block import__again', type: 'button', onClick: choose }, icon('upload', 'icon--sm'), t('import.encore'));
    undoButton.addEventListener('click', async () => {
      if (Date.now() > until) {
        replace(undoNote, note('alert', t('import.annulerTrop'), { danger: true }));
        undoButton.remove();
        return;
      }
      undoButton.disabled = true;
      try {
        const undone = await post('/api/me/import/annuler', { import: result.import });
        replace(undoNote, note('check', t('import.annule', { count: undone.trashed })));
        undoButton.remove();
        undoHint.remove();
      } catch (err) {
        undoButton.disabled = false;
        replace(undoNote, note('alert', errorMessage(err), { danger: true }));
      }
    });
    const undoHint = hint(t('import.annuler.aide'));
    // Ordinateur : dans la colonne de gauche, comme l'aperçu
    paint([
      noteFile('check', t('import.fini', { counts: what })),
      result.skipped ? h('p', { class: 'muted import__hint' }, t('import.fini.partiel', { count: result.skipped })) : null,
      action(undoNote, undoButton, undoHint, again),
    ], []);
  }

  return { start };
}
