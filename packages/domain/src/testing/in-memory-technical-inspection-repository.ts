import type {
  NewTechnicalInspectionInput,
  TechnicalInspection,
  UpdateTechnicalInspectionInput,
} from '../entities/technical-inspection';
import { generateId } from '../logic/id';
import type { TechnicalInspectionRepository } from '../repositories/technical-inspection-repository';

export class InMemoryTechnicalInspectionRepository implements TechnicalInspectionRepository {
  private readonly inspections = new Map<string, TechnicalInspection>();

  async listAll(): Promise<TechnicalInspection[]> {
    return [...this.inspections.values()];
  }

  async listByVehicle(vehicleId: string): Promise<TechnicalInspection[]> {
    return [...this.inspections.values()].filter(
      (inspection) => inspection.vehicleId === vehicleId,
    );
  }

  async getById(id: string): Promise<TechnicalInspection | null> {
    return this.inspections.get(id) ?? null;
  }

  async create(input: NewTechnicalInspectionInput): Promise<TechnicalInspection> {
    const now = new Date().toISOString();
    const inspection: TechnicalInspection = {
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    this.inspections.set(inspection.id, inspection);
    return inspection;
  }

  async update(id: string, input: UpdateTechnicalInspectionInput): Promise<TechnicalInspection> {
    const existing = this.inspections.get(id);
    if (!existing) throw new Error(`TechnicalInspection not found: ${id}`);
    const updated: TechnicalInspection = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.inspections.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.inspections.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    for (const inspection of this.inspections.values()) {
      if (inspection.vehicleId === vehicleId) this.inspections.delete(inspection.id);
    }
  }

  async replaceAll(inspections: readonly TechnicalInspection[]): Promise<void> {
    this.inspections.clear();
    for (const inspection of inspections) this.inspections.set(inspection.id, inspection);
  }
}
