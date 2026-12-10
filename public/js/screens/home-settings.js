// Écran « Accueil » des Réglages (#/reglages/accueil, téléphone et
// ordinateur ; maquettes validées le 23 novembre 2026). Réglage du compte :
// le même sur tous les appareils de la personne (home-tiles.js,
// server/home.js, migration 40). Chaque changement part tout de suite par
// la file d'attente (copie locale, puis serveur) : hors ligne compris.
//
// - « Écran d'accueil » : interrupteur « Afficher l'Accueil », puis, Accueil
//   affiché, « Barre de menu sur l'Accueil » (3 décembre 2026,
//   docs/cadrage-barre-retour.md ; aussi sur ordinateur, sans effet sur son
//   écran : rangement identique). L'activer masque la tuile « Compte »
//   d'office ; la désactiver la ramène (home-tiles.js, applyHomeChange).
// - Accueil affiché : « Tuiles affichées », une ligne par tuile (icône, nom,
//   interrupteur), dans l'ordre de l'Accueil. Sans la barre de menu sur
//   l'Accueil, « Compte » ne se masque pas (interrupteur allumé et grisé) :
//   c'est le seul chemin de l'Accueil vers les Réglages ; avec elle, son
//   interrupteur est libre (accountLocked). « Réordonner » (à droite
//   du titre) passe en mode « Réordonner », comme les sous-tâches d'une
//   liste (screens/list.js) : poignée à glisser (doigt ou souris), boutons
//   « Monter » / « Descendre » (clavier, lecture à voix haute ; grisés aux
//   bouts), focus gardé sur le bouton touché, nouvelle place annoncée ;
//   « Terminé » ferme le mode.
// - Ligne « Projets » (25 novembre 2026) : deux zones. La partie gauche
//   (icône, nom, choix actuel en dessous, chevron) ouvre la feuille « Tuile
//   Projets » : trois choix (« Mes cartes », « Mes projets », « Un projet »)
//   et, pour « Un projet », la liste des projets ; appliqué tout de suite
//   (pas de « OK »), comme le reste de cet écran. L'interrupteur reste à
//   part (tuile affichée ou masquée).
// - Accueil à la carte (1er décembre 2026, docs/cadrage-accueil-perso.md ;
//   maquettes design/accueil-perso) : « Aperçu », un schéma de l'Accueil
//   (deux « Moitié » qui se suivent partagent une ligne ; une « Moitié »
//   seule sur sa ligne prend toute la largeur, pointillé et phrase « Seule
//   sur sa ligne : prend toute la largeur » ; sur ordinateur, la grille de
//   l'ordinateur, trois colonnes, « Moitié » = une colonne, « Pleine
//   largeur » = deux, pcTileSpans) ; il est lu en une phrase
//   courte (« Aperçu de l'Accueil : Agenda sur toute la largeur ; Listes et
//   Notes côte à côte ; … »). Chaque ligne de « Tuiles affichées » a deux
//   zones, comme la ligne « Projets » : la partie gauche (icône, nom, et
//   dessous le résumé de ses choix en couleur d'accent, « Pleine largeur ·
//   Rendez-vous et tâches · 3 prochains ») ouvre la feuille de la tuile ;
//   l'interrupteur reste à part (« Compte » : allumé et grisé). Chaque
//   feuille commence par « Largeur » (« Moitié | Pleine largeur ») ; puis
//   Agenda : « Afficher », « Les trois nombres », « En dessous » ; Listes :
//   « Par type » ou « Des listes choisies » (quatre au plus) ; Notes et
//   « À offrir » : combien (2, 3 ou 5) ; Projets : ses trois choix ;
//   Compte : la largeur seulement. Appliqué tout de suite (pas de « OK »).
// - Plusieurs tuiles Projets (décision du propriétaire du 10 décembre
//   2026) : sous les tuiles, « Ajouter une tuile Projets » (six au plus en
//   tout) ajoute une tuile au premier choix libre, juste après la dernière
//   tuile Projets, et ouvre sa feuille ; dans la feuille d'une tuile en
//   plus, « Retirer ». Un choix déjà sur une autre tuile
//   Projets est grisé, avec « Déjà sur une autre tuile » (home-tiles.js,
//   projectsChoicesTaken). Avec plus d'une tuile Projets, l'« Aperçu » et
//   « Réordonner » les nomment par leur contenu (« Projets · Mes cartes »).
// - Accueil désactivé : « Premier écran », trois choix (Échéances, Listes,
//   Notes ; une coche sur le choisi), à la place des tuiles.
// - Notes coupées (Réglages › Fonctions, features.js) : ni la tuile Notes
//   dans la liste (sa place et son état sont gardés), ni « Notes » parmi
//   les premiers écrans (choisi avant : « Listes » est coché, le choix
//   gardé revient avec les notes).
// Textes posés avec textContent (h()) ; aucun curseur mis tout seul.

import { h, icon, replace } from '../dom.js';
import { goParent } from '../router.js';
import { app, onDataChange, shownFeatures, isDesktop } from '../app.js';
import * as actions from '../actions.js';
import { announce } from '../announce.js';
import { drawWhenIdle, openSheet } from '../ui.js';
import { projectsTileShown } from '../projects-tile.js';
import { screenAllowed } from '../features.js';
import { projectsInOrder } from './projects.js';
import {
  normalizeHome, applyHomeChange, ALWAYS_SHOWN, accountLocked, tilesFor, startScreens, firstScreen, mergeTileOrder, shownTiles, tileLayout, layoutRows, fullTiles, tileWidth,
  pcTileSpans, pcRows, PC_COLUMNS, baseTile, projectsTileNames, projectsTileChoice, projectsChoicesTaken, addProjectsTileChange, removeProjectsTileChange, projectsTileRemovable, PROJECTS_TILES_MAX,
  TILE_WIDTHS, AGENDA_NEXT, TILE_COUNTS, LISTS_TILE_MAX,
} from '../home-tiles.js';
import { agendaTileShown } from '../agenda-tile.js';
import { listsTileShown, chosenListIds, toggleChosenList } from '../lists-tile.js';
import { appointmentsOn } from '../features.js';
import { hasGifts } from '../gifts.js';
import { computeSummaries, loadListSort } from '../store.js';
import { listIcon } from '../list-icons.js';
import { topbar } from './settings.js';
import { t, formatList } from '../i18n.js';

