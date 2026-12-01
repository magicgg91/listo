// Écran « Accueil » (#/accueil, premier écran depuis le 23 novembre 2026 ;
// maquettes design/accueil-notes/accueil-1, accueil-2 et pc-accueil-1) :
// voir d'un coup d'œil ce qui attend, sans arriver directement sur les
// listes.
//
// - En-tête : « Bonjour Guillaume », la date du jour dans la langue du
//   compte, la pastille d'état (un appui synchronise), puis la cloche
//   (étape 4 du cadrage) : elle ouvre la page Notifications, avec le nombre
//   de non lues en pastille (« 9+ » au-delà de 9 ; le nombre est dans son
//   nom lu, « Notifications, 3 non lues » ; bell.js). Ce nombre n'est
//   montré que sur la cloche (pas dans la tuile Compte) ; Accueil coupé, la
//   cloche passe dans la barre du haut de l'Agenda, de Listes et de Notes.
// - Tuiles : Agenda (« Échéances » jusqu'au 1er décembre 2026 ; toute la
//   largeur du téléphone, en tête), Listes, Notes (étape 2 du cadrage),
//   « À offrir » (mes réservations dans les listes d'envies, seulement si
//   j'en ai ; toute la largeur sur le téléphone), Compte (ordre de départ
//   du 1er décembre 2026, home-tiles.js). Depuis le 23 novembre
//   2026, chacun choisit leur ordre et masque celles qu'il veut (sauf
//   Compte) dans Réglages › Accueil (home-tiles.js) ; sans choix, cet
//   ordre-là, toutes affichées. Deux colonnes sur le téléphone (une sous
//   340 px) : une tuile restée seule sur sa ligne prend toute la largeur
//   (tileLayout), jamais de trou ; trois sur ordinateur (quatre au-delà de
//   1 440 px), où « toute la largeur » n'a pas d'effet. Notes coupées
//   (Réglages › Fonctions, features.js) : pas de tuile Notes. « Projets »
//   (docs/cadrage-projets.md, 3.3) : seulement quand la personne a activé
//   la fonction ; en dernier, sur toute la largeur ; son contenu (« Mes
//   cartes », « Mes projets » ou « Un projet ») est choisi par chacun dans
//   Réglages › Accueil (25 novembre 2026, projects-tile.js).
// - Accueil coupé dans les Réglages : cet écran mène tout de suite au
//   premier écran choisi (app.js le fait aussi pour #/accueil).
// - Chaque ligne est un vrai bouton (au moins 44 px), lu avec son nombre
//   (« En retard, 2 tâches »). Le titre d'une tuile ouvre l'écran entier.
// - Tout vient de la copie locale (aucune demande de plus au serveur) :
//   l'écran marche hors ligne et se redessine en temps réel, à minuit et à
//   chaque minute (une tâche du jour passe « En retard » à son heure).
// - Pas de bandeau du bas ni de loupe sur l'Accueil (décision du
//   propriétaire, de nouveau le 23 novembre 2026, après essai) : ses tuiles
//   mènent déjà partout.
// - Quand tout tient dans l'écran, rien ne défile ni ne rebondit (iPhone
//   compris) : scroll-lock.js mesure la zone et la bloque ; sinon (petit
//   téléphone, beaucoup de tuiles), elle défile normalement.
// Rien ici ne donne un droit : chaque écran ouvert revérifie les siens.

import { h, icon, replace } from '../dom.js';
import { navigate } from '../router.js';
import { longToday, todayKey } from '../format.js';
import { TYPE_LABELS } from '../list-types.js';
import { listCountsByType, saveTypeFilter } from '../store.js';
import { app, onDataChange, refreshData, isDesktop, shownFeatures, canCreateProjects, allowedNow } from '../app.js';
import { welcomeHint } from '../access.js';
import { syncPill, drawWhenIdle, offlineBanner, watchNewDay, watchMinute } from '../ui.js';
import { deadlineCounts, deadlineSectionFor, effectiveMine, loadDeadlineScope, deadlineProjects, todayAppointments, agendaAppointments } from '../deadlines.js';
import { repeats } from '../appointments.js';
import { tileAppointments } from '../agenda-calendar.js';
import { setPcListType } from './pc-side.js';
import { sortedNotes, titleOf, openQuickNote } from './notes.js';
import { dictationAvailable, openDictatedNote } from './dictation.js';
import { projectsInOrder, openNewProject, compareNames } from './projects.js';
import { myCards, urgentCards, projectUnread, columnCounts } from '../project-view.js';
import { projectsTileShown, projectRows, projectTileCards, chipsShown, TILE_ROWS } from '../projects-tile.js';
import { cardDue, cardIsNew } from './project.js';
import { nowTime, timeLabel } from '../due-time.js';
import { isNoteUnread } from '../store.js';
import { computeGifts, recentGifts } from '../gifts.js';
import { openGift, forLabel } from './gifts.js';
import { lockWhenFits } from '../scroll-lock.js';
import { bell } from '../bell.js';
import { shownTiles, tileLayout, firstScreen } from '../home-tiles.js';
import { t } from '../i18n.js';

