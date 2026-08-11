import type {
  NewTechnicalInspectionInput,
  TechnicalInspection,
  UpdateTechnicalInspectionInput,
} from '../entities/technical-inspection';

/**
 * Mirrors `MaintenanceRecordRepository` deliberately: a contrôle technique
 * is another dated document hanging off a vehicle, and the two apps'
 * storage layers are easier to keep honest when their tables answer the
 * same questions in the same order.
 */
export interface TechnicalInspectionRepository {
  /** The whole fleet's inspections in one read, for the tableau de bord. */
  listAll(): Promise<TechnicalInspection[]>;
  listByVehicle(vehicleId: string): Promise<TechnicalInspection[]>;
  getById(id: string): Promise<TechnicalInspection | null>;
  create(input: NewTechnicalInspectionInput): Promise<TechnicalInspection>;
  update(id: string, input: UpdateTechnicalInspectionInput): Promise<TechnicalInspection>;
  delete(id: string): Promise<void>;
  /** Called when a vehicle is deleted, to cascade-delete its inspections. */
  deleteByVehicle(vehicleId: string): Promise<void>;
  /**
   * Wipes the collection and writes these inspections as-is, ids and
   * timestamps included. Only used by backup restore.
   */
  replaceAll(inspections: readonly TechnicalInspection[]): Promise<void>;
}
