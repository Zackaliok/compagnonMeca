import { z } from 'zod';

import { bluetoothDeviceLinkSchema } from '../schemas/bluetooth-device-link.schema';
import { maintenanceRecordSchema } from '../schemas/maintenance-record.schema';
import { maintenanceReminderSchema } from '../schemas/maintenance-reminder.schema';
import { technicalInspectionSchema } from '../schemas/technical-inspection.schema';
import { tripSchema } from '../schemas/trip.schema';
import { vehicleSchema } from '../schemas/vehicle.schema';

/** Identifies our own files, so importing an unrelated JSON fails clearly. */
export const BACKUP_FORMAT = 'compagnon-meca-backup';

/**
 * Bump when the shape changes incompatibly. Import refuses anything it
 * doesn't recognize rather than guessing — a wrong guess would silently
 * corrupt the user's only copy of their history.
 *
 * v2 added the entretiens à venir, v3 the contrôles techniques, v4 les
 * trajets mesurés et les appareils Bluetooth qui les déclenchent. Older
 * files are still read: a backup is what someone reaches for after losing
 * a device, and that would be a poor moment to be told the file is too
 * old.
 */
export const BACKUP_VERSION = 4;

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

const remindersField = {
  /**
   * Entretiens à venir. The milestones among them could be recomputed
   * from the history, but they also carry how many weeks each has been
   * postponed and which ones the user dismissed — losing that would mean
   * a restored device starts nagging about entretiens already refused.
   */
  maintenanceReminders: z.array(maintenanceReminderSchema),
};

const backupV2Schema = z.object({ ...commonFields, ...remindersField, version: z.literal(2) });

const inspectionsField = {
  /**
   * Les contrôles techniques, défaillances comprises. Rien ici ne se
   * recalcule : un procès-verbal est un fait daté, et le perdre voudrait
   * dire redemander au centre l'historique d'un véhicule.
   */
  technicalInspections: z.array(technicalInspectionSchema),
};

const backupV3Schema = z.object({
  ...commonFields,
  ...remindersField,
  ...inspectionsField,
  version: z.literal(3),
});

const backupV4Schema = z.object({
  ...commonFields,
  ...remindersField,
  ...inspectionsField,
  version: z.literal(BACKUP_VERSION),
  /**
   * Les liaisons appareil Bluetooth ↔ véhicules. Elles ne se recalculent
   * pas — elles ne vivent que dans la tête de l'utilisateur — et les
   * reperdre voudrait dire relier un à un chaque intercom à chaque moto.
   *
   * Les adresses, elles, restent valables : elles décrivent l'autoradio
   * ou l'intercom, pas le téléphone qui les a vus.
   */
  bluetoothDeviceLinks: z.array(bluetoothDeviceLinkSchema),
  /**
   * Les trajets mesurés. Ce sont des faits, comme un entretien : la
   * mesure a eu lieu une fois, personne ne saura la refaire, et
   * `appliedMileage` dit ce qu'elle a fait au compteur — le perdre
   * ferait rejouer des kilomètres déjà comptés.
   */
  trips: z.array(tripSchema),
});

/**
 * Reads every version and hands the rest of the code one shape. A v1 file
 * restores with no entretien à venir, which the planning engine fills
 * back in by itself on the next launch; a v1 or v2 file restores with no
 * contrôle technique, which nothing can invent and the user re-enters
 * from their PVs; a file older than v4 restores with no trajet et aucun
 * appareil lié, et l'utilisateur relie ses appareils à la première
 * connexion.
 */
export const backupSchema = z.union([
  backupV4Schema,
  backupV3Schema.transform((backup): Backup => ({
    ...backup,
    version: BACKUP_VERSION,
    bluetoothDeviceLinks: [],
    trips: [],
  })),
  backupV2Schema.transform((backup): Backup => ({
    ...backup,
    version: BACKUP_VERSION,
    technicalInspections: [],
    bluetoothDeviceLinks: [],
    trips: [],
  })),
  backupV1Schema.transform((backup): Backup => ({
    ...backup,
    version: BACKUP_VERSION,
    maintenanceReminders: [],
    technicalInspections: [],
    bluetoothDeviceLinks: [],
    trips: [],
  })),
]);

export type Backup = z.infer<typeof backupV4Schema>;