// --- Morceaux d'une tuile (balisage de design/accueil-notes) ---

// Tuile : carte avec son titre (un bouton qui ouvre l'écran entier) et ses
// lignes ; spoken : nom lu du titre s'il dit plus (« Notes, 12 notes ») ;
// count : petite pastille grise au bout du titre (tuile Notes : « 12 »),
// muette pour les lecteurs d'écran (le nombre est dans spoken)
// (« toute la largeur » sur le téléphone : tile--wide, posé par renderHome
// d'après tileLayout)
function tile(name, iconName, onOpen, rows, { spoken = null, count = null, dot = false } = {}) {
  return h('section', { class: 'card tile', 'aria-label': name },
    h('button', { class: 'tile__head', type: 'button', 'aria-label': spoken, onClick: onOpen }, icon(iconName), h('span', { class: 'tile__name' }, name),
      dot ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null,
      count ? h('span', { class: 'count', 'aria-hidden': 'true' }, String(count)) : null),
    rows);
}

// Lignes d'une tuile (liste à puces sans puces)
const rowsOf = (rows) => h('ul', { class: 'tile__rows' }, rows.map((row) => h('li', {}, row)));

// Ligne : libellé, puis (à droite) le point des nouveautés et un nombre, ou
// un chevron. Le nombre et le point sont cachés aux lecteurs d'écran : ils
// sont dans le nom lu (label), jamais la couleur seule.
function row({ label, spoken = null, count = null, tone = '', dot = false, onClick }) {
  return h('button', { class: 'tile__row', type: 'button', 'aria-label': spoken, onClick },
    h('span', { class: 'tile__label' }, label),
    dot ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null,
    count === null
      ? icon('chev-r', 'icon--sm')
      : h('span', { class: `count${tone ? ` count--${tone}` : ''}`, 'aria-hidden': 'true' }, String(count)));
}

// Ligne d'ajout (« Nouvelle liste ») : fond bleu clair, « + »
const addRow = (label, onClick) => h('button', { class: 'tile__row tile__row--add', type: 'button', onClick },
  icon('plus', 'icon--sm'), h('span', { class: 'tile__label' }, label));

const emptyText = (text) => h('p', { class: 'tile__empty' }, text);

// Ligne « Dicter » (tuile Notes, sous « Nouvelle note » ; « Dictée vocale »
// activée dans Réglages › Fonctions, navigateur qui reconnaît la voix) :
// même style, un micro ; nom lu « Dicter une note » (« Dicter une note »
// ne tient pas en demi-largeur). Ouvre la feuille « Note dictée » (screens/
// dictation.js) ; hors ligne : grisée, micro barré, un appui le dit.
function dictateRow() {
  const offline = navigator.onLine === false;
  const button = h('button', {
    class: 'tile__row tile__row--add dictee-btn',
    type: 'button',
    'aria-label': t('dictee.note.dicter'),
    'aria-disabled': offline ? 'true' : null,
    onClick: () => openDictatedNote({ returnTo: button }),
  }, icon(offline ? 'mic-off' : 'mic', 'icon--sm'), h('span', { class: 'tile__label' }, t('dictee.note.tuile')));
  return button;
}

// --- Les tuiles ---

