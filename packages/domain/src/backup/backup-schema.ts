import { z } from 'zod';

import { maintenanceRecordSchema } from '../schemas/maintenance-record.schema';
import { maintenanceReminderSchema } from '../schemas/maintenance-reminder.schema';
import { vehicleSchema } from '../schemas/vehicle.schema';

/** Identifies our own files, so importing an unrelated JSON fails clearly. */
export const BACKUP_FORMAT = 'compagnon-meca-backup';

/**
 * Bump when the shape changes incompatibly. Import refuses anything it
 * doesn't recognize rather than guessing — a wrong guess would silently
 * corrupt the user's only copy of their history.
 *
 * v2 added the entretiens à venir. v1 files are still read: a backup is
 * what someone reaches for after losing a device, and that would be a
 * poor moment to be told the file is too old.
 */
export const BACKUP_VERSION = 2;

const attachmentDataSchema = z.object({
  mimeType: z.string(),
  base64: z.string(),
});

const commonFields = {
  format: z.literal(BACKUP_FORMAT),
  exportedAt: z.string(),
  vehicles: z.array(vehicleSchema),
  maintenanceRecords: z.array(maintenanceRecordSchema),
  /**
   * Photo bytes, keyed by the `uri` they had on the exporting device.
   * Those uris are platform-specific (a Dexie blob key on web, a file
   * path on mobile) and meaningless elsewhere, so restore re-saves each
   * photo locally and rewrites the references — see restore-backup.ts.
   */
  photos: z.record(z.string(), attachmentDataSchema),
};

const backupV1Schema = z.object({ ...commonFields, version: z.literal(1) });

const backupV2Schema = z.object({
  ...commonFields,
  version: z.literal(BACKUP_VERSION),
  /**
   * Entretiens à venir. The milestones among them could be recomputed
   * from the history, but they also carry how many weeks each has been
   * postponed and which ones the user dismissed — losing that would mean
   * a restored device starts nagging about entretiens already refused.
   */
  maintenanceReminders: z.array(maintenanceReminderSchema),
});

/**
 * Reads both versions and hands the rest of the code one shape. A v1 file
 * restores with no entretien à venir, which the planning engine fills
 * back in by itself on the next launch.
 */
export const backupSchema = z.union([
  backupV2Schema,
  backupV1Schema.transform((backup): Backup => ({
    ...backup,
    version: BACKUP_VERSION,
    maintenanceReminders: [],
  })),
]);

export type Backup = z.infer<typeof backupV2Schema>;