// Tuiles : icône, nom (le même que sur l'Accueil), phrase dessous
// (lue au moment d'afficher : la langue est alors choisie)
const TILE_INFO = {
  deadlines: { iconName: 'calendar', name: () => t('accueil.echeances') },
  lists: { iconName: 'tasks', name: () => t('accueil.listes') },
  gifts: { iconName: 'gift', name: () => t('offrir.titre'), sub: () => t('reglages.accueil.offrir.detail') },
  notes: { iconName: 'note', name: () => t('accueil.notes') },
  projects: { iconName: 'kanban', name: () => t('accueil.projets') },
  // (phrase lue : toujours affichée sans la barre de menu sur l'Accueil,
  // facultative avec elle)
  account: { iconName: 'user', name: () => t('accueil.compte'), sub: (home) => (accountLocked(home) ? t('reglages.accueil.compte.detail') : t('reglages.accueil.compte.facultative')) },
};
// Premiers écrans possibles : icône et nom (ceux du bandeau du bas)
const START_INFO = {
  deadlines: { iconName: 'calendar', name: () => t('navigation.echeances') },
  lists: { iconName: 'tasks', name: () => t('navigation.listes') },
  notes: { iconName: 'note', name: () => t('navigation.notes') },
  projects: { iconName: 'kanban', name: () => t('navigation.projets') },
};

// Icône et nom de base d'une tuile (une tuile Projets en plus : ceux de
// « Projets »)
const infoOf = (name) => TILE_INFO[baseTile(name)];