// Agenda (« Échéances » jusqu'au 1er décembre 2026 ; variante B des
// maquettes design/agenda, 7b) : toute la largeur du téléphone, en tête ;
// « En retard » (rouge), « Aujourd'hui » (vert), « Plus tard » (gris) côte
// à côte, le nombre au-dessus du mot ; mêmes nombres que l'écran Agenda,
// avec son choix « Toutes / Les miennes » (deadlines.js), cartes des
// projets montrées dans l'Agenda comprises. Un nombre nul reste gris.
// Dessous, « Rendez-vous du jour » : deux lignes au plus (heure, titre,
// lieu ou personnes ; icône de répétition), seulement s'il y en a
// (tileAppointmentsNow ; docs/cadrage-agenda.md, étape 2).
function deadlinesTile(appointments = []) {
  const open = () => navigate('deadlines');
  const options = { today: todayKey(), mine: effectiveMine(app.data, loadDeadlineScope()), me: app.user.id };
  const counts = deadlineCounts(app.data, options);
  // Une ligne ouvre l'Agenda à sa section, vue « Liste » (screens/deadlines.js)
  const openAt = (name) => () => {
    app.openDeadlines = deadlineSectionFor(app.data, name, options);
    navigate('deadlines');
  };
  // Des cartes de projets comptent aussi (étape 4 des projets) : le nom lu
  // le dit (« 2 tâches ou cartes »)
  const cards = deadlineProjects(app.data).size > 0;
  // Avec des rendez-vous (étape 2 du cadrage) : « Aujourd'hui : 3 » (tâches,
  // cartes et rendez-vous mêlés)
  if (agendaAppointments(app.data).length) {
    const mixed = [
      ['late', t('accueil.echeances.retard'), (count) => t('accueil.agenda.retard.lu', { count }), 'danger'],
      ['today', t('accueil.echeances.aujourdhui'), (count) => t('accueil.agenda.aujourdhui.lu', { count }), 'success'],
      ['later', t('accueil.echeances.plusTard'), (count) => t('accueil.agenda.plusTard.lu', { count }), ''],
    ];
    return countsTile(counts, mixed, openAt, open, appointments);
  }
  const lines = [
    ['late', t('accueil.echeances.retard'), (count) => t(cards ? 'accueil.echeances.retard.lu.cartes' : 'accueil.echeances.retard.lu', { count }), 'danger'],
    ['today', t('accueil.echeances.aujourdhui'), (count) => t(cards ? 'accueil.echeances.aujourdhui.lu.cartes' : 'accueil.echeances.aujourdhui.lu', { count }), 'success'],
    ['later', t('accueil.echeances.plusTard'), (count) => t(cards ? 'accueil.echeances.plusTard.lu.cartes' : 'accueil.echeances.plusTard.lu', { count }), ''],
  ];
  return countsTile(counts, lines, openAt, open, appointments);
}

// Les trois nombres côte à côte (le nombre, puis le mot), puis les
// rendez-vous du jour ; rien du tout : « Aucune échéance »
function countsTile(counts, lines, openAt, open, appointments) {
  const total = counts.late + counts.today + counts.later;
  const today = appointmentRows(appointments);
  if (total === 0 && !today) return tile(t('accueil.echeances'), 'calendar', open, emptyText(t('accueil.echeances.aucune')));
  const stats = h('ul', { class: 'rdv-tile__stats' }, lines.map(([name, label, spoken, tone]) => h('li', {},
    h('button', { class: 'tile__row rdv-tile__stat', type: 'button', 'aria-label': spoken(counts[name]), onClick: openAt(name) },
      h('span', { class: `count${counts[name] && tone ? ` count--${tone}` : ''}`, 'aria-hidden': 'true' }, String(counts[name])),
      h('span', { class: 'tile__label' }, label)))));
  return tile(t('accueil.echeances'), 'calendar', open, [stats, today]);
}

// Rendez-vous d'aujourd'hui pour la tuile (pas encore terminés, « Toute la
// journée » d'abord ; deadlines.js) : heure de début (« Journée » pour
// toute la journée) et de fin, titre, lieu ou personnes, répétition, nom
// lu ; toucher une ligne ouvre l'Agenda puis la fiche de cette fois
function tileAppointmentsNow() {
  return todayAppointments(app.data).map(({ appointment, occurrence }) => {
    const others = (appointment.members ?? []).filter((m) => m.id !== app.user?.id && m.active !== false).map((m) => m.displayName);
    const withPeople = others.length ? t('accueil.agenda.avec', { names: others.join(', ') }) : '';
    // Le lieu ou les personnes (maquette 7b) ; les deux quand il n'y a
    // qu'une autre personne (« Cabinet Dr Martin · avec Léa »)
    const sub = occurrence.place && others.length === 1 ? t('accueil.agenda.lieuAvec', { place: occurrence.place, people: withPeople }) : occurrence.place || withPeople;
    const start = occurrence.allDay ? t('accueil.agenda.journee') : timeLabel(occurrence.start);
    const end = occurrence.allDay || !occurrence.end ? null : timeLabel(occurrence.end);
    const when = occurrence.allDay ? t('accueil.agenda.lu.journee') : end ? t('accueil.agenda.lu.heures', { start, end }) : t('accueil.agenda.lu.heure', { start });
    return {
      allDay: occurrence.allDay,
      start,
      end,
      title: occurrence.title,
      sub,
      repeats: repeats(appointment),
      spoken: t('accueil.agenda.lu', { when, title: occurrence.title, details: sub || t('accueil.agenda.lu.rien') }),
      onOpen: () => {
        app.openAppointment = { id: appointment.id, original: occurrence.original };
        navigate('deadlines');
      },
    };
  });
}

