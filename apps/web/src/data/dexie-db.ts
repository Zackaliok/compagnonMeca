import type { MaintenanceRecord, Vehicle } from '@compagnon-meca/domain';
import Dexie, { type EntityTable } from 'dexie';

/**
 * Single IndexedDB database for the whole app. Schema version 1: two
 * tables mirroring the domain entities. `vehicleId` is indexed on
 * maintenanceRecords so listByVehicle() doesn't scan the whole table.
 */
export interface AttachmentBlobRow {
  uri: string;
  blob: Blob;
}

export class CompagnonMecaDb extends Dexie {
  vehicles!: EntityTable<Vehicle, 'id'>;
  maintenanceRecords!: EntityTable<MaintenanceRecord, 'id'>;
  attachmentBlobs!: EntityTable<AttachmentBlobRow, 'uri'>;

  constructor(name = 'compagnon-meca') {
    super(name);
    this.version(1).stores({
      vehicles: 'id, type',
      maintenanceRecords: 'id, vehicleId, date',
      attachmentBlobs: 'uri',
    });
  }
}

export function createDb(name?: string): CompagnonMecaDb {
  return new CompagnonMecaDb(name);
}
