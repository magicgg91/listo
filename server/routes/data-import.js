// « Importer mes données » (Mon compte › Mes données ; décisions du
// propriétaire du 14 décembre 2026, maquettes design/import-donnees/) :
//
//   POST /api/me/import/fichier
//       le fichier .zip exporté par Listo, tel quel (200 Mo au plus), lu
//       seulement après la vérification de la connexion (server/app.js) ;
//       gardé 15 minutes dans un dossier temporaire, pour ce compte
//       seulement ; rien n'est écrit dans Listo : la réponse est l'aperçu
//       (server/data-import.js, importPreview) et un ticket
//   POST /api/me/import { ticket }
//       l'import, relu dans le même fichier (le plan est refait : ce qui est
//       arrivé entre-temps n'est pas recopié), par les opérations de
//       l'application ; le fichier est effacé ensuite ; renvoie ce qui a été
//       ajouté et un numéro d'import, pour « Annuler l'import »
//   POST /api/me/import/annuler { import }
//       tout ce que cet import a ajouté va à la corbeille, pendant 15
//       minutes après l'import
// 10 lectures et 5 imports par heure et par compte. Journal (anglais) :
// data_imported, data_import_cancelled (nombres seulement, jamais un nom).

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import express from 'express';
import { openZip, UnzipError } from '../unzip.js';
import { safeEqual } from '../auth.js';
import {
  IMPORT_FILE_BYTES_MAX, ImportError, readExportJson, planFor, importPreview, runDataImport, undoDataImport,
} from '../data-import.js';

const HOUR_MS = 60 * 60 * 1000;
export const IMPORT_KEEP_MS = 15 * 60 * 1000;  // fichier gardé, et « Annuler l'import » possible : 15 minutes
export const DATA_IMPORT_READS_PER_HOUR = 10;
export const DATA_IMPORTS_PER_HOUR = 5;
const FOLDER_PREFIX = 'listo-import-';

// Dossiers temporaires laissés par un Listo arrêté (plus d'une heure) :
// effacés au démarrage. Jamais un autre dossier.
function sweepOldFolders(now) {
  const base = os.tmpdir();
  let names;
  try {
    names = fs.readdirSync(base).filter((name) => name.startsWith(FOLDER_PREFIX));
  } catch {
    return;
  }
  for (const name of names) {
    const full = path.join(base, name);
    try {
      if (now - fs.statSync(full).mtimeMs > HOUR_MS) fs.rmSync(full, { recursive: true, force: true });
    } catch {
      // déjà parti
    }
  }
}