// « Rendez-vous du jour » de la tuile Agenda (étape 2 du cadrage) : la
// légende, puis deux lignes au plus (agenda-calendar.js, tileAppointments).
// Chaque rendez-vous : { start, end, allDay, title, sub, repeats, spoken,
// onOpen } ; rien (null) sans rendez-vous.
function appointmentRows(appointments) {
  const shown = tileAppointments(appointments);
  if (!shown.length) return null;
  return [
    h('p', { class: 'rdv-tile__caption', 'aria-hidden': 'true' }, t('accueil.agenda.rendezVous')),
    rowsOf(shown.map((a) => h('button', { class: 'tile__row tile__row--two', type: 'button', 'aria-label': a.spoken, onClick: a.onOpen },
      h('span', { class: 'rdv-tile__when', 'aria-hidden': 'true' }, h('b', {}, a.start), a.end ? h('span', {}, a.end) : null),
      h('span', { class: 'tile__label' },
        h('span', { class: 'tile__strong rdv-tile__strong' }, a.title, a.repeats ? icon('repeat') : null),
        a.sub ? h('span', { class: 'tile__sub' }, a.sub) : null),
      icon('chev-r', 'icon--sm')))),
  ];
}

// Listes : une ligne par type que la personne a, avec son nombre de listes
// et le point des nouveautés. Une ligne ouvre « Listes » sur ce type :
// téléphone, le filtre retenu sur l'appareil ; ordinateur, le type choisi
// dans le menu de gauche.
function listsTile(pc) {
  const pick = (type) => {
    if (pc) setPcListType(type);
    else if (type !== null) saveTypeFilter(type);
  };
  // Le titre ouvre « Listes » sur « Toutes », sur ordinateur comme sur le
  // téléphone (décision du propriétaire du 1er décembre 2026 : avant, le
  // téléphone gardait le dernier type choisi, par exemple « Tâches »). Le
  // bouton « Listes » du bandeau du bas, lui, garde le filtre retenu.
  const open = () => {
    pick('all');
    navigate('lists');
  };
  const types = listCountsByType(app.data);
  return tile(t('accueil.listes'), 'tasks', open, types.length === 0
    ? [emptyText(t('accueil.listes.aucune')), rowsOf([addRow(t('accueil.listes.nouvelle'), () => navigate('newList'))])]
    : rowsOf(types.map(({ type, count, news }) => row({
      label: TYPE_LABELS[type],
      spoken: news ? t('listes.type.lu.nouveautes', { type: TYPE_LABELS[type], count }) : t('listes.type.lu', { type: TYPE_LABELS[type], count }),
      count,
      dot: news,
      onClick: () => {
        pick(type);
        navigate('lists');
      },
    }))));
}

// Notes : le nombre de notes (pastille au bout du titre, « Notes, 12 notes »
// au lecteur d'écran ; décision du 23 novembre 2026), les dernières modifiées (deux ;
// quatre sur ordinateur), et « Nouvelle note » (saisie rapide, le curseur va
// dans le texte). Une note ouvre son écran ; le titre ouvre l'écran Notes.
function notesTile(pc) {
  const notes = sortedNotes('recent');
  const latest = [...notes].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, pc ? 4 : 2);
  const add = addRow(t('accueil.notes.nouvelle'), () => openQuickNote());
  // « Dicter », juste sous « Nouvelle note » (dictée vocale activée)
  const dictate = dictationAvailable() ? dictateRow() : null;
  const open = () => navigate('notes');
  if (!notes.length) return tile(t('accueil.notes'), 'note', open, [emptyText(t('accueil.notes.aucune')), rowsOf([add, dictate].filter(Boolean))]);
  return tile(t('accueil.notes'), 'note', open, [
    rowsOf([
      // Note modifiée par quelqu'un d'autre depuis ma dernière lecture : le
      // point des nouveautés (et dans le nom lu, jamais la couleur seule)
      ...latest.map((note) => {
        const news = isNoteUnread(app.data, note.id);
        return h('button', { class: 'tile__row', type: 'button', 'aria-label': news ? t('notes.tuile.nouveautes', { name: titleOf(note) }) : null, onClick: () => navigate('note', { id: note.id }) },
          h('span', { class: 'tile__label' }, titleOf(note)),
          news ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null);
      }),
      add,
      ...(dictate ? [dictate] : []),
    ]),
  ], { spoken: t('accueil.notes.lu', { count: notes.length }), count: notes.length });
}

