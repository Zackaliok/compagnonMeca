import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { Vehicle } from '../entities/vehicle';
import type { VehicleType } from '../entities/vehicle-type';
import { daysBetween, isoDateOf, todayIsoDate, type IsoDate } from '../logic/date';

/**
 * Turning "tous les 6 000 km" into a date needs a rate. The honest answer
 * is the user's own history; the fallback is a rough French average per
 * vehicle type, which at least puts a milestone in the right season.
 */
const defaultKmPerYear: Record<VehicleType, number> = {
  car: 12000,
  motorcycle: 6000,
  bicycle: 2000,
  other: 5000,
};

/** Below this, two odometer readings are noise rather than a trend. */
const MIN_OBSERVATION_DAYS = 45;
const MIN_OBSERVATION_KM = 100;

/** A daily rate outside this band turns a projection into a wild guess. */
const MIN_KM_PER_DAY = 0.5;
const MAX_KM_PER_DAY = 500;

export interface UsageEstimate {
  kmPerDay: number;
  /** `history` when measured from the user's own odometer readings. */
  source: 'history' | 'default';
  /** Days the `history` estimate is measured over — 0 for the default. */
  observedDays: number;
}

/**
 * How fast this vehicle actually accumulates kilometres.
 *
 * Measured between the oldest odometer reading known (the first
 * maintenance record) and the most recent one — which is usually the
 * vehicle's `currentMileage`, as of the last time the user touched the
 * fiche, but is the last record when that is more recent.
 */
export function estimateDailyMileage(
  vehicle: Vehicle,
  records: readonly MaintenanceRecord[],
): UsageEstimate {
  const fallback: UsageEstimate = {
    kmPerDay: defaultKmPerYear[vehicle.type] / 365,
    source: 'default',
    observedDays: 0,
  };

  const readings = [
    ...records.map((record) => ({ date: record.date, km: record.mileageAtService })),
    // The odometer the user last typed on the fiche. Dated by `updatedAt`
    // rather than today: a fiche not opened for a year says what the
    // vehicle had done a year ago, not now.
    { date: isoDateOf(vehicle.updatedAt), km: vehicle.currentMileage },
  ].sort((a, b) => (a.date < b.date ? -1 : 1));

  const first = readings[0];
  const last = readings[readings.length - 1];
  if (!first || !last) return fallback;

  const days = daysBetween(first.date, last.date);
  const km = last.km - first.km;
  if (days < MIN_OBSERVATION_DAYS || km < MIN_OBSERVATION_KM) return fallback;

  const kmPerDay = km / days;
  if (kmPerDay < MIN_KM_PER_DAY || kmPerDay > MAX_KM_PER_DAY) return fallback;

  return { kmPerDay, source: 'history', observedDays: days };
}

/**
 * The odometer as of `date`, extrapolated from `currentMileage` — the
 * vehicle's mileage is only known as of `updatedAt`, and a milestone due
 * "in 2 000 km" has to be compared against something.
 */
export function projectedMileageOn(vehicle: Vehicle, date: IsoDate, kmPerDay: number): number {
  const knownOn = isoDateOf(vehicle.updatedAt);
  return Math.max(0, Math.round(vehicle.currentMileage + daysBetween(knownOn, date) * kmPerDay));
}

/** How many days before the odometer reaches `mileage`; negative if passed. */
export function daysUntilMileage(
  vehicle: Vehicle,
  mileage: number,
  kmPerDay: number,
  today: IsoDate = todayIsoDate(),
): number {
  const mileageToday = projectedMileageOn(vehicle, today, kmPerDay);
  return Math.round((mileage - mileageToday) / Math.max(kmPerDay, MIN_KM_PER_DAY));
}
