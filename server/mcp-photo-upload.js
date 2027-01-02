// Envoi d'une photo par fichier, pour un assistant IA (décision du
// propriétaire du 10 décembre 2026, piste B de la carte « Assistants IA :
// photo d'un élément de liste »).
//
// Pourquoi : add_card_photo et add_item_photo demandent toute la photo en
// base64 dans l'appel ; l'assistant doit alors écrire lui-même des dizaines
// de milliers de caractères, ce qui bloque. Ici, il n'écrit plus rien :
// 1. l'outil start_photo_upload (connexion « Lecture et écriture ») vise une
//    carte (card_id), une note (note_id, migration 73) ou un élément de liste
//    (list_id et item_id), fait les
//    mêmes contrôles que add_card_photo / add_item_photo (droits, place,
//    plafonds), et rend une adresse d'envoi et un jeton à usage unique ;
// 2. l'assistant envoie le fichier JPEG tel quel : PUT /mcp/photo, le jeton
//    dans l'en-tête Authorization (jamais dans l'adresse : elle peut finir
//    dans le journal du proxy), le fichier comme corps de la requête ;
// 3. à la réception, TOUT est revérifié : connexion toujours utilisable
//    (oauth.accessForGrant : non révoquée, compte actif, « Assistants IA »
//    autorisée, niveau et listes relus), même compte, puis les contrôles de
//    l'outil de base (storeCardPhoto / storeItemPhoto : droits, place,
//    plafonds, fichier contrôlé par cleanJpeg, métadonnées retirées).
//
// Règles du jeton :
// - 32 octets au hasard ; gardé seulement HACHÉ (SHA-256), en mémoire (un
//   redémarrage les efface : il suffit d'en redemander un), jamais en base,
//   jamais dans le journal ni dans un message d'erreur ;
// - valable 10 minutes, pour une seule photo, une seule cible, une seule
//   connexion ; brûlé dès qu'il est présenté, même si l'envoi échoue ensuite ;
// - 5 jetons en attente au plus par connexion (le plus ancien part), 1 000 en
//   tout ;
// - le corps n'est lu qu'APRÈS le jeton, et seulement jusqu'à la taille
//   permise pour la cible (5 Mo pour une carte ou une note, 2 Mo pour un
//   élément).
// Comme /mcp : seulement avec LISTO_MCP=on (sinon 404), jamais le cookie de
// session, en-tête Origin absent ou https d'un autre site.

import crypto from 'node:crypto';
import { MAX_PHOTO_BYTES } from './photos.js';
import { CARD_PHOTO_MAX_BYTES } from '../public/js/projects.js';
import { NOTE_PHOTO_MAX_BYTES } from '../public/js/notes.js';

