// Section « Relations » d'une carte ouverte (migration 74, 21 décembre
// 2026 ; maquettes design/relations, validées par le propriétaire).
//
// - Juste après « Pièces jointes » : « Relations » et leur nombre,
//   « + Ajouter » pour qui peut modifier la carte ; les relations groupées
//   par type, dans cet ordre : « Bloquée par », « Bloque », « Sous-cartes »
//   (avec « 2 faites sur 3 » quand l'option « Échéances » du projet est
//   activée), « Carte parente », « Liée à ».
// - Une ligne : un repère « faite » (coche ET titre barré ; un repère, pas
//   une case), le titre, la colonne de l'autre carte, ⋮ (« Retirer la
//   relation », avec « Annuler »). Toucher la ligne ouvre l'autre carte.
//   Une carte supprimée n'apparaît pas (sa relation revient avec elle).
// - « Ajouter une relation » : le type d'abord (avec une phrase qui dit ce
//   qu'il veut dire), puis la carte, cherchée parmi celles du projet (ni
//   elle-même, ni une carte déjà reliée) ; toucher une carte ajoute la
//   relation. Ordinateur : sur place, dans la section ; téléphone : une
//   feuille. Jamais de curseur à l'ouverture (on choisit d'abord le type).
// - « + Nouvelle sous-carte » : un champ où l'on tape seulement le titre ;
//   Entrée ou « Ajouter » crée la carte dans la première colonne du projet
//   (sans rien hériter) et la relie aussitôt ; le champ reste ouvert pour
//   la suivante. Le curseur y va seulement après l'appui sur « + Nouvelle
//   sous-carte » (geste fait pour écrire).
// Tout passe par la file d'attente (hors ligne compris) ; le serveur
// revérifie les droits et les règles (relationProblem, projects.js).

import { h, icon, iconButton, asMenuButton, replace, openPickerOnClick } from '../dom.js';
import { app } from '../app.js';
import { openMenu, openSheet, toast, onPc } from '../ui.js';
import { t } from '../i18n.js';
import {
  RELATION_TYPES, RELATIONS_PER_CARD_MAX, relationRow, relationProblem, liveRelations, subcardsDone, cardDone, byPosition,
  cleanCardTitle, nameKey, CARD_TITLE_MAX,
} from '../projects.js';
import { myCardRights, myProjectRights, projectRelationRows } from '../project-store.js';
import * as projectActions from '../project-actions.js';

// Icône de chaque groupe
const TYPE_ICONS = { blockedBy: 'lock', blocks: 'lock', subcard: 'layers', parent: 'layers', related: 'link' };
// Noms des textes de chaque type (jamais de nom calculé)
const CHOICE_KEYS = {
  blockedBy: 'projets.relations.choix.blockedBy', blocks: 'projets.relations.choix.blocks', subcard: 'projets.relations.choix.subcard',
  parent: 'projets.relations.choix.parent', related: 'projets.relations.choix.related',
};
const HINT_KEYS = {
  blockedBy: 'projets.relations.aide.blockedBy', blocks: 'projets.relations.aide.blocks', subcard: 'projets.relations.aide.subcard',
  parent: 'projets.relations.aide.parent', related: 'projets.relations.aide.related',
};
const GROUP_KEYS = {
  blockedBy: 'projets.relations.groupe.blockedBy', blocks: 'projets.relations.groupe.blocks', subcard: 'projets.relations.groupe.subcard',
  parent: 'projets.relations.groupe.parent', related: 'projets.relations.groupe.related',
};
// Résultats montrés au plus dans la recherche
const RESULTS_MAX = 8;

const cardOf = (id) => app.data.cards.get(id);
const columnName = (project, columnId) => (project.columns ?? []).find((column) => column.id === columnId)?.name ?? '';

// Ce que la relation proposée empêcherait (nom du refus), ou null
function problemFor(card, project, otherId, type) {
  const isLive = (id) => {
    const found = cardOf(id);
    return Boolean(found) && !found.deletedAt;
  };
  return relationProblem(projectRelationRows(app.data, project.id), { id: null, ...relationRow(type, card.id, otherId) }, { isLive });
}

