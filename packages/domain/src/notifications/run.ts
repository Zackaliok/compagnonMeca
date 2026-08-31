import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { MaintenanceReminderRepository } from '../repositories/maintenance-reminder-repository';
import type { TechnicalInspectionRepository } from '../repositories/technical-inspection-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import type { NotificationPreferences } from './preferences';
import {
  syncNotifications,
  type NotificationScheduler,
  type NotificationSyncResult,
} from './scheduler';
import { buildNotificationContext, type NotificationSource } from './source';

export interface NotificationDataSources {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  maintenanceReminderRepository: MaintenanceReminderRepository;
  /** Optional: an app without the contrôle technique screens can omit it. */
  technicalInspectionRepository?: TechnicalInspectionRepository;
}

export interface RunNotificationSyncOptions {
  scheduler: NotificationScheduler;
  repositories: NotificationDataSources;
  preferences: NotificationPreferences;
  sources?: readonly NotificationSource[];
  now?: Date;
}

/**
 * Reads the fleet and brings the OS queue in line with it.
 *
 * The counterpart of `runMaintenancePlanning()`, and called right after
 * it: the projections the planner just moved are what these notifications
 * are about, so running them the other way round would schedule a
 * reminder for a jalon that is about to slide.
 *
 * Both apps call this, which is why it lives here — a web and a mobile
 * that disagreed about *when* to ring would be worse than either of them
 * not ringing at all.
 */
export async function runNotificationSync({
  scheduler,
  repositories,
  preferences,
  sources,
  now = new Date(),
}: RunNotificationSyncOptions): Promise<NotificationSyncResult> {
  // Reading four tables to then plan nothing is a waste on every launch
  // of an app whose owner never turned notifications on — and `sync` has
  // to run anyway, since switching them off is what cancels the queue.
  const fleet = preferences.enabled
    ? await readFleet(repositories)
    : { vehicles: [], records: [], reminders: [], inspections: [] };

  return syncNotifications({
    scheduler,
    sources,
    context: buildNotificationContext({ ...fleet, preferences, now }),
  });
}

async function readFleet({
  vehicleRepository,
  maintenanceRecordRepository,
  maintenanceReminderRepository,
  technicalInspectionRepository,
}: NotificationDataSources) {
  const [vehicles, records, reminders, inspections] = await Promise.all([
    vehicleRepository.list(),
    maintenanceRecordRepository.listAll(),
    maintenanceReminderRepository.listAll(),
    technicalInspectionRepository?.listAll() ?? Promise.resolve([]),
  ]);

  return { vehicles, records, reminders, inspections };
}
