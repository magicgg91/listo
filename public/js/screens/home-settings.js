// Écran « Accueil » des Réglages (#/reglages/accueil, téléphone et
// ordinateur ; maquettes validées le 23 novembre 2026). Réglage du compte
// (home-tiles.js, server/home.js, migrations 40 et 64). Chaque changement
// part tout de suite par la file d'attente (copie locale, puis serveur) :
// hors ligne compris.
//
// - « Écran d'accueil » : interrupteur « Afficher l'Accueil », puis, Accueil
//   affiché, « Barre de menu sur l'Accueil » (3 décembre 2026,
//   docs/cadrage-barre-retour.md ; aussi sur ordinateur, sans effet sur son
//   écran). L'activer masque la tuile « Compte » d'office (sur les deux
//   Accueils) ; la désactiver la ramène (home-tiles.js, applyHomeChange).
//   Ces deux réglages valent pour les deux appareils.
// - Deux Accueils (décision du propriétaire du 10 décembre 2026, maquettes
//   design/accueil-perso/appareils/) : le téléphone et l'ordinateur ont
//   chacun ses tuiles, leur ordre, leurs largeurs et leurs contenus ; rien
//   en commun. Le choix « Téléphone | Ordinateur », en haut de l'« Aperçu »,
//   dit lequel on règle (au départ : celui de l'appareil) ; tout ce qui suit
//   (aperçu, tuiles, feuilles) règle cet Accueil-là (device: 'pc' envoyé
//   avec chaque changement de l'ordinateur).
// - « Aperçu » : un schéma de l'Accueil choisi, lu en une phrase courte.
//   Téléphone : deux colonnes (« Moitié », « Pleine largeur » ; une
//   « Moitié » seule sur sa ligne prend toute la largeur, pointillé ; une
//   tuile Projets en « Un projet » toujours en pleine largeur, cadenas).
//   Ordinateur : trois colonnes, chaque tuile sur 1, 2 ou 3 colonnes
//   (pcTileSpans) ; sur l'ordinateur lui-même, l'aperçu se modifie (maquettes
//   P1 et P2) : toucher une tuile la choisit (sa largeur « 1, 2 ou 3
//   colonnes » et « Contenu… » dessous), on la glisse par sa poignée, ou,
//   au clavier, on la choisit puis on la déplace avec les flèches ;
//   « + Emplacement vide » ajoute une case vide (six au plus, × pour la
//   retirer) ; « Réordonner » disparaît alors (l'aperçu le remplace).
// - « Tuiles affichées » : une ligne par tuile (icône, nom, résumé de ses
//   choix, interrupteur), dans l'ordre de l'Accueil choisi. La partie gauche
//   ouvre la feuille de la tuile ; l'interrupteur reste à part. Sans la
//   barre de menu sur l'Accueil, « Compte » ne se masque pas (allumé et
//   grisé ; accountLocked). « Réordonner » : poignée à glisser, boutons
//   « Monter » / « Descendre », nouvelle place annoncée ; « Terminé » ferme
//   le mode.
// - Feuilles des tuiles : « Largeur » d'abord (téléphone « Moitié | Pleine
//   largeur », ou un cadenas pour « Un projet » ; ordinateur « 1 colonne |
//   2 colonnes | 3 colonnes »), puis le contenu : Agenda, Listes, Notes,
//   « À offrir », Projets comme avant ; « Une liste » : la liste (courses ou
//   tâches, jamais d'envies) et « Éléments affichés » 3, 5 ou 8 ; « Une
//   note » : la note. « Retirer » (tuiles en plus) et « OK » en bas.
// - « Ajouter une tuile » (remplace « Ajouter une tuile Projets ») : une
//   feuille « Une liste », « Une note », « Projets », puis « Continuer » ;
//   six tuiles de chaque sorte au plus ; la nouvelle tuile prend la
//   première liste (ou note, ou choix Projets) libre et sa feuille s'ouvre.
// - Accueil désactivé : « Premier écran », à la place des tuiles.
// - Fonction coupée (Réglages › Fonctions, features.js) : ses tuiles ne sont
//   pas dans la liste (leur place et leur état sont gardés).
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
  normalizeHome, applyHomeChange, deviceHome, ALWAYS_SHOWN, accountLocked, tilesFor, startScreens, firstScreen, mergeTileOrder, shownTiles, tileLayout, layoutRows, fullTiles, tileWidth, widthLocked,
  pcTileSpans, pcRows, PC_COLUMNS, PC_WIDTHS, baseTile, projectsTileNames, projectsTileChoice, projectsChoicesTaken, addProjectsTileChange,
  TILE_WIDTHS, AGENDA_NEXT, TILE_COUNTS, LISTS_TILE_MAX, LIST_TILE_COUNTS, TILE_KIND_MAX,
  tilesOfKind, kindTileChoice, kindIdsTaken, addKindTileChange, kindTileContentChange, removeTileChange, tileRemovable,
} from '../home-tiles.js';
import { agendaTileShown } from '../agenda-tile.js';
import { listsTileShown, chosenListIds, toggleChosenList } from '../lists-tile.js';
import { listTileChoices, noteTileChoices, listTileShown, noteTileShown } from '../kind-tiles.js';
import { appointmentsOn } from '../features.js';
import { hasGifts } from '../gifts.js';
import { computeSummaries, loadListSort } from '../store.js';
import { typeOf } from '../list-types.js';
import { listIcon } from '../list-icons.js';
import { titleOf } from './notes.js';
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
  // Tuiles « Une liste », « Une note » et emplacements vides (10 décembre
  // 2026) : leur nom est celui de la liste ou de la note (tileName)
  list: { iconName: 'tasks', name: () => t('reglages.accueil.uneListe') },
  note: { iconName: 'note', name: () => t('reglages.accueil.uneNote') },
  gap: { iconName: null, name: () => t('reglages.accueil.vide') },
};
// Premiers écrans possibles : icône et nom (ceux du bandeau du bas)
const START_INFO = {
  deadlines: { iconName: 'calendar', name: () => t('navigation.echeances') },
  lists: { iconName: 'tasks', name: () => t('navigation.listes') },
  notes: { iconName: 'note', name: () => t('navigation.notes') },
  projects: { iconName: 'kanban', name: () => t('navigation.projets') },
};