// Cartes qu'on peut relier à cette carte : du projet, présentes, ni
// elle-même, ni déjà reliées ; les plus récemment changées d'abord, ou
// celles dont le titre contient le texte cherché
function candidates(card, project, query) {
  const related = new Set((card.relations ?? []).map((relation) => relation.cardId));
  const wanted = nameKey(query.trim());
  return [...app.data.cards.values()]
    .filter((other) => other.projectId === project.id && !other.deletedAt && other.id !== card.id && !related.has(other.id))
    .filter((other) => !wanted || nameKey(other.title).includes(wanted))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)) || a.id.localeCompare(b.id))
    .slice(0, RESULTS_MAX);
}

// Une ligne qui montre une autre carte : repère « faite », titre, colonne.
// tail : ce qui vient à droite (⋮, ou « + » dans la recherche).
function cardLine(other, project, { onClick, speak, tail = null, extraClass = '' }) {
  const done = cardDone(other, project);
  return h('div', { class: `krel__row${done ? ' is-done' : ''}${extraClass}` },
    h('button', { class: 'krel__open', type: 'button', speak, onClick },
      h('span', { class: 'krel__mark', 'aria-hidden': 'true' }, done ? icon('check') : null),
      h('span', { class: 'krel__title' }, other.title),
      h('span', { class: 'chip krel__col' }, columnName(project, other.columnId))),
    tail);
}
const spokenLine = (other, project) => t(cardDone(other, project) ? 'projets.relations.ligne.faite' : 'projets.relations.ligne', {
  name: other.title, column: columnName(project, other.columnId),
});

// Le formulaire « Ajouter une relation » : type, recherche, résultats,
// erreur. onPicked() : la relation vient d'être ajoutée.
function relationForm(getFound, { onPicked }) {
  let type = 'blockedBy';
  const select = h('select', { class: 'due-picker__input', 'aria-label': t('projets.relations.type') },
    RELATION_TYPES.map((value) => h('option', { value }, t(CHOICE_KEYS[value]))));
  select.value = type;
  openPickerOnClick(select);
  const shown = h('span', { class: 'input__value' });
  const hint = h('p', { class: 'field__hint' });
  const search = h('input', { class: 'input', type: 'search', placeholder: t('projets.relations.chercher'), 'aria-label': t('projets.relations.chercher'), autocomplete: 'off', enterkeyhint: 'search' });
  const results = h('div', { class: 'krel__results', role: 'group', 'aria-label': t('projets.relations.resultats') });
  const error = h('p', { class: 'field__error', role: 'alert', hidden: true });

  function paint() {
    const found = getFound();
    if (!found) return;
    const { card, project } = found;
    replace(shown, icon(TYPE_ICONS[type], 'icon--sm'), t(CHOICE_KEYS[type]));
    hint.textContent = t(HINT_KEYS[type], { name: card.title });
    const rows = candidates(card, project, search.value);
    replace(results, rows.length
      ? rows.map((other) => cardLine(other, project, {
        extraClass: ' krel__row--pick',
        speak: t('projets.relations.relier', { type: t(CHOICE_KEYS[type]), name: other.title, details: spokenLine(other, project) }),
        onClick: () => pick(other),
        tail: h('span', { class: 'krel__plus', 'aria-hidden': 'true' }, icon('plus')),
      }))
      : h('p', { class: 'kfield__empty' }, t('projets.relations.aucuneCarte')));
  }
  async function pick(other) {
    const found = getFound();
    if (!found) return;
    const problem = problemFor(found.card, found.project, other.id, type);
    if (problem) {
      error.textContent = t(problem, { max: RELATIONS_PER_CARD_MAX });
      error.hidden = false;
      return;
    }
    error.hidden = true;
    await projectActions.addCardRelation(found.card.id, other.id, type);
    onPicked();
  }
  select.addEventListener('change', () => {
    type = select.value;
    error.hidden = true;
    paint();
  });
  search.addEventListener('input', () => {
    error.hidden = true;
    paint();
  });
  paint();
  const fields = [
    h('div', { class: 'field' }, h('span', { class: 'field__label', 'aria-hidden': 'true' }, t('projets.relations.type')),
      h('div', { class: 'due-picker' }, h('span', { class: 'input input--select', 'aria-hidden': 'true' }, shown, icon('chev-d', 'icon--sm')), select),
      hint),
    h('div', { class: 'field' }, h('span', { class: 'field__label', 'aria-hidden': 'true' }, t('projets.relations.carte')), search),
    results,
    error,
  ];
  return { fields, paint };
}

