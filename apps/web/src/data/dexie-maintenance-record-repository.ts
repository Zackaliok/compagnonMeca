import { generateId } from '@compagnon-meca/domain';
import type {
  MaintenanceRecord,
  MaintenanceRecordRepository,
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

export class DexieMaintenanceRecordRepository implements MaintenanceRecordRepository {
  constructor(private readonly db: CompagnonMecaDb) {}

  async listAll(): Promise<MaintenanceRecord[]> {
    return this.db.maintenanceRecords.toArray();
  }

  async listByVehicle(vehicleId: string): Promise<MaintenanceRecord[]> {
    return this.db.maintenanceRecords.where('vehicleId').equals(vehicleId).toArray();
  }

  async getById(id: string): Promise<MaintenanceRecord | null> {
    const record = await this.db.maintenanceRecords.get(id);
    return record ?? null;
  }

  async create(input: NewMaintenanceRecordInput): Promise<MaintenanceRecord> {
    const now = new Date().toISOString();
    const record: MaintenanceRecord = {
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.maintenanceRecords.add(record);
    return record;
  }

  async update(id: string, input: UpdateMaintenanceRecordInput): Promise<MaintenanceRecord> {
    const existing = await this.db.maintenanceRecords.get(id);
    if (!existing) throw new Error(`MaintenanceRecord not found: ${id}`);
    const updated: MaintenanceRecord = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    await this.db.maintenanceRecords.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.maintenanceRecords.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.maintenanceRecords.where('vehicleId').equals(vehicleId).delete();
  }

  async replaceAll(records: readonly MaintenanceRecord[]): Promise<void> {
    await this.db.transaction('rw', this.db.maintenanceRecords, async () => {
      await this.db.maintenanceRecords.clear();
      await this.db.maintenanceRecords.bulkAdd(records as MaintenanceRecord[]);
    });
  }
}
