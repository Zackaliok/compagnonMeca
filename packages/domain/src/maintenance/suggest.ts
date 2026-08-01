import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { Vehicle } from '../entities/vehicle';
import {
  addMonths,
  addDays,
  formatIsoDate,
  isoDateOf,
  minIsoDate,
  todayIsoDate,
  type IsoDate,
} from '../logic/date';

import {
  describeInterval,
  matchesRule,
  rulesForVehicleType,
  type MaintenanceRule,
} from './suggestion-rules';
import { daysUntilMileage, estimateDailyMileage, projectedMileageOn } from './usage-rate';

/**
 * One projected entretien, before it is persisted as a milestone. Pure
 * output of the catalogue + the vehicle's history: computing it twice
 * with the same inputs gives the same result, which is what lets
 * `reconcile.ts` diff it against what is already stored.
 */
export interface MaintenanceSuggestion {
  ruleKey: string;
  title: string;
  /** Whichever of the km term and the months term falls first. */
  dueDate: IsoDate;
  dueMileage?: number;
  /**
   * The record the projection is anchored to, or `undefined` when this
   * intervention has never been recorded — in which case the anchor is
   * the day the vehicle was added, and the estimate is much weaker.
   */
  anchorRecordId?: string;
  /** Why this date, in one sentence the UI can show as-is. */
  reason: string;
}

export interface SuggestOptions {
  vehicle: Vehicle;
  records: readonly MaintenanceRecord[];
  today?: IsoDate;
}

/**
 * Projects the next occurrence of every rule that applies to the vehicle,
 * anchored on the last time each one was actually recorded.
 *
 * Sorted by date, soonest first — including dates already past, which is
 * how an entretien nobody has done in three years shows up as very late
 * rather than not at all.
 */
export function suggestMaintenance({
  vehicle,
  records,
  today = todayIsoDate(),
}: SuggestOptions): MaintenanceSuggestion[] {
  const { kmPerDay } = estimateDailyMileage(vehicle, records);
  const addedOn = isoDateOf(vehicle.createdAt);

  return rulesForVehicleType(vehicle.type)
    .map((rule) => suggestForRule({ rule, vehicle, records, today, kmPerDay, addedOn }))
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
}

function suggestForRule({
  rule,
  vehicle,
  records,
  today,
  kmPerDay,
  addedOn,
}: {
  rule: MaintenanceRule;
  vehicle: Vehicle;
  records: readonly MaintenanceRecord[];
  today: IsoDate;
  kmPerDay: number;
  addedOn: IsoDate;
}): MaintenanceSuggestion {
  const lastDone = lastRecordMatching(rule, records);

  // Never recorded: assume the vehicle was in order the day it was added
  // to the app — the same assumption anyone makes about a vehicle they
  // just bought. It's a guess, and `reason` says so.
  const anchorDate = lastDone?.date ?? addedOn;
  const anchorMileage =
    lastDone?.mileageAtService ?? projectedMileageOn(vehicle, addedOn, kmPerDay);

  const byMonths = rule.intervalMonths != null ? addMonths(anchorDate, rule.intervalMonths) : null;

  const dueMileage = rule.intervalKm != null ? anchorMileage + rule.intervalKm : undefined;
  const byKm =
    dueMileage != null
      ? addDays(today, daysUntilMileage(vehicle, dueMileage, kmPerDay, today))
      : null;

  const dueDate = byMonths && byKm ? minIsoDate(byMonths, byKm) : (byMonths ?? byKm ?? today);

  return {
    ruleKey: rule.key,
    title: rule.label,
    dueDate,
    dueMileage,
    anchorRecordId: lastDone?.id,
    reason: lastDone
      ? `${describeInterval(rule)} — dernier le ${formatIsoDate(lastDone.date)}`
      : `${describeInterval(rule)} — jamais enregistré, estimé depuis l'ajout du véhicule`,
  };
}

/** The most recent record whose title says this rule's job was done. */
function lastRecordMatching(
  rule: MaintenanceRule,
  records: readonly MaintenanceRecord[],
): MaintenanceRecord | undefined {
  return records
    .filter((record) => matchesRule(rule, record.title))
    .reduce<MaintenanceRecord | undefined>(
      (latest, record) => (!latest || record.date > latest.date ? record : latest),
      undefined,
    );
}
