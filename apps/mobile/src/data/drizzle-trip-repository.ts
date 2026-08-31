import { generateId } from '@compagnon-meca/domain';
import type { NewTripInput, Trip, TripRepository, UpdateTripInput } from '@compagnon-meca/domain';
import { eq } from 'drizzle-orm';

import { chunked } from './chunked';
import { trips } from './schema';
import type { SqliteDatabase } from './sqlite-database';

type TripRow = typeof trips.$inferSelect;

function rowToTrip(row: TripRow): Trip {
  return {
    id: row.id,
    deviceAddress: row.deviceAddress,
    deviceName: row.deviceName ?? undefined,
    // `null` ici est une vraie valeur du domaine — « on ne sait pas
    // encore » — et non l'absence d'un champ optionnel.
    vehicleId: row.vehicleId,
    candidateVehicleIds: row.candidateVehicleIds,
    startedAt: row.startedAt,
    endedAt: row.endedAt ?? undefined,
    distanceKm: row.distanceKm,
    status: row.status as Trip['status'],
    source: row.source as Trip['source'],
    appliedMileage: row.appliedMileage ?? undefined,
    attributedAt: row.attributedAt ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function inputToRow(
  id: string,
  input: NewTripInput | UpdateTripInput,
  createdAt: string,
  updatedAt: string,
): TripRow {
  return {
    id,
    deviceAddress: input.deviceAddress,
    deviceName: input.deviceName ?? null,
    vehicleId: input.vehicleId,
    candidateVehicleIds: [...input.candidateVehicleIds],
    startedAt: input.startedAt,
    endedAt: input.endedAt ?? null,
    distanceKm: input.distanceKm,
    status: input.status,
    source: input.source,
    appliedMileage: input.appliedMileage ?? null,
    attributedAt: input.attributedAt ?? null,
    notes: input.notes ?? null,
    createdAt,
    updatedAt,
  };
}

export class DrizzleTripRepository implements TripRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async listAll(): Promise<Trip[]> {
    const rows = await this.db.select().from(trips);
    return rows.map(rowToTrip);
  }

  async listByVehicle(vehicleId: string): Promise<Trip[]> {
    const rows = await this.db.select().from(trips).where(eq(trips.vehicleId, vehicleId));
    return rows.map(rowToTrip);
  }

  async listActive(): Promise<Trip[]> {
    const rows = await this.db.select().from(trips).where(eq(trips.status, 'active'));
    return rows.map(rowToTrip);
  }

  async listPending(): Promise<Trip[]> {
    const rows = await this.db.select().from(trips).where(eq(trips.status, 'pending'));
    return rows.map(rowToTrip);
  }

  async getById(id: string): Promise<Trip | null> {
    const [row] = await this.db.select().from(trips).where(eq(trips.id, id));
    return row ? rowToTrip(row) : null;
  }

  async create(input: NewTripInput): Promise<Trip> {
    const now = new Date().toISOString();
    const row = inputToRow(generateId(), input, now, now);
    await this.db.insert(trips).values(row);
    return rowToTrip(row);
  }

  async update(id: string, input: UpdateTripInput): Promise<Trip> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`Trip not found: ${id}`);
    const row = inputToRow(id, input, existing.createdAt, new Date().toISOString());
    await this.db.update(trips).set(row).where(eq(trips.id, id));
    return rowToTrip(row);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(trips).where(eq(trips.id, id));
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.delete(trips).where(eq(trips.vehicleId, vehicleId));
  }

  async replaceAll(restored: readonly Trip[]): Promise<void> {
    await this.db.delete(trips);
    for (const chunk of chunked(restored)) {
      await this.db
        .insert(trips)
        .values(chunk.map((trip) => inputToRow(trip.id, trip, trip.createdAt, trip.updatedAt)));
    }
  }
}
