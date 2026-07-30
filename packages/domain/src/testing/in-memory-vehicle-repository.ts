import type { NewVehicleInput, UpdateVehicleInput, Vehicle } from '../entities/vehicle';
import { generateId } from '../logic/id';
import type { VehicleRepository } from '../repositories/vehicle-repository';

/**
 * Reference implementation used by the repository contract tests, and a
 * handy fake for UI-layer tests that don't want a real Dexie/Drizzle
 * instance.
 */
export class InMemoryVehicleRepository implements VehicleRepository {
  private readonly vehicles = new Map<string, Vehicle>();

  async list(): Promise<Vehicle[]> {
    return [...this.vehicles.values()];
  }

  async getById(id: string): Promise<Vehicle | null> {
    return this.vehicles.get(id) ?? null;
  }

  async create(input: NewVehicleInput): Promise<Vehicle> {
    const now = new Date().toISOString();
    const vehicle: Vehicle = { ...input, id: generateId(), createdAt: now, updatedAt: now };
    this.vehicles.set(vehicle.id, vehicle);
    return vehicle;
  }

  async update(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
    const existing = this.vehicles.get(id);
    if (!existing) throw new Error(`Vehicle not found: ${id}`);
    const updated: Vehicle = { ...existing, ...input, updatedAt: new Date().toISOString() };
    this.vehicles.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.vehicles.delete(id);
  }

  async replaceAll(vehicles: readonly Vehicle[]): Promise<void> {
    this.vehicles.clear();
    for (const vehicle of vehicles) this.vehicles.set(vehicle.id, vehicle);
  }
}
