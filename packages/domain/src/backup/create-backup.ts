import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { AttachmentData, AttachmentStorage } from '../repositories/attachment-storage';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { MaintenanceReminderRepository } from '../repositories/maintenance-reminder-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from './backup-schema';

export interface BackupSources {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  maintenanceReminderRepository: MaintenanceReminderRepository;
  attachmentStorage: AttachmentStorage;
}

/**
 * Builds a self-contained snapshot of everything the user owns, photo
 * bytes included, so restoring on a fresh device loses nothing.
 *
 * Invoices are the exception — see `withoutInvoices` below.
 */
export async function createBackup({
  vehicleRepository,
  maintenanceRecordRepository,
  maintenanceReminderRepository,
  attachmentStorage,
}: BackupSources): Promise<Backup> {
  const vehicles = await vehicleRepository.list();
  const recordsPerVehicle = await Promise.all(
    vehicles.map((vehicle) => maintenanceRecordRepository.listByVehicle(vehicle.id)),
  );
  const maintenanceRecords = recordsPerVehicle.flat().map(withoutInvoices);
  const maintenanceReminders = await maintenanceReminderRepository.listAll();

  const referencedUris = new Set(
    [
      ...vehicles.map((vehicle) => vehicle.photoUri),
      ...maintenanceRecords.flatMap((record) => record.attachments.map((a) => a.uri)),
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
    photos,
  };
}

/**
 * Invoices stay out of the backup for now: they're arbitrary PDFs, and
 * base64-inlining them the way photos are done would grow a file the user
 * is told to keep somewhere safe by an unbounded amount.
 *
 * The reference is dropped along with the bytes, on purpose. Keeping the
 * attachment entry without its content would restore records pointing at
 * files that don't exist — an invoice link that opens nothing is worse
 * than an honest absence.
 */
function withoutInvoices(record: MaintenanceRecord): MaintenanceRecord {
  return {
    ...record,
    attachments: record.attachments.filter((attachment) => attachment.kind !== 'invoice'),
  };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}
