import type { NewVehicleInput, UpdateVehicleInput, Vehicle } from '../entities/vehicle';

/**
 * The seam a future backend plugs into. UI hooks depend only on this
 * interface, never on the concrete storage engine (Dexie on web, Drizzle
 * on mobile) — swapping in a `RemoteVehicleRepository` later only means
 * changing the one place each app instantiates its repository.
 */
export interface VehicleRepository {
  list(): Promise<Vehicle[]>;
  getById(id: string): Promise<Vehicle | null>;
  create(input: NewVehicleInput): Promise<Vehicle>;
  update(id: string, input: UpdateVehicleInput): Promise<Vehicle>;
  delete(id: string): Promise<void>;
  /**
   * Wipes the collection and writes these vehicles as-is, ids and
   * timestamps included. Only used by backup restore — regular creation
   * goes through `create()`, which generates them.
   */
  replaceAll(vehicles: readonly Vehicle[]): Promise<void>;
}
