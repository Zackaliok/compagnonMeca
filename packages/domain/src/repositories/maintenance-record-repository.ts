import type {
  MaintenanceRecord,
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '../entities/maintenance-record';

export interface MaintenanceRecordRepository {
  listByVehicle(vehicleId: string): Promise<MaintenanceRecord[]>;
  getById(id: string): Promise<MaintenanceRecord | null>;
  create(input: NewMaintenanceRecordInput): Promise<MaintenanceRecord>;
  update(id: string, input: UpdateMaintenanceRecordInput): Promise<MaintenanceRecord>;
  delete(id: string): Promise<void>;
  /** Called when a vehicle is deleted, to cascade-delete its history. */
  deleteByVehicle(vehicleId: string): Promise<void>;
}
