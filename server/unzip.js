// Lecture d'un fichier .zip posé sur le disque (« Importer mes données »,
// 14 décembre 2026). Aucune bibliothèque : c'est le pendant de
// server/zip.js, qui fabrique le fichier de l'export.
//
// On lit d'abord le « répertoire central » (la liste des fichiers, à la fin
// du .zip), puis chaque fichier à la demande, par son nom exact. Rien n'est
// jamais écrit sur le disque d'après un nom trouvé dans le .zip : les
// contenus sont lus en mémoire, un par un, avec une taille maximale.
//
// Refusé (UnzipError) : fichier qui n'est pas un .zip, « zip64 », fichier
// chiffré, compression autre que « rangé » (0) ou « deflate » (8), taille
// annoncée fausse, somme de contrôle fausse, contenu plus gros que permis.
//
//   const zip = openZip('/chemin/fichier.zip');
//   zip.has('listo.json');
//   const buffer = zip.read('listo.json', 50 * 1024 * 1024);
//   zip.close();

import fs from 'node:fs';
import zlib from 'node:zlib';

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const END_SIZE = 22;
const COMMENT_MAX = 0xffff;
const CENTRAL_MAX = 32 * 1024 * 1024; // répertoire central : 32 Mo au plus
export const ENTRIES_MAX = 0xffff;    // comme server/zip.js

export class UnzipError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnzipError';
  }
}

// Lire exactement length octets à la position position (ou refuser)
function readAt(fd, position, length) {
  const buffer = Buffer.alloc(length);
  let done = 0;
  while (done < length) {
    const read = fs.readSync(fd, buffer, done, length - done, position + done);
    if (read === 0) throw new UnzipError('fichier tronqué');
    done += read;
  }
  return buffer;
}

export function openZip(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    if (size < END_SIZE) throw new UnzipError('trop petit pour un .zip');
    // Le bloc de fin : dans les derniers 22 + 65 535 octets (commentaire)
    const tailLength = Math.min(size, END_SIZE + COMMENT_MAX);
    const tail = readAt(fd, size - tailLength, tailLength);
    let end = -1;
    for (let i = tail.length - END_SIZE; i >= 0; i -= 1) {
      if (tail.readUInt32LE(i) === END_SIGNATURE) {
        end = i;
        break;
      }
    }
    if (end < 0) throw new UnzipError('pas un .zip');
    const count = tail.readUInt16LE(end + 10);
    const centralSize = tail.readUInt32LE(end + 12);
    const centralOffset = tail.readUInt32LE(end + 16);
    if (count === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) throw new UnzipError('zip64 non pris en charge');
    if (centralSize > CENTRAL_MAX || centralOffset + centralSize > size) throw new UnzipError('répertoire central invalide');
    const central = readAt(fd, centralOffset, centralSize);
    const entries = new Map();
    let at = 0;
    for (let n = 0; n < count; n += 1) {
      if (at + 46 > central.length || central.readUInt32LE(at) !== CENTRAL_SIGNATURE) throw new UnzipError('répertoire central invalide');
      const flags = central.readUInt16LE(at + 8);
      const method = central.readUInt16LE(at + 10);
      const crc = central.readUInt32LE(at + 16);
      const compressed = central.readUInt32LE(at + 20);
      const uncompressed = central.readUInt32LE(at + 24);
      const nameLength = central.readUInt16LE(at + 28);
      const extraLength = central.readUInt16LE(at + 30);
      const commentLength = central.readUInt16LE(at + 32);
      const localOffset = central.readUInt32LE(at + 42);
      const nameEnd = at + 46 + nameLength;
      if (nameEnd > central.length) throw new UnzipError('répertoire central invalide');
      const name = central.toString('utf8', at + 46, nameEnd);
      at = nameEnd + extraLength + commentLength;
      if (name.endsWith('/')) continue; // dossier
      // Un nom en double : le premier seulement (jamais d'ambiguïté)
      if (!entries.has(name)) entries.set(name, { flags, method, crc, compressed, uncompressed, localOffset });
    }
    let closed = false;
    return {
      names: () => [...entries.keys()],
      has: (name) => entries.has(name),
      size: (name) => entries.get(name)?.uncompressed ?? null,
      // Le contenu d'un fichier (Buffer), ou null s'il n'existe pas ;
      // UnzipError s'il est abîmé ou plus gros que maxBytes
      read(name, maxBytes) {
        if (closed) throw new UnzipError('fichier fermé');
        const entry = entries.get(name);
        if (!entry) return null;
        if (entry.flags & 0x1) throw new UnzipError('fichier chiffré');
        if (entry.method !== 0 && entry.method !== 8) throw new UnzipError('compression inconnue');
        if (entry.uncompressed > maxBytes) throw new UnzipError('contenu trop gros');
        const local = readAt(fd, entry.localOffset, 30);
        if (local.readUInt32LE(0) !== LOCAL_SIGNATURE) throw new UnzipError('en-tête local invalide');
        const start = entry.localOffset + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
        if (start + entry.compressed > size) throw new UnzipError('fichier tronqué');
        const raw = readAt(fd, start, entry.compressed);
        let data;
        try {
          data = entry.method === 0 ? raw : zlib.inflateRawSync(raw, { maxOutputLength: Math.max(maxBytes, 1) });
        } catch {
          throw new UnzipError('contenu illisible');
        }
        if (data.length !== entry.uncompressed) throw new UnzipError('taille fausse');
        if (zlib.crc32(data) !== entry.crc) throw new UnzipError('somme de contrôle fausse');
        return data;
      },
      close() {
        if (closed) return;
        closed = true;
        fs.closeSync(fd);
      },
    };
  } catch (err) {
    fs.closeSync(fd);
    throw err;
  }
}