export const UPLOAD_TTL_MS = 10 * 60 * 1000;   // 10 minutes
export const UPLOADS_PER_GRANT = 5;            // jetons en attente par connexion
export const MAX_PENDING_UPLOADS = 1000;       // jetons en attente en tout
export const UPLOAD_PATH = '/mcp/photo';

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const PHOTO_UPLOAD_TOOLS = [
  {
    name: 'start_photo_upload',
    title: 'Préparer l\'envoi d\'une photo',
    description: `Prépare l'envoi d'une photo par fichier, sans la recopier en base64 : à préférer à add_card_photo, add_note_photo et add_item_photo quand vous pouvez envoyer un fichier (par exemple avec curl). Donnez card_id (une carte d'un projet), OU note_id (une note), OU list_id et item_id (un élément de liste ; s'il a déjà une photo, replace: true la remplace). Mêmes contrôles et mêmes limites que add_card_photo, add_note_photo et add_item_photo. La réponse donne upload.url, upload.headers (dont le jeton, dans Authorization) et upload.max_bytes ; envoyez ensuite le fichier JPEG tel quel, comme corps d'une requête PUT à cette adresse, avec ces en-têtes (exemple dans upload.example). Le jeton sert une seule fois et expire après ${UPLOAD_TTL_MS / 60000} minutes ; ne le montrez pas à la personne. JPEG seulement : convertissez d'abord une autre image (une capture PNG, par exemple). La réponse de l'envoi est du JSON : photo (réussite) ou error (rien n'a été écrit). Exige une connexion « Lecture et écriture ».`,
    inputSchema: {
      type: 'object',
      properties: {
        card_id: { type: 'string', description: 'Identifiant de la carte (donné par read_project).' },
        note_id: { type: 'string', description: 'Identifiant de la note (donné par list_notes).' },
        list_id: { type: 'string', description: 'Identifiant de la liste (donné par list_lists), avec item_id.' },
        item_id: { type: 'string', description: 'Identifiant de l\'élément (donné par read_list), avec list_id.' },
        replace: { type: 'boolean', description: 'Élément qui a déjà une photo : true la remplace.' },
      },
      additionalProperties: false,
    },
    annotations: { title: 'Préparer l\'envoi d\'une photo', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
];

// ctx : contexte du serveur ; cards, notes et items : { target, store } des
// outils des projets, des notes et des photos des éléments ; listsRefusal : le contrôle des
// listes utilisées par le compte (server/features.js), refait à la réception.
export function createPhotoUploads(ctx, { ParamsError, cards, notes, items, listsRefusalText }) {
  const pending = new Map(); // jeton haché -> { grantId, userId, target, expiresAt }

  // Lit la cible demandée : une carte, une note ou un élément de liste
  // (une seule)
  function targetOf(args) {
    const hasCard = args.card_id !== undefined;
    const hasNote = args.note_id !== undefined;
    const hasItem = args.list_id !== undefined || args.item_id !== undefined;
    if ([hasCard, hasNote, hasItem].filter(Boolean).length !== 1) throw new ParamsError('Donnez card_id, ou note_id, ou bien list_id et item_id.');
    if (hasCard) {
      if (typeof args.card_id !== 'string' || !args.card_id) throw new ParamsError('card_id : texte attendu.');
      return { kind: 'card', cardId: args.card_id };
    }
    if (hasNote) {
      if (typeof args.note_id !== 'string' || !args.note_id) throw new ParamsError('note_id : texte attendu.');
      return { kind: 'note', noteId: args.note_id };
    }
    if (typeof args.list_id !== 'string' || !args.list_id) throw new ParamsError('list_id : texte attendu.');
    if (typeof args.item_id !== 'string' || !args.item_id) throw new ParamsError('item_id : texte attendu.');
    if (args.replace !== undefined && typeof args.replace !== 'boolean') throw new ParamsError('replace : vrai ou faux attendu.');
    return { kind: 'item', listId: args.list_id, itemId: args.item_id, replace: args.replace === true };
  }

  // Les contrôles de l'outil de base, sans fichier ; { error } ou { data }
  function check(access, target) {
    if (target.kind === 'card') return cards.target(access, target.cardId);
    if (target.kind === 'note') return notes.target(access, target.noteId);
    const refusal = listsRefusalText(access.user.id);
    if (refusal) return { error: refusal };
    return items.target(access, { list_id: target.listId, item_id: target.itemId, replace: target.replace });
  }

  const MAX_BYTES = { card: CARD_PHOTO_MAX_BYTES, note: NOTE_PHOTO_MAX_BYTES, item: MAX_PHOTO_BYTES };
  const maxBytes = (target) => MAX_BYTES[target.kind];

  function forget() {
    const time = ctx.now();
    for (const [key, entry] of pending) if (entry.expiresAt <= time) pending.delete(key);
  }

  // start_photo_upload
  function start(access, args) {
    const target = targetOf(args);
    const checked = check(access, target);
    if (checked.error) return { error: checked.error };
    forget();
    // 5 jetons en attente au plus pour cette connexion : le plus ancien part
    const mine = [...pending].filter(([, entry]) => entry.grantId === access.grant.id);
    if (mine.length >= UPLOADS_PER_GRANT) pending.delete(mine[0][0]);
    if (pending.size >= MAX_PENDING_UPLOADS) pending.delete(pending.keys().next().value);
    const token = crypto.randomBytes(32).toString('base64url');
    const expiresAt = ctx.now() + UPLOAD_TTL_MS;
    pending.set(hash(token), { grantId: access.grant.id, userId: access.user.id, target, expiresAt });
    const url = `${ctx.config.publicUrl}${UPLOAD_PATH}`;
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg' };
    return {
      data: {
        target: target.kind === 'card' ? { card_id: checked.data.card_id }
          : target.kind === 'note' ? { note_id: checked.data.note_id }
            : { list_id: checked.data.list_id, item_id: checked.data.item_id },
        upload: {
          url,
          method: 'PUT',
          headers,
          max_bytes: maxBytes(target),
          expires_at: new Date(expiresAt).toISOString(),
          single_use: true,
          example: `curl -sS -X PUT -H 'Authorization: Bearer ${token}' -H 'Content-Type: image/jpeg' --data-binary @photo.jpg ${url}`,
        },
      },
      count: 1,
      log: { target: target.kind },
    };
  }

  // Jeton présenté à PUT /mcp/photo : brûlé tout de suite. Renvoie l'envoi
  // en attente (avec la taille permise), ou null (inconnu, déjà servi, expiré).
  function take(token) {
    if (typeof token !== 'string' || !token) return null;
    const key = hash(token);
    const entry = pending.get(key);
    if (!entry) return null;
    pending.delete(key);
    if (entry.expiresAt <= ctx.now()) return null;
    return { ...entry, maxBytes: maxBytes(entry.target) };
  }

  // Le fichier reçu : connexion relue, même compte, puis tous les contrôles
  // de l'outil de base. Renvoie { status, body, log }.
  function finish(entry, bytes) {
    const access = ctx.oauth.accessForGrant(entry.grantId);
    if (!access || access.user.id !== entry.userId) {
      return { status: 401, body: { error: 'Connexion révoquée ou plus utilisable. Rien n\'a été écrit.' }, log: { error: true } };
    }
    const { target } = entry;
    let out;
    if (target.kind === 'card') {
      out = cards.store(access, target.cardId, bytes);
    } else if (target.kind === 'note') {
      out = notes.store(access, target.noteId, bytes);
    } else {
      const refusal = listsRefusalText(access.user.id);
      out = refusal ? { error: refusal } : items.store(access, { list_id: target.listId, item_id: target.itemId, replace: target.replace }, bytes);
    }
    if (out.error) return { status: 400, body: { error: out.error }, access, log: { error: true } };
    return { status: 200, body: out.data, access, log: out.log ?? {} };
  }

  return { start, take, finish, prune: forget };
}