// « À offrir » (gifts.js) : seulement si j'ai au moins une réservation ou
// participation en cours. Le titre (avec le nombre de cadeaux encore à
// acheter) ouvre la page ; dessous, les trois derniers réservés pas encore
// achetés (« Lego Technic grue » / « Pour Zoé · réservé »), chacun ouvre le
// souhait dans sa liste. Tout acheté : « Tout est acheté ».
function giftsTile() {
  const { total, toBuy } = computeGifts(app.data, app.user.id);
  if (!total) return null;
  const recent = recentGifts(app.data, app.user.id, 3);
  const sub = (gift) => {
    const name = gift.recipient.name ?? forLabel(gift);
    return gift.alone ? t('offrir.tuile.reserve', { name }) : t('offrir.tuile.participe', { name, count: gift.people });
  };
  return tile(t('offrir.titre'), 'gift', () => navigate('gifts'), recent.length
    ? rowsOf(recent.map((gift) => h('button', { class: 'tile__row tile__row--two', type: 'button', onClick: () => openGift(gift) },
      h('span', { class: 'tile__label' },
        h('span', { class: 'tile__strong' }, gift.item.name),
        h('span', { class: 'tile__sub' }, sub(gift))),
      icon('chev-r', 'icon--sm'))))
    : emptyText(t('offrir.tuile.toutAchete')),
  { spoken: toBuy ? t('offrir.tuile.lu', { count: toBuy }) : t('offrir.tuile.lu.toutAchete'), count: toBuy || null });
}

// Projets (docs/cadrage-projets.md, 3.3 ; maquette accueil-1) : son
// contenu est choisi par chacun dans Réglages › Accueil (décision du
// 25 novembre 2026 ; projects-tile.js) : « Mes cartes » (au départ),
// « Mes projets » ou « Un projet ». Aucun projet : « Aucun projet » et
// « Nouveau projet » (quel que soit le choix). Le titre ouvre l'écran
// « Projets » (« Un projet » : ce projet).
function projectsTile() {
  const projects = projectsInOrder();
  const open = () => navigate('projects');
  if (!projects.length) {
    return tile(t('accueil.projets'), 'kanban', open,
      // (« Nouveau projet » : seulement avec « Peut créer ses propres
      // projets », case de l'Admin)
      [emptyText(t('accueil.projets.aucun')), canCreateProjects() ? rowsOf([addRow(t('accueil.projets.nouveau'), () => openNewProject())]) : null]);
  }
  const shown = projectsTileShown(app.data.home, app.data);
  if (shown.mode === 'projects') return myProjectsTile(open);
  if (shown.mode === 'project') return oneProjectTile(shown.project);
  return myCardsTile(projects, open);
}

// Ligne d'une de mes cartes : titre, et dessous « projet · colonne ·
// échéance » (« En retard » en rouge ET écrit ; sans le projet dans la
// tuile « Un projet ») ; elle ouvre la carte
function cardRow(card, project, { withProject = true } = {}) {
  const column = (project?.columns ?? []).find((c) => c.id === card.columnId);
  const due = cardDue(card, project);
  const late = due?.state === 'late';
  const parts = [withProject ? project?.name ?? '' : '', column?.name ?? '', late ? t('accueil.projets.retard') : due?.when].filter(Boolean);
  const fresh = cardIsNew(card);
  return h('button', {
    class: 'tile__row tile__row--two', type: 'button',
    onClick: () => navigate('projectCard', { id: card.projectId, cardId: card.id }),
  },
  h('span', { class: 'tile__label' },
    h('span', { class: 'tile__strong' }, card.title),
    h('span', { class: `tile__sub${late ? ' tile__sub--late' : ''}` }, parts.join(' · ')),
    fresh ? h('span', { class: 'visually-hidden' }, t('projets.face.nouveautes')) : null),
  fresh ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null,
  icon('chev-r', 'icon--sm'));
}

