import { generateId } from '@compagnon-meca/domain';
import type {
  NewVehicleInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleRepository,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

export class DexieVehicleRepository implements VehicleRepository {
  constructor(private readonly db: CompagnonMecaDb) {}

  async list(): Promise<Vehicle[]> {
    return this.db.vehicles.toArray();
  }

  async getById(id: string): Promise<Vehicle | null> {
    const vehicle = await this.db.vehicles.get(id);
    return vehicle ?? null;
  }

  async create(input: NewVehicleInput): Promise<Vehicle> {
    const now = new Date().toISOString();
    const vehicle: Vehicle = { ...input, id: generateId(), createdAt: now, updatedAt: now };
    await this.db.vehicles.add(vehicle);
    return vehicle;
  }

  async update(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
    const existing = await this.db.vehicles.get(id);
    if (!existing) throw new Error(`Vehicle not found: ${id}`);
    const updated: Vehicle = { ...existing, ...input, updatedAt: new Date().toISOString() };
    await this.db.vehicles.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.vehicles.delete(id);
  }

  async replaceAll(vehicles: readonly Vehicle[]): Promise<void> {
    await this.db.transaction('rw', this.db.vehicles, async () => {
      await this.db.vehicles.clear();
      await this.db.vehicles.bulkAdd(vehicles as Vehicle[]);
    });
  }
}
