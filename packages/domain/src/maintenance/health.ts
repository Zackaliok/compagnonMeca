import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { MaintenanceReminder } from '../entities/maintenance-reminder';
import type { Vehicle } from '../entities/vehicle';
import { getLastServiceRecord, getTotalCost } from '../logic/aggregate';
import { daysBetween, todayIsoDate, type IsoDate } from '../logic/date';

import {
  buildCalendar,
  isDueSoon,
  isOverdue,
  isPending,
  type CalendarEntry,
  type CalendarOptions,
} from './calendar';

/** Green / orange / red, and nothing in between to argue about. */
export type HealthStatus = 'good' | 'attention' | 'urgent';

export interface VehicleHealth {
  vehicleId: string;
  /** 0–100. Not a measurement of the vehicle — a measurement of the backlog. */
  score: number;
  status: HealthStatus;
  overdue: CalendarEntry[];
  dueSoon: CalendarEntry[];
  /** Everything still to do, earliest first. */
  pending: CalendarEntry[];
  /** The next thing to deal with, late items included. */
  next: CalendarEntry | null;
  lastServiceDate: IsoDate | null;
  daysSinceLastService: number | null;
  recordCount: number;
  totalCost: number;
}

const PENALTY_PER_OVERDUE = 15;
const PENALTY_PER_EXTRA_LATE_WEEK = 2;
const PENALTY_PER_DUE_SOON = 4;
const PENALTY_NO_HISTORY = 10;
const PENALTY_STALE_HISTORY = 10;

/** A year and a half without a single entretien logged is itself a signal. */
const STALE_HISTORY_DAYS = 548;

export interface VehicleHealthOptions extends Omit<CalendarOptions, 'records' | 'reminders'> {
  vehicle: Vehicle;
  records: readonly MaintenanceRecord[];
  reminders: readonly MaintenanceReminder[];
}

/**
 * Scores what the user still owes this vehicle. It starts at 100 and only
 * goes down, so a vehicle with nothing pending is at 100 whether it has
 * three entretiens behind it or thirty — the score answers "is anything
 * waiting?", not "is this a good vehicle?".
 */
export function computeVehicleHealth({
  vehicle,
  records,
  reminders,
  today = todayIsoDate(),
  dueSoonDays,
}: VehicleHealthOptions): VehicleHealth {
  // Callers hand over either this vehicle's slice or the whole fleet's,
  // depending on which screen is asking; scoping here means neither can
  // accidentally count another vehicle's backlog against this one.
  const ownRecords = records.filter((record) => record.vehicleId === vehicle.id);
  const entries = buildCalendar({
    records: ownRecords,
    reminders: reminders.filter((reminder) => reminder.vehicleId === vehicle.id),
    today,
    dueSoonDays,
  });

  const pending = entries.filter(isPending);
  const overdue = pending.filter(isOverdue);
  const dueSoon = pending.filter(isDueSoon);

  const lastService = getLastServiceRecord(ownRecords);
  const daysSinceLastService = lastService ? -daysBetween(today, lastService.date) : null;

  let score = 100;
  score -= overdue.length * PENALTY_PER_OVERDUE;
  // Being late twice over is worse than being late once, but not twice as
  // bad — otherwise one forgotten jalon would sink the whole score.
  score -=
    overdue.reduce((weeks, entry) => weeks + Math.max(0, entry.weeksPostponed - 1), 0) *
    PENALTY_PER_EXTRA_LATE_WEEK;
  score -= dueSoon.length * PENALTY_PER_DUE_SOON;
  if (ownRecords.length === 0) score -= PENALTY_NO_HISTORY;
  else if (daysSinceLastService != null && daysSinceLastService > STALE_HISTORY_DAYS) {
    score -= PENALTY_STALE_HISTORY;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    vehicleId: vehicle.id,
    score,
    status: vehicleStatus(score, overdue),
    overdue,
    dueSoon,
    pending,
    next: pending[0] ?? null,
    lastServiceDate: lastService?.date ?? null,
    daysSinceLastService,
    recordCount: ownRecords.length,
    totalCost: getTotalCost(ownRecords),
  };
}

export function healthStatus(score: number): HealthStatus {
  if (score >= 80) return 'good';
  if (score >= 50) return 'attention';
  return 'urgent';
}

const severity: Record<HealthStatus, number> = { good: 0, attention: 1, urgent: 2 };

function atLeast(status: HealthStatus, floor: HealthStatus): HealthStatus {
  return severity[status] >= severity[floor] ? status : floor;
}

/** A month late, or a month of weekly reminders ignored. */
const VERY_LATE_DAYS = 30;
const VERY_LATE_WEEKS = 4;

/**
 * The score alone would call a vehicle "à jour" with one entretien
 * already late — technically 85/100, and wrong to the person reading it.
 * Anything late floors the status at "à surveiller", and anything late by
 * a month makes it "action requise" whatever the arithmetic says.
 */
function vehicleStatus(score: number, overdue: readonly CalendarEntry[]): HealthStatus {
  if (overdue.length === 0) return healthStatus(score);

  const veryLate = overdue.some(
    (entry) => entry.daysFromToday <= -VERY_LATE_DAYS || entry.weeksPostponed >= VERY_LATE_WEEKS,
  );
  return veryLate ? 'urgent' : atLeast(healthStatus(score), 'attention');
}

export const healthStatusLabels: Record<HealthStatus, string> = {
  good: 'À jour',
  attention: 'À surveiller',
  urgent: 'Action requise',
};

export interface FleetHealth {
  vehicles: number;
  /** Unweighted mean of the per-vehicle scores; 100 for an empty garage. */
  score: number;
  status: HealthStatus;
  overdue: number;
  dueSoon: number;
  /** The vehicle needing attention first, worst score first. */
  worst: VehicleHealth | null;
}

export function computeFleetHealth(healths: readonly VehicleHealth[]): FleetHealth {
  if (healths.length === 0) {
    return { vehicles: 0, score: 100, status: 'good', overdue: 0, dueSoon: 0, worst: null };
  }

  const score = Math.round(
    healths.reduce((total, health) => total + health.score, 0) / healths.length,
  );
  const overdue = healths.reduce((total, health) => total + health.overdue.length, 0);

  return {
    vehicles: healths.length,
    score,
    // Never gentler than its worst vehicle: an average of 88 across a
    // fleet where one bike is three weeks late is not "à jour", and a
    // fleet summary contradicting the vehicle right under it is worse
    // than no summary.
    status: healths.reduce<HealthStatus>(
      (status, health) => atLeast(status, health.status),
      healthStatus(score),
    ),
    overdue,
    dueSoon: healths.reduce((total, health) => total + health.dueSoon.length, 0),
    worst: [...healths].sort((a, b) => a.score - b.score)[0] ?? null,
  };
}
