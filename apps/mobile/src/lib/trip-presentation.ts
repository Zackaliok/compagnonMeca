import {
  formatIsoDate,
  formatTripDistance,
  formatTripDuration,
  formatTripTime,
  isoDateOf,
  tripDurationMinutes,
  type Trip,
  type TripStatus,
} from '@compagnon-meca/domain';

/**
 * Comment un trajet se lit à l'écran. Une seule table plutôt que des
 * conditions éparpillées, pour que l'écran des trajets et la fiche
 * véhicule n'appellent pas la même chose de deux couleurs différentes.
 * Miroir de apps/web/src/lib/trip-presentation.ts.
 */
export const tripStatusStyles: Record<TripStatus, { fill: string; text: string; label: string }> = {
  active: { fill: 'bg-accent-soft', text: 'text-accent', label: 'En cours' },
  pending: { fill: 'bg-warning-soft', text: 'text-warning', label: 'À attribuer' },
  attributed: { fill: 'bg-success-soft', text: 'text-success', label: 'Compté' },
  discarded: { fill: 'bg-surface-muted', text: 'text-foreground-muted', label: 'Écarté' },
};

/** `12,4 km · 40 min` — ce qu'un trajet a coûté, en une ligne. */
export function describeTrip(trip: Trip): string {
  const minutes = tripDurationMinutes(trip);
  return [formatTripDistance(trip.distanceKm), minutes != null && formatTripDuration(minutes)]
    .filter(Boolean)
    .join(' · ');
}

/** `12 mars 2026, 14:05` — quand il a commencé. */
export function describeTripStart(trip: Trip): string {
  return `${formatIsoDate(isoDateOf(trip.startedAt))}, ${formatTripTime(trip.startedAt)}`;
}

/** Ce que le trajet a fait au compteur, quand il y est allé. */
export function describeTripEffect(trip: Trip): string | null {
  if (trip.appliedMileage == null) return null;
  return `Compteur porté à ${new Intl.NumberFormat('fr-FR').format(trip.appliedMileage)} km`;
}
