import { generateId } from '@compagnon-meca/domain';
import type {
  NewTechnicalInspectionInput,
  TechnicalInspection,
  TechnicalInspectionRepository,
  UpdateTechnicalInspectionInput,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

export class DexieTechnicalInspectionRepository implements TechnicalInspectionRepository {
  constructor(private readonly db: CompagnonMecaDb) {}

  async listAll(): Promise<TechnicalInspection[]> {
    return this.db.technicalInspections.toArray();
  }

  async listByVehicle(vehicleId: string): Promise<TechnicalInspection[]> {
    return this.db.technicalInspections.where('vehicleId').equals(vehicleId).toArray();
  }

  async getById(id: string): Promise<TechnicalInspection | null> {
    const inspection = await this.db.technicalInspections.get(id);
    return inspection ?? null;
  }

  async create(input: NewTechnicalInspectionInput): Promise<TechnicalInspection> {
    const now = new Date().toISOString();
    const inspection: TechnicalInspection = {
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.technicalInspections.add(inspection);
    return inspection;
  }

  async update(id: string, input: UpdateTechnicalInspectionInput): Promise<TechnicalInspection> {
    const existing = await this.db.technicalInspections.get(id);
    if (!existing) throw new Error(`TechnicalInspection not found: ${id}`);
    const updated: TechnicalInspection = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    await this.db.technicalInspections.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.technicalInspections.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.technicalInspections.where('vehicleId').equals(vehicleId).delete();
  }

  async replaceAll(inspections: readonly TechnicalInspection[]): Promise<void> {
    await this.db.transaction('rw', this.db.technicalInspections, async () => {
      await this.db.technicalInspections.clear();
      await this.db.technicalInspections.bulkAdd(inspections as TechnicalInspection[]);
    });
  }
}
