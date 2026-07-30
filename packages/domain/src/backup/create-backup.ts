import type { AttachmentData, AttachmentStorage } from '../repositories/attachment-storage';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';
import type { VehicleRepository } from '../repositories/vehicle-repository';

import { BACKUP_FORMAT, BACKUP_VERSION, type Backup } from './backup-schema';

export interface BackupSources {
  vehicleRepository: VehicleRepository;
  maintenanceRecordRepository: MaintenanceRecordRepository;
  attachmentStorage: AttachmentStorage;
}

/**
 * Builds a self-contained snapshot of everything the user owns, photo
 * bytes included, so restoring on a fresh device loses nothing.
 */
export async function createBackup({
  vehicleRepository,
  maintenanceRecordRepository,
  attachmentStorage,
}: BackupSources): Promise<Backup> {
  const vehicles = await vehicleRepository.list();
  const recordsPerVehicle = await Promise.all(
    vehicles.map((vehicle) => maintenanceRecordRepository.listByVehicle(vehicle.id)),
  );
  const maintenanceRecords = recordsPerVehicle.flat();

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
    photos,
  };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}
