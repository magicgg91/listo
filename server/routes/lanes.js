// Numéros d'allée (tri par allée, migration 79, maquette design/allees) :
//   PUT /api/lists/:listId/lanes        { lanes: { [aisleId]: numéro ou null } }
//   PUT /api/admin/stores/:id/lanes     même corps (Administration › Magasins)
//
// Un numéro (1 à 999) range un rayon dans un magasin simple ; il vaut pour
// toutes les listes de ce magasin. null (ou absent de la fenêtre) : le rayon
// n'a pas de numéro dans ce magasin. Seuls les rayons envoyés changent.
// Règles, vérifiées à chaque requête :
// - depuis une liste : listes utilisées, membre avec droit de modification,
//   liste non archivée (listForEditor), liste de courses à magasin simple ;
//   le magasin est celui de la liste (jamais choisi par le téléphone) ;
// - depuis l'Administration : Admin (requireAdmin, routes/admin.js) ;
// - chaque rayon doit servir dans ce magasin (commun ou propre au magasin) ;
// - journal : « aisle_lanes_changed » (nom du magasin et nombre de rayons
//   changés, jamais le contenu d'une liste) ;
// - les téléphones connectés se mettent à jour (« event: refs »).

import express from 'express';
import { OpError } from '../lists.js';
import { isShoppingList } from '../../public/js/list-types.js';
import { aisleFits, cleanLane } from '../../public/js/aisles.js';

const MAX_LANES = 500; // rayons par envoi, bien au-delà d'un vrai magasin

// Enregistre les numéros ; renvoie { lanes: { [aisleId]: numéro } } du magasin
export function saveLanes(ctx, storeId, body, who) {
  const { db } = ctx;
  const store = db.prepare('SELECT id, name, is_multi FROM stores WHERE id = ?').get(storeId);
  if (!store || store.is_multi === 1) throw new OpError(400, 'references.allee.magasinSimple');
  const wanted = body?.lanes;
  if (!wanted || typeof wanted !== 'object' || Array.isArray(wanted)) throw new OpError(400, 'references.allee.invalide');
  const entries = Object.entries(wanted);
  if (entries.length === 0 || entries.length > MAX_LANES) throw new OpError(400, 'references.allee.invalide');
  const findAisle = db.prepare('SELECT id, store_id FROM aisles WHERE id = ?');
  const changes = entries.map(([rawId, rawLane]) => {
    const aisleId = /^\d{1,10}$/.test(rawId) ? Number(rawId) : 0;
    const aisle = aisleId ? findAisle.get(aisleId) : null;
    if (!aisle || !aisleFits({ storeId: aisle.store_id ?? null }, store.id)) throw new OpError(400, 'ops.rayonInconnu');
    if (rawLane !== null && typeof rawLane !== 'number' && typeof rawLane !== 'string') throw new OpError(400, 'references.allee.invalide');
    const lane = cleanLane(rawLane);
    if (lane === undefined) throw new OpError(400, 'references.allee.invalide');
    return { aisleId, lane };
  });
  const current = db.prepare('SELECT lane FROM aisle_lanes WHERE store_id = ? AND aisle_id = ?').pluck();
  const put = db.prepare('INSERT INTO aisle_lanes (store_id, aisle_id, lane) VALUES (?, ?, ?) ON CONFLICT (store_id, aisle_id) DO UPDATE SET lane = excluded.lane');
  const drop = db.prepare('DELETE FROM aisle_lanes WHERE store_id = ? AND aisle_id = ?');
  let changed = 0;
  db.transaction(() => {
    for (const { aisleId, lane } of changes) {
      if ((current.get(store.id, aisleId) ?? null) === lane) continue;
      if (lane === null) drop.run(store.id, aisleId);
      else put.run(store.id, aisleId, lane);
      changed++;
    }
  })();
  if (changed) {
    ctx.audit('aisle_lanes_changed', { ...who, store: store.name, aisles: changed });
    ctx.events?.notifyReferences({ lists: true });
  }
  const lanes = {};
  for (const row of db.prepare('SELECT aisle_id, lane FROM aisle_lanes WHERE store_id = ?').all(store.id)) lanes[row.aisle_id] = row.lane;
  return { lanes };
}

// Message dans la langue de la requête
function answer(req, res, work) {
  try {
    res.json(work());
  } catch (err) {
    if (err instanceof OpError) return res.status(err.status).json({ error: req.t(err.key, err.params) });
    throw err;
  }
}

// Depuis une liste (membre qui peut la modifier)
export function laneRoutes(ctx) {
  const router = express.Router();
  router.put('/lists/:listId/lanes', (req, res) => answer(req, res, () => {
    ctx.lists.requireLists(req.user);
    const list = ctx.lists.listForEditor(req.user, req.params.listId);
    if (!isShoppingList(list) || list.store_id === null || list.is_multi === 1) throw new OpError(400, 'references.allee.magasinSimple');
    return saveLanes(ctx, list.store_id, req.body, { user: req.user.username });
  }));
  return router;
}

// Depuis l'Administration (monté derrière requireAdmin)
export function adminLaneRoutes(ctx) {
  const router = express.Router();
  router.put('/stores/:id/lanes', (req, res) => answer(req, res, () => {
    const storeId = /^\d{1,10}$/.test(req.params.id) ? Number(req.params.id) : 0;
    return saveLanes(ctx, storeId, req.body, { admin: req.user.username, ip: req.ip });
  }));
  return router;
}
