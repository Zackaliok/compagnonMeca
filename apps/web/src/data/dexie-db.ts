import type {
  BluetoothDeviceLink,
  MaintenanceRecord,
  MaintenanceReminder,
  TechnicalInspection,
  Trip,
  Vehicle,
} from '@compagnon-meca/domain';
import Dexie, { type EntityTable } from 'dexie';

/**
 * Single IndexedDB database for the whole app, one table per domain
 * entity. `vehicleId` is indexed on the child tables so listByVehicle()
 * doesn't scan the whole table.
 *
 * Version 2 added `maintenanceReminders` (the entretiens à venir),
 * version 3 `technicalInspections` (les contrôles techniques), version 4
 * `trips` et `bluetoothDeviceLinks` (le comptage automatique des
 * kilomètres). Dexie applies the difference between declared versions on
 * open, and an added table needs no migration function — existing
 * databases simply gain an empty one.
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
  bluetoothDeviceLinks!: EntityTable<BluetoothDeviceLink, 'id'>;
  trips!: EntityTable<Trip, 'id'>;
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
    this.version(4).stores({
      // `address` est unique : deux liaisons pour le même autoradio
      // rendraient l'attribution non déterministe, et c'est la lecture
      // faite à chaque connexion.
      bluetoothDeviceLinks: 'id, &address',
      // `status` est indexé parce que les deux lectures du démarrage
      // (trajets restés ouverts, trajets en attente de réponse) passent
      // par lui.
      trips: 'id, vehicleId, status, startedAt',
    });
  }
}

export function createDb(name?: string): CompagnonMecaDb {
  return new CompagnonMecaDb(name);
}