// « Mes cartes » : le nombre de mes cartes (attribuées à moi, pas faites)
// dans la pastille du titre, puis les trois plus urgentes (en retard
// d'abord, puis par échéance, puis les plus récemment modifiées). Aucune
// carte pour moi : « Aucune carte pour vous » et « Projets ».
function myCardsTile(projects, open) {
  // Point des nouveautés (étape 3) : un projet a du nouveau pour moi
  const news = projects.some((project) => projectUnread(app.data, project.id));
  const mine = myCards(app.data, app.user.id);
  if (!mine.length) {
    return tile(t('accueil.projets'), 'kanban', open,
      [emptyText(t('accueil.projets.aucuneCarte')), rowsOf([row({ label: t('accueil.projets'), onClick: open })])],
      { spoken: news ? t('accueil.projets.lu.nouveautes') : null, dot: news });
  }
  return tile(t('accueil.projets'), 'kanban', open,
    rowsOf(urgentCards(app.data, app.user.id, todayKey(), nowTime(), TILE_ROWS).map((card) => cardRow(card, projects.find((p) => p.id === card.projectId)))),
    { spoken: t(news ? 'accueil.projets.cartes.lu.nouveautes' : 'accueil.projets.cartes.lu', { count: mine.length }), count: mine.length, dot: news });
}

// « Mes projets » : une ligne par projet (icône, nom, et dessous « 55
// cartes · 3 pour vous · 1 en retard » : « pour vous » seulement s'il y en
// a, « en retard » en rouge ET écrit, seulement s'il y en a ; en lecture
// seule, « 10 cartes · lecture seule »), le point des nouveautés ; une
// ligne ouvre le projet. Trois lignes au plus : au-delà de trois projets,
// deux projets et « Tous les projets ». Pas de nombre sur le titre (le
// point seulement).
function myProjectsTile(open) {
  const { rows, more } = projectRows(app.data, app.user.id, todayKey(), nowTime(), compareNames);
  const news = projectsInOrder().some((project) => projectUnread(app.data, project.id));
  return tile(t('accueil.projets'), 'kanban', open, rowsOf([
    ...rows.map(({ project, cards, mine, late, readOnly, unread }) => h('button', {
      class: 'tile__row tile__row--two', type: 'button',
      onClick: () => navigate('project', { id: project.id }),
    },
    icon('kanban', 'icon--sm tile__lead'),
    h('span', { class: 'tile__label' },
      h('span', { class: 'tile__strong' }, project.name),
      h('span', { class: 'tile__sub' },
        t('accueil.projets.ligne.cartes', { count: cards }),
        readOnly ? [' · ', t('accueil.projets.ligne.lectureSeule')] : null,
        !readOnly && mine ? [' · ', t('accueil.projets.ligne.pourVous', { count: mine })] : null,
        late ? [' · ', h('span', { class: 'tile__late' }, t('projets.pourVous.retard', { count: late }))] : null),
      unread ? h('span', { class: 'visually-hidden' }, t('projets.carte.nouveautes')) : null),
    unread ? h('span', { class: 'tile__dot', 'aria-hidden': 'true' }) : null,
    icon('chev-r', 'icon--sm'))),
    more ? row({ label: t('accueil.projets.tous'), onClick: open }) : null,
  ].filter(Boolean)), { spoken: news ? t('accueil.projets.lu.nouveautes') : null, dot: news });
}

// « Un projet » : le titre est le nom du projet (il ouvre le projet), avec
// le nombre de mes cartes de ce projet ; dessous, ses colonnes en pastilles
// (point de couleur, nom, nombre de cartes ; simple repère, pas des
// boutons) sur deux lignes au plus (fitChips : « +N » pour les autres),
// puis mes deux cartes les plus urgentes de ce projet. Aucune carte pour
// moi : toutes les colonnes, sur autant de lignes qu'il faut (la place des
// cartes leur sert ; choix du propriétaire du 25 novembre 2026), puis
// « Aucune carte pour vous ».
function oneProjectTile(project) {
  const open = () => navigate('project', { id: project.id });
  const { count, urgent } = projectTileCards(app.data, app.user.id, project.id, todayKey(), nowTime());
  const news = projectUnread(app.data, project.id);
  const cols = columnCounts(app.data, project);
  const spoken = count
    ? t(news ? 'accueil.projets.projet.lu.nouveautes' : 'accueil.projets.projet.lu', { name: project.name, count })
    : news ? t('accueil.projets.projet.nouveautes', { name: project.name }) : null;
  return tile(project.name, 'kanban', open, [
    cols.length ? h('ul', { class: 'tile__cols', 'aria-label': t('projets.carte.colonnes') },
      cols.map(({ column, count: cards }) => h('li', { class: `colchip c-${column.color}` },
        h('span', { class: 'coldot', 'aria-hidden': 'true' }), column.name, ' ', h('b', {}, String(cards)))),
      // Pastille « +N » seulement quand mes cartes suivent (sinon fitChips
      // ne cache rien : toutes les colonnes restent visibles)
      urgent.length ? h('li', { class: 'colchip colchip--more', hidden: true }) : null) : null,
    urgent.length
      ? rowsOf(urgent.map((card) => cardRow(card, project, { withProject: false })))
      : emptyText(t('accueil.projets.aucuneCarte')),
  ], { spoken, count: count || null, dot: news });
}