// Icône et nom de base d'une tuile (une tuile Projets en plus : ceux de
// « Projets » ; « list3 » : ceux de « Une liste »)
const infoOf = (name) => TILE_INFO[baseTile(name)];

export function renderHomeSettings(onLeave = () => {}) {
  const body = h('div', { class: 'body' });
  let reordering = false;
  // Accueil réglé : celui de l'appareil au départ (10 décembre 2026)
  let device = isDesktop() ? 'pc' : 'phone';
  // Tuile choisie dans l'aperçu modifiable de l'ordinateur
  let selected = null;
  // Boutons à remettre sous le focus après le prochain dessin (le premier
  // actif trouvé) : le focus reste sur le bouton touché
  let focusAfterDraw = null;
  let drawn = '';

  // L'Accueil réglé (celui choisi par « Téléphone | Ordinateur »), et
  // l'envoi d'un changement de sa disposition (device: 'pc' pour
  // l'ordinateur ; enabled, start et tabbar valent pour les deux)
  const view = (home = app.data.home) => deviceHome(home, device);
  const send = (change) => actions.setHome(device === 'pc' ? { device: 'pc', ...change } : change);
  // Le réglage obtenu par un changement, avant même que la copie locale
  // l'ait enregistré (une tuile tout juste ajoutée : sa feuille)
  const viewAfter = (change) => view(applyHomeChange(app.data.home, device === 'pc' ? { device: 'pc', ...change } : change));
  // L'aperçu se modifie seulement sur l'ordinateur, pour son propre Accueil
  const editingPc = () => isDesktop() && device === 'pc';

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

  // Titre de section avec son bouton à droite (« Réordonner » / « Terminé ») ;
  // pas de « Réordonner » quand l'aperçu de l'ordinateur se modifie
  const tilesHead = () => h('div', { class: 'section-head' },
    h('h2', { class: 'section-title', id: 'accueil-tuiles' }, t('reglages.accueil.tuiles')),
    editingPc() ? null : reordering
      ? h('button', { class: 'btn btn--sm btn--primary', type: 'button', 'data-key': 'reorder', onClick: () => setReordering(false) }, t('reglages.accueil.termine'))
      : h('button', { class: 'btn btn--sm btn--secondary', type: 'button', 'data-key': 'reorder', onClick: () => setReordering(true) }, icon('menu-lines', 'icon--sm'), t('reglages.accueil.reordonner')));
  const setReordering = (on) => {
    reordering = on;
    focusAfterDraw = ['[data-key="reorder"]'];
    draw(true);
  };

  // Icône d'une tuile : celle de sa liste pour « Une liste »
  const iconOf = (home, name) => {
    if (baseTile(name) !== 'list') return infoOf(name).iconName;
    const list = app.data.lists.get(kindTileChoice(home, name)?.listId);
    return list ? listIcon(list) : 'tasks';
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
      onToggle: () => send({ hidden: shown ? [...home.hidden, name] : home.hidden.filter((other) => other !== name) }),
    });
    const parts = summaryOf(home, name);
    const title = tileName(home, name, { full: true });
    return h('div', { class: 'row row--split' },
      h('button', {
        class: 'row__open', type: 'button', 'aria-haspopup': 'dialog', 'data-key': `open-${name}`,
        'aria-label': t('reglages.accueil.tuile.ouvrir', { name: title, summary: parts.join(' · ') }),
        onClick: (event) => openTileSheet(name, event.currentTarget),
      },
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon(iconOf(home, name))),
      h('span', { class: 'row__body' },
        h('span', { class: 'row__title', id: `accueil-${key}-titre` }, title),
        // Passage à la ligne seulement entre deux morceaux du résumé
        h('span', { class: 'row__sub' }, parts.map((part, i) => [i ? ' ' : null, h('span', { class: 'home-sum__part' }, i < parts.length - 1 ? `${part} ·` : part)]))),
      icon('chev-r', 'icon--sm')),
      // Tuile en plus (Projets, Une liste, Une note) : une corbeille la
      // retire d'un appui (aussi « Retirer » dans sa feuille) ; la dernière
      // tuile Projets se masque seulement, par son interrupteur.
      tileRemovable(home, name) ? h('button', {
        class: 'icon-btn home-row__remove', type: 'button', 'data-key': `retirer-${name}`,
        'aria-label': t('reglages.accueil.projets.retirerNom', { name: tileName(home, name) }),
        'data-pc-tip': t('reglages.accueil.projets.retirer'),
        onClick: () => removeTile(name),
      }, icon('trash', 'icon--sm')) : null,
      h('span', { class: 'row__sep', 'aria-hidden': 'true' }),
      info.sub ? h('span', { class: 'visually-hidden', id: `accueil-${key}-aide` }, info.sub(home)) : null,
      toggle);
  };

  // Retirer une tuile en plus : par la file d'attente, annoncé, puis
  // l'écran redessiné ; le focus va sur « Ajouter une tuile » (la ligne
  // n'existe plus). Rend false quand il n'y avait rien à retirer.
  // (depuis la feuille : pas de focus posé derrière elle, sa fermeture
  // s'en charge)
  async function removeTile(name, { fromSheet = false } = {}) {
    const change = removeTileChange(view(), name);
    if (!change) return false;
    if (selected === name) selected = null;
    await send(change);
    announce(t(baseTile(name) === 'gap' ? 'reglages.accueil.vide.retire' : 'reglages.accueil.tuile.retiree'));
    if (!fromSheet) focusAfterDraw = ['[data-key="ajouter-tuile"]', '[data-key="ajouter-vide"]'];
    draw(true);
    return true;
  }

  // Largeur d'une tuile, telle qu'elle s'écrit (« Pleine largeur »,
  // « 2 colonnes »)
  const widthText = (home, name) => {
    const width = tileWidth(home, name);
    if (home.device === 'pc') return t('reglages.accueil.largeur.colonnes', { count: width });
    return t(width === 'full' ? 'reglages.accueil.largeur.pleine' : 'reglages.accueil.largeur.moitie');
  };

  // Résumé des choix d'une tuile, en morceaux (« Pleine largeur »,
  // « Rendez-vous et tâches », « 3 prochains »), tel qu'il s'affiche
  const summaryOf = (home, name) => {
    const width = widthText(home, name);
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
        switch (baseTile(name)) {
          case 'projects': return [width, choiceText(home, name)];
          case 'list': return listTileShown(home, app.data, name)
            ? [width, t('reglages.accueil.uneListe'), t('reglages.accueil.liste.elements', { count: kindTileChoice(home, name).count })]
            : [width, t('reglages.accueil.liste.introuvable')];
          case 'note': return noteTileShown(home, app.data, name) ? [width, t('reglages.accueil.uneNote')] : [width, t('reglages.accueil.note.introuvable')];
          default: return [width];
        }
    }
  };
  const appointmentsUsed = () => appointmentsOn(app.data, app.user?.role);

  // Tuiles de l'aperçu : celles qui sont vraiment sur l'Accueil (« À
  // offrir » seulement avec un cadeau réservé ; une liste ou une note que
  // je ne vois plus : pas de tuile), dans leur ordre
  const previewNames = (home, features) => shownTiles(home, features).filter((name) => (name !== 'gifts' || hasGifts(app.data, app.user.id))
    && (baseTile(name) !== 'list' || listTileShown(home, app.data, name))
    && (baseTile(name) !== 'note' || noteTileShown(home, app.data, name)));

  // « Téléphone | Ordinateur » (10 décembre 2026) : l'Accueil réglé ; celui
  // de l'appareil en premier. Changer de choix redessine l'écran, le focus
  // reste sur le choix touché.
  const deviceSwitch = () => {
    const options = [['phone', t('reglages.accueil.appareil.telephone')], ['pc', t('reglages.accueil.appareil.ordinateur')]];
    if (isDesktop()) options.reverse();
    return h('div', { class: 'home-device' }, segmented({
      label: t('reglages.accueil.appareil'),
      options,
      get: () => device,
      set: (value) => {
        device = value;
        selected = null;
        reordering = false;
        focusAfterDraw = [`.home-device [data-value="${value}"]`];
        draw(true);
      },
    }).el);
  };

  // « Aperçu » : l'Accueil en petit. Une « Moitié » seule sur sa ligne :
  // pointillé sur son côté vide, et la phrase dessous. Lu en une phrase
  // (role="img") ; le dessin lui-même est caché aux lecteurs d'écran.
  const previewPart = (home, features) => {
    const names = previewNames(home, features);
    if (editingPc()) return pcEditPart(home, names);
    if (device === 'pc') return pcPreviewPart(home, names);
    const rows = layoutRows(tileLayout(names, fullTiles(home)));
    const nameOf = (tile) => tileName(home, tile.name);
    const spoken = rows.map((row) => (row.length === 2
      ? t('reglages.accueil.apercu.cote', { names: formatList(row.map(nameOf)) })
      : t(row[0].alone ? 'reglages.accueil.apercu.etiree' : 'reglages.accueil.apercu.pleine', { name: nameOf(row[0]) })));
    const stretched = rows.some((row) => row[0].alone);
    // Téléphone : « Un projet » toujours en pleine largeur (cadenas)
    const locked = names.some((name) => widthLocked(home, name));
    return [
      h('h2', { class: 'section-title' }, t('reglages.accueil.apercu')),
      h('div', { class: `group home-preview${isDesktop() ? ' home-preview--phone' : ''}` },
        deviceSwitch(),
        h('div', { role: 'img', 'aria-label': t('reglages.accueil.apercu.lu', { rows: spoken.join(t('reglages.accueil.apercu.separateur')) }) },
          h('div', { class: 'home-preview__grid', 'aria-hidden': 'true' }, rows.flat().map((tile) => h('div', {
            class: `home-preview__tile${tile.alone ? ' home-preview__tile--alone' : tile.wide ? ' home-preview__tile--wide' : ''}`,
          }, previewIcon(home, tile.name), h('span', {}, nameOf(tile)), widthLocked(home, tile.name) ? icon('lock', 'home-preview__lock') : null)))),
        stretched ? h('p', { class: 'home-preview__hint', 'aria-hidden': 'true' }, h('span', { class: 'home-preview__swatch' }), t('reglages.accueil.apercu.seule')) : null,
        locked ? h('p', { class: 'home-preview__hint' }, icon('lock', 'icon--sm'), t('reglages.accueil.apercu.verrou')) : null),
    ];
  };
  const previewIcon = (home, name) => (iconOf(home, name) ? icon(iconOf(home, name)) : null);

  // Classes de la place d'une tuile dans la grille de l'ordinateur : ses
  // colonnes (--span2, --span3) et, étirée pour ne laisser aucun trou, le
  // pointillé sur ses colonnes en plus (--stretched : une ; --stretched2 :
  // deux)
  const spanClasses = (home, tile) => {
    const extra = tile.span - Math.min(tileWidth(home, tile.name), PC_COLUMNS);
    return `${tile.span > 1 ? ` home-preview__tile--span${tile.span}` : ''}${tile.stretched ? ` home-preview__tile--stretched${extra === 2 ? ' home-preview__tile--stretched2' : ''}` : ''}`;
  };
  // Phrase lue de l'aperçu de l'ordinateur : « Agenda sur 2 colonnes et
  // Listes sur 1 colonne côte à côte ; … »
  const pcSpoken = (home, rows) => {
    const nameOf = (tile) => tileName(home, tile.name);
    const partOf = (tile) => t('reglages.accueil.apercu.colonnes', { name: nameOf(tile), count: tile.span });
    return rows.map((row) => {
      if (row.length > 1) return t('reglages.accueil.apercu.cote', { names: formatList(row.map(partOf)) });
      return row[0].span === PC_COLUMNS ? t('reglages.accueil.apercu.pleine', { name: nameOf(row[0]) }) : partOf(row[0]);
    }).join(t('reglages.accueil.apercu.separateur'));
  };

  // « Aperçu » de l'Accueil de l'ordinateur, réglé depuis le téléphone :
  // la grille de l'ordinateur, trois colonnes (pcTileSpans), sans
  // modification sur place (le téléphone règle par « Réordonner » et les
  // feuilles des tuiles)
  const pcPreviewPart = (home, names) => {
    const rows = pcRows(pcTileSpans(names, home.widths, PC_COLUMNS), PC_COLUMNS);
    const stretched = rows.flat().some((tile) => tile.stretched);
    return [
      h('h2', { class: 'section-title' }, t('reglages.accueil.apercu')),
      h('div', { class: 'group home-preview' },
        deviceSwitch(),
        h('div', { role: 'img', 'aria-label': t('reglages.accueil.apercu.lu', { rows: pcSpoken(home, rows) }) },
          h('div', { class: 'home-preview__grid home-preview__grid--pc', 'aria-hidden': 'true' }, rows.flat().map((tile) => h('div', {
            class: `home-preview__tile${baseTile(tile.name) === 'gap' ? ' home-preview__tile--gap' : ''}${spanClasses(home, tile)}`,
          }, previewIcon(home, tile.name), h('span', {}, tileName(home, tile.name)))))),
        stretched ? h('p', { class: 'home-preview__hint', 'aria-hidden': 'true' }, h('span', { class: 'home-preview__swatch' }), t('reglages.accueil.apercu.etireePc')) : null),
    ];
  };

  // --- Aperçu modifiable de l'ordinateur (maquettes P1 et P2) ---
  // Chaque tuile est un bouton (« Courses, Une liste, 1 colonne, position 2
  // sur 6 », aria-pressed quand elle est choisie). Toucher la choisit ;
  // dessous, sa largeur (1, 2 ou 3 colonnes) et « Contenu… » (sa feuille).
  // La glisser (souris, doigt) : une copie suit le pointeur, sa place est
  // marquée en pointillé, les autres se décalent ; au lâcher, un seul
  // enregistrement. Au clavier : la choisir, puis les flèches (← ↑ avant,
  // → ↓ après), nouvelle place annoncée. Un emplacement vide a sa croix.
  const pcEditPart = (home, names) => {
    if (selected && !names.includes(selected)) selected = null;
    const placed = pcTileSpans(names, home.widths, PC_COLUMNS);
    const rows = pcRows(placed, PC_COLUMNS);
    const grid = h('div', { class: 'home-preview__grid home-preview__grid--pc home-preview__grid--edit', role: 'list', 'aria-label': t('reglages.accueil.apercu.lu', { rows: pcSpoken(home, rows) }) },
      placed.map((tile, index) => pcEditTile(home, names, tile, index)));
    const gaps = tilesOfKind(home, 'gap').length;
    return [
      h('h2', { class: 'section-title' }, t('reglages.accueil.apercu')),
      h('div', { class: 'group home-preview home-preview--edit' },
        h('div', { class: 'home-preview__head' },
          deviceSwitch(),
          h('button', {
            class: 'btn btn--sm btn--secondary', type: 'button', 'data-key': 'ajouter-vide', disabled: gaps >= TILE_KIND_MAX,
            'data-pc-tip': gaps >= TILE_KIND_MAX ? t('reglages.accueil.vide.max', { count: TILE_KIND_MAX }) : null,
            onClick: () => addGap(home),
          }, icon('plus', 'icon--sm'), t('reglages.accueil.vide.ajouter'))),
        grid,
        selected ? selectedBar(home, selected) : null,
        h('p', { class: 'home-preview__hint' }, icon('grip', 'icon--sm'), t('reglages.accueil.apercu.modifier'))),
    ];
  };

  // Une tuile de l'aperçu modifiable
  const pcEditTile = (home, names, tile, index) => {
    const { name } = tile;
    const gap = baseTile(name) === 'gap';
    const sub = gap ? null : kindText(home, name);
    const pick = h('button', {
      class: 'home-preview__pick', type: 'button', 'data-pick': name, 'aria-pressed': String(selected === name),
      'aria-label': t('reglages.accueil.apercu.tuile', {
        name: tileName(home, name, { full: true }), kind: sub ?? t('reglages.accueil.vide'), width: widthText(home, name), position: index + 1, total: names.length,
      }),
      onClick: () => {
        if (pick.dataset.dragged) {
          delete pick.dataset.dragged;
          return;
        }
        selected = selected === name ? null : name;
        focusAfterDraw = [`[data-pick="${name}"]`];
        draw(true);
      },
      onKeydown: (event) => {
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
        if (event.key === 'Escape' && selected === name) {
          event.preventDefault();
          event.stopPropagation();
          selected = null;
          focusAfterDraw = [`[data-pick="${name}"]`];
          draw(true);
          return;
        }
        if (!step || selected !== name) return;
        event.preventDefault();
        const target = index + step;
        if (target < 0 || target >= names.length) return;
        const order = names.filter((other) => other !== name);
        order.splice(target, 0, name);
        focusAfterDraw = [`[data-pick="${name}"]`];
        saveOrder(home, order, name);
      },
    },
    icon('grip', 'icon--sm home-preview__grip'),
    gap ? null : previewIcon(home, name),
    h('span', { class: 'home-preview__name' }, gap ? t('reglages.accueil.vide') : tileName(home, name)),
    sub ? h('span', { class: 'home-preview__kind' }, sub) : null);
    pick.addEventListener('pointerdown', (event) => startPreviewDrag(event, pick, home, names, name));
    return h('div', {
      class: `home-preview__tile home-preview__tile--edit${gap ? ' home-preview__tile--gap' : ''}${selected === name ? ' is-selected' : ''}${spanClasses(home, tile)}`,
      role: 'listitem', 'data-tile': name,
    },
    pick,
    gap ? h('button', {
      class: 'icon-btn home-preview__remove', type: 'button', 'data-key': `retirer-${name}`,
      'aria-label': t('reglages.accueil.vide.retirer'), 'data-pc-tip': t('reglages.accueil.vide.retirer'),
      onClick: () => removeTile(name),
    }, icon('close', 'icon--sm')) : null);
  };

  // Sorte d'une tuile, sous son nom dans l'aperçu modifiable (« Une
  // liste », « Par type », « Rendez-vous et tâches »…) : son résumé sans
  // la largeur
  const kindText = (home, name) => summaryOf(home, name).slice(1, 2)[0] ?? null;

  // Sous l'aperçu : la tuile choisie, sa largeur, « Contenu… »
  const selectedBar = (home, name) => {
    const gap = baseTile(name) === 'gap';
    const width = segmented({
      label: t('reglages.accueil.largeur.de', { name: tileName(home, name) }), options: PC_WIDTHS.map((n) => [n, t('reglages.accueil.largeur.colonnes', { count: n })]),
      get: () => tileWidth(home, name),
      set: async (value) => {
        await send({ widths: { [name]: value } });
        focusAfterDraw = [`.home-preview__bar [data-value="${value}"]`];
        draw(true);
      },
    });
    return h('div', { class: 'home-preview__bar' },
      h('span', { class: 'home-preview__bar-name' }, gap ? t('reglages.accueil.vide') : tileName(home, name)),
      h('span', { class: 'home-preview__bar-label', 'aria-hidden': 'true' }, t('reglages.accueil.largeur')),
      width.el,
      gap ? null : h('button', {
        class: 'btn btn--sm btn--secondary', type: 'button', 'aria-haspopup': 'dialog', 'data-key': 'contenu',
        onClick: (event) => openTileSheet(name, event.currentTarget),
      }, icon('sliders', 'icon--sm'), t('reglages.accueil.contenu')));
  };

  // « + Emplacement vide » : une case vide juste après la tuile choisie
  // (sinon à la fin), choisie à son tour
  async function addGap(home) {
    const next = addKindTileChange(home, 'gap');
    if (!next) return;
    const { order } = next.change;
    if (selected && order.includes(selected)) {
      order.splice(order.indexOf(next.name), 1);
      order.splice(order.indexOf(selected) + 1, 0, next.name);
    }
    selected = next.name;
    await send(next.change);
    announce(t('reglages.accueil.vide.ajoute'));
    focusAfterDraw = [`[data-pick="${next.name}"]`];
    draw(true);
  }

  // Glisser une tuile de l'aperçu de l'ordinateur : au-delà de 6 px, une
  // copie (posée dans l'aperçu) suit le pointeur et la tuile laisse sa
  // place en pointillé ; elle passe devant ou derrière la tuile survolée
  // (selon la moitié), les
  // autres se décalent (largeurs recalculées) ; au lâcher, un seul
  // enregistrement (rien si l'ordre n'a pas changé). Un simple appui reste
  // un appui (choisir).
  function startPreviewDrag(event, pick, home, names, name) {
    if (event.button !== 0) return;
    const tileEl = pick.parentElement;
    const grid = tileEl.parentElement;
    const startX = event.clientX;
    const startY = event.clientY;
    let ghost = null;
    const repaint = () => {
      const els = [...grid.children];
      const placed = pcTileSpans(els.map((el) => el.dataset.tile), home.widths, PC_COLUMNS);
      els.forEach((el, i) => {
        el.className = el.className.replace(/ home-preview__tile--(span\d|stretched2?)/g, '') + spanClasses(home, placed[i]);
      });
    };
    const onMove = (moveEvent) => {
      if (!ghost) {
        if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 6) return;
        const box = tileEl.getBoundingClientRect();
        ghost = tileEl.cloneNode(true);
        ghost.classList.add('home-preview__ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.width = `${box.width}px`;
        // (dans l'aperçu lui-même, placée par rapport à lui)
        grid.parentElement.append(ghost);
        tileEl.classList.add('is-placeholder');
      }
      const frame = grid.parentElement.getBoundingClientRect();
      ghost.style.transform = `translate(${moveEvent.clientX - frame.left + 8}px, ${moveEvent.clientY - frame.top + 8}px)`;
      const over = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest('.home-preview__tile');
      if (!over || over === tileEl || over.parentElement !== grid) return;
      const box = over.getBoundingClientRect();
      grid.insertBefore(tileEl, moveEvent.clientX < box.left + box.width / 2 ? over : over.nextElementSibling);
      repaint();
    };
    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (!ghost) return;
      ghost.remove();
      tileEl.classList.remove('is-placeholder');
      // (le clic qui suit le lâcher ne choisit pas la tuile)
      pick.dataset.dragged = '1';
      setTimeout(() => { delete pick.dataset.dragged; }, 0);
      const order = [...grid.children].map((el) => el.dataset.tile);
      if (order.join() === names.join()) return;
      focusAfterDraw = [`[data-pick="${name}"]`];
      saveOrder(home, order, name);
    };
    // (suivi sur toute la fenêtre : la tuile change de place dans la page
    // pendant qu'on la glisse, elle perdrait le pointeur)
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }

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
  // Nom d'une tuile dans l'« Aperçu », « Réordonner », les lignes et les
  // annonces : son nom (« Projets »), ou, avec plus d'une tuile Projets,
  // son contenu (« Projets · Mes cartes », « Un projet » : le nom du projet
  // seul, la place manque dans l'« Aperçu ») ; « Une liste » et « Une
  // note » : le nom de la liste, le titre de la note (plus visible : « Une
  // liste », « Une note »). full : le nom des lignes de « Tuiles
  // affichées » (une tuile Projets y garde « Projets », son choix est dessous).
  const tileName = (home, name, { full = false } = {}) => {
    const kind = baseTile(name);
    if (kind === 'list') return listTileShown(home, app.data, name)?.list.name ?? infoOf(name).name();
    if (kind === 'note') {
      const note = noteTileShown(home, app.data, name);
      return note ? titleOf(note) : infoOf(name).name();
    }
    if (full || kind !== 'projects' || projectsTileNames(home).length < 2) return infoOf(name).name();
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
  function segmented({ label, options, get, set, mini = false }) {
    const buttons = options.map(([value]) => h('button', {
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
  }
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
  // gras sur le choix actif ; iconName : une icône entre le rond et le nom
  const radioRow = ({ title, sub = null, get, set, disabled = () => false, iconName = null }) => {
    const titleEl = h('span', { class: 'radio-row__title' });
    const subEl = sub ? h('span', { class: 'radio-row__sub' }) : null;
    const button = h('button', {
      class: `radio-row${sub ? ' radio-row--two' : ''}`, type: 'button', role: 'radio',
      onClick: () => { if (!disabled() && !get()) set(); },
    }, radio(), iconName ? icon(iconName, 'icon--sm') : null, h('span', { class: 'radio-row__body' }, titleEl, subEl));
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

  // « Largeur » : téléphone « Moitié | Pleine largeur » ; ordinateur « 1
  // colonne | 2 colonnes | 3 colonnes ». Téléphone, tuile Projets en « Un
  // projet » : pas de choix, un cadenas et sa phrase (locked() : relu à
  // chaque dessin, la feuille Projets change de choix sur place)
  const widthSection = (name, home, locked = () => widthLocked(home, name)) => {
    let width = tileWidth(home, name);
    const pc = home.device === 'pc';
    const control = segmented({
      label: t('reglages.accueil.largeur'),
      options: pc ? PC_WIDTHS.map((n) => [n, t('reglages.accueil.largeur.colonnes', { count: n })])
        : TILE_WIDTHS.map((value) => [value, t(value === 'full' ? 'reglages.accueil.largeur.pleine' : 'reglages.accueil.largeur.moitie')]),
      get: () => width,
      set: (value) => {
        width = value;
        send({ widths: { [name]: value } });
        control.paint();
      },
    });
    const lock = h('div', { class: 'home-sheet__lock' }, icon('lock', 'icon--sm'), h('span', {}, t('reglages.accueil.largeur.verrou')));
    const paint = () => {
      const on = !pc && locked();
      control.el.hidden = on;
      lock.hidden = !on;
    };
    paint();
    return { el: sheetSection(t('reglages.accueil.largeur'), control.el, lock).el, paint };
  };

  // Ouvre la feuille d'une tuile
  // home : le réglage à montrer (une tuile tout juste ajoutée : le réglage
  // obtenu, avant même que la copie locale l'ait enregistré)
  function openTileSheet(name, opener, home = view()) {
    const kind = baseTile(name);
    let width = null;
    const content = kind === 'projects' ? projectsSheet(name, home, () => width?.paint())
      : kind === 'list' ? listTileSheet(name, home)
        : kind === 'note' ? noteTileSheet(name, home)
          : {
            deadlines: agendaSheet, lists: listsSheet, notes: () => countSheet('notesTile', 'reglages.accueil.notes.combien', t('reglages.accueil.notes.detail')),
            gifts: () => countSheet('giftsTile', 'reglages.accueil.offrir.combien', t('reglages.accueil.offrir.detail')),
            account: () => [sheetHint(TILE_INFO.account.sub(home))],
          }[name]();
    // (« Un projet » choisi dans la feuille : le cadenas suit le choix)
    width = widthSection(name, home, kind === 'projects' ? () => projectsTileChoice(view(), name)?.mode === 'project' : undefined);
    // Une tuile en plus se retire (une tuile Projets : tant qu'il y en a
    // plus d'une)
    let sheet = null;
    const remove = tileRemovable(home, name) ? h('button', {
      // (texte court « Retirer » sur la ligne de « OK » ; le lecteur d'écran
      // lit le nom entier, « Retirer cette tuile »)
      class: 'btn btn--secondary', type: 'button', 'data-key': 'retirer', 'aria-label': t('reglages.accueil.projets.retirer'),
      onClick: async () => {
        // (redessiné tout de suite : à la fermeture, le focus va sur
        // « Ajouter une tuile »)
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
      title: kind === 'projects' ? t('reglages.accueil.projets.titre') : t('reglages.accueil.tuile.titre', { name: infoOf(name).name() }),
      content: [width.el, content, buttons],
      scroll: true,
      pc: 'modal',
      size: 'sm',
      returnTo: opener,
      // L'écran a été redessiné derrière (choix changé) : le focus revient
      // sur la nouvelle ligne de la tuile (ou la tuile de l'aperçu)
      // (tuile retirée : sur « Ajouter une tuile »)
      onClose: () => {
        if (opener.isConnected) return;
        const tileRowEl = body.querySelector(`[data-key="open-${name}"]`) ?? body.querySelector(`[data-pick="${name}"]`) ?? body.querySelector('[data-key="ajouter-tuile"]');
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
    const value = { ...view().agendaTile };
    const used = appointmentsUsed();
    const parts = [];
    const save = () => {
      send({ agendaTile: { ...value } });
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
    const value = { mode: view().listsTile.mode, listIds: chosenListIds(view(), app.data) };
    const save = () => {
      send({ listsTile: { mode: value.mode, listIds: [...value.listIds] } });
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
    let count = view()[key].count;
    const control = segmented({
      label: t(title), options: TILE_COUNTS.map((n) => [n, String(n)]),
      get: () => count,
      set: (n) => {
        count = n;
        send({ [key]: { count: n } });
        control.paint();
      },
    });
    return [sheetSection(t(title), control.el, sheetHint(hint)).el];
  }

  // Feuille « Tuile Une liste » (maquette T3) : la liste (mes listes de
  // courses et de tâches, dans l'ordre de l'écran Listes ; celle d'une autre
  // tuile « Une liste » grisée, « Déjà sur une autre tuile »), puis
  // « Éléments affichés » 3, 5 ou 8. Appliqué tout de suite.
  function listTileSheet(name, home) {
    const lists = listTileChoices(app.data, { sort: loadListSort() });
    const taken = kindIdsTaken(home, 'list', name);
    const value = { ...(kindTileChoice(home, name) ?? { listId: null, count: 5 }) };
    const save = () => {
      send(kindTileContentChange(view(), name, { ...value }));
      paint();
    };
    const already = t('reglages.accueil.projets.dejaPris');
    const rows = lists.map((list) => radioRow({
      title: list.name, iconName: listIcon(list),
      sub: () => (taken.includes(list.id) ? already : t(typeOf(list) === 'shopping' ? 'reglages.accueil.liste.aAcheter' : 'reglages.accueil.liste.aFaire', { count: list.remaining })),
      get: () => value.listId === list.id,
      set: () => { value.listId = list.id; save(); },
      disabled: () => taken.includes(list.id),
    }));
    const listPart = sheetSection(t('reglages.accueil.liste.section'));
    listPart.el.append(lists.length
      ? h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': listPart.id }, rows.map((row) => row.el))
      : sheetHint(t('reglages.accueil.liste.aucune')));
    const count = segmented({
      label: t('reglages.accueil.liste.elementsAffiches'), options: LIST_TILE_COUNTS.map((n) => [n, String(n)]),
      get: () => value.count,
      set: (n) => { value.count = n; save(); },
    });
    function paint() {
      rows.forEach((row) => row.paint());
      count.paint();
    }
    paint();
    return [listPart.el, sheetSection(t('reglages.accueil.liste.elementsAffiches'), count.el, sheetHint(t('reglages.accueil.liste.detail'))).el];
  }

  // Feuille « Tuile Une note » : la note (mes notes, la plus récemment
  // modifiée d'abord ; celle d'une autre tuile « Une note » grisée)
  function noteTileSheet(name, home) {
    const notes = noteTileChoices(app.data);
    const taken = kindIdsTaken(home, 'note', name);
    let noteId = kindTileChoice(home, name)?.noteId ?? null;
    const already = t('reglages.accueil.projets.dejaPris');
    const rows = notes.map((note) => radioRow({
      title: titleOf(note), iconName: 'note',
      sub: taken.includes(note.id) ? already : null,
      get: () => noteId === note.id,
      set: () => {
        noteId = note.id;
        send(kindTileContentChange(view(), name, { noteId }));
        rows.forEach((row) => row.paint());
      },
      disabled: () => taken.includes(note.id),
    }));
    const part = sheetSection(t('reglages.accueil.note.section'));
    part.el.append(notes.length
      ? h('div', { class: 'group', role: 'radiogroup', 'aria-labelledby': part.id }, rows.map((row) => row.el))
      : sheetHint(t('reglages.accueil.note.aucune')),
    sheetHint(t('reglages.accueil.note.detail')));
    return [part.el];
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
  // sur une autre tuile » (jamais deux fois le même choix). onChange :
  // appelée après chaque choix (le cadenas de la largeur suit « Un projet »).
  function projectsSheet(name, home, onChange = () => {}) {
    const projects = projectsInOrder();
    const taken = projectsChoicesTaken(home, name);
    const isTaken = (projectId) => taken.projectIds.includes(String(projectId).toLowerCase());
    const free = projects.filter((project) => !isTaken(project.id));
    const shown = projectsTileShown(home, app.data, name);
    const kept = projectsTileChoice(home, name);
    let mode = shown?.mode ?? kept?.mode ?? 'cards';
    let projectId = shown?.project?.id ?? null;
    const choose = async (next, nextProject = null) => {
      mode = next;
      projectId = next === 'project' ? nextProject ?? projectId ?? free[0]?.id ?? null : null;
      if (mode === 'project' && !projectId) return;
      const choice = mode === 'project' ? { mode, projectId } : { mode };
      // (toutes les tuiles en plus, lues au moment du choix : la copie
      // locale, ou le réglage de l'ouverture s'il est plus récent)
      const tiles = { ...normalizeHome(home).projectsTiles, ...view().projectsTiles };
      paint();
      await send(name === 'projects' ? { projectsTile: choice } : { projectsTiles: { ...tiles, [name]: choice } });
      onChange();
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
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, previewIcon(home, name)),
      h('span', { class: 'reorder__name item__name' }, tileName(home, name)),
      move(-1), move(1));
    handle.addEventListener('pointerdown', (event) => startDrag(event, row, home, tiles, name));
    return row;
  };

  // Nouvel ordre des tuiles montrées : enregistré (file d'attente ; les
  // tuiles d'une fonction coupée gardent leur place), puis la place annoncée
  const saveOrder = (home, order, name) => {
    send({ order: mergeTileOrder(home.order, order) });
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
  // fonction coupée ; les emplacements vides de l'ordinateur ne sont que
  // dans l'aperçu (et dans « Réordonner »)
  const tilesPart = (home, features) => {
    const tiles = tilesFor(home, features);
    const ordering = reordering && !editingPc();
    return [
      previewPart(home, features),
      tilesHead(),
      ordering
        ? h('ul', { class: 'group home-order', 'aria-labelledby': 'accueil-tuiles' }, tiles.map((name, index) => orderRow(home, tiles, name, index)))
        : h('div', { class: 'group' }, tiles.filter((name) => baseTile(name) !== 'gap').map((name) => tileRow(home, name)), addTileRow(home, features)),
      h('div', { class: 'group-after' }, h('p', { class: 'muted' }, ordering ? t('reglages.accueil.note.ordre') : t(device === 'pc' ? 'reglages.accueil.note.ordinateur' : 'reglages.accueil.note.telephone'))),
    ];
  };

  // Ce que « Ajouter une tuile » propose (fonctions utilisées seulement) :
  // pour chaque sorte, la modification (null : rien à ajouter) et sa phrase
  const addChoices = (home, features) => [
    screenAllowed('lists', features) ? (() => {
      const next = addKindTileChange(home, 'list', listTileChoices(app.data, { sort: loadListSort() }).map((list) => list.id));
      const full = tilesOfKind(home, 'list').length >= TILE_KIND_MAX;
      return { kind: 'list', iconName: 'tasks', title: t('reglages.accueil.uneListe'), next,
        sub: next ? t('reglages.accueil.ajouter.liste.detail') : full ? t('reglages.accueil.ajouter.max', { count: TILE_KIND_MAX }) : t('reglages.accueil.ajouter.liste.aucune') };
    })() : null,
    screenAllowed('notes', features) ? (() => {
      const next = addKindTileChange(home, 'note', noteTileChoices(app.data).map((note) => note.id));
      const full = tilesOfKind(home, 'note').length >= TILE_KIND_MAX;
      return { kind: 'note', iconName: 'note', title: t('reglages.accueil.uneNote'), next,
        sub: next ? t('reglages.accueil.ajouter.note.detail') : full ? t('reglages.accueil.ajouter.max', { count: TILE_KIND_MAX }) : t('reglages.accueil.ajouter.note.aucune') };
    })() : null,
    screenAllowed('projects', features) ? (() => {
      const next = addProjectsTileChange(home, projectsInOrder().map((project) => project.id));
      const full = projectsTileNames(home).length >= TILE_KIND_MAX;
      return { kind: 'projects', iconName: 'kanban', title: t('accueil.projets'), next,
        sub: next ? t('reglages.accueil.ajouter.projets.detail') : full ? t('reglages.accueil.ajouter.max', { count: TILE_KIND_MAX }) : t('reglages.accueil.projets.ajouter.tousPris') };
    })() : null,
  ].filter(Boolean);

  // « Ajouter une tuile » (maquette T2 ; remplace « Ajouter une tuile
  // Projets ») : grisée quand aucune sorte n'a de place
  const addTileRow = (home, features) => {
    const choices = addChoices(home, features);
    if (!choices.length) return null;
    const any = choices.some((choice) => choice.next);
    return h('button', {
      class: 'row', type: 'button', 'data-key': 'ajouter-tuile', disabled: !any, 'aria-haspopup': 'dialog',
      onClick: (event) => openAddSheet(event.currentTarget),
    },
    h('span', { class: 'row__icon', 'aria-hidden': 'true' }, icon('plus')),
    h('span', { class: 'row__body' }, h('span', { class: 'row__title' }, t('reglages.accueil.ajouter')),
      h('span', { class: 'row__sub' }, any ? t('reglages.accueil.ajouter.detail') : t('reglages.accueil.ajouter.rien'))));
  };

  // Feuille « Ajouter une tuile » : « Une liste », « Une note », « Projets »
  // (une sorte sans place : grisée, avec sa raison) ; « Continuer » ajoute
  // la tuile (premier contenu libre), l'annonce, puis ouvre sa feuille
  function openAddSheet(opener) {
    const home = view();
    const choices = addChoices(home, shownFeatures());
    let kind = choices.find((choice) => choice.next)?.kind ?? null;
    let added = null;
    const rows = choices.map((choice) => radioRow({
      title: choice.title, sub: choice.sub, iconName: choice.iconName,
      get: () => kind === choice.kind,
      set: () => { kind = choice.kind; rows.forEach((row) => row.paint()); },
      disabled: () => !choice.next,
    }));
    let sheet = null;
    const go = h('button', {
      class: 'btn btn--primary btn--block', type: 'button', 'data-key': 'continuer',
      onClick: async () => {
        const choice = choices.find((other) => other.kind === kind);
        if (!choice?.next) return;
        added = { name: choice.next.name, home: viewAfter(choice.next.change) };
        await send(choice.next.change);
        announce(t('reglages.accueil.ajoutee'));
        sheet?.close();
      },
    }, t('reglages.accueil.ajouter.continuer'));
    sheet = openSheet({
      title: t('reglages.accueil.ajouter'),
      content: [
        h('div', { class: 'home-sheet__sec' },
          h('div', { class: 'group', role: 'radiogroup', 'aria-label': t('reglages.accueil.ajouter') }, rows.map((row) => row.el)),
          sheetHint(t('reglages.accueil.ajouter.jusqua', { count: TILE_KIND_MAX }))),
        h('div', { class: 'home-sheet__sec home-sheet__actions' }, go),
      ],
      scroll: true,
      pc: 'modal',
      size: 'sm',
      returnTo: opener,
      // La tuile ajoutée : sa feuille s'ouvre (l'écran est déjà redessiné)
      onClose: () => {
        if (!added) return;
        draw(true);
        const target = body.querySelector(`[data-key="open-${added.name}"]`) ?? body.querySelector('[data-key="ajouter-tuile"]') ?? opener;
        openTileSheet(added.name, target, added.home);
      },
    });
  }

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
    const home = view();
    const features = shownFeatures();
    // (les résumés et l'« Aperçu » dépendent aussi des données : nom du
    // projet choisi, listes et notes choisies encore visibles, cadeau réservé)
    const key = JSON.stringify([home, device, selected, features, reordering, isDesktop(), tilesFor(home, features).map((name) => [tileName(home, name), summaryOf(home, name)]), hasGifts(app.data, app.user.id)]);
    if (!force && key === drawn) return;
    drawn = key;
    const held = body.contains(document.activeElement) ? document.activeElement.dataset?.key ?? null : null;
    const heldPick = body.contains(document.activeElement) ? document.activeElement.dataset?.pick ?? null : null;
    replace(body, enabledPart(home), home.enabled ? tilesPart(home, features) : startPart(home, features));
    const wanted = focusAfterDraw ?? (held ? [`[data-key="${held}"]`] : heldPick ? [`[data-pick="${heldPick}"]`] : []);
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