export function dataImportRoutes(ctx) {
  const router = express.Router();
  const now = () => ctx.now();
  sweepOldFolders(Date.now());
  let folder = null;
  const folderPath = () => {
    folder ??= fs.mkdtempSync(path.join(os.tmpdir(), FOLDER_PREFIX)); // 0700
    return folder;
  };
  const files = new Map();   // compte -> { ticket, path, expiresAt } : le dernier fichier envoyé
  const undo = new Map();    // compte -> { id, undo, at } : le dernier import
  const reads = new Map();   // compte -> moments des envois (une heure)
  const imports = new Map(); // compte -> moments des imports (une heure)

  const forget = (userId) => {
    const file = files.get(userId);
    if (!file) return;
    files.delete(userId);
    fs.rmSync(file.path, { force: true });
  };
  const prune = () => {
    for (const [userId, file] of files) if (file.expiresAt <= now()) forget(userId);
    for (const [userId, last] of undo) if (last.at <= now() - IMPORT_KEEP_MS) undo.delete(userId);
  };
  // Une place de plus dans la fenêtre d'une heure ? (false : 429 envoyé)
  const room = (map, limit, req, res) => {
    const recent = (map.get(req.user.id) ?? []).filter((at) => at > now() - HOUR_MS);
    if (recent.length >= limit) {
      map.set(req.user.id, recent);
      res.status(429).json({ error: req.t('import.tropSouvent'), code: 'import.tropSouvent' });
      return false;
    }
    map.set(req.user.id, [...recent, now()]);
    return true;
  };
  const refuse = (res, req, status, key) => res.status(status).json({ error: req.t(key), code: key });
  // Le fichier lu : listo.json et le plan pour ce compte (ImportError si
  // ce n'est pas un export de Listo)
  const read = (user, filePath) => {
    let zip;
    try {
      zip = openZip(filePath);
    } catch (err) {
      if (err instanceof UnzipError) throw new ImportError('import.erreur.pasZip');
      throw err;
    }
    try {
      const json = readExportJson(zip);
      return { zip, json, ...planFor(ctx, user, json) };
    } catch (err) {
      zip.close();
      throw err;
    }
  };

  // Envoyer le fichier : aperçu, sans rien écrire dans Listo
  router.post('/me/import/fichier', async (req, res) => {
    prune();
    if (!room(reads, DATA_IMPORT_READS_PER_HOUR, req, res)) return;
    const announced = Number(req.get('content-length'));
    if (Number.isFinite(announced) && announced > IMPORT_FILE_BYTES_MAX) return refuse(res, req, 413, 'import.erreur.tropGros');
    forget(req.user.id); // un seul fichier gardé par compte
    const target = path.join(folderPath(), `${crypto.randomBytes(16).toString('hex')}.zip`);
    let size = 0;
    let tooBig = false;
    const counter = new Transform({
      transform(chunk, _encoding, done) {
        size += chunk.length;
        if (size > IMPORT_FILE_BYTES_MAX) {
          tooBig = true;
          done(new Error('fichier trop gros'));
        } else done(null, chunk);
      },
    });
    try {
      await pipeline(req, counter, fs.createWriteStream(target, { flags: 'wx', mode: 0o600 }));
    } catch {
      fs.rmSync(target, { force: true });
      res.set('Connection', 'close');
      return refuse(res, req, tooBig ? 413 : 400, tooBig ? 'import.erreur.tropGros' : 'import.erreur.envoi');
    }
    if (!size) {
      fs.rmSync(target, { force: true });
      return refuse(res, req, 400, 'import.erreur.pasZip');
    }
    let opened;
    try {
      opened = read(req.user, target);
    } catch (err) {
      fs.rmSync(target, { force: true });
      if (err instanceof ImportError) return refuse(res, req, 400, err.key);
      throw err;
    }
    const preview = importPreview(opened.plan, opened.zip);
    opened.zip.close();
    const ticket = crypto.randomBytes(24).toString('base64url');
    files.set(req.user.id, { ticket, path: target, expiresAt: now() + IMPORT_KEEP_MS });
    res.json({ ticket, ...preview });
  });

  // Importer le fichier envoyé
  router.post('/me/import', (req, res) => {
    prune();
    const file = files.get(req.user.id);
    const ticket = req.body?.ticket;
    if (!file || typeof ticket !== 'string' || !safeEqual(ticket, file.ticket)) return refuse(res, req, 404, 'import.erreur.expire');
    if (!room(imports, DATA_IMPORTS_PER_HOUR, req, res)) return;
    let opened;
    try {
      opened = read(req.user, file.path);
    } catch (err) {
      forget(req.user.id);
      if (err instanceof ImportError) return refuse(res, req, 400, err.key);
      throw err;
    }
    const { plan, zip, data } = opened;
    if (!plan.lists.length && !plan.notes.length && !plan.projects.length && !plan.appointments.length && !plan.expenseGroups.length) {
      zip.close();
      forget(req.user.id);
      return refuse(res, req, 400, 'import.rien');
    }
    let result;
    try {
      result = runDataImport(ctx, req.user, plan, zip, data);
    } finally {
      zip.close();
      forget(req.user.id);
    }
    const id = crypto.randomUUID();
    undo.set(req.user.id, { id, undo: result.undo, at: now() });
    ctx.audit('data_imported', { user: req.user.username, ...result.created, skipped: result.skipped, ip: req.ip });
    res.json({ created: result.created, skipped: result.skipped, import: id });
  });

  // « Annuler l'import » (15 minutes)
  router.post('/me/import/annuler', (req, res) => {
    prune();
    const last = undo.get(req.user.id);
    if (!last || typeof req.body?.import !== 'string' || last.id !== req.body.import) return refuse(res, req, 404, 'import.annulerTrop');
    undo.delete(req.user.id);
    const trashed = undoDataImport(ctx, req.user, last.undo);
    ctx.audit('data_import_cancelled', { user: req.user.username, count: trashed, ip: req.ip });
    res.json({ trashed });
  });

  return router;
}
