// Textes de l'aperçu de « Importer mes données » (écran
// public/js/screens/import.js), calculés à partir de la réponse du serveur
// (POST /api/me/import/fichier). Règles pures, sans écran : testées par
// test/import-screen.test.js.

import { t, formatList } from './i18n.js';

// Les noms « déjà là » : ceux que le serveur donne (cinq au plus), puis
// « N autres » pour le reste, dans la même énumération
export function namesText({ count, names }) {
  const shown = names.map((name) => name || t('export.sansTitre'));
  if (count <= shown.length) return formatList(shown);
  return formatList([...shown, t('import.deja.autres', { count: count - shown.length })]);
}

// « 1 projet, 18 cartes et 42 commentaires »
export function projectsText({ projects = 0, cards = 0, comments = 0 }) {
  return formatList([
    t('import.deja.projets', { count: projects }),
    t('import.ajout.cartes', { count: cards }),
    t('import.ajout.commentaires', { count: comments }),
  ]);
}

// Nombres par sorte de chose, assemblés en une énumération lisible
// (« 3 listes et 1 note ») ; rien quand tout vaut zéro
export function countsText({ lists = 0, notes = 0, projects = 0, appointments = 0, expenseGroups = 0 } = {}) {
  const parts = [];
  if (lists) parts.push(t('export.contenu.listes', { count: lists }));
  if (notes) parts.push(t('export.contenu.notes', { count: notes }));
  if (projects) parts.push(t('import.deja.projets', { count: projects }));
  if (appointments) parts.push(t('export.contenu.agenda', { count: appointments }));
  if (expenseGroups) parts.push(t('import.deja.depenses', { count: expenseGroups }));
  return formatList(parts);
}
