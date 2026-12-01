// Actions de l'utilisateur sur les rendez-vous de l'Agenda
// (docs/cadrage-agenda.md, étape 2) : la couche de données que les écrans
// de l'Agenda utilisent.
//
// Comme pour les listes, les notes et les projets : chaque action entre
// dans la file d'attente, s'applique aussitôt à la copie locale
// (appointment-store.js, même effet que le serveur), puis part vers le
// serveur dès que possible. Les identifiants sont créés ici, sur le
// téléphone : tout marche hors ligne. Le serveur revérifie chaque
// opération ; un refus (droit changé pendant une coupure) est signalé et la
// copie locale reprend l'état du serveur (app.js).
//
// En ligne seulement (comme pour les listes) : partager.

import { app, refreshData } from './app.js';
import { uuid, put } from './api.js';
import { perform } from './actions.js';

const enc = encodeURIComponent;

// Nouveau rendez-vous : fields, ses champs (appointments.js). Renvoie son
// identifiant.
export async function createAppointment(fields) {
  const appointmentId = uuid();
  await perform({ type: 'appointment.create', appointmentId, fields });
  return appointmentId;
}

// Modifier : fields, les champs changés seulement ; scope 'all' (au
// départ), 'this' ou 'following' avec occurrence (la date d'origine de la
// fois visée). « Celui-ci et les suivants » : la nouvelle série a un
// identifiant créé ici ; renvoyé.
export async function updateAppointment(appointmentId, fields, { scope = 'all', occurrence = null } = {}) {
  const newAppointmentId = scope === 'following' ? uuid() : undefined;
  await perform({
    type: 'appointment.update', appointmentId, fields, scope,
    ...(occurrence ? { occurrence } : {}), ...(newAppointmentId ? { newAppointmentId } : {}),
  });
  return newAppointmentId ?? appointmentId;
}

// Supprimer (propriétaire) : « Tous » met le rendez-vous dans la corbeille ;
// « Ce rendez-vous seulement », « Celui-ci et les suivants » : ses fois
export const deleteAppointment = (appointmentId, { scope = 'all', occurrence = null } = {}) => perform({
  type: 'appointment.delete', appointmentId, scope, ...(occurrence ? { occurrence } : {}),
});
export const restoreAppointment = (appointmentId) => perform({ type: 'appointment.restore', appointmentId });
// Corbeille : supprimer définitivement (un, ou tous ceux montrés)
export const purgeAppointments = (appointmentIds) => perform({ type: 'appointment.purge', appointmentIds });
// Quitter un rendez-vous qu'on m'a partagé
export const leaveAppointment = (appointmentId) => perform({ type: 'appointment.leave', appointmentId });
// Mes réglages à moi : { mutedNews }, { mutedPush }
export const setAppointmentState = (appointmentId, change) => perform({ type: 'appointment.state', appointmentId, ...change });

// Nouveautés : la fiche ouverte est vue (sur tous mes appareils)
export function markAppointmentSeen(appointmentId) {
  const appointment = app.data.appointments.get(appointmentId);
  if (!appointment || app.data.appointmentMine?.[appointmentId]?.unread !== true) return null;
  return perform({ type: 'appointment.state', appointmentId, seen: appointment.version ?? 1 });
}

// Partager (propriétaire, en ligne) : { userIds, access } ; ce qui attend
// dans la file part d'abord (le rendez-vous vient peut-être d'être créé)
export async function shareAppointment(appointmentId, { userIds, access }) {
  await refreshData({ quiet: true });
  const result = await put(`/api/appointments/${enc(appointmentId)}/members`, { userIds, access });
  await refreshData({ quiet: true });
  return result;
}
