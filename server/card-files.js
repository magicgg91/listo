// Fichiers joints aux cartes d'un projet (29 décembre 2026, migration 78).
//
// Tout type de fichier est accepté (10 Mo au plus, 20 par carte). Listo ne
// l'interprète jamais :
// - la famille est lue dans le contenu, jamais dans le type annoncé :
//   « pdf » (commence par %PDF-), « text » (UTF-8 valable, sans octet nul),
//   sinon « other » ;
// - le fichier est gardé sous data/card-files/<id>.bin, jamais sous le nom
//   envoyé ;
// - il est rendu en téléchargement (Content-Disposition: attachment, type
//   neutre, nosniff, page isolée par la Content-Security-Policy « sandbox ») ;
//   seul un PDF peut s'ouvrir dans le lecteur du navigateur (type
//   application/pdf, nosniff, jamais dans un cadre : le lecteur de Chrome
//   refuse une page « sandbox », d'où une politique propre au PDF), et un
//   texte est montré par l'application comme du texte brut (textContent).
// Aucun antivirus : Listo ne dit jamais qu'un fichier est sain.

import fs from 'node:fs';

const UTF8 = new TextDecoder('utf-8', { fatal: true });

// Famille d'un fichier d'après son contenu
export function fileKindOf(buffer) {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (buffer.includes(0)) return 'other';
  try {
    UTF8.decode(buffer);
    return 'text';
  } catch {
    return 'other';
  }
}

// Le texte d'un fichier « text » (sans la marque d'ordre des octets)
export function fileText(buffer) {
  return UTF8.decode(buffer).replace(/^\uFEFF/, '');
}

// En-tête Content-Disposition : un nom ASCII de secours, puis le vrai nom
// encodé (RFC 6266) ; aucun guillemet ni retour à la ligne ne passe
export function contentDisposition(type, name) {
  const ascii = name.normalize('NFKD').replace(/[^A-Za-z0-9._ -]/g, '_').slice(0, 120) || 'fichier';
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

// Envoie un fichier joint. inline : un PDF ouvert dans le lecteur du
// navigateur (la route l'a déjà vérifié) ; sinon toujours un téléchargement.
export function sendCardFile(res, store, file, { inline = false } = {}) {
  const path = store.fileOf(file.id);
  if (!fs.existsSync(path)) return res.status(404).json({ error: res.req.t('ops.fichierCarteIntrouvable') });
  const type = inline ? 'application/pdf' : 'application/octet-stream';
  res.set({
    'Content-Type': type,
    'Content-Disposition': contentDisposition(inline ? 'inline' : 'attachment', file.name),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': inline ? "frame-ancestors 'none'" : "sandbox; default-src 'none'",
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
  });
  return res.sendFile(path, { dotfiles: 'deny', headers: { 'Content-Type': type }, cacheControl: false, lastModified: false, etag: false });
}