export function renderHomeSettings(onLeave = () => {}) {
  const body = h('div', { class: 'body' });
  let reordering = false;
  // Boutons à remettre sous le focus après le prochain dessin (le premier
  // actif trouvé) : le focus reste sur le bouton touché
  let focusAfterDraw = null;
  let drawn = '';

  // Interrupteur (role="switch") avec son titre et sa description reliés
  // (help : la ligne a une phrase sous son titre)
  const switchButton = (key, on, { disabled = false, help = true, onToggle = null } = {}) => h('button', {
    class: 'switch',
    type: 'button',
    role: 'switch',
    'aria-checked': String(on),
    'aria-labelledby': `accueil-${key}-titre`,
    'aria-describedby': help ? `accueil-${key}-aide` : null,
    'data-key': key,
    disabled,
    onClick: onToggle,
  });

  // « Afficher l'Accueil »
  const enabledPart = (home) => [
    h('h2', { class: 'section-title' }, t('reglages.accueil.ecran')),
    h('div', { class: 'group list-options' },
      h('div', { class: 'toggle-row' },
        h('div', { class: 'grow' },
          h('span', { class: 'row__title', id: 'accueil-enabled-titre' }, t('reglages.accueil.afficher')),
          h('span', { class: 'row__sub', id: 'accueil-enabled-aide' }, home.enabled ? t('reglages.accueil.afficher.oui') : t('reglages.accueil.afficher.non'))),
        switchButton('enabled', home.enabled, { onToggle: () => actions.setHome({ enabled: !home.enabled }) })),
      // « Barre de menu sur l'Accueil » : seulement quand l'Accueil est affiché
      home.enabled ? h('div', { class: 'toggle-row' },
        h('div', { class: 'grow' },
          h('span', { class: 'row__title', id: 'accueil-tabbar-titre' }, t('reglages.accueil.barre')),
          h('span', { class: 'row__sub', id: 'accueil-tabbar-aide' }, t('reglages.accueil.barre.detail'))),
        switchButton('tabbar', home.tabbar, { onToggle: () => actions.setHome({ tabbar: !home.tabbar }) })) : null),
  ];

  // Titre de section avec son bouton à droite (« Réordonner » / « Terminé »)
  const tilesHead = () => h('div', { class: 'section-head' },
    h('h2', { class: 'section-title', id: 'accueil-tuiles' }, t('reglages.accueil.tuiles')),
    reordering
      ? h('button', { class: 'btn btn--sm btn--primary', type: 'button', 'data-key': 'reorder', onClick: () => setReordering(false) }, t('reglages.accueil.termine'))
      : h('button', { class: 'btn btn--sm btn--secondary', type: 'button', 'data-key': 'reorder', onClick: () => setReordering(true) }, icon('menu-lines', 'icon--sm'), t('reglages.accueil.reordonner')));
  const setReordering = (on) => {
    reordering = on;
    focusAfterDraw = ['[data-key="reorder"]'];
    draw(true);
  };

  // Une tuile : deux zones (Accueil à la carte, 1er décembre 2026). La
  // partie gauche (icône, nom, résumé de ses choix dessous, chevron) ouvre
  // la feuille de la tuile ; l'interrupteur « affichée » reste à part
  // (« Compte » : allumé et grisé ; « À offrir » et « Compte » gardent leur
  // phrase, lue avec l'interrupteur)
  const tileRow = (home, name) => {
    const info = infoOf(name);
    // « Compte » : verrouillée sans la barre de menu sur l'Accueil
    const always = name === ALWAYS_SHOWN && accountLocked(home);
    const shown = always || !home.hidden.includes(name);
    const key = `tile-${name}`;
    const toggle = switchButton(key, shown, {
      disabled: always,
      help: Boolean(info.sub),
      onToggle: () => actions.setHome({ hidden: shown ? [...home.hidden, name] : home.hidden.filter((other) => other !== name) }),
    });
    const parts = summaryOf(home, name);
    return h('div', { class: 'row row--split' },
      h('button', {
        class: 'row__open', type: 'button', 'aria-haspopup': 'dialog', 'data-key': `open-${name}`,
        'aria-label': t('reglages.accueil.tuile.ouvrir', { name: info.name(), summary: parts.join(' · ') }),
        onClick: (event) => openTileSheet(name, event.currentTarget),
      },
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(info.iconName)),
      h('span', { class: 'row__body' },
        h('span', { class: 'row__title', id: `accueil-${key}-titre` }, info.name()),
        // Passage à la ligne seulement entre deux morceaux du résumé
        h('span', { class: 'row__sub' }, parts.map((part, i) => [i ? ' ' : null, h('span', { class: 'home-sum__part' }, i < parts.length - 1 ? `${part} ·` : part)]))),
      icon('chev-r', 'icon--sm')),
      // Tuile Projets : une corbeille la retire d'un appui (10 décembre 2026,
      // demande du propriétaire ; aussi « Retirer » dans sa feuille), sur
      // toutes les tuiles Projets tant qu'il y en a plus d'une ; la dernière
      // qui reste se masque seulement, par son interrupteur.
      removable(name) ? h('button', {
        class: 'icon-btn home-row__remove', type: 'button', 'data-key': `retirer-${name}`,
        'aria-label': t('reglages.accueil.projets.retirerNom', { name: tileName(home, name) }),
        'data-pc-tip': t('reglages.accueil.projets.retirer'),
        onClick: () => removeTile(name),
      }, icon('trash', 'icon--sm')) : null,
      h('span', { class: 'row__sep', 'aria-hidden': 'true' }),
      info.sub ? h('span', { class: 'visually-hidden', id: `accueil-${key}-aide` }, info.sub(home)) : null,
      toggle);
  };

  // Une tuile Projets se retire tant qu'il y en a plus d'une (la dernière
  // se masque seulement, par son interrupteur ; règle projectsTileRemovable)
  const removable = (name) => projectsTileRemovable(app.data.home, name);
  // Retirer une tuile Projets : par la file d'attente, annoncé, puis
  // l'écran redessiné ; le focus va sur « Ajouter une tuile Projets » (la
  // ligne n'existe plus). Rend false quand il n'y avait rien à retirer.
  // (depuis la feuille : pas de focus posé derrière elle, sa fermeture
  // s'en charge)
  async function removeTile(name, { fromSheet = false } = {}) {
    const change = removeProjectsTileChange(app.data.home, name);
    if (!change) return false;
    await actions.setHome(change);
    announce(t('reglages.accueil.projets.retiree'));
    if (!fromSheet) focusAfterDraw = ['[data-key="ajouter-projets"]'];
    draw(true);
    return true;
  }

  // Résumé des choix d'une tuile, en morceaux (« Pleine largeur »,
  // « Rendez-vous et tâches », « 3 prochains »), tel qu'il s'affiche
  const summaryOf = (home, name) => {
    const width = t(tileWidth(home, name) === 'full' ? 'reglages.accueil.largeur.pleine' : 'reglages.accueil.largeur.moitie');
    switch (name) {
      case 'deadlines': {
        const shown = agendaTileShown(home.agendaTile, { appointmentsUsed: appointmentsUsed() });
        const kinds = t({ both: 'reglages.accueil.agenda.tout', appointments: 'reglages.accueil.agenda.rendezVous', tasks: 'reglages.accueil.agenda.taches' }[shown.kinds]);
        const below = shown.below === 'next' ? t('reglages.accueil.agenda.resume.prochains', { count: shown.next })
          : shown.below === 'none' ? t('reglages.accueil.agenda.resume.rien')
            : t(shown.todayOf === 'appointments' ? 'reglages.accueil.agenda.resume.rdvJour' : 'reglages.accueil.agenda.resume.tachesJour');
        return [width, kinds, below, shown.counts ? null : t('reglages.accueil.agenda.resume.sansNombres')].filter(Boolean);
      }
      case 'lists': {
        const chosen = listsTileShown(home, app.data);
        return [width, chosen.mode === 'chosen' ? t('reglages.accueil.listes.choisies', { count: chosen.lists.length }) : t('reglages.accueil.listes.parType')];
      }
      case 'notes': return [width, t('reglages.accueil.notes.nombre', { count: home.notesTile.count })];
      case 'gifts': return [width, t('reglages.accueil.offrir.nombre', { count: home.giftsTile.count })];
      default:
        return baseTile(name) === 'projects' ? [width, choiceText(home, name)] : [width];
    }
  };
  const appointmentsUsed = () => appointmentsOn(app.data, app.user?.role);

  // « Aperçu » : l'Accueil en petit (les tuiles qui y sont vraiment, dans
  // leur ordre et leur largeur ; « À offrir » seulement avec un cadeau
  // réservé, comme sur l'Accueil). Une « Moitié » seule sur sa ligne :
  // pointillé sur son côté vide, et la phrase dessous. Lu en une phrase
  // (role="img") ; le dessin lui-même est caché aux lecteurs d'écran.
  const previewPart = (home, features) => {
    const names = shownTiles(home, features).filter((name) => name !== 'gifts' || hasGifts(app.data, app.user.id));
    if (isDesktop()) return pcPreviewPart(home, names);
    const rows = layoutRows(tileLayout(names, fullTiles(home)));
    const nameOf = (tile) => tileName(home, tile.name);
    const spoken = rows.map((row) => (row.length === 2
      ? t('reglages.accueil.apercu.cote', { names: formatList(row.map(nameOf)) })
      : t(row[0].alone ? 'reglages.accueil.apercu.etiree' : 'reglages.accueil.apercu.pleine', { name: nameOf(row[0]) })));
    const stretched = rows.some((row) => row[0].alone);
    return [
      h('h2', { class: 'section-title' }, t('reglages.accueil.apercu')),
      h('div', { class: 'group home-preview', role: 'img', 'aria-label': t('reglages.accueil.apercu.lu', { rows: spoken.join(t('reglages.accueil.apercu.separateur')) }) },
        h('div', { class: 'home-preview__grid', 'aria-hidden': 'true' }, rows.flat().map((tile) => h('div', {
          class: `home-preview__tile${tile.alone ? ' home-preview__tile--alone' : tile.wide ? ' home-preview__tile--wide' : ''}`,
        }, icon(infoOf(tile.name).iconName), h('span', {}, nameOf(tile))))),
        stretched ? h('p', { class: 'home-preview__hint', 'aria-hidden': 'true' }, h('span', { class: 'home-preview__swatch' }), t('reglages.accueil.apercu.seule')) : null),
    ];
  };

  // « Aperçu » sur ordinateur (décision du 1er décembre 2026, option « A ») :
  // la grille de l'ordinateur, trois colonnes (pcTileSpans) : « Moitié » =
  // une colonne, « Pleine largeur » = deux ; une tuile étirée pour ne
  // laisser aucun trou (la dernière ligne comprise) a un pointillé sur ses
  // colonnes en plus, et la phrase
  // dessous. Lu en une phrase : « Agenda sur 2 colonnes et Listes sur 1
  // colonne côte à côte ; … ». Le téléphone garde son « Aperçu » (au-dessus).
  const pcPreviewPart = (home, names) => {
    const rows = pcRows(pcTileSpans(names, fullTiles(home), PC_COLUMNS), PC_COLUMNS);
    const nameOf = (tile) => tileName(home, tile.name);
    const partOf = (tile) => t('reglages.accueil.apercu.colonnes', { name: nameOf(tile), count: tile.span });
    const spoken = rows.map((row) => {
      if (row.length > 1) return t('reglages.accueil.apercu.cote', { names: formatList(row.map(partOf)) });
      return row[0].span === PC_COLUMNS ? t('reglages.accueil.apercu.pleine', { name: nameOf(row[0]) }) : partOf(row[0]);
    });
    const stretched = rows.flat().some((tile) => tile.stretched);
    // Colonnes en plus d'une tuile étirée : une (pointillé sur la dernière)
    // ou deux (une « Moitié » seule sur la dernière ligne : --stretched2)
    const wide = fullTiles(home);
    const extraOf = (tile) => (tile.span - (wide.includes(tile.name) ? 2 : 1) === 2 ? ' home-preview__tile--stretched2' : '');
    return [
      h('h2', { class: 'section-title' }, t('reglages.accueil.apercu')),
      h('div', { class: 'group home-preview', role: 'img', 'aria-label': t('reglages.accueil.apercu.lu', { rows: spoken.join(t('reglages.accueil.apercu.separateur')) }) },
        h('div', { class: 'home-preview__grid home-preview__grid--pc', 'aria-hidden': 'true' }, rows.flat().map((tile) => h('div', {
          class: `home-preview__tile${tile.span > 1 ? ` home-preview__tile--span${tile.span}` : ''}${tile.stretched ? ` home-preview__tile--stretched${extraOf(tile)}` : ''}`,
        }, icon(infoOf(tile.name).iconName), h('span', {}, nameOf(tile))))),
        stretched ? h('p', { class: 'home-preview__hint', 'aria-hidden': 'true' }, h('span', { class: 'home-preview__swatch' }), t('reglages.accueil.apercu.etireePc')) : null),
    ];
  };

  // Choix actuel d'une tuile Projets, tel qu'il s'affiche (un projet que je
  // ne vois plus : « Mes cartes », comme sur l'Accueil, ou, quand une autre
  // tuile montre déjà « Mes cartes », « Projet plus disponible : tuile
  // cachée »)
  const choiceText = (home, name = 'projects') => {
    const shown = projectsTileShown(home, app.data, name);
    if (!shown) return t('reglages.accueil.projets.introuvable');
    if (shown.mode === 'project') return t('reglages.accueil.projets.projetNomme', { name: shown.project.name });
    return t(shown.mode === 'projects' ? 'reglages.accueil.projets.projets' : 'reglages.accueil.projets.cartes');
  };
  // Nom d'une tuile dans l'« Aperçu », « Réordonner » et les annonces : son
  // nom (« Projets »), ou, avec plus d'une tuile Projets, son contenu
  // (« Projets · Mes cartes », « Projets · Un projet : Maison »)
  // (« Un projet » : le nom du projet seul, la place manque dans l'« Aperçu »)
  const tileName = (home, name) => {
    if (baseTile(name) !== 'projects' || projectsTileNames(home).length < 2) return infoOf(name).name();
    const shown = projectsTileShown(home, app.data, name);
    return shown?.mode === 'project' ? shown.project.name : t('reglages.accueil.projets.nomTuile', { choice: choiceText(home, name) });
  };

  // --- Feuilles des tuiles (petite fenêtre sur ordinateur) ---
  // Chaque appui part tout de suite par la file d'attente (hors ligne
  // compris) ; la feuille garde sa propre copie du choix et se repeint sur
  // place (le focus reste sur le bouton touché). L'écran est redessiné
  // derrière : à la fermeture, le focus revient sur la nouvelle ligne.

  const radio = () => h('span', { class: 'radio', 'aria-hidden': 'true' });
  const sheetSection = (title, ...content) => {
    const id = `tuile-${Math.random().toString(36).slice(2, 8)}`;
    return { id, el: h('div', { class: 'home-sheet__sec' }, h('h3', { class: 'sheet__section', id }, title), content) };
  };
  const sheetHint = (text) => h('p', { class: 'home-sheet__hint' }, text);
  // Choix exclusif en boutons (« segmented ») : la coche sur le choix actif
  // (et aria-checked), jamais la couleur seule ; paint() le repeint
  const segmented = ({ label, options, get, set, mini = false }) => {
    const buttons = options.map(([value, text]) => h('button', {
      class: 'segmented__opt', type: 'button', role: 'radio', 'data-value': String(value),
      onClick: () => { if (get() !== value) set(value); },
    }));
    const paint = () => buttons.forEach((button, i) => {
      const [value, text] = options[i];
      const on = get() === value;
      button.setAttribute('aria-checked', String(on));
      replace(button, on && !mini ? icon('check', 'icon--sm icon--check') : null, text);
    });
    paint();
    return { el: h('div', { class: `segmented${mini ? ' segmented--mini' : ''}`, role: 'radiogroup', 'aria-label': label }, buttons), paint };
  };
  // Case à cocher (role="checkbox") : la case, une icône, le nom
  const tickRow = ({ label, iconName, get, toggle, locked = () => false }) => {
    const box = h('span', { class: 'tick', 'aria-hidden': 'true' });
    const button = h('button', { class: 'tick-row', type: 'button', role: 'checkbox', onClick: () => { if (!locked()) toggle(); } },
      box, iconName ? icon(iconName, 'icon--sm') : null, h('span', { class: 'grow' }, label));
    const paint = () => {
      const on = get();
      button.setAttribute('aria-checked', String(on));
      button.disabled = locked();
      box.classList.toggle('is-on', on);
      replace(box, on ? icon('check') : null);
    };
    paint();
    return { el: button, paint };
  };
  // Choix exclusif sur une ligne (role="radio") : rond plein ET texte en
  // gras sur le choix actif
  const radioRow = ({ title, sub = null, get, set, disabled = () => false }) => {
    const titleEl = h('span', { class: 'radio-row__title' });
    const subEl = sub ? h('span', { class: 'radio-row__sub' }) : null;
    const button = h('button', {
      class: `radio-row${sub ? ' radio-row--two' : ''}`, type: 'button', role: 'radio',
      onClick: () => { if (!disabled() && !get()) set(); },
    }, radio(), h('span', { class: 'radio-row__body' }, titleEl, subEl));
    const paint = () => {
      const on = get();
      titleEl.textContent = typeof title === 'function' ? title() : title;
      if (subEl) subEl.textContent = typeof sub === 'function' ? sub() : sub;
      button.setAttribute('aria-checked', String(on));
      button.disabled = disabled();
      button.classList.toggle('is-on', on);
      button.querySelector('.radio').classList.toggle('is-on', on);
    };
    paint();
    return { el: button, paint };
  };

  // « Largeur » : « Moitié | Pleine largeur », pour chaque tuile
  const widthSection = (name, home = app.data.home) => {
    let width = tileWidth(home, name);
    const control = segmented({
      label: t('reglages.accueil.largeur'),
      options: TILE_WIDTHS.map((value) => [value, t(value === 'full' ? 'reglages.accueil.largeur.pleine' : 'reglages.accueil.largeur.moitie')]),
      get: () => width,
      set: (value) => {
        width = value;
        actions.setHome({ widths: { [name]: value } });
        control.paint();
      },
    });
    return sheetSection(t('reglages.accueil.largeur'), control.el).el;
  };

  // Ouvre la feuille d'une tuile
  // home : le réglage à montrer (une tuile tout juste ajoutée : le réglage
  // obtenu, avant même que la copie locale l'ait enregistré)
  function openTileSheet(name, opener, home = app.data.home) {
    const projects = baseTile(name) === 'projects';
    const content = projects ? projectsSheet(name, home) : {
      deadlines: agendaSheet, lists: listsSheet, notes: () => countSheet('notesTile', 'reglages.accueil.notes.combien', t('reglages.accueil.notes.detail')),
      gifts: () => countSheet('giftsTile', 'reglages.accueil.offrir.combien', t('reglages.accueil.offrir.detail')),
      account: () => [sheetHint(TILE_INFO.account.sub(app.data.home))],
    }[name]();
    // Une tuile Projets se retire tant qu'il y en a plus d'une
    let sheet = null;
    const remove = removable(name) ? h('button', {
      // (texte court « Retirer » sur la ligne de « OK » ; le lecteur d'écran
      // lit le nom entier, « Retirer cette tuile »)
      class: 'btn btn--secondary', type: 'button', 'data-key': 'retirer', 'aria-label': t('reglages.accueil.projets.retirer'),
      onClick: async () => {
        // (redessiné tout de suite : à la fermeture, le focus va sur
        // « Ajouter une tuile Projets »)
        if (await removeTile(name, { fromSheet: true })) sheet?.close();
      },
    }, icon('trash', 'icon--sm'), t('reglages.accueil.projets.retirer.court')) : null;
    // « OK » en bas (10 décembre 2026, demande du propriétaire) : chaque
    // choix est déjà enregistré au moment où on le touche ; ce bouton ferme
    // la feuille, pour qu'on ne cherche pas comment valider. Sur la même
    // ligne que « Retirer » (une seule ligne de boutons)
    const done = h('button', {
      class: 'btn btn--primary', type: 'button', 'data-key': 'ok',
      onClick: () => sheet?.close(),
    }, t('reglages.accueil.tuile.ok'));
    const buttons = h('div', { class: 'home-sheet__sec home-sheet__actions' }, remove, done);
    sheet = openSheet({
      title: projects ? t('reglages.accueil.projets.titre') : t('reglages.accueil.tuile.titre', { name: TILE_INFO[name].name() }),
      content: [widthSection(name, home), content, buttons],
      scroll: true,
      pc: 'modal',
      size: 'sm',
      returnTo: opener,
      // L'écran a été redessiné derrière (choix changé) : le focus revient
      // sur la nouvelle ligne de la tuile
      // (tuile retirée : sur « Ajouter une tuile Projets »)
      onClose: () => {
        const tileRowEl = opener.isConnected ? null : body.querySelector(`[data-key="open-${name}"]`) ?? body.querySelector('[data-key="ajouter-projets"]');
        tileRowEl?.focus({ preventScroll: true });
      },
    });
  }

  // Feuille « Tuile Agenda » : « Afficher » (« Rendez-vous », « Tâches et
  // cartes », au moins un ; seulement quand les rendez-vous sont utilisés),
  // « Les trois nombres » (interrupteur ; leurs noms suivent ce qui est
  // affiché), « En dessous » (« Rien », « Les rendez-vous du jour » ou
  // « Les tâches du jour », « Les prochains » et 2 | 3 | 5). Jamais ni les
  // nombres ni rien dessous : « Rien » est grisé sans les nombres, et
  // l'interrupteur des nombres grisé avec « Rien ».
  function agendaSheet() {
    const value = { ...normalizeHome(app.data.home).agendaTile };
    const used = appointmentsUsed();
    const parts = [];
    const save = () => {
      actions.setHome({ agendaTile: { ...value } });
      paint();
    };
    const shown = () => agendaTileShown(value, { appointmentsUsed: used });
    const ticks = [
      tickRow({ label: t('reglages.accueil.agenda.rendezVous'), iconName: 'calendar-clock', get: () => value.appointments, toggle: () => { value.appointments = !value.appointments; save(); }, locked: () => value.appointments && !value.tasks }),
      tickRow({ label: t('reglages.accueil.agenda.taches'), iconName: 'tasks', get: () => value.tasks, toggle: () => { value.tasks = !value.tasks; save(); }, locked: () => value.tasks && !value.appointments }),
    ];
    // (rendez-vous non utilisés : ce choix ne ferait rien, il n'est pas proposé)
    const show = sheetSection(t('reglages.accueil.agenda.afficher'));
    if (used) {
      show.el.append(h('div', { class: 'group', role: 'group', 'aria-labelledby': show.id }, ticks.map((tick) => tick.el)), sheetHint(t('reglages.accueil.agenda.unDesDeux')));
      parts.push(show.el);
    }
    // Les trois nombres
    const countsTitle = h('span', { class: 'row__title', id: `accueil-nombres-${show.id}` });
    const countsSub = h('span', { class: 'row__sub', id: `accueil-nombres-aide-${show.id}` });
    const countsSwitch = h('button', {
      class: 'switch', type: 'button', role: 'switch', 'aria-labelledby': countsTitle.id, 'aria-describedby': countsSub.id,
      onClick: () => {
        if (value.below === 'none') return;
        value.counts = !value.counts;
        save();
      },
    });
    parts.push(sheetSection(t('reglages.accueil.agenda.nombres'),
      h('div', { class: 'group list-options' }, h('div', { class: 'toggle-row' }, h('div', { class: 'grow' }, countsTitle, countsSub), countsSwitch))).el);
    // En dessous
    const choose = (below) => () => { value.below = below; save(); };
    const belowRows = [
      radioRow({ title: t('reglages.accueil.agenda.dessous.rien'), get: () => value.below === 'none', set: choose('none'), disabled: () => !value.counts }),
      radioRow({ title: () => t(value.appointments ? 'reglages.accueil.agenda.dessous.rdvJour' : 'reglages.accueil.agenda.dessous.tachesJour'), get: () => value.below === 'today', set: choose('today') }),
    ];
    const nextPick = h('button', { class: 'radio-row__pick', type: 'button', role: 'radio', onClick: () => { if (value.below !== 'next') choose('next')(); } },
      radio(), h('span', { class: 'radio-row__body' }, h('span', { class: 'radio-row__title' }, t('reglages.accueil.agenda.dessous.prochains'))));
    const nextCount = segmented({
      label: t('reglages.accueil.agenda.combien'), mini: true,
      options: AGENDA_NEXT.map((n) => [n, String(n)]),
      get: () => value.next,
      set: (n) => { value.next = n; value.below = 'next'; save(); },
    });
    const nextRow = h('div', { class: 'radio-row radio-row--with' }, nextPick, nextCount.el);
    const below = sheetSection(t('reglages.accueil.agenda.dessous'));
    const rienHint = sheetHint(t('reglages.accueil.agenda.dessous.rienSansNombres'));
    below.el.append(h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': below.id }, belowRows.map((row) => row.el), nextRow), rienHint);
    parts.push(below.el);
    function paint() {
      ticks.forEach((tick) => tick.paint());
      countsTitle.textContent = t(shown().kinds === 'appointments' ? 'reglages.accueil.agenda.nombres.rdv' : 'reglages.accueil.agenda.nombres.mixte');
      countsSub.textContent = value.below === 'none' ? t('reglages.accueil.agenda.nombres.toujours') : '';
      countsSub.hidden = value.below !== 'none';
      countsSwitch.setAttribute('aria-checked', String(value.counts));
      countsSwitch.disabled = value.below === 'none';
      belowRows.forEach((row) => row.paint());
      const next = value.below === 'next';
      nextPick.setAttribute('aria-checked', String(next));
      nextRow.classList.toggle('is-on', next);
      nextPick.querySelector('.radio').classList.toggle('is-on', next);
      nextCount.paint();
      rienHint.hidden = value.counts;
    }
    paint();
    return parts;
  }

  // Feuille « Tuile Listes » : « Par type » ou « Des listes choisies », puis
  // mes listes (dans l'ordre de l'écran Listes) à cocher, quatre au plus
  // (les autres grisées une fois quatre cochées)
  function listsSheet() {
    const lists = computeSummaries(app.data, { sort: loadListSort() });
    const ordered = lists.map((list) => list.id);
    const value = { mode: normalizeHome(app.data.home).listsTile.mode, listIds: chosenListIds(app.data.home, app.data) };
    const save = () => {
      actions.setHome({ listsTile: { mode: value.mode, listIds: [...value.listIds] } });
      paint();
    };
    const modes = [
      radioRow({ title: t('reglages.accueil.listes.parType'), sub: t('reglages.accueil.listes.parType.detail'), get: () => value.mode === 'types', set: () => { value.mode = 'types'; save(); } }),
      radioRow({
        title: t('reglages.accueil.listes.choisies.titre'),
        sub: lists.length ? t('reglages.accueil.listes.choisies.detail') : t('reglages.accueil.listes.aucune'),
        get: () => value.mode === 'chosen', set: () => { value.mode = 'chosen'; save(); }, disabled: () => !lists.length,
      }),
    ];
    const ticks = lists.map((list) => tickRow({
      label: list.name, iconName: listIcon(list),
      get: () => value.listIds.includes(list.id),
      toggle: () => {
        const next = toggleChosenList(value.listIds, list.id, ordered);
        if (!next) return;
        value.listIds = next;
        save();
      },
      locked: () => !value.listIds.includes(list.id) && value.listIds.length >= LISTS_TILE_MAX,
    }));
    const content = sheetSection(t('reglages.accueil.listes.contenu'));
    content.el.append(h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': content.id }, modes.map((row) => row.el)));
    const chosen = sheetSection(t('reglages.accueil.listes.section'));
    chosen.el.append(h('div', { class: 'group', role: 'group', 'aria-labelledby': chosen.id }, ticks.map((tick) => tick.el)), sheetHint(t('reglages.accueil.listes.max', { count: LISTS_TILE_MAX })));
    function paint() {
      modes.forEach((row) => row.paint());
      ticks.forEach((tick) => tick.paint());
      chosen.el.hidden = value.mode !== 'chosen';
    }
    paint();
    return [content.el, chosen.el];
  }

  // Feuilles « Tuile Notes » et « Tuile À offrir » : combien de lignes
  function countSheet(key, title, hint) {
    let count = normalizeHome(app.data.home)[key].count;
    const control = segmented({
      label: t(title), options: TILE_COUNTS.map((n) => [n, String(n)]),
      get: () => count,
      set: (n) => {
        count = n;
        actions.setHome({ [key]: { count: n } });
        control.paint();
      },
    });
    return [sheetSection(t(title), control.el, sheetHint(hint)).el];
  }

  // Feuille « Tuile Projets » (petite fenêtre sur ordinateur) : la largeur
  // (openTileSheet), puis trois choix exclusifs (rond plein ET texte en
  // gras sur le choix actif, jamais la couleur seule), puis, pour « Un
  // projet », un choix parmi mes projets (la plus récente activité
  // d'abord). Chaque appui part tout de suite par la file d'attente (hors
  // ligne compris). « Un projet » sans projet encore choisi (ou plus
  // visible) : le premier de la liste ; aucun projet : « Un projet » grisé.
  // Plusieurs tuiles Projets (10 décembre 2026) : name est la tuile réglée ;
  // les choix pris par les autres tuiles Projets sont grisés, avec « Déjà
  // sur une autre tuile » (jamais deux fois le même choix).
  function projectsSheet(name = 'projects', home = app.data.home) {
    const projects = projectsInOrder();
    const taken = projectsChoicesTaken(home, name);
    const isTaken = (projectId) => taken.projectIds.includes(String(projectId).toLowerCase());
    const free = projects.filter((project) => !isTaken(project.id));
    const shown = projectsTileShown(home, app.data, name);
    const kept = projectsTileChoice(home, name);
    let mode = shown?.mode ?? kept?.mode ?? 'cards';
    let projectId = shown?.project?.id ?? null;
    const choose = (next, nextProject = null) => {
      mode = next;
      projectId = next === 'project' ? nextProject ?? projectId ?? free[0]?.id ?? null : null;
      if (mode === 'project' && !projectId) return;
      const choice = mode === 'project' ? { mode, projectId } : { mode };
      // (toutes les tuiles en plus, lues au moment du choix : la copie
      // locale, ou le réglage de l'ouverture s'il est plus récent)
      const tiles = { ...normalizeHome(home).projectsTiles, ...normalizeHome(app.data.home).projectsTiles };
      actions.setHome(name === 'projects' ? { projectsTile: choice } : { projectsTiles: { ...tiles, [name]: choice } });
      paint();
    };
    const modeRow = (value, title, sub, disabled = false) => h('button', {
      class: 'radio-row radio-row--two', type: 'button', role: 'radio', 'data-mode': value, disabled,
      onClick: () => choose(value),
    },
    radio(),
    h('span', { class: 'radio-row__body' },
      h('span', { class: 'radio-row__title' }, title),
      h('span', { class: 'radio-row__sub' }, sub)));
    const already = t('reglages.accueil.projets.dejaPris');
    const modes = [
      modeRow('cards', t('reglages.accueil.projets.cartes'), taken.cards ? already : t('reglages.accueil.projets.cartes.detail'), taken.cards),
      modeRow('projects', t('reglages.accueil.projets.projets'), taken.projects ? already : t('reglages.accueil.projets.projets.detail'), taken.projects),
      modeRow('project', t('reglages.accueil.projets.projet'),
        !projects.length ? t('reglages.accueil.projets.aucun') : free.length ? t('reglages.accueil.projets.projet.detail') : already, !free.length),
    ];
    const projectRows = projects.map((project) => h('button', {
      class: `radio-row${isTaken(project.id) ? ' radio-row--two' : ''}`, type: 'button', role: 'radio', 'data-project': project.id, disabled: isTaken(project.id),
      onClick: () => choose('project', project.id),
    }, radio(), icon('kanban', 'icon--sm'), h('span', { class: 'radio-row__body' }, h('span', { class: 'radio-row__title' }, project.name),
      isTaken(project.id) ? h('span', { class: 'radio-row__sub' }, already) : null)));
    const sectionId = `tuile-projets-${Math.random().toString(36).slice(2, 8)}`;
    const projectPart = h('div', {},
      h('h3', { class: 'sheet__section', id: sectionId }, t('reglages.accueil.projets.section')),
      h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': sectionId }, projectRows));
    const paintRow = (row, on) => {
      row.setAttribute('aria-checked', String(on));
      row.classList.toggle('is-on', on);
      row.querySelector('.radio').classList.toggle('is-on', on);
    };
    function paint() {
      for (const row of modes) paintRow(row, row.dataset.mode === mode);
      for (const row of projectRows) paintRow(row, mode === 'project' && row.dataset.project === projectId);
      projectPart.hidden = mode !== 'project';
    }
    paint();
    return [h('div', { class: 'home-sheet__sec' },
      h('div', { class: 'group', role: 'radiogroup', 'aria-label': t('reglages.accueil.projets.choix') }, modes),
      projectPart)];
  }

  // Mode « Réordonner » : poignée, icône, nom, Monter, Descendre
  // (tiles : les tuiles montrées, dans leur ordre)
  const orderRow = (home, tiles, name, index) => {
    const label = (up) => t(up ? 'reglages.accueil.monter' : 'reglages.accueil.descendre', { name: tileName(home, name) });
    const move = (step) => h('button', {
      class: 'icon-btn', type: 'button', 'aria-label': label(step < 0),
      'data-key': `${step < 0 ? 'up' : 'down'}-${name}`,
      disabled: step < 0 ? index === 0 : index === tiles.length - 1,
      onClick: () => moveStep(home, tiles, name, index, step),
    }, icon(step < 0 ? 'arrow-up' : 'arrow-down', 'icon--sm'));
    const handle = h('span', { class: 'reorder__handle', 'aria-hidden': 'true', title: t('reglages.accueil.glisser') }, icon('menu-lines', 'icon--sm'));
    const row = h('li', { class: 'item reorder', 'data-tile': name },
      handle,
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(infoOf(name).iconName)),
      h('span', { class: 'reorder__name item__name' }, tileName(home, name)),
      move(-1), move(1));
    handle.addEventListener('pointerdown', (event) => startDrag(event, row, home, tiles, name));
    return row;
  };

  // Nouvel ordre des tuiles montrées : enregistré (file d'attente ; les
  // tuiles d'une fonction coupée gardent leur place), puis la place annoncée
  const saveOrder = (home, order, name) => {
    actions.setHome({ order: mergeTileOrder(home.order, order) });
    announce(t('reglages.accueil.position', { name: tileName(home, name), position: order.indexOf(name) + 1, total: order.length }));
  };

  // Monter / Descendre d'un cran ; le focus reste sur le bouton (ou passe
  // à l'autre flèche quand la tuile arrive au bout)
  function moveStep(home, tiles, name, index, step) {
    const target = index + step;
    if (target < 0 || target >= tiles.length) return;
    const order = tiles.filter((other) => other !== name);
    order.splice(target, 0, name);
    focusAfterDraw = [`[data-key="${step < 0 ? 'up' : 'down'}-${name}"]`, `[data-key="${step < 0 ? 'down' : 'up'}-${name}"]`];
    saveOrder(home, order, name);
  }

  // Glisser la poignée : la ligne suit le doigt (ou la souris) et passe
  // devant ou derrière ses voisines à mi-hauteur ; au lâcher, un seul
  // enregistrement (rien si la place n'a pas changé)
  function startDrag(event, row, home, tiles, name) {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture?.(event.pointerId);
    const list = row.parentElement;
    const startIndex = tiles.indexOf(name);
    let originY = event.clientY;
    row.classList.add('is-dragging');
    const follow = (y) => {
      row.style.transform = `translateY(${y - originY}px)`;
      const next = row.nextElementSibling;
      const prev = row.previousElementSibling;
      const box = row.getBoundingClientRect();
      if (next) {
        const nextBox = next.getBoundingClientRect();
        if (box.bottom > nextBox.top + nextBox.height / 2) {
          list.insertBefore(next, row);
          originY += nextBox.height;
          row.style.transform = `translateY(${y - originY}px)`;
          return;
        }
      }
      if (prev) {
        const prevBox = prev.getBoundingClientRect();
        if (box.top < prevBox.top + prevBox.height / 2) {
          list.insertBefore(row, prev);
          originY -= prevBox.height;
          row.style.transform = `translateY(${y - originY}px)`;
        }
      }
    };
    const onMove = (moveEvent) => follow(moveEvent.clientY);
    const finish = () => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', finish);
      handle.removeEventListener('pointercancel', finish);
      row.style.transform = '';
      row.classList.remove('is-dragging');
      const order = [...list.children].map((el) => el.dataset.tile);
      if (order.indexOf(name) === startIndex) return;
      saveOrder(home, order, name);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  }

  // Accueil affiché : les tuiles (ou leur ordre), sans celles d'une
  // fonction coupée
  const tilesPart = (home, features) => {
    const tiles = tilesFor(home, features);
    return [
      previewPart(home, features),
      tilesHead(),
      reordering
        ? h('ul', { class: 'group home-order', 'aria-labelledby': 'accueil-tuiles' }, tiles.map((name, index) => orderRow(home, tiles, name, index)))
        : h('div', { class: 'group' }, tiles.map((name) => tileRow(home, name)), addProjectsRow(home, features)),
      h('div', { class: 'group-after' }, h('p', { class: 'muted' }, reordering ? t('reglages.accueil.note.ordre') : t('reglages.accueil.note'))),
    ];
  };

  // « Ajouter une tuile Projets » (10 décembre 2026) : projets utilisés
  // seulement ; grisée à six tuiles Projets, ou quand chaque choix est déjà
  // sur une tuile. La nouvelle tuile prend le premier choix libre (« Mes
  // cartes », « Mes projets », puis mes projets dans l'ordre de l'écran
  // Projets), se place après la dernière tuile Projets, et sa feuille
  // s'ouvre.
  const addProjectsRow = (home, features) => {
    if (!screenAllowed('projects', features)) return null;
    const count = projectsTileNames(home).length;
    const next = addProjectsTileChange(home, projectsInOrder().map((project) => project.id));
    const sub = count >= PROJECTS_TILES_MAX ? t('reglages.accueil.projets.ajouter.max', { max: PROJECTS_TILES_MAX })
      : !next ? t('reglages.accueil.projets.ajouter.tousPris') : t('reglages.accueil.projets.ajouter.detail', { max: PROJECTS_TILES_MAX });
    return h('button', {
      class: 'row', type: 'button', 'data-key': 'ajouter-projets', disabled: !next, 'aria-haspopup': 'dialog',
      onClick: (event) => {
        if (!next) return;
        actions.setHome(next.change);
        announce(t('reglages.accueil.projets.ajoutee'));
        openTileSheet(next.name, event.currentTarget, applyHomeChange(home, next.change));
      },
    },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('plus')),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, t('reglages.accueil.projets.ajouter')), h('span', { class: 'row__sub' }, sub)));
  };

  // Accueil coupé : le premier écran (un seul choix, coché), parmi ceux des
  // fonctions utilisées (celui qui s'ouvre vraiment est coché)
  const startPart = (home, features) => {
    const start = firstScreen({ ...home, enabled: false }, features);
    return [
      h('h2', { class: 'section-title', id: 'accueil-premier' }, t('reglages.accueil.premier')),
      h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': 'accueil-premier' }, startScreens(features).map((name) => {
        const chosen = start === name;
        return h('button', {
          class: 'row', type: 'button', role: 'radio', 'aria-checked': String(chosen), 'data-key': `start-${name}`,
          onClick: () => { if (!chosen) actions.setHome({ start: name }); },
        },
        h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(START_INFO[name].iconName)),
        h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, START_INFO[name].name())),
        chosen ? icon('check', 'home-start__check') : null);
      })),
      h('div', { class: 'group-after' }, h('p', { class: 'muted' }, t('reglages.accueil.note'))),
    ];
  };

  // Dessin : seulement quand un réglage (Accueil, fonctions) ou le mode a
  // changé ; le bouton qui avait le focus le retrouve
  function draw(force = false) {
    const home = normalizeHome(app.data.home);
    const features = shownFeatures();
    // (les résumés et l'« Aperçu » dépendent aussi des données : nom du
    // projet choisi, listes choisies encore visibles, cadeau réservé)
    const key = JSON.stringify([home, features, reordering, tilesFor(home, features).map((name) => summaryOf(home, name)), hasGifts(app.data, app.user.id)]);
    if (!force && key === drawn) return;
    drawn = key;
    const held = body.contains(document.activeElement) ? document.activeElement.dataset?.key : null;
    replace(body, enabledPart(home), home.enabled ? tilesPart(home, features) : startPart(home, features));
    const wanted = focusAfterDraw ?? (held ? [`[data-key="${held}"]`] : []);
    focusAfterDraw = null;
    const target = wanted.map((selector) => body.querySelector(selector)).find((el) => el && !el.disabled);
    target?.focus();
  }
  const idle = drawWhenIdle(body, () => draw());
  onLeave(onDataChange(idle.request)); // changé sur un autre appareil : suit
  onLeave(idle.stop);
  draw();

  return h('div', { class: 'screen' },
    topbar(t('reglages.accueil'), goParent),
    body);
}
