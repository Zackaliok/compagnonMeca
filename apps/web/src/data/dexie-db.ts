import type {
  MaintenanceRecord,
  MaintenanceReminder,
  TechnicalInspection,
  Vehicle,
} from '@compagnon-meca/domain';
import Dexie, { type EntityTable } from 'dexie';

/**
 * Single IndexedDB database for the whole app, one table per domain
 * entity. `vehicleId` is indexed on the child tables so listByVehicle()
 * doesn't scan the whole table.
 *
 * Version 2 added `maintenanceReminders` (the entretiens à venir),
 * version 3 `technicalInspections` (les contrôles techniques). Dexie
 * applies the difference between declared versions on open, and an added
 * table needs no migration function — existing databases simply gain an
 * empty one.
 */
export interface AttachmentBlobRow {
  uri: string;
  blob: Blob;
}

export class CompagnonMecaDb extends Dexie {
  vehicles!: EntityTable<Vehicle, 'id'>;
  maintenanceRecords!: EntityTable<MaintenanceRecord, 'id'>;
  maintenanceReminders!: EntityTable<MaintenanceReminder, 'id'>;
  technicalInspections!: EntityTable<TechnicalInspection, 'id'>;
  attachmentBlobs!: EntityTable<AttachmentBlobRow, 'uri'>;

  constructor(name = 'compagnon-meca') {
    super(name);
    this.version(1).stores({
      vehicles: 'id, type',
      maintenanceRecords: 'id, vehicleId, date',
      attachmentBlobs: 'uri',
    });
    this.version(2).stores({
      maintenanceReminders: 'id, vehicleId, dueDate, status',
    });
    this.version(3).stores({
      technicalInspections: 'id, vehicleId, date',
    });
  }
}

export function createDb(name?: string): CompagnonMecaDb {
  return new CompagnonMecaDb(name);
}
