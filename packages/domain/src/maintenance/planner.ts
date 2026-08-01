import { todayIsoDate, type IsoDate } from '../logic/date';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { MaintenanceReminderRepository } from '../repositories/maintenance-reminder-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import { planMilestones } from './reconcile';
import { applyRollOver, rollOverdueMilestones, type MilestoneRollOver } from './roll-over';

export interface PlanningSources {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  maintenanceReminderRepository: MaintenanceReminderRepository;
}

export interface PlanningResult {
  created: number;
  updated: number;
  deleted: number;
  /**
   * The milestones that just slid a week — one weekly reminder each, and
   * what the launch popup has to tell the user about first.
   */
  rolledOver: MilestoneRollOver[];
}

export const EMPTY_PLANNING_RESULT: PlanningResult = {
  created: 0,
  updated: 0,
  deleted: 0,
  rolledOver: [],
};

/**
 * Brings the stored entretiens à venir up to date. Run once when the app
 * opens, before anything is shown: it is what turns "the user recorded a
 * vidange last week" into "the next vidange jalon is now in June", and
 * what fires the weekly reminders for the jalons still waiting.
 *
 * Both apps call this, which is why it lives here rather than in either
 * of them — a divergence between web and mobile would mean the same
 * fleet nagging differently depending on which one was opened last.
 */
export async function runMaintenancePlanning(
  {
    vehicleRepository,
    maintenanceRecordRepository,
    maintenanceReminderRepository,
  }: PlanningSources,
  { today = todayIsoDate(), now = new Date() }: { today?: IsoDate; now?: Date } = {},
): Promise<PlanningResult> {
  const vehicles = await vehicleRepository.list();
  if (vehicles.length === 0) return EMPTY_PLANNING_RESULT;

  const records = await maintenanceRecordRepository.listAll();
  const reminders = await maintenanceReminderRepository.listAll();

  let created = 0;
  let updated = 0;
  let deleted = 0;

  for (const vehicle of vehicles) {
    const plan = planMilestones({ vehicle, records, reminders, today });

    // Deletions first: a milestone being replaced makes room for the one
    // that supersedes it, and an interrupted run then leaves the user
    // with a missing jalon rather than two competing ones.
    for (const id of plan.toDelete) await maintenanceReminderRepository.delete(id);
    for (const { id, input } of plan.toUpdate) {
      await maintenanceReminderRepository.update(id, input);
    }
    for (const input of plan.toCreate) await maintenanceReminderRepository.create(input);

    deleted += plan.toDelete.length;
    updated += plan.toUpdate.length;
    created += plan.toCreate.length;
  }

  // Re-read rather than patching the list above: the milestones just
  // created are the ones most likely to already be overdue.
  const rolledOver = rollOverdueMilestones(await maintenanceReminderRepository.listAll(), today);
  for (const rollOver of rolledOver) {
    await maintenanceReminderRepository.update(rollOver.reminder.id, applyRollOver(rollOver, now));
  }

  return { created, updated, deleted, rolledOver };
}
