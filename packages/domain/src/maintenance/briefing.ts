import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { MaintenanceReminder } from '../entities/maintenance-reminder';
import type { Vehicle } from '../entities/vehicle';
import { todayIsoDate, type IsoDate } from '../logic/date';
import { vehicleDisplayName } from '../logic/format';

import type { CalendarEntry } from './calendar';
import {
  computeFleetHealth,
  computeVehicleHealth,
  type FleetHealth,
  type VehicleHealth,
} from './health';

/** One vehicle's line in the launch briefing. */
export interface VehicleBriefing {
  vehicle: Vehicle;
  /** Its name as the user knows it — nickname, or make + model. */
  name: string;
  health: VehicleHealth;
  overdue: CalendarEntry[];
  dueSoon: CalendarEntry[];
  /** Nothing late, nothing coming up: this vehicle needs no attention. */
  clear: boolean;
}

export interface FleetBriefing {
  /** The day it describes — what the "seen already today" check compares. */
  date: IsoDate;
  fleet: FleetHealth;
  vehicles: VehicleBriefing[];
  totalOverdue: number;
  totalDueSoon: number;
  /**
   * Whether it is worth putting on screen at all. An empty garage, or a
   * fleet with nothing due, gets no popup — a summary that says "rien à
   * faire" every single morning is how a user learns to dismiss it
   * without reading.
   */
  worthShowing: boolean;
}

export interface BriefingOptions {
  vehicles: readonly Vehicle[];
  /** The whole fleet's records and reminders; scoped per vehicle here. */
  records: readonly MaintenanceRecord[];
  reminders: readonly MaintenanceReminder[];
  today?: IsoDate;
  dueSoonDays?: number;
}

/**
 * What to do, per vehicle, right now — the content of the popup shown when
 * the app opens, and of the tableau de bord behind it.
 *
 * Vehicles needing attention come first, worst score leading; the ones
 * with nothing pending stay in the list so the user sees their whole
 * fleet was checked, not just the noisy part.
 */
export function buildFleetBriefing({
  vehicles,
  records,
  reminders,
  today = todayIsoDate(),
  dueSoonDays,
}: BriefingOptions): FleetBriefing {
  const briefings: VehicleBriefing[] = vehicles.map((vehicle) => {
    const health = computeVehicleHealth({ vehicle, records, reminders, today, dueSoonDays });
    return {
      vehicle,
      name: vehicleDisplayName(vehicle),
      health,
      overdue: health.overdue,
      dueSoon: health.dueSoon,
      clear: health.overdue.length === 0 && health.dueSoon.length === 0,
    };
  });

  const sorted = [...briefings].sort(
    (a, b) => a.health.score - b.health.score || a.name.localeCompare(b.name),
  );

  const totalOverdue = sorted.reduce((total, entry) => total + entry.overdue.length, 0);
  const totalDueSoon = sorted.reduce((total, entry) => total + entry.dueSoon.length, 0);

  return {
    date: today,
    fleet: computeFleetHealth(sorted.map((entry) => entry.health)),
    vehicles: sorted,
    totalOverdue,
    totalDueSoon,
    worthShowing: totalOverdue + totalDueSoon > 0,
  };
}

/** `2 entretiens en retard · 1 à venir` — the briefing in one line. */
export function summarizeBriefing(briefing: FleetBriefing): string {
  const parts: string[] = [];
  if (briefing.totalOverdue > 0) {
    parts.push(`${briefing.totalOverdue} entretien${plural(briefing.totalOverdue)} en retard`);
  }
  if (briefing.totalDueSoon > 0) {
    parts.push(`${briefing.totalDueSoon} à venir`);
  }
  return parts.join(' · ') || 'Rien de prévu';
}

export function plural(count: number): string {
  return count > 1 ? 's' : '';
}
