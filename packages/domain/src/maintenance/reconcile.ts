import type { MaintenanceRecord } from '../entities/maintenance-record';
import type {
  MaintenanceReminder,
  NewMaintenanceReminderInput,
  UpdateMaintenanceReminderInput,
} from '../entities/maintenance-reminder';
import type { Vehicle } from '../entities/vehicle';
import { daysBetween, todayIsoDate, type IsoDate } from '../logic/date';

import { suggestMaintenance, type MaintenanceSuggestion } from './suggest';
import { rulesForVehicleType } from './suggestion-rules';

/**
 * Milestones are only materialized this far out. Without a horizon, a
 * freshly added car would open its calendar on a dozen milestones, one of
 * them a courroie de distribution due in nine years — technically true,
 * useless as a to-do list. Overdue milestones are always materialized,
 * however far past they are.
 */
const DEFAULT_HORIZON_DAYS = 365;

/**
 * What the caller has to write to bring the stored milestones back in
 * step with the vehicle's history. Deliberately data rather than
 * repository calls: the decision is pure and testable, the writing is the
 * app's business.
 */
export interface ReminderPlan {
  toCreate: NewMaintenanceReminderInput[];
  toUpdate: { id: string; input: UpdateMaintenanceReminderInput }[];
  toDelete: string[];
}

export const EMPTY_REMINDER_PLAN: ReminderPlan = { toCreate: [], toUpdate: [], toDelete: [] };

export interface ReconcileOptions {
  vehicle: Vehicle;
  records: readonly MaintenanceRecord[];
  /** The vehicle's stored reminders — user-planned ones are left alone. */
  reminders: readonly MaintenanceReminder[];
  today?: IsoDate;
  horizonDays?: number;
}

/**
 * Diffs the milestones the catalogue would produce today against the ones
 * already stored.
 *
 * The rule that makes the whole thing behave: a milestone is bound to the
 * maintenance record it was projected from (`anchorRecordId`). As long as
 * that anchor holds, the stored milestone wins — it may have been slid
 * forward by the weekly roll-over, or dismissed, and neither should be
 * undone by a recomputation. The moment the anchor moves (the user
 * recorded that entretien), the milestone has served its purpose: it goes,
 * and the next occurrence takes its place.
 */
export function planMilestones({
  vehicle,
  records,
  reminders,
  today = todayIsoDate(),
  horizonDays = DEFAULT_HORIZON_DAYS,
}: ReconcileOptions): ReminderPlan {
  const plan: ReminderPlan = { toCreate: [], toUpdate: [], toDelete: [] };

  // A rule the user switched off is treated exactly like a rule the
  // catalogue never had: nothing is projected from it, and anything it
  // already produced is cleared out below.
  const disabled = new Set(vehicle.disabledRuleKeys);
  const activeKeys = new Set(
    rulesForVehicleType(vehicle.type)
      .map((rule) => rule.key)
      .filter((key) => !disabled.has(key)),
  );
  const milestones = reminders.filter(
    (reminder) => reminder.vehicleId === vehicle.id && reminder.kind === 'milestone',
  );

  const stored = new Map<string, MaintenanceReminder>();
  for (const milestone of milestones) {
    // No rule key, a rule the catalogue dropped, one the user turned off,
    // a vehicle whose type was corrected, or a duplicate left by an
    // interrupted write: nothing downstream knows what to do with it.
    if (!milestone.ruleKey || !activeKeys.has(milestone.ruleKey) || stored.has(milestone.ruleKey)) {
      plan.toDelete.push(milestone.id);
      continue;
    }
    stored.set(milestone.ruleKey, milestone);
  }

  for (const suggestion of suggestMaintenance({ vehicle, records, today })) {
    if (!activeKeys.has(suggestion.ruleKey)) continue;

    const existing = stored.get(suggestion.ruleKey);
    stored.delete(suggestion.ruleKey);

    if (!existing) {
      if (isWithinHorizon(suggestion, today, horizonDays)) {
        plan.toCreate.push(toReminderInput(vehicle.id, suggestion));
      }
      continue;
    }

    // Validated: the entretien it was asking for is now in the history,
    // and that record is what the next projection anchors on.
    const anchorMoved = existing.anchorRecordId !== suggestion.anchorRecordId;
    if (existing.status === 'done' || anchorMoved) {
      plan.toDelete.push(existing.id);
      if (isWithinHorizon(suggestion, today, horizonDays)) {
        plan.toCreate.push(toReminderInput(vehicle.id, suggestion));
      }
      continue;
    }

    if (existing.status === 'dismissed') continue;

    // Pending, same anchor: its date belongs to the roll-over, not to us.
    // Only the wording is refreshed, so an edit to the rule catalogue
    // reaches milestones already in the user's database.
    if (existing.title !== suggestion.title || existing.description !== suggestion.reason) {
      plan.toUpdate.push({
        id: existing.id,
        input: { ...existing, title: suggestion.title, description: suggestion.reason },
      });
    }
  }

  // Every active rule yields a suggestion, so nothing normally survives
  // the loop above — but a milestone nobody claims would nag forever, and
  // there is no cheaper insurance than this.
  for (const orphan of stored.values()) plan.toDelete.push(orphan.id);

  return plan;
}

function isWithinHorizon(
  suggestion: MaintenanceSuggestion,
  today: IsoDate,
  horizonDays: number,
): boolean {
  return daysBetween(today, suggestion.dueDate) <= horizonDays;
}

function toReminderInput(
  vehicleId: string,
  suggestion: MaintenanceSuggestion,
): NewMaintenanceReminderInput {
  return {
    vehicleId,
    kind: 'milestone',
    status: 'pending',
    title: suggestion.title,
    description: suggestion.reason,
    dueDate: suggestion.dueDate,
    dueMileage: suggestion.dueMileage,
    ruleKey: suggestion.ruleKey,
    anchorRecordId: suggestion.anchorRecordId,
    postponedCount: 0,
  };
}
