// Maquettes « Agenda » (rendez-vous et vues Liste / Calendrier) :
// l'application réelle (instance jetable de capture.mjs, base en mémoire,
// lundi 23 novembre 2026, 10:30), à laquelle on ajoute dans la page les
// rendez-vous, le calendrier et les feuilles (agenda.css : variables du kit
// seulement). Rien n'est changé dans le dépôt.
// SHOTS=agenda.mjs PROJETS=1 DEADLINES=1 TZ=Europe/Paris node capture.mjs fr ../shots
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const CSS = fs.readFileSync(path.join(HERE, 'agenda.css'), 'utf8');

// Icônes dessinées dans le style du sprite (24 × 24, trait, currentColor) :
// calendrier-horloge (calendrier ouvert en bas à droite, une horloge dedans)
// et repère de lieu
const SYMBOLS = `<symbol id="i-calendar-clock" viewBox="0 0 24 24"><path d="M20 10.5V7.5c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2V18c0 1.1.9 2 2 2h4.5M4 10h16M8.5 3.5v4M15.5 3.5v4"/><circle cx="17" cy="17" r="4.5"/><path d="M17 14.8v2.4l1.5 1"/></symbol>
<symbol id="i-map-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0113 0c0 5.3-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></symbol>`;

// --- Dans la page ---
const PAGE = () => {
  const TODAY = '2026-11-23';
  const ME = 'Guillaume';
  // Rendez-vous de la démonstration (people : qui le voit ; owner : qui l'a
  // créé ; right : mon droit quand je ne suis pas le propriétaire)
  const RDV = [
    { id: 'dentiste', title: 'Dentiste Zoé', date: '2026-11-23', start: '14:30', end: '15:00', place: 'Cabinet Dr Martin', people: [ME, 'Léa'], owner: ME, remind: '15 min avant', remindAt: 'à 14:15', note: 'Apporter le carnet de santé et la carte Vitale.' },
    { id: 'judo', title: 'Judo de Hugo', date: '2026-09-07', start: '18:30', end: '19:30', place: 'Gymnase Jean-Moulin', repeat: 'Chaque semaine (le lundi)', repeatSince: 'Depuis le lundi 7 septembre · jusqu\'au lundi 28 juin 2027', weekly: true, until: '2027-06-28', people: [ME, 'Léa', 'Hugo'], owner: ME, remind: '1 h avant', remindAt: 'à 17:30' },
    { id: 'reunion', title: 'Réunion parents-profs', date: '2026-11-26', start: '18:00', place: 'École Jules-Ferry, salle 4', people: ['Léa', ME], owner: 'Léa', right: 'lecture', remind: '1 h avant', remindAt: 'à 17:00', note: 'Classe de Zoé (CM2). Mme Bernard, puis M. Petit pour l\'anglais.' },
    { id: 'mamie', title: 'Anniversaire de Mamie', date: '2026-11-28', allDay: true, place: 'Chez Mamie, Orléans', people: [ME, 'Léa', 'Zoé', 'Hugo'], owner: ME, remind: 'La veille' },
    { id: 'vaccin', title: 'Vaccin grippe', date: '2026-11-05', start: '09:30', end: '09:45', place: 'Pharmacie du Centre', people: [ME], owner: ME },
    { id: 'coiffeur', title: 'Coiffeur', date: '2026-11-12', start: '10:00', end: '10:45', people: [ME], owner: ME },
    { id: 'ct', title: 'Contrôle technique', date: '2026-11-17', start: '08:30', people: [ME], owner: ME },
    { id: 'diner', title: 'Dîner chez Paul et Sophie', date: '2026-11-21', start: '20:00', people: [ME, 'Léa'], owner: ME },
    { id: 'osteo', title: 'Ostéopathe Léa', date: '2026-12-02', start: '09:00', people: ['Léa', ME], owner: 'Léa', right: 'modification' },
  ];

  let dom; let ui; let app; let dl;
  const load = async () => {
    if (dom) return;
    dom = await import('/js/dom.js');
    ui = await import('/js/ui.js');
    ({ app } = await import('/js/app.js'));
    dl = await import('/js/deadlines.js');
  };
  const NS = 'http://www.w3.org/2000/svg';
  const icon = (name, cls = '') => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', `icon${cls ? ` ${cls}` : ''}`);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', `#i-${name}`);
    svg.append(use);
    return svg;
  };
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : v);
    n.append(...kids.flat(9).filter((k) => k !== null && k !== undefined && k !== false));
    return n;
  };
  const avatar = (name, second) => el('span', { class: `avatar${second ? ' avatar--b' : ''}`, 'aria-hidden': 'true' }, name[0]);

  // --- Dates ---
  const parse = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const keyOf = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const addDays = (key, n) => { const d = parse(key); d.setDate(d.getDate() + n); return keyOf(d); };
  const fmt = (key, opts) => new Intl.DateTimeFormat('fr-FR', opts).format(parse(key));
  const short = (key) => fmt(key, { weekday: 'short', day: 'numeric', month: 'short' });
  const long = (key) => fmt(key, { weekday: 'long', day: 'numeric', month: 'long' });
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const groupOf = (key) => (key < TODAY ? 'late' : key === TODAY ? 'today' : key === addDays(TODAY, 1) ? 'tomorrow' : key <= '2026-11-29' ? 'week' : 'later');
  // Occurrences d'un rendez-vous entre deux dates (répétition : chaque semaine)
  const occurrences = (r, from, to) => {
    if (!r.weekly) return r.date >= from && r.date <= to ? [r.date] : [];
    const out = [];
    for (let k = r.date; k <= to && k <= r.until; k = addDays(k, 7)) if (k >= from) out.push(k);
    return out;
  };
  const nextOccurrence = (r) => occurrences(r, TODAY, '2027-12-31')[0] ?? null;
  const timeText = (r) => (r.allDay ? 'Toute la journée' : r.end ? `${r.start} – ${r.end}` : r.start);
  const timeSpoken = (r) => (r.allDay ? 'toute la journée' : r.end ? `de ${r.start} à ${r.end}` : `à ${r.start}`);
  const others = (r) => r.people.filter((p) => p !== ME);

  // --- Ligne d'un rendez-vous (vue Liste et agenda du jour) ---
  const rdvRow = (r, key, { withDate }) => {
    // Toute la journée, avec la date : deux pastilles (sinon trop longue)
    const split = withDate && r.allDay;
    const when = split ? short(key) : withDate ? `${short(key)} · ${timeText(r)}` : timeText(r);
    const chips = [el('span', { class: 'chip chip--accent' }, icon(r.allDay ? 'calendar' : 'clock', 'icon--xs'), when, r.repeat ? icon('repeat', 'icon--xs rdv-rep') : null)];
    if (split) chips.push(el('span', { class: 'chip chip--accent' }, 'Toute la journée'));
    if (r.place) chips.push(el('span', { class: 'chip' }, icon('map-pin', 'icon--xs'), r.place));
    const spoken = [`rendez-vous ${key === TODAY ? 'aujourd\'hui' : long(key)} ${timeSpoken(r)}`];
    if (r.repeat) spoken.push(r.repeat.toLowerCase());
    if (r.place) spoken.push(r.place);
    if (others(r).length) spoken.push(`avec ${others(r).join(', ')}`);
    const people = r.people.length > 1
      ? el('span', { class: 'avatars', 'aria-hidden': 'true' }, [...r.people].sort((a, b) => (a === ME ? -1 : b === ME ? 1 : 0)).slice(0, 3).map((p) => avatar(p, p !== ME)))
      : null;
    return el('li', { class: 'item item--rdv', 'data-rdv': r.id },
      el('span', { class: 'rdv-mark', 'aria-hidden': 'true' }, el('span', { class: 'rdv-mark__tile' }, icon('calendar-clock'))),
      el('button', { class: 'item__body', type: 'button', 'aria-label': `${r.title}, ${spoken.join(', ')}` },
        el('span', { class: 'item__text' },
          el('span', { class: 'item__name' }, r.title),
          el('span', { class: 'item__meta' }, chips)),
        people));
  };
  const sortKey = (allDay, time) => (allDay ? '00:00' : time || '99:99');

  // Tâches et cartes à faire (copie locale, calcul réel de l'écran)
  const entries = () => {
    const groups = dl.computeDeadlines(app.data, { today: TODAY, query: '', mine: false, me: app.user.id });
    return groups.flatMap((g) => g.entries.map((e) => {
      const thing = e.card ?? e.item;
      return { key: g.key, date: thing.dueDate, time: thing.dueTime ?? null, sel: e.card ? `[data-card-id="${e.card.id}"]` : `[data-item-id="${e.item.id}"]`, late: g.key === 'late' };
    }));
  };

  // Rangée « Liste | Calendrier » ; « + » en haut ; l'écran est figé (copie
  // de la zone qui défile : l'application ne la redessine plus)
  let rows = null; // lignes réelles des tâches et cartes, par sélecteur
  const setup = async (view) => {
    await load();
    // Échéances -> Agenda partout (barre du bas, menu de gauche, titre)
    rename();
    const pc = Boolean(document.querySelector('.app--pc, .pc'));
    const opt = (value, label, ico) => el('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String(value === view) }, icon(ico, 'icon--sm'), label);
    const sw = el('div', { class: 'segmented rdv-view', role: 'radiogroup', 'aria-label': 'Vue de l\'agenda' }, opt('list', 'Liste', 'menu-lines'), opt('cal', 'Calendrier', 'calendar'));
    const scope = document.querySelector('.deadlines-scope');
    scope.before(sw);
    if (pc) {
      const head = document.querySelector('.pc-head');
      head.querySelector('.pc-head__sub').textContent = 'Vos rendez-vous, vos tâches et les cartes de vos projets';
      head.querySelector('.searchfield').before(el('button', { class: 'btn btn--primary rdv-new-pc', type: 'button' }, icon('plus', 'icon--sm'), 'Nouveau rendez-vous'));
    } else {
      document.querySelector('.topbar').append(el('button', { class: 'icon-btn icon-btn--accent rdv-plus', type: 'button', 'aria-label': 'Nouveau rendez-vous', 'aria-haspopup': 'dialog' }, icon('plus')));
    }
    const orig = document.querySelector('.scroll--deadlines');
    const copy = orig.cloneNode(true);
    orig.replaceWith(copy);
    rows = new Map();
    for (const e of entries()) {
      const li = copy.querySelector(e.sel);
      if (li) rows.set(e.sel, li);
    }
    return { copy, pc };
  };
  const rename = () => {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.nodeValue.trim() === 'Échéances') n.nodeValue = n.nodeValue.replace('Échéances', 'Agenda');
    for (const n of document.querySelectorAll('[aria-label*="Échéances"]')) n.setAttribute('aria-label', n.getAttribute('aria-label').replace('Échéances', 'Agenda'));
    document.title = document.title.replace('Échéances', 'Agenda');
  };

  // --- Vue Liste : les rendez-vous mêlés aux tâches et cartes ---
  const listView = async ({ scrollTo } = {}) => {
    const { copy } = await setup('list');
    const items = entries();
    const groupTitles = { late: 'En retard', today: 'Aujourd\'hui', tomorrow: 'Demain', week: 'Cette semaine', later: 'Plus tard' };
    // Chaque rendez-vous : sa prochaine occurrence seulement (une répétition
    // ne remplit pas « Plus tard »)
    const rdvs = RDV.map((r) => ({ r, key: nextOccurrence(r) })).filter((x) => x.key);
    for (const g of Object.keys(groupTitles)) {
      let section = copy.querySelector(`[data-group="${g}"]`);
      const mine = rdvs.filter((x) => groupOf(x.key) === g);
      if (!mine.length) continue;
      if (!section) {
        section = el('section', { 'data-group': g }, el('h2', { class: 'aisle' }, el('span', { class: 'aisle__name' }, groupTitles[g]), el('span', { class: 'aisle__count' }, '0')), el('ul'));
        copy.append(section);
      }
      const ul = section.querySelector('ul');
      const all = [
        ...items.filter((e) => e.key === g && rows.get(e.sel)).map((e, i) => ({ node: rows.get(e.sel), date: e.date, k: sortKey(false, e.time), i })),
        ...mine.map((x, i) => ({ node: rdvRow(x.r, x.key, { withDate: g !== 'today' && g !== 'tomorrow' }), date: x.key, k: sortKey(x.r.allDay, x.r.start), i: -1 + i / 10 })),
      ].sort((a, b) => a.date.localeCompare(b.date) || a.k.localeCompare(b.k) || a.i - b.i);
      ul.replaceChildren(...all.map((x) => x.node));
      const count = section.querySelector('.aisle__count');
      count.textContent = String(all.length);
      count.setAttribute('aria-label', `${all.length} tâches, cartes ou rendez-vous`);
    }
    if (scrollTo) {
      const target = copy.querySelector(`[data-group="${scrollTo}"]`);
      copy.scrollTop += target.getBoundingClientRect().top - copy.getBoundingClientRect().top;
    }
  };

  // --- Vue Calendrier ---
  const MONTH_FIRST = '2026-10-26'; // lundi de la première semaine de novembre 2026
  const dayInfo = (key, items) => {
    const rdv = RDV.flatMap((r) => occurrences(r, key, key).map(() => r));
    const tasks = items.filter((e) => e.date === key);
    return { rdv, tasks, late: tasks.filter((e) => e.late) };
  };
  const dayLabel = (key, info) => {
    const parts = [long(key)];
    if (key === TODAY) parts.push('aujourd\'hui');
    if (info.rdv.length) parts.push(`${info.rdv.length} rendez-vous`);
    const onTime = info.tasks.length - info.late.length;
    if (onTime) parts.push(`${onTime} ${onTime > 1 ? 'tâches ou cartes' : 'tâche ou carte'}`);
    if (info.late.length) parts.push(`${info.late.length} en retard`);
    if (!info.rdv.length && !info.tasks.length) parts.push('rien de prévu');
    return parts.join(', ');
  };
  const dots = (info) => {
    const r = info.rdv.length; const t = info.tasks.length;
    const nr = Math.min(r, t ? 2 : 3);
    const nt = Math.min(t, 3 - nr);
    const out = [];
    for (let i = 0; i < nr; i++) out.push(el('i', { class: 'cal__dot' }));
    const lateFirst = [...info.late, ...info.tasks.filter((e) => !e.late)];
    for (let i = 0; i < nt; i++) out.push(el('i', { class: `cal__dot ${lateFirst[i].late ? 'cal__dot--late' : 'cal__dot--task'}` }));
    return el('span', { class: 'cal__dots', 'aria-hidden': 'true' }, out);
  };
  const calendar = (selected, items) => {
    const days = [];
    for (let i = 0; i < 42; i++) {
      const key = addDays(MONTH_FIRST, i);
      const info = dayInfo(key, items);
      days.push(el('button', {
        class: `cal__day${key.slice(5, 7) !== '11' ? ' is-out' : ''}`, type: 'button', role: 'gridcell',
        'aria-selected': String(key === selected), 'aria-current': key === TODAY ? 'date' : null, 'aria-label': dayLabel(key, info),
      }, el('span', { class: 'cal__num' }, String(Number(key.slice(8)))), dots(info)));
    }
    const weeks = [];
    for (let w = 0; w < 6; w++) weeks.push(el('div', { role: 'row', style: 'display:contents' }, days.slice(w * 7, w * 7 + 7)));
    return el('div', { class: 'cal' },
      el('div', { class: 'cal__nav' },
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Mois précédent, octobre 2026' }, icon('chev-l')),
        el('h2', { class: 'cal__month', 'aria-live': 'polite' }, 'Novembre 2026'),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Mois suivant, décembre 2026' }, icon('chev-r')),
        el('span', { class: 'grow' }),
        el('button', { class: 'btn btn--secondary btn--sm', type: 'button', disabled: selected === TODAY ? null : null }, 'Aujourd\'hui')),
      el('div', { class: 'cal__head', 'aria-hidden': 'true' }, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => el('span', {}, d))),
      el('div', { class: 'cal__grid', role: 'grid', 'aria-label': 'Novembre 2026' }, weeks),
      el('p', { class: 'cal__legend' },
        el('span', {}, el('i', { class: 'cal__dot', 'aria-hidden': 'true' }), 'Rendez-vous'),
        el('span', {}, el('i', { class: 'cal__dot cal__dot--task', 'aria-hidden': 'true' }), 'Tâche ou carte'),
        el('span', {}, el('i', { class: 'cal__dot cal__dot--late', 'aria-hidden': 'true' }), 'En retard')));
  };
  // Agenda du jour choisi : mêmes lignes que la vue Liste
  const dayAgenda = (key, items) => {
    const info = dayInfo(key, items);
    const list = [
      ...info.rdv.map((r) => ({ node: rdvRow(r, key, { withDate: false }), k: sortKey(r.allDay, r.start), i: 0 })),
      ...info.tasks.filter((e) => rows.get(e.sel)).map((e, i) => ({ node: rows.get(e.sel).cloneNode(true), k: sortKey(false, e.time), i: i + 1 })),
    ].sort((a, b) => a.k.localeCompare(b.k) || a.i - b.i).map((x) => x.node);
    const title = key === TODAY ? `${cap(long(key))} · aujourd'hui` : cap(long(key));
    const n = list.length;
    return el('section', { 'data-group': 'day' },
      el('h2', { class: 'aisle' }, el('span', { class: 'aisle__name' }, title), n ? el('span', { class: 'aisle__count', 'aria-label': `${n} ${n > 1 ? 'éléments' : 'élément'}` }, String(n)) : null),
      el('ul', {},
        n ? list : el('li', { class: 'rdv-none' }, 'Rien ce jour-là'),
        el('li', { class: 'rdv-li-add' }, el('button', { class: 'rdv-add', type: 'button', 'aria-haspopup': 'dialog' },
          el('span', { class: 'rdv-mark', 'aria-hidden': 'true' }, icon('plus')), 'Nouveau rendez-vous'))));
  };
  const calendarView = async ({ selected = TODAY } = {}) => {
    const { copy, pc } = await setup('cal');
    const items = entries();
    // La loupe (recherche dans la vue Liste) n'est pas montrée ici
    document.querySelector('.tabdock > .loupe')?.classList.add('loupe--off');
    if (pc) copy.replaceChildren(el('div', { class: 'rdv-pc' }, calendar(selected, items), el('div', {}, dayAgenda(selected, items))));
    else copy.replaceChildren(calendar(selected, items), dayAgenda(selected, items));
    copy.scrollTop = 0;
  };

  // --- Feuille « Nouveau rendez-vous » ---
  const field = (label, aside, ...control) => el('div', { class: 'field' }, el('span', { class: 'field__label' }, label, aside ? el('span', { class: 'field__aside' }, ` ${aside}`) : null), control);
  const picker = (ico, text, label) => el('div', { class: 'due-picker' },
    el('button', { class: 'input input--select', type: 'button', 'aria-label': label ?? text }, el('span', { class: 'input__value' }, icon(ico, 'icon--sm'), text), icon('chev-d', 'icon--sm')));
  const toggle = (title, on, sub) => el('div', { class: 'group' }, el('div', { class: 'toggle-row' },
    el('div', { class: 'grow' }, el('span', { class: 'row__title' }, title), sub ? el('span', { class: 'row__sub' }, sub) : null),
    el('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': title })));
  const segmented = (label, choices, current, cls = '') => el('div', { class: `segmented ${cls}`, role: 'radiogroup', 'aria-label': label },
    choices.map((c) => el('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String(c === current) }, c)));
  // Personnes : le choix du partage des listes (share-picker.js), tel quel
  const peoplePicker = (picked) => el('div', { class: 'share share--sheet' },
    el('div', { class: 'share__person' },
      el('div', { class: 'tick-row', role: 'checkbox', 'aria-checked': 'true', 'aria-disabled': 'true' },
        el('span', { class: 'tick is-on' }, icon('check')), avatar(ME, false),
        el('span', { class: 'grow share__name' }, el('span', { class: 'row__title' }, `${ME} (vous)`), el('span', { class: 'row__sub' }, 'Propriétaire')))),
    ['Hugo', 'Léa', 'Zoé'].map((name) => {
      const right = picked[name];
      return el('div', { class: 'share__person' },
        el('button', { class: 'tick-row', type: 'button', role: 'checkbox', 'aria-checked': String(Boolean(right)) },
          el('span', { class: `tick${right ? ' is-on' : ''}` }, right ? icon('check') : null), avatar(name, true),
          el('span', { class: 'grow share__name' }, el('span', { class: 'row__title' }, name))),
        el('div', { class: `segmented share__access${right ? '' : ' is-off'}`, role: 'radiogroup', 'aria-label': `Droit de ${name} sur le rendez-vous` },
          ['modification', 'lecture'].map((v) => el('button', { class: 'segmented__opt', type: 'button', role: 'radio', 'aria-checked': String((right ?? 'lecture') === v) }, v === 'modification' ? 'Modifier' : 'Lire'))));
    }));
  const newSheet = async ({ allDay = false, pc = false } = {}) => {
    await load();
    const v = allDay
      ? { title: 'Sortie scolaire de Zoé', date: 'Vendredi 4 décembre 2026', place: 'Château de Versailles', repeat: 'Ne se répète pas', remind: 'La veille', note: 'Pique-nique et 5 € pour la boutique.', picked: { 'Léa': 'modification', 'Zoé': 'lecture' } }
      : { title: 'Cours de piano de Zoé', date: 'Jeudi 26 novembre 2026', start: '17:00', end: '17:45', place: 'Conservatoire, salle 3', repeat: 'Chaque semaine (le jeudi)', remind: '1 h avant', note: '', picked: { 'Léa': 'modification', 'Zoé': 'lecture' } };
    const title = el('input', { class: 'input', type: 'text', maxlength: '200', autocomplete: 'off', 'aria-label': 'Titre' });
    title.value = v.title;
    const place = el('input', { class: 'input', type: 'text', placeholder: 'Adresse, salle…', 'aria-label': 'Lieu (facultatif)' });
    place.value = v.place;
    const note = el('textarea', { class: 'input input--area', rows: '2', placeholder: 'Une précision, un numéro…', 'aria-label': 'Note (facultative)' });
    note.value = v.note;
    const repeats = v.repeat !== 'Ne se répète pas';
    const form = el('div', { class: 'rdv-form' },
      field('Titre', null, title),
      field('Date', null, picker('calendar', v.date, `Date : ${v.date}`)),
      toggle('Toute la journée', allDay),
      allDay ? null : el('div', { class: 'time-row' },
        field('Début', null, picker('clock', v.start, `Début : ${v.start}`)),
        field('Fin', '(facultative)', picker('clock', v.end, `Fin : ${v.end}`))),
      field('Lieu', '(facultatif)', place),
      field('Répétition', null, picker('repeat', v.repeat, `Répétition : ${v.repeat}`)),
      repeats ? el('div', { class: 'rdv-sub' },
        field('Fin de la répétition', null, segmented('Fin de la répétition', ['Jamais', 'Le …', 'Après N fois'], 'Le …', 'rdv-end')),
        picker('calendar', 'Le jeudi 1er juillet 2027', 'Dernier rendez-vous : jeudi 1er juillet 2027'),
        el('p', { class: 'field__hint' }, '32 rendez-vous, jusqu\'aux grandes vacances.')) : null,
      field('Rappel', null, picker('bell', v.remind, `Rappel : ${v.remind}`)),
      field('Note', '(facultative)', note),
      el('div', { class: 'field' },
        el('span', { class: 'field__label' }, 'Personnes'),
        el('p', { class: 'field__hint' }, 'Qui voit ce rendez-vous. Au départ, vous seul.'),
        peoplePicker(v.picked)));
    const buttons = [el('button', { class: 'btn btn--secondary', type: 'button' }, 'Annuler'), el('button', { class: 'btn btn--primary', type: 'button' }, 'Enregistrer')];
    if (pc) ui.openSheet({ title: 'Nouveau rendez-vous', content: form, footer: [el('span', { class: 'grow' }), ...buttons] });
    else ui.openSheet({ title: 'Nouveau rendez-vous', scroll: true, content: [form, el('div', { class: 'dialog__actions rdv-actions' }, buttons)] });
    await new Promise((r) => setTimeout(r, 450));
    document.activeElement?.blur?.();
  };
  const scrollSheet = (to) => {
    const s = document.querySelector('.sheet, .pc-panel__body');
    s.scrollTop = to === 'bottom' ? s.scrollHeight : to;
  };

  // --- Fiche d'un rendez-vous ---
  const detailRow = (ico, title, sub, extra, accent) => el('div', { class: 'row' },
    el('span', { class: `row__icon${accent ? ' row__icon--accent' : ''}`, 'aria-hidden': 'true' }, icon(ico)),
    el('span', { class: 'row__body' }, el('span', { class: 'row__title' }, title), sub ? el('span', { class: 'row__sub' }, sub) : null), extra);
  const detail = async (id, key) => {
    await load();
    const r = RDV.find((x) => x.id === id);
    const day = key ?? r.date;
    const owner = r.owner === ME;
    const reader = r.right === 'lecture';
    const names = [...r.people].sort((a, b) => (a === ME ? -1 : b === ME ? 1 : 0)).map((p) => (p === ME ? `${ME} (vous)` : p));
    const rights = owner
      ? (r.id === 'dentiste' ? 'Léa peut modifier' : r.id === 'judo' ? 'Léa peut modifier · Hugo en lecture' : 'Tous peuvent modifier')
      : `Propriétaire : ${r.owner}${reader ? ' · vous : lecture seule' : ''}`;
    const content = el('div', { class: 'rdv-detail' },
      el('div', { class: 'group' },
        detailRow('calendar-clock', day === TODAY ? `Aujourd'hui, ${long(day)}` : cap(long(day)), timeText(r), null, true),
        r.repeat ? detailRow('repeat', r.repeat, r.repeatSince) : null,
        r.place ? detailRow('map-pin', r.place) : null,
        r.remind ? detailRow('bell', `Rappel ${r.remind.toLowerCase()}`, r.remindAt) : null,
        r.note ? detailRow('note', 'Note', r.note) : null,
        detailRow('users', names.join(', '), rights, el('span', { class: 'avatars', 'aria-hidden': 'true' }, [...r.people].sort((a, b) => (a === ME ? -1 : b === ME ? 1 : 0)).map((p) => avatar(p, p !== ME))))),
      reader
        ? el('p', { class: 'rdv-hint rdv-ro' }, icon('eye', 'icon--sm'), `${r.owner} a partagé ce rendez-vous avec vous en lecture seule.`)
        : el('div', { class: 'dialog__actions' },
          el('button', { class: 'btn btn--secondary', type: 'button' }, icon('pencil', 'icon--sm'), 'Modifier'),
          el('button', { class: 'btn btn--danger-outline', type: 'button' }, icon('trash', 'icon--sm'), 'Supprimer')));
    ui.openSheet({ title: r.title, sub: reader ? 'Rendez-vous · Lecture seule' : r.repeat ? 'Rendez-vous qui se répète' : 'Rendez-vous', content });
    await new Promise((res) => setTimeout(res, 450));
    document.activeElement?.blur?.();
  };

  // Rendez-vous qui se répète : « Modifier » demande lesquels
  const occurrence = async () => {
    await load();
    const choice = (title, sub) => el('button', { class: 'row', type: 'button' },
      el('span', { class: 'row__body' }, el('span', { class: 'row__title' }, title), el('span', { class: 'row__sub' }, sub)), icon('chev-r', 'icon--sm'));
    ui.openSheet({
      title: 'Modifier « Judo de Hugo »',
      sub: 'Ce rendez-vous se répète chaque lundi.',
      content: [
        el('div', { class: 'group rdv-choice' },
          choice('Ce rendez-vous seulement', 'Lundi 23 novembre'),
          choice('Celui-ci et les suivants', 'À partir du lundi 23 novembre'),
          choice('Tous', 'Depuis le lundi 7 septembre')),
        el('button', { class: 'btn btn--secondary btn--block', type: 'button' }, 'Annuler')],
    });
    await new Promise((res) => setTimeout(res, 450));
    document.activeElement?.blur?.();
  };

  // --- Tuile « Agenda » de l'Accueil ---
  const homeTile = async (variant) => {
    await load();
    rename();
    const tile = document.querySelector('.tile[aria-label="Agenda"]');
    const label = 'Rendez-vous aujourd\'hui : 14:30, Dentiste Zoé ; 18:30, Judo de Hugo';
    if (variant === 'A') {
      // Demi-largeur : le prochain rendez-vous du jour sous les trois nombres
      tile.querySelector('.tile__rows').append(el('li', {}, el('button', { class: 'tile__row tile__row--two rdv-tile__row', type: 'button', 'aria-label': 'Prochain rendez-vous, aujourd\'hui à 14:30 : Dentiste Zoé ; puis 1 autre' },
        el('span', { class: 'tile__label' }, el('span', { class: 'rdv-tile__time' }, '14:30 · puis 1 autre'), el('span', { class: 'tile__strong' }, 'Dentiste Zoé')))));
      return;
    }
    // Toute la largeur, en tête : les trois nombres côte à côte, puis les
    // rendez-vous du jour
    tile.classList.add('tile--wide');
    const stats = [...tile.querySelectorAll('.tile__rows .tile__row')].map((b) => {
      b.classList.add('rdv-tile__stat');
      const count = b.querySelector('.count');
      b.prepend(count);
      return el('li', {}, b);
    });
    const rdvLine = (start, end, title, sub, rep) => el('li', {}, el('button', { class: 'tile__row tile__row--two', type: 'button', 'aria-label': `${start}${end ? ` à ${end}` : ''}, ${title}, ${sub}${rep ? ', chaque semaine' : ''}` },
      el('span', { class: 'rdv-tile__when', 'aria-hidden': 'true' }, el('b', {}, start), end ? el('span', {}, end) : null),
      el('span', { class: 'tile__label' }, el('span', { class: 'tile__strong rdv-tile__strong' }, title, rep ? icon('repeat') : null), el('span', { class: 'tile__sub' }, sub)),
      icon('chev-r', 'icon--sm')));
    tile.querySelector('.tile__rows').replaceWith(
      el('ul', { class: 'rdv-tile__stats' }, stats),
      el('p', { class: 'rdv-tile__caption', 'aria-hidden': 'true' }, 'Rendez-vous du jour'),
      el('ul', { class: 'tile__rows', 'aria-label': label },
        rdvLine('14:30', '15:00', 'Dentiste Zoé', 'Cabinet Dr Martin · avec Léa'),
        rdvLine('18:30', '19:30', 'Judo de Hugo', 'Gymnase Jean-Moulin', true)));
    // Ordre des tuiles : l'Agenda en tête, puis Listes et Notes côte à côte
    const tiles = tile.parentElement;
    const listes = tiles.querySelector('.tile[aria-label="Listes"]');
    const notes = tiles.querySelector('.tile[aria-label="Notes"]');
    tiles.prepend(tile);
    tile.after(listes, notes);
  };

  window.agenda = { listView, calendarView, newSheet, scrollSheet, detail, occurrence, homeTile, rename };
};

export async function mocks({ browser, PUBLIC, D, FIXED, db, out }) {
  const tag = (theme) => (theme === 'light' ? 'clair' : 'sombre');
  // Données de la démonstration ajustées pour l'Agenda (base jetable)
  db.prepare("UPDATE items SET checked = 1 WHERE name = 'Dentiste'").run();
  db.prepare("UPDATE items SET checked = 0 WHERE name = 'Payer la cantine'").run();
  const due = (title, date) => db.prepare('UPDATE cards SET due_date = ? WHERE title = ?').run(date, title);
  due('Gardez vos conteneurs à jour', '2026-12-02');
  due('Bien débuter avec Home Assistant', '2026-11-30');
  due('Peindre la chambre de Zoé', null);
  due('Changer le joint de la douche', '2026-11-23');
  due('Réparer la clôture', '2026-11-24');

  const open = async (pc) => {
    const ctx = await browser.newContext(pc
      ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: D.locale, timezoneId: 'Europe/Paris', colorScheme: 'light', serviceWorkers: 'block', ignoreHTTPSErrors: true, bypassCSP: true }
      : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: D.locale, timezoneId: 'Europe/Paris', colorScheme: 'light', serviceWorkers: 'block', hasTouch: true, isMobile: true, ignoreHTTPSErrors: true, bypassCSP: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('pageerror', e.message));
    page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('mesure')) console.log('console', m.text()); });
    await page.clock.setFixedTime(new Date(FIXED));
    await page.goto(`${PUBLIC}/#/connexion`);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.fill('input[autocomplete="username"]', D.admin[0]);
    await page.fill('input[autocomplete="current-password"]', 'MotDePasseAdmin!');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    return { ctx, page };
  };
  const visit = async (page, hash) => {
    await page.goto(`${PUBLIC}/${hash}`);
    await page.reload();
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(1400);
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.addStyleTag({ content: CSS });
    await page.evaluate((symbols) => document.querySelector('svg.sprite defs').insertAdjacentHTML('beforeend', symbols), SYMBOLS);
    await page.evaluate(PAGE);
  };
  const snap = async (page, file) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${file}.png`) });
    console.log('capture', file);
  };

  const A = '#/echeances';
  const SCREENS = [
    ['1-liste', A, (p) => p.evaluate(() => agenda.listView())],
    ['1b-liste-semaine', A, (p) => p.evaluate(() => agenda.listView({ scrollTo: 'week' }))],
    ['2-calendrier-aujourdhui', A, (p) => p.evaluate(() => agenda.calendarView())],
    ['3-calendrier-jeudi', A, (p) => p.evaluate(() => agenda.calendarView({ selected: '2026-11-26' }))],
    ['3b-calendrier-jour-vide', A, (p) => p.evaluate(() => agenda.calendarView({ selected: '2026-11-25' }))],
    ['4-nouveau', A, async (p) => { await p.evaluate(() => agenda.calendarView({ selected: '2026-11-26' })); await p.evaluate(() => agenda.newSheet()); }],
    ['4b-nouveau-suite', A, async (p) => { await p.evaluate(() => agenda.calendarView({ selected: '2026-11-26' })); await p.evaluate(() => agenda.newSheet()); await p.evaluate(() => agenda.scrollSheet('bottom')); }],
    ['5-toute-la-journee', A, async (p) => { await p.evaluate(() => agenda.calendarView({ selected: '2026-11-26' })); await p.evaluate(() => agenda.newSheet({ allDay: true })); }],
    ['6-fiche', A, async (p) => { await p.evaluate(() => agenda.listView()); await p.evaluate(() => agenda.detail('dentiste')); }],
    ['6b-fiche-lecture-seule', A, async (p) => { await p.evaluate(() => agenda.calendarView({ selected: '2026-11-26' })); await p.evaluate(() => agenda.detail('reunion')); }],
    ['6c-fiche-repetition', A, async (p) => { await p.evaluate(() => agenda.listView()); await p.evaluate(() => agenda.detail('judo', '2026-11-23')); }],
    ['6d-repetition-choix', A, async (p) => { await p.evaluate(() => agenda.listView()); await p.evaluate(() => agenda.occurrence()); }],
    ['7-accueil-a', '#/accueil', (p) => p.evaluate(() => agenda.homeTile('A'))],
    ['7b-accueil-b', '#/accueil', (p) => p.evaluate(() => agenda.homeTile('B'))],
  ];
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  {
    const { ctx, page } = await open(false);
    for (const theme of ['light', 'dark']) {
      if (only?.includes('clair') && theme === 'dark') continue;
      await page.emulateMedia({ colorScheme: theme });
      for (const [name, hash, then] of SCREENS) {
        if (only && !only.some((o) => name.startsWith(o))) continue;
        await visit(page, hash);
        await then(page, theme);
        await snap(page, `${name}-${tag(theme)}`);
      }
    }
    await ctx.close();
  }
  if (!only || only.includes('pc')) {
    const { ctx, page } = await open(true);
    await visit(page, A);
    await page.evaluate(() => agenda.calendarView());
    await snap(page, 'pc-calendrier-clair');
    await visit(page, A);
    await page.evaluate(() => agenda.listView());
    await snap(page, 'pc-liste-clair');
    await visit(page, A);
    await page.evaluate(() => agenda.calendarView({ selected: '2026-11-26' }));
    await page.evaluate(() => agenda.newSheet({ pc: true }));
    await snap(page, 'pc-nouveau-clair');
    await ctx.close();
  }
}