// La section. getFound() : { card, project } ou null ; openCard(id) :
// ouvrir une autre carte (sur ordinateur, la fenêtre se referme d'abord).
export function cardRelationsPart({ getFound, openCard }) {
  const pc = onPc();
  const count = h('span', { class: 'kcount', hidden: true });
  const addLabel = t('projets.relations.ajouter.label');
  const add = h('button', { class: 'kadd', type: 'button', speak: addLabel, 'aria-expanded': 'false', onClick: () => openAdd() },
    icon('plus'), t('projets.relations.ajouter'));
  const box = h('div', { class: 'reminder-inline stack krel__add', hidden: true });
  const groups = h('div', { class: 'krel__groups' });
  const subcardPart = h('div', { class: 'krel__new' });
  const el = h('section', { class: 'kc__block krel', 'aria-label': t('projets.relations') },
    h('div', { class: 'kc__sectionbar' }, h('h2', { class: 'kc__section' }, t('projets.relations'), count), add),
    box, groups, subcardPart);
  let form = null;
  let creating = false; // « + Nouvelle sous-carte » ouvert
  const titleInput = h('input', {
    class: 'input', type: 'text', maxlength: String(CARD_TITLE_MAX), placeholder: t('projets.relations.nouvelleSousCarte.titre'),
    'aria-label': t('projets.relations.nouvelleSousCarte.titre'), autocomplete: 'off', enterkeyhint: 'done',
  });
  const subcardError = h('p', { class: 'field__error', role: 'alert', hidden: true });

  const canEdit = (found) => Boolean(found) && myCardRights(app.data, found.card, app.user).edit;
  const canCreate = (found) => canEdit(found) && myProjectRights(found.project).createCards;
  const roomFor = (found) => liveRelations(found.card, cardOf).length < RELATIONS_PER_CARD_MAX;

  // --- Ajouter une relation ---
  function openAdd() {
    const found = getFound();
    if (!found || !canEdit(found)) return;
    if (!roomFor(found)) {
      toast(t('ops.relationsLimite', { max: RELATIONS_PER_CARD_MAX }));
      return;
    }
    if (!pc) {
      let sheet = null;
      const sheetForm = relationForm(getFound, { onPicked: () => sheet?.close() });
      sheet = openSheet({ title: t('projets.relations.ajouter.titre'), sub: found.card.title, content: h('div', { class: 'stack krel__sheet' }, sheetForm.fields), scroll: true, returnTo: add });
      return;
    }
    form = relationForm(getFound, { onPicked: () => closeAdd(true) });
    const heading = h('h3', { class: 'reminder-inline__title', tabindex: '-1' }, t('projets.relations.ajouter.titre'));
    replace(box, heading, form.fields,
      h('div', { class: 'krel__actions' }, h('button', { class: 'btn btn--secondary', type: 'button', onClick: () => closeAdd(true) }, t('projets.annuler'))));
    box.hidden = false;
    add.setAttribute('aria-expanded', 'true');
    draw();
    box.scrollIntoView?.({ block: 'nearest' });
    heading.focus();
  }
  // Referme le formulaire sur place (vrai s'il était ouvert) ; back : le
  // focus revient sur « + Ajouter »
  function closeAdd(back = false) {
    if (box.hidden) return false;
    box.hidden = true;
    replace(box);
    form = null;
    add.setAttribute('aria-expanded', 'false');
    draw();
    if (back && !add.hidden) add.focus();
    return true;
  }

  // --- « + Nouvelle sous-carte » ---
  async function createSubcard() {
    const title = cleanCardTitle(titleInput.value);
    if (!title) {
      subcardError.textContent = t('projets.relations.nouvelleSousCarte.vide');
      subcardError.hidden = false;
      return;
    }
    subcardError.hidden = true;
    const found = getFound();
    if (!found || !canCreate(found) || !roomFor(found)) return;
    titleInput.value = '';
    await projectActions.createSubcard(found.card.id, title);
  }
  titleInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      createSubcard();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeSubcard(true);
    }
  });
  function openSubcard() {
    creating = true;
    draw();
    // Geste fait pour écrire : le curseur va dans le champ du titre
    const field = titleInput;
    field.focus();
  }
  function closeSubcard(back = false) {
    if (!creating) return false;
    creating = false;
    titleInput.value = '';
    subcardError.hidden = true;
    draw();
    const opener = back ? subcardPart.querySelector('.krel__newbtn') : null;
    opener?.focus();
    return true;
  }

  // Une ligne de relation (⋮ : « Retirer la relation », si je peux modifier)
  function relationLine(found, relation, other) {
    const { card, project } = found;
    const menuLabel = t('projets.relations.actions', { name: other.title });
    const remove = async () => {
      await projectActions.removeCardRelation(card.id, relation.id);
      toast(t('projets.relations.retiree'), {
        action: t('projets.annuler'),
        onAction: () => {
          const still = cardOf(card.id);
          const back = cardOf(other.id);
          if (still && back && !still.deletedAt && !back.deletedAt) projectActions.addCardRelation(card.id, other.id, relation.type);
        },
      });
    };
    const editable = canEdit(found);
    const more = editable ? iconButton('more', menuLabel, () => openMenu([
      { icon: 'link-off', label: t('projets.relations.retirer'), danger: true, onSelect: remove },
    ], { label: menuLabel, anchor: more }), 'krel__more') : null;
    if (more) asMenuButton(more);
    return cardLine(other, project, {
      speak: t('projets.relations.ouvrir', { details: spokenLine(other, project) }),
      onClick: () => openCard(other.id),
      tail: more,
    });
  }

  function draw() {
    const found = getFound();
    const relations = found ? liveRelations(found.card, cardOf) : [];
    const can = canEdit(found);
    el.hidden = !found || (!relations.length && !can);
    if (el.hidden) return;
    const { card, project } = found;
    count.textContent = String(relations.length);
    count.hidden = !relations.length;
    add.hidden = !can || !box.hidden;
    if (!can && !box.hidden) closeAdd();
    form?.paint();
    const subs = subcardsDone(card, cardOf, project);
    replace(groups, RELATION_TYPES.map((type) => {
      const rows = byTitle(relations.filter((relation) => relation.type === type));
      if (!rows.length) return null;
      const heading = type === 'subcard' && subs
        ? t('projets.relations.groupe.sousCartesFaites', { count: subs.total, done: subs.done })
        : t(GROUP_KEYS[type], { count: rows.length });
      return h('div', { class: 'krel__group', role: 'group', 'aria-label': heading },
        h('h3', { class: 'krel__type' }, icon(TYPE_ICONS[type]), heading),
        rows.map((relation) => relationLine(found, relation, cardOf(relation.cardId))));
    }));
    // « + Nouvelle sous-carte » : sous les sous-cartes (ou en bas de la section)
    if (!canCreate(found)) {
      creating = false;
      replace(subcardPart);
    } else if (creating) {
      replace(subcardPart, h('div', { class: 'krel__newform' },
        h('div', { class: 'krel__newrow' }, titleInput,
          h('button', { class: 'btn btn--primary', type: 'button', onClick: () => createSubcard() }, t('projets.relations.nouvelleSousCarte.ajouter')),
          iconButton('close', t('projets.relations.nouvelleSousCarte.fermer'), () => closeSubcard(true))),
        h('p', { class: 'field__hint' }, t('projets.relations.nouvelleSousCarte.aide', { column: firstColumn(project) })),
        subcardError));
    } else {
      replace(subcardPart, h('button', { class: 'kadd krel__newbtn', type: 'button', onClick: () => openSubcard() },
        icon('plus'), t('projets.relations.nouvelleSousCarte')));
    }
  }
  const byTitle = (relations) => [...relations].sort((a, b) => cardOf(a.cardId).title.localeCompare(cardOf(b.cardId).title, undefined, { sensitivity: 'base' }));
  const firstColumn = (project) => byPosition(project.columns ?? [])[0]?.name ?? '';

  // Échap : d'abord le formulaire ouvert, puis la carte (ordinateur)
  const back = () => closeAdd(true) || closeSubcard(true);
  return { el, draw, back };
}