// Pastilles des colonnes de la tuile « Un projet » sur deux lignes au plus
// (projects-tile.js, chipsShown) : mesurées une fois la tuile posée, et de
// nouveau quand la largeur change (téléphone tourné, fenêtre élargie).
// Les colonnes de trop sont cachées (aux lecteurs d'écran aussi), et la
// dernière pastille dit combien (« +2 », lue « 2 autres colonnes »).
function fitChips(list) {
  const chips = [...list.children].filter((el) => !el.classList.contains('colchip--more'));
  const more = list.querySelector('.colchip--more');
  if (!more) return;
  const lines = () => new Set([...list.children].filter((el) => !el.hidden).map((el) => Math.round(el.getBoundingClientRect().top))).size;
  const linesFor = (shown, withMore) => {
    chips.forEach((chip, i) => { chip.hidden = i >= shown; });
    more.hidden = !withMore;
    more.textContent = `+${chips.length - shown}`;
    return lines();
  };
  const shown = chipsShown(chips.length, linesFor);
  linesFor(shown, shown < chips.length);
  more.setAttribute('aria-label', t('accueil.projets.colonnes.autres', { count: chips.length - shown }));
}

// Compte : « Mon compte », « Notifications » (la page Notifications, sans
// son nombre : il n'est que sur la cloche), « Réglages » ; pour
// l'Admin, « Demandes de compte » quand il y en a en attente (connexion avec
// le fournisseur d'identité, LISTO_OIDC=on : nombre donné par /api/me). Le
// nombre de notifications non lues ne sera que sur la cloche.
function accountTile() {
  const requests = app.user.role === 'admin' ? app.user.accountRequests ?? 0 : 0;
  return tile(t('accueil.compte'), 'user', () => navigate('account'), rowsOf([
    row({ label: t('accueil.compte.monCompte'), onClick: () => navigate('account') }),
    row({ label: t('accueil.compte.notifications'), onClick: () => navigate('inbox') }),
    row({ label: t('accueil.compte.reglages'), onClick: () => navigate('settings') }),
    requests > 0 ? row({
      label: t('accueil.compte.demandes'),
      spoken: t('accueil.compte.demandes.lu', { count: requests }),
      count: requests,
      onClick: () => navigate('admin', { tab: 'comptes' }),
    }) : null,
  ].filter(Boolean)));
}

// Invitation (docs/cadrage-comptes.md 4.4, maquette design/comptes
// invite-accueil-vide-1, kit 16.51 .home-hint) : quand aucune fonction
// n'est utilisée (un invité dont l'Admin n'a encore rien ouvert, ou qui a
// tout éteint), une carte sur toute la largeur, au-dessus de la tuile
// Compte : « Bienvenue, Max », une phrase qui nomme la fonction à allumer
// (s'il n'y en a qu'une) et le bouton « Ouvrir Réglages › Fonctions ».
// Rien d'autorisé : la phrase seule (l'Admin s'en charge). La règle :
// welcomeHint (access.js). Un Admin et un Utilisateur ont toujours les
// Listes : seul un invité la voit (étape 3 du cadrage).
const HINT_ICONS = { projects: 'kanban', notes: 'note', lists: 'tasks' };
const HINT_TEXTS = { projects: 'accueil.bienvenue.projets', notes: 'accueil.bienvenue.notes', lists: 'accueil.bienvenue.listes' };
function welcomeCard(hint) {
  const text = hint.kind === 'one' ? t(HINT_TEXTS[hint.feature]) : t(hint.kind === 'several' ? 'accueil.bienvenue.plusieurs' : 'accueil.bienvenue.aucune');
  return h('section', { class: 'card home-hint', 'aria-labelledby': 'accueil-bienvenue' },
    h('div', { class: 'home-hint__icon', 'aria-hidden': 'true' }, icon(HINT_ICONS[hint.feature] ?? 'layers')),
    h('h2', { class: 'home-hint__title', id: 'accueil-bienvenue' }, t('accueil.bienvenue.titre', { name: app.user.displayName })),
    h('p', { class: 'home-hint__text' }, text),
    hint.kind === 'none' ? null
      : h('button', { class: 'btn btn--primary btn--block', type: 'button', onClick: () => navigate('features') }, icon('layers', 'icon--sm'), t('accueil.bienvenue.bouton')));
}

