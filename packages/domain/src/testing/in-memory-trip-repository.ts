import type { NewTripInput, Trip, UpdateTripInput } from '../entities/trip';
import { generateId } from '../logic/id';
import type { TripRepository } from '../repositories/trip-repository';

export class InMemoryTripRepository implements TripRepository {
  private readonly trips = new Map<string, Trip>();

  async listAll(): Promise<Trip[]> {
    return [...this.trips.values()];
  }

  async listByVehicle(vehicleId: string): Promise<Trip[]> {
    return [...this.trips.values()].filter((trip) => trip.vehicleId === vehicleId);
  }

  async listActive(): Promise<Trip[]> {
    return [...this.trips.values()].filter((trip) => trip.status === 'active');
  }

  async listPending(): Promise<Trip[]> {
    return [...this.trips.values()].filter((trip) => trip.status === 'pending');
  }

  async getById(id: string): Promise<Trip | null> {
    return this.trips.get(id) ?? null;
  }

  async create(input: NewTripInput): Promise<Trip> {
    const now = new Date().toISOString();
    const trip: Trip = { ...input, id: generateId(), createdAt: now, updatedAt: now };
    this.trips.set(trip.id, trip);
    return trip;
  }

  async update(id: string, input: UpdateTripInput): Promise<Trip> {
    const existing = this.trips.get(id);
    if (!existing) throw new Error(`Trip not found: ${id}`);
    const updated: Trip = { ...existing, ...input, updatedAt: new Date().toISOString() };
    this.trips.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.trips.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    for (const trip of this.trips.values()) {
      if (trip.vehicleId === vehicleId) this.trips.delete(trip.id);
    }
  }

  async replaceAll(trips: readonly Trip[]): Promise<void> {
    this.trips.clear();
    for (const trip of trips) this.trips.set(trip.id, trip);
  }
}
