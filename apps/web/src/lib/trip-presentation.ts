import {
  formatIsoDate,
  formatMileage,
  formatTripDistance,
  formatTripDuration,
  formatTripTime,
  isoDateOf,
  tripDurationMinutes,
  type Trip,
  type TripStatus,
} from '@compagnon-meca/domain';

/**
 * Comment un trajet se lit à l'écran. Miroir de
 * apps/mobile/src/lib/trip-presentation.ts — une seule table de chaque
 * côté, pour que les deux applications n'appellent pas la même chose de
 * deux couleurs différentes.
 */
export const tripStatusStyles: Record<TripStatus, { fill: string; label: string }> = {
  active: { fill: 'bg-accent-soft text-accent', label: 'En cours' },
  pending: { fill: 'bg-warning-soft text-warning', label: 'À attribuer' },
  attributed: { fill: 'bg-success-soft text-success', label: 'Compté' },
  discarded: { fill: 'bg-surface-muted text-foreground-muted', label: 'Écarté' },
};

/** `12,4 km · 40 min`. */
export function describeTrip(trip: Trip): string {
  const minutes = tripDurationMinutes(trip);
  return [formatTripDistance(trip.distanceKm), minutes != null && formatTripDuration(minutes)]
    .filter(Boolean)
    .join(' · ');
}

/** `12 mars 2026, 14:05`. */
export function describeTripStart(trip: Trip): string {
  return `${formatIsoDate(isoDateOf(trip.startedAt))}, ${formatTripTime(trip.startedAt)}`;
}

/** Ce que le trajet a fait au compteur, quand il y est allé. */
export function describeTripEffect(trip: Trip): string | null {
  if (trip.appliedMileage == null) return null;
  return `Compteur porté à ${formatMileage(trip.appliedMileage)}`;
}