// --- Écran ---

export function renderHome(onLeave) {
  const pc = isDesktop();
  const tiles = h('div', { class: 'tiles' });
  const content = h('div', { class: 'scroll home-scroll' }, tiles);
  // Tout tient dans l'écran : rien ne défile (scroll-lock.js)
  const fit = lockWhenFits(content, tiles);
  onLeave(fit.stop);
  const date = h('p', { class: pc ? 'pc-head__sub' : 'home-head__date' });
  const notifications = bell();
  let leaving = false; // Accueil coupé : départ vers le premier écran demandé

  const draw = () => {
    date.textContent = longToday();
    notifications.paint();
    if (!app.data.loaded) {
      replace(tiles, h('p', { class: 'empty muted', role: 'status' }, t('accueil.chargement')));
      return;
    }
    // Accueil coupé (Réglages › Accueil, ici ou sur un autre appareil) :
    // le premier écran choisi le remplace
    // (un instant plus tard : jamais pendant que l'écran se pose)
    const first = firstScreen(app.data.home, shownFeatures());
    if (first !== 'home') {
      if (!leaving) {
        leaving = true;
        setTimeout(() => {
          if (app.route?.name === 'home') navigate(first, {}, { replace: true });
        });
      }
      return;
    }
    // Tuiles dans l'ordre choisi, sans les masquées ; « À offrir »
    // seulement si j'ai des réservations ; pas de tuile d'une fonction
    // coupée (Notes) ; une tuile seule sur sa ligne du téléphone prend
    // toute la largeur
    const build = { deadlines: () => deadlinesTile(tileAppointmentsNow()), lists: () => listsTile(pc), gifts: giftsTile, notes: () => notesTile(pc), account: accountTile, projects: projectsTile };
    const present = shownTiles(app.data.home, shownFeatures()).map((name) => [name, build[name]()]).filter(([, el]) => el);
    const layout = tileLayout(present.map(([name]) => name));
    present.forEach(([, el], i) => el.classList.toggle('tile--wide', layout[i].wide));
    // Aucune fonction utilisée : l'invitation en tête (access.js, welcomeHint)
    const hint = welcomeHint(shownFeatures(), allowedNow());
    replace(tiles, hint ? welcomeCard(hint) : null, present.map(([, el]) => el));
    // Pastilles des colonnes de la tuile « Un projet » : deux lignes au plus
    tiles.querySelectorAll('.tile__cols').forEach(fitChips);
    fit.update();
  };
  // Largeur changée (téléphone tourné, fenêtre élargie) : les pastilles
  // sont mesurées de nouveau (seulement si la largeur a changé)
  let width = 0;
  const resized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (tiles.clientWidth === width) return;
    width = tiles.clientWidth;
    tiles.querySelectorAll('.tile__cols').forEach(fitChips);
    fit.update();
  }) : null;
  resized?.observe(tiles);
  onLeave(() => resized?.disconnect());
  const idle = drawWhenIdle(content, draw);
  onLeave(onDataChange(idle.request));
  onLeave(idle.stop);
  onLeave(watchNewDay(draw));
  onLeave(watchMinute(() => idle.request()));
  draw();
  refreshData({ quiet: true });

  const hello = t('accueil.bonjour', { name: app.user.displayName ?? '' });
  const pill = syncPill(() => refreshData({ full: true }));
  if (pc) {
    return h('div', { class: 'screen' },
      h('header', { class: 'pc-head' },
        h('div', { class: 'pc-head__main' }, h('h1', { class: 'pc-head__hello' }, hello), date),
        h('div', { class: 'pc-head__tools' }, pill, notifications.el)),
      offlineBanner(),
      content);
  }
  return h('div', { class: 'screen' },
    h('header', { class: 'home-head' },
      h('h1', { class: 'home-head__hello' }, hello),
      h('div', { class: 'home-head__line' }, date, h('div', { class: 'home-head__tools' }, pill, notifications.el))),
    content);
}
