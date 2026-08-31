import type { Trip } from '../entities/trip';
import { isoDateOf, type IsoDate } from '../logic/date';

/**
 * Ce que les écrans lisent d'une liste de trajets. Rien ici ne calcule
 * de kilomètre : la mesure est faite une fois, à la fermeture du trajet.
 */

/** Les trajets qui attendent une réponse, du plus récent au plus ancien. */
export function pendingTrips(trips: readonly Trip[]): Trip[] {
  return trips.filter((trip) => trip.status === 'pending').sort(byStartDesc);
}

/** Les trajets en cours — normalement zéro ou un, mais deux appareils peuvent se recouvrir. */
export function activeTrips(trips: readonly Trip[]): Trip[] {
  return trips.filter((trip) => trip.status === 'active').sort(byStartDesc);
}

export function tripsForVehicle(trips: readonly Trip[], vehicleId: string): Trip[] {
  return trips
    .filter((trip) => trip.status === 'attributed' && trip.vehicleId === vehicleId)
    .sort(byStartDesc);
}

export interface TripTotals {
  count: number;
  km: number;
}

/**
 * Combien un véhicule a roulé depuis une date, d'après les trajets
 * mesurés. Ce n'est pas son kilométrage — le compteur reste la source
 * de vérité, et il compte aussi les trajets faits sans le téléphone.
 */
export function distanceSince(
  trips: readonly Trip[],
  vehicleId: string,
  from: IsoDate,
): TripTotals {
  const counted = tripsForVehicle(trips, vehicleId).filter(
    (trip) => isoDateOf(trip.startedAt) >= from,
  );
  return {
    count: counted.length,
    km: round(counted.reduce((total, trip) => total + trip.distanceKm, 0)),
  };
}

/** Le total par véhicule, pour l'écran des trajets. */
export function totalsByVehicle(trips: readonly Trip[]): Map<string, TripTotals> {
  const totals = new Map<string, TripTotals>();
  for (const trip of trips) {
    if (trip.status !== 'attributed' || trip.vehicleId == null) continue;
    const current = totals.get(trip.vehicleId) ?? { count: 0, km: 0 };
    totals.set(trip.vehicleId, {
      count: current.count + 1,
      km: round(current.km + trip.distanceKm),
    });
  }
  return totals;
}

/** Durée d'un trajet en minutes, quand il est fini. */
export function tripDurationMinutes(trip: Trip): number | null {
  if (!trip.endedAt) return null;
  const minutes = (Date.parse(trip.endedAt) - Date.parse(trip.startedAt)) / 60_000;
  return Number.isFinite(minutes) ? Math.max(0, Math.round(minutes)) : null;
}

/** `12,4 km` — un trajet se compte au dixième, pas au kilomètre entier. */
export function formatTripDistance(km: number): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(km)} km`;
}

/** `1 h 05` / `35 min`. */
export function formatTripDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${`${minutes % 60}`.padStart(2, '0')}`;
}

/** `14:05` — l'heure de départ, dans le fuseau du téléphone. */
export function formatTripTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return '';
  return `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`;
}

function byStartDesc(a: Trip, b: Trip): number {
  return a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0;
}

function round(km: number): number {
  return Math.round(km * 100) / 100;
}
