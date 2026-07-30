import { z } from 'zod';

import { maintenanceRecordSchema } from '../schemas/maintenance-record.schema';
import { vehicleSchema } from '../schemas/vehicle.schema';

/** Identifies our own files, so importing an unrelated JSON fails clearly. */
export const BACKUP_FORMAT = 'compagnon-meca-backup';

/**
 * Bump when the shape changes incompatibly. Import refuses anything it
 * doesn't recognize rather than guessing — a wrong guess would silently
 * corrupt the user's only copy of their history.
 */
export const BACKUP_VERSION = 1;

const attachmentDataSchema = z.object({
  mimeType: z.string(),
  base64: z.string(),
});

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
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
});

export type Backup = z.infer<typeof backupSchema>;
