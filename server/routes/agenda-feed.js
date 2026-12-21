// L'Agenda en abonnement (server/agenda-feed.js), seulement si l'Admin l'a
// activé (Administration › Agenda) : sinon ces routes passent leur tour,
// et la requête finit en 404 comme une adresse inexistante.
//
// Adresse lue par le calendrier (sans compte, sans cookie : la session
// n'est jamais lue ici) :
//   GET /agenda/<jeton>.ics
//       le calendrier du compte ; jeton inconnu ou mal formé, compte
//       désactivé ou Agenda non utilisé : 404, toujours la même réponse.
//       120 lectures par heure et par adresse (429 au-delà) ; 60 essais
//       manqués par heure et par adresse IP (429 au-delà).
//
// Réglage, pour la personne connectée (Agenda utilisé, sinon 403) :
//   GET    /api/agenda/abonnement  { feed: null | { url, createdAt, lastReadAt, reads } }
//   POST   /api/agenda/abonnement  crée l'adresse, ou en fait une nouvelle
//                                  (l'ancienne cesse aussitôt de marcher)
//   DELETE /api/agenda/abonnement  retire l'adresse
// 10 créations par heure et par compte. Journal : agenda_feed_created,
// agenda_feed_replaced, agenda_feed_removed (jamais le jeton ni l'adresse).

import express from 'express';
import { FEED_PREFIX, FEED_SUFFIX } from '../agenda-feed.js';

export const FEED_CREATES_PER_HOUR = 10;
export const FEED_MISSES_PER_HOUR = 60;
const HOUR_MS = 60 * 60 * 1000;

// Une place de plus dans une fenêtre d'une heure ? (map : clé -> moments)
function room(map, key, limit, now) {
  const recent = (map.get(key) ?? []).filter((at) => at > now - HOUR_MS);
  if (recent.length >= limit) {
    map.set(key, recent);
    return false;
  }
  map.set(key, [...recent, now]);
  return true;
}

// L'adresse lue par le calendrier
export function agendaFeedPublicRoutes(ctx) {
  const router = express.Router();
  // Désactivé par l'Admin : ces routes passent leur tour (404 plus loin)
  router.use((req, res, next) => (ctx.config.agendaFeeds ? next() : next('router')));
  const misses = new Map(); // adresse IP -> essais manqués (une heure)
  const notFound = (res) => res.status(404).type('text').send('Not found');
  router.get(`${FEED_PREFIX}:file`, (req, res) => {
    res.set('Cache-Control', 'no-store');
    const now = ctx.now();
    const recent = (misses.get(req.ip) ?? []).filter((at) => at > now - HOUR_MS);
    if (recent.length >= FEED_MISSES_PER_HOUR) return res.status(429).type('text').send('Too many requests');
    const file = String(req.params.file);
    const token = file.endsWith(FEED_SUFFIX) ? file.slice(0, -FEED_SUFFIX.length) : '';
    const user = ctx.agendaFeed.reader(token);
    if (!user) {
      room(misses, req.ip, FEED_MISSES_PER_HOUR, now);
      return notFound(res);
    }
    if (user === 'busy') return res.status(429).set('Retry-After', '3600').type('text').send('Too many requests');
    res.set({
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="listo.ics"',
    });
    res.send(ctx.agendaFeed.icsFor(user));
  });
  return router;
}

// Le réglage (API, personne connectée)
export function agendaFeedRoutes(ctx) {
  const router = express.Router();
  // Désactivé par l'Admin : ces routes passent leur tour (404 plus loin)
  router.use((req, res, next) => (ctx.config.agendaFeeds ? next() : next('router')));
  const creates = new Map(); // compte -> créations (une heure)
  const refused = (req, res) => {
    const refusal = ctx.features.agendaRefusal(req.user.id);
    if (!refusal) return false;
    res.status(403).json({ error: req.t(refusal) });
    return true;
  };

  router.get('/agenda/abonnement', (req, res) => {
    if (refused(req, res)) return;
    res.json({ feed: ctx.agendaFeed.get(req.user) });
  });

  router.post('/agenda/abonnement', (req, res) => {
    if (refused(req, res)) return;
    if (!room(creates, req.user.id, FEED_CREATES_PER_HOUR, ctx.now())) {
      return res.status(429).json({ error: req.t('agenda.abonnement.trop') });
    }
    const { feed, replaced } = ctx.agendaFeed.create(req.user);
    ctx.audit(replaced ? 'agenda_feed_replaced' : 'agenda_feed_created', { user: req.user.username, ip: req.ip });
    res.json({ feed });
  });

  router.delete('/agenda/abonnement', (req, res) => {
    if (refused(req, res)) return;
    if (ctx.agendaFeed.remove(req.user)) ctx.audit('agenda_feed_removed', { user: req.user.username, ip: req.ip });
    res.json({ feed: null });
  });

  return router;
}
