import type { Trip } from '../entities/trip';
import type { Vehicle } from '../entities/vehicle';
import { vehicleDisplayName } from '../logic/format';

import { resolveCandidates } from './attribution';
import { formatTripDistance, formatTripTime } from './trip-stats';

/**
 * La question à poser quand un trajet est fini et que l'application ne
 * sait pas de quel véhicule il s'agit.
 *
 * Elle est construite ici, dans le domaine, et pas dans l'écran qui
 * l'affiche, parce qu'elle a deux destinataires : la fenêtre qui
 * s'ouvre au retour dans l'application, et la notification système que
 * l'utilisateur verra sans doute d'abord. Les deux doivent poser
 * exactement la même question, dans les mêmes mots.
 *
 * La forme est celle qu'attend le moteur de notifications
 * (`AppNotification` : une clé stable, un titre court, un corps, une
 * route) : le jour où il arrive, une source de notifications se réduit
 * à envelopper ce qui suit. Voir `docs/architecture/trip-tracking.md`.
 */
export interface TripAttributionPrompt {
  /**
   * Stable pour un trajet donné : reposer la question ne doit pas
   * empiler une deuxième notification par-dessus la première.
   */
  key: string;
  title: string;
  body: string;
  /** Où atterrit un appui — l'écran des trajets, sur celui-ci. */
  route: string;
  data: { tripId: string };
  /** Les véhicules à proposer, dans l'ordre où l'écran les listera. */
  choices: Vehicle[];
}

/**
 * `null` quand il n'y a rien à demander : le trajet n'attend pas de
 * réponse, ou plus aucun de ses candidats n'existe et la question
 * n'aurait pas de choix à offrir.
 *
 * Un trajet `pending` sans candidat n'est pas une erreur — l'appareil
 * a pu être délié en route — mais c'est la flotte entière qui devient
 * candidate, ce que seul l'écran peut faire ; une notification qui
 * dirait « choisissez parmi vos huit véhicules » ne rendrait service à
 * personne, et l'écran posera la question au retour.
 */
export function tripAttributionPrompt(
  trip: Trip,
  vehicles: readonly Vehicle[],
): TripAttributionPrompt | null {
  if (trip.status !== 'pending') return null;

  const choices = resolveCandidates(trip.candidateVehicleIds, vehicles);
  if (choices.length < 2) return null;

  const names = choices.map(vehicleDisplayName);
  const distance = formatTripDistance(trip.distanceKm);
  const at = trip.endedAt ? formatTripTime(trip.endedAt) : formatTripTime(trip.startedAt);

  return {
    key: `trip-attribution:${trip.id}`,
    // Court : Android coupe autour de quarante caractères, et la
    // question elle-même tient en trois mots.
    title: 'Quel véhicule ?',
    body: `Trajet de ${distance} terminé à ${at}${
      trip.deviceName ? ` (${trip.deviceName})` : ''
    } — ${listNames(names)} ?`,
    route: `/trajets?trip=${trip.id}`,
    data: { tripId: trip.id },
    choices,
  };
}

export function tripAttributionPrompts(
  trips: readonly Trip[],
  vehicles: readonly Vehicle[],
): TripAttributionPrompt[] {
  return trips
    .map((trip) => tripAttributionPrompt(trip, vehicles))
    .filter((prompt): prompt is TripAttributionPrompt => prompt != null);
}

/** `A, B ou C` — la conjonction française, pas une liste à virgules. */
function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ou ${names[names.length - 1]}`;
}
