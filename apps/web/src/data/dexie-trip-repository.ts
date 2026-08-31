import { generateId } from '@compagnon-meca/domain';
import type { NewTripInput, Trip, TripRepository, UpdateTripInput } from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

export class DexieTripRepository implements TripRepository {
  constructor(private readonly db: CompagnonMecaDb) {}

  async listAll(): Promise<Trip[]> {
    return this.db.trips.toArray();
  }

  async listByVehicle(vehicleId: string): Promise<Trip[]> {
    return this.db.trips.where('vehicleId').equals(vehicleId).toArray();
  }

  async listActive(): Promise<Trip[]> {
    return this.db.trips.where('status').equals('active').toArray();
  }

  async listPending(): Promise<Trip[]> {
    return this.db.trips.where('status').equals('pending').toArray();
  }

  async getById(id: string): Promise<Trip | null> {
    return (await this.db.trips.get(id)) ?? null;
  }

  async create(input: NewTripInput): Promise<Trip> {
    const now = new Date().toISOString();
    const trip: Trip = { ...input, id: generateId(), createdAt: now, updatedAt: now };
    await this.db.trips.add(trip);
    return trip;
  }

  async update(id: string, input: UpdateTripInput): Promise<Trip> {
    const existing = await this.db.trips.get(id);
    if (!existing) throw new Error(`Trip not found: ${id}`);
    const updated: Trip = {
      ...existing,
      ...input,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    await this.db.trips.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.trips.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.trips.where('vehicleId').equals(vehicleId).delete();
  }

  async replaceAll(trips: readonly Trip[]): Promise<void> {
    await this.db.transaction('rw', this.db.trips, async () => {
      await this.db.trips.clear();
      await this.db.trips.bulkAdd(trips as Trip[]);
    });
  }
}
