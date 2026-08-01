import type {
  MaintenanceRecord,
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '../entities/maintenance-record';

export interface MaintenanceRecordRepository {
  /**
   * The whole fleet's history in one read. The vehicle screens want one
   * vehicle at a time, but the calendrier, the tableau de bord and the
   * planning engine all reason across every vehicle at once, and doing
   * that as one query per vehicle is a fan-out for nothing.
   */
  listAll(): Promise<MaintenanceRecord[]>;
  listByVehicle(vehicleId: string): Promise<MaintenanceRecord[]>;
  getById(id: string): Promise<MaintenanceRecord | null>;
  create(input: NewMaintenanceRecordInput): Promise<MaintenanceRecord>;
  update(id: string, input: UpdateMaintenanceRecordInput): Promise<MaintenanceRecord>;
  delete(id: string): Promise<void>;
  /** Called when a vehicle is deleted, to cascade-delete its history. */
  deleteByVehicle(vehicleId: string): Promise<void>;
  /**
   * Wipes the collection and writes these records as-is, ids and
   * timestamps included. Only used by backup restore — regular creation
   * goes through `create()`, which generates them.
   */
  replaceAll(records: readonly MaintenanceRecord[]): Promise<void>;
}
