import type { NotificationSource } from '../source';

import { inspectionNotificationSource } from './inspection-source';
import { maintenanceNotificationSource } from './maintenance-source';

export * from './inspection-source';
export * from './maintenance-source';

/**
 * Every source the app plans from, in the order their notifications win
 * ties on the same key (they shouldn't, but the planner has to be
 * deterministic about it).
 *
 * Registering a new one here is the whole of "add a new notification":
 * the switches, the OS permission, the deduplication, the queue limit and
 * the cancelling of what no longer applies are all downstream of this
 * list. See `source.ts`.
 */
export const DEFAULT_NOTIFICATION_SOURCES: readonly NotificationSource[] = [
  maintenanceNotificationSource,
  inspectionNotificationSource,
];
