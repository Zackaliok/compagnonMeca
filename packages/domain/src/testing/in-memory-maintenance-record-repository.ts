import type {
  MaintenanceRecord,
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '../entities/maintenance-record';
import { generateId } from '../logic/id';
import type { MaintenanceRecordRepository } from '../repositories/maintenance-record-repository';

export class InMemoryMaintenanceRecordRepository implements MaintenanceRecordRepository {
  private readonly records = new Map<string, MaintenanceRecord>();

  async listAll(): Promise<MaintenanceRecord[]> {
    return [...this.records.values()];
  }

  async listByVehicle(vehicleId: string): Promise<MaintenanceRecord[]> {
    return [...this.records.values()].filter((record) => record.vehicleId === vehicleId);
  }

  async getById(id: string): Promise<MaintenanceRecord | null> {
    return this.records.get(id) ?? null;
  }

  async create(input: NewMaintenanceRecordInput): Promise<MaintenanceRecord> {
    const now = new Date().toISOString();
    const record: MaintenanceRecord = {
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(record.id, record);
    return record;
  }

  async update(id: string, input: UpdateMaintenanceRecordInput): Promise<MaintenanceRecord> {
    const existing = this.records.get(id);
    if (!existing) throw new Error(`MaintenanceRecord not found: ${id}`);
    const updated: MaintenanceRecord = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.records.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.records.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    for (const record of this.records.values()) {
      if (record.vehicleId === vehicleId) this.records.delete(record.id);
    }
  }

  async replaceAll(records: readonly MaintenanceRecord[]): Promise<void> {
    this.records.clear();
    for (const record of records) this.records.set(record.id, record);
  }
}
