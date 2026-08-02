import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { Vehicle } from '../entities/vehicle';
import { addMonthsToKey, monthKey, todayIsoDate, type IsoDate } from '../logic/date';

import { estimateDailyMileage } from './usage-rate';

export interface MonthlyActivity {
  /** Entretiens recorded since the first of the month. */
  serviceCount: number;
  /** What they cost, in euros. */
  spent: number;
  /**
   * Kilometres the fleet covers in a month at its measured pace — an
   * estimate, not a reading. The app never sees an odometer between two
   * entretiens, so this is the honest best answer, and the label on
   * screen says "estimés" for that reason.
   */
  estimatedKm: number;
}

/**
 * The three figures the tableau de bord puts under the fleet score.
 * A month is the calendar month `today` falls in, not a rolling 30 days:
 * "ce mois" is what the tiles say, and a rolling window would quietly
 * disagree with the calendar the user is looking at on the next screen.
 */
export function monthlyActivity({
  vehicles,
  records,
  today = todayIsoDate(),
}: {
  vehicles: readonly Vehicle[];
  records: readonly MaintenanceRecord[];
  today?: IsoDate;
}): MonthlyActivity {
  const month = monthKey(today);
  const thisMonth = records.filter((record) => monthKey(record.date) === month);

  const kmPerDay = vehicles.reduce(
    (total, vehicle) =>
      total +
      estimateDailyMileage(
        vehicle,
        records.filter((record) => record.vehicleId === vehicle.id),
      ).kmPerDay,
    0,
  );

  return {
    serviceCount: thisMonth.length,
    spent: thisMonth.reduce((total, record) => total + (record.cost ?? 0), 0),
    estimatedKm: Math.round(kmPerDay * 30),
  };
}

export interface SpendingMonth {
  /** `2026-08`. */
  key: string;
  /** Euros spent on entretiens dated in that month. */
  spent: number;
}

/**
 * What the last few months cost, oldest first — the bars on the tableau
 * de bord.
 *
 * Months with nothing spent are in the result rather than skipped: a gap
 * in the run is itself the answer to "when did I last put money into
 * this?", and a chart that quietly drops them would draw two entretiens
 * six months apart as neighbours.
 */
export function monthlySpending({
  records,
  today = todayIsoDate(),
  months = 6,
}: {
  records: readonly MaintenanceRecord[];
  today?: IsoDate;
  months?: number;
}): SpendingMonth[] {
  const totals = new Map<string, number>();
  for (const record of records) {
    const key = monthKey(record.date);
    totals.set(key, (totals.get(key) ?? 0) + (record.cost ?? 0));
  }

  const current = monthKey(today);
  return Array.from({ length: Math.max(0, months) }, (_, index) => {
    const key = addMonthsToKey(current, index - months + 1);
    return { key, spent: totals.get(key) ?? 0 };
  });
}
