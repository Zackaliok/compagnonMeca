import type { Attachment } from '../entities/attachment';
import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { TechnicalInspection } from '../entities/technical-inspection';
import type { Vehicle } from '../entities/vehicle';

import { backupSchema, type Backup } from './backup-schema';
import type { BackupSources } from './create-backup';

/**
 * Import refused the file. `reason` is a stable key the UI maps to a
 * message, so wording stays in the apps rather than in the domain.
 */
export class InvalidBackupError extends Error {
  constructor(readonly reason: 'not-json' | 'not-a-backup' | 'unsupported-version') {
    super(`Invalid backup file: ${reason}`);
    this.name = 'InvalidBackupError';
  }
}

/** Validates raw file contents, without touching any repository. */
export function parseBackup(fileContents: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(fileContents);
  } catch {
    throw new InvalidBackupError('not-json');
  }

  const result = backupSchema.safeParse(raw);
  if (result.success) return result.data;

  // Distinguish "this is one of our files, from a newer app" from "this
  // is some unrelated JSON" — the user can act on the first, not the second.
  const looksLikeOurs =
    typeof raw === 'object' && raw !== null && 'format' in raw && 'version' in raw;
  throw new InvalidBackupError(looksLikeOurs ? 'unsupported-version' : 'not-a-backup');
}

export interface RestoreSummary {
  vehicles: number;
  maintenanceRecords: number;
  /** Entretiens à venir; always 0 when restoring a v1 file. */
  maintenanceReminders: number;
  /** Contrôles techniques; always 0 when restoring a v1 or v2 file. */
  technicalInspections: number;
  /** Appareils Bluetooth liés; always 0 before v4. */
  bluetoothDeviceLinks: number;
  /** Trajets mesurés; always 0 before v4. */
  trips: number;
  /** Photos in the file that couldn't be written back locally. */
  photosSkipped: number;
}

/**
 * Replaces everything currently stored with the backup's contents.
 *
 * Photos get re-saved through the local AttachmentStorage (which hands
 * back fresh, platform-specific uris) and every reference is rewritten to
 * match — the uris inside the file came from whichever device exported it
 * and mean nothing here.
 *
 * Any attachment the file doesn't carry bytes for is dropped rather than
 * restored as a dangling reference. PDFs are never in the file (see
 * `createBackup`), so restoring replaces factures and procès-verbaux with
 * nothing — which is why both apps warn that a restore is a full
 * replacement.
 */
export async function restoreBackup(
  backup: Backup,
  {
    vehicleRepository,
    maintenanceRecordRepository,
    maintenanceReminderRepository,
    technicalInspectionRepository,
    bluetoothDeviceLinkRepository,
    tripRepository,
    attachmentStorage,
  }: BackupSources,
): Promise<RestoreSummary> {
  const supersededUris = await collectStoredAttachmentUris(
    vehicleRepository,
    maintenanceRecordRepository,
    technicalInspectionRepository,
  );

  const uriRemap = new Map<string, string>();
  let photosSkipped = 0;
  for (const [originalUri, data] of Object.entries(backup.photos)) {
    try {
      const attachment = await attachmentStorage.saveData(data, 'photo');
      uriRemap.set(originalUri, attachment.uri);
    } catch {
      // Restore the records even if one image fails to write.
      photosSkipped += 1;
    }
  }

  const remapAttachments = (attachments: readonly Attachment[]): Attachment[] =>
    attachments.flatMap((attachment) => {
      const uri = uriRemap.get(attachment.uri);
      return uri ? [{ ...attachment, uri }] : [];
    });

  const vehicles: Vehicle[] = backup.vehicles.map((vehicle) => ({
    ...vehicle,
    photoUri: vehicle.photoUri ? uriRemap.get(vehicle.photoUri) : undefined,
  }));
  const maintenanceRecords: MaintenanceRecord[] = backup.maintenanceRecords.map((record) => ({
    ...record,
    attachments: remapAttachments(record.attachments),
  }));
  const technicalInspections: TechnicalInspection[] = backup.technicalInspections.map(
    (inspection) => ({
      ...inspection,
      attachments: remapAttachments(inspection.attachments),
    }),
  );

  await vehicleRepository.replaceAll(vehicles);
  await maintenanceRecordRepository.replaceAll(maintenanceRecords);
  await technicalInspectionRepository.replaceAll(technicalInspections);
  // Ids are preserved above, so the `anchorRecordId` each milestone was
  // projected from still points at the right record on the new device.
  await maintenanceReminderRepository.replaceAll(backup.maintenanceReminders);
  // Les ids de véhicules sont préservés eux aussi, donc les appareils
  // désignent toujours les bons — et `appliedMileage` repart avec ses
  // trajets, ce qui garantit qu'aucun kilomètre déjà compté ne sera
  // rejoué sur le nouvel appareil.
  await bluetoothDeviceLinkRepository.replaceAll(backup.bluetoothDeviceLinks);
  await tripRepository.replaceAll(backup.trips);

  // The entities pointing at these are gone now; dropping the bytes keeps
  // repeated restores from accumulating orphans. Best-effort by design —
  // leftover files are wasted space, not corruption.
  await Promise.all(
    [...supersededUris].map((uri) => attachmentStorage.delete(uri).catch(() => undefined)),
  );

  return {
    vehicles: vehicles.length,
    maintenanceRecords: maintenanceRecords.length,
    maintenanceReminders: backup.maintenanceReminders.length,
    technicalInspections: technicalInspections.length,
    bluetoothDeviceLinks: backup.bluetoothDeviceLinks.length,
    trips: backup.trips.length,
    photosSkipped,
  };
}

async function collectStoredAttachmentUris(
  vehicleRepository: BackupSources['vehicleRepository'],
  maintenanceRecordRepository: BackupSources['maintenanceRecordRepository'],
  technicalInspectionRepository: BackupSources['technicalInspectionRepository'],
): Promise<Set<string>> {
  const vehicles = await vehicleRepository.list();
  const recordsPerVehicle = await Promise.all(
    vehicles.map((vehicle) => maintenanceRecordRepository.listByVehicle(vehicle.id)),
  );
  const inspectionsPerVehicle = await Promise.all(
    vehicles.map((vehicle) => technicalInspectionRepository.listByVehicle(vehicle.id)),
  );

  return new Set(
    [
      ...vehicles.map((vehicle) => vehicle.photoUri),
      ...recordsPerVehicle.flat().flatMap((record) => record.attachments.map((a) => a.uri)),
      ...inspectionsPerVehicle
        .flat()
        .flatMap((inspection) => inspection.attachments.map((a) => a.uri)),
    ].filter((uri): uri is string => Boolean(uri)),
  );
}
