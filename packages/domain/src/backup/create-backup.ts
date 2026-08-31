import type { Attachment } from '../entities/attachment';
import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { TechnicalInspection } from '../entities/technical-inspection';
import type { AttachmentData, AttachmentStorage } from '../repositories/attachment-storage';
import type { BluetoothDeviceLinkRepository } from '../repositories/bluetooth-device-link-repository';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { MaintenanceReminderRepository } from '../repositories/maintenance-reminder-repository';
import type { TechnicalInspectionRepository } from '../repositories/technical-inspection-repository';
import type { TripRepository } from '../repositories/trip-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from './backup-schema';

export interface BackupSources {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  maintenanceReminderRepository: MaintenanceReminderRepository;
  technicalInspectionRepository: TechnicalInspectionRepository;
  bluetoothDeviceLinkRepository: BluetoothDeviceLinkRepository;
  tripRepository: TripRepository;
  attachmentStorage: AttachmentStorage;
}

/**
 * Builds a self-contained snapshot of everything the user owns, photo
 * bytes included, so restoring on a fresh device loses nothing.
 *
 * PDFs are the exception — see `withoutPdfs` below.
 */
export async function createBackup({
  vehicleRepository,
  maintenanceRecordRepository,
  maintenanceReminderRepository,
  technicalInspectionRepository,
  bluetoothDeviceLinkRepository,
  tripRepository,
  attachmentStorage,
}: BackupSources): Promise<Backup> {
  const vehicles = await vehicleRepository.list();
  const recordsPerVehicle = await Promise.all(
    vehicles.map((vehicle) => maintenanceRecordRepository.listByVehicle(vehicle.id)),
  );
  const maintenanceRecords = recordsPerVehicle.flat().map(withoutPdfs<MaintenanceRecord>);
  const maintenanceReminders = await maintenanceReminderRepository.listAll();
  const inspectionsPerVehicle = await Promise.all(
    vehicles.map((vehicle) => technicalInspectionRepository.listByVehicle(vehicle.id)),
  );
  const technicalInspections = inspectionsPerVehicle.flat().map(withoutPdfs<TechnicalInspection>);
  const bluetoothDeviceLinks = await bluetoothDeviceLinkRepository.list();
  // Tous les trajets, y compris ceux qui attendent une réponse et ceux
  // écartés : le trajet écarté est ce qui empêche l'application de
  // reposer une question déjà tranchée.
  const trips = await tripRepository.listAll();

  const referencedUris = new Set(
    [
      ...vehicles.map((vehicle) => vehicle.photoUri),
      ...maintenanceRecords.flatMap((record) => record.attachments.map((a) => a.uri)),
      ...technicalInspections.flatMap((inspection) => inspection.attachments.map((a) => a.uri)),
    ].filter((uri): uri is string => Boolean(uri)),
  );

  const photos: Record<string, AttachmentData> = {};
  for (const uri of referencedUris) {
    // A missing photo shouldn't cost the user their whole backup — the
    // entity keeps its reference and simply restores without an image.
    const data = await attachmentStorage.read(uri).catch(() => null);
    if (data) photos[uri] = data;
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    vehicles,
    maintenanceRecords,
    maintenanceReminders,
    technicalInspections,
    bluetoothDeviceLinks,
    trips,
    photos,
  };
}

/**
 * Factures et procès-verbaux stay out of the backup for now: they're
 * arbitrary PDFs, and base64-inlining them the way photos are done would
 * grow a file the user is told to keep somewhere safe by an unbounded
 * amount.
 *
 * The reference is dropped along with the bytes, on purpose. Keeping the
 * attachment entry without its content would restore entities pointing at
 * files that don't exist — a link that opens nothing is worse than an
 * honest absence.
 */
function withoutPdfs<T extends { attachments: Attachment[] }>(entity: T): T {
  return {
    ...entity,
    attachments: entity.attachments.filter((attachment) => attachment.kind === 'photo'),
  };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}
