import type { z } from 'zod';

import type {
  MaintenanceReminderInput,
  maintenanceReminderSchema,
} from '../schemas/maintenance-reminder.schema';

export type {
  MaintenanceReminderInput,
  PlannedMaintenanceFormValues,
  ReminderKind,
  ReminderStatus,
} from '../schemas/maintenance-reminder.schema';

/**
 * An entretien that hasn't happened yet: either one the user planned on a
 * precise date, or a milestone the app projected from the vehicle's
 * maintenance intervals. Past entretiens are `MaintenanceRecord`s — a
 * reminder never becomes one, it steps aside once one exists.
 */
export type MaintenanceReminder = z.infer<typeof maintenanceReminderSchema>;

export type NewMaintenanceReminderInput = MaintenanceReminderInput;
/** Full-replace edits, like the other entities. */
export type UpdateMaintenanceReminderInput = MaintenanceReminderInput;
