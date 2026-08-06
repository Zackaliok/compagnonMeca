import { generateId } from '@compagnon-meca/domain';
import type {
  NewVehicleInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleRepository,
} from '@compagnon-meca/domain';
import { eq } from 'drizzle-orm';

import { chunked } from './chunked';
import { vehicles } from './schema';
import type { SqliteDatabase } from './sqlite-database';

type VehicleRow = typeof vehicles.$inferSelect;

/**
 * SQLite columns return `null` for empty nullable fields; the domain
 * `Vehicle` type uses `undefined` for absent optional fields (it's
 * `z.optional()`-derived). These two functions are the only place that
 * translation happens.
 */
function rowToVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    type: row.type as Vehicle['type'],
    make: row.make,
    model: row.model,
    nickname: row.nickname ?? undefined,
    year: row.year ?? undefined,
    registration: row.registration ?? undefined,
    currentMileage: row.currentMileage,
    photoUri: row.photoUri ?? undefined,
    notes: row.notes ?? undefined,
    engine: row.engine ?? undefined,
    oilGrade: row.oilGrade ?? undefined,
    insuranceUntil: row.insuranceUntil ?? undefined,
    // The enum columns are plain text in SQLite; the cast is where that
    // widening is paid back, and zod re-checks the values on every edit.
    engineType: (row.engineType as Vehicle['engineType']) ?? undefined,
    drivetrain: (row.drivetrain as Vehicle['drivetrain']) ?? undefined,
    fuel: (row.fuel as Vehicle['fuel']) ?? undefined,
    engineCycle: (row.engineCycle as Vehicle['engineCycle']) ?? undefined,
    gearbox: (row.gearbox as Vehicle['gearbox']) ?? undefined,
    cylinders: row.cylinders ?? undefined,
    powerKw: row.powerKw ?? undefined,
    torqueNm: row.torqueNm ?? undefined,
    doors: row.doors ?? undefined,
    seats: row.seats ?? undefined,
    wheelDiameterIn: row.wheelDiameterIn ?? undefined,
    // Rows written before the column existed read back as null.
    disabledRuleKeys: row.disabledRuleKeys ?? [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function inputToRow(
  id: string,
  input: NewVehicleInput | UpdateVehicleInput,
  createdAt: string,
  updatedAt: string,
): VehicleRow {
  return {
    id,
    type: input.type,
    make: input.make,
    model: input.model,
    nickname: input.nickname ?? null,
    year: input.year ?? null,
    registration: input.registration ?? null,
    currentMileage: input.currentMileage,
    photoUri: input.photoUri ?? null,
    notes: input.notes ?? null,
    engine: input.engine ?? null,
    oilGrade: input.oilGrade ?? null,
    insuranceUntil: input.insuranceUntil ?? null,
    engineType: input.engineType ?? null,
    drivetrain: input.drivetrain ?? null,
    fuel: input.fuel ?? null,
    engineCycle: input.engineCycle ?? null,
    gearbox: input.gearbox ?? null,
    cylinders: input.cylinders ?? null,
    powerKw: input.powerKw ?? null,
    torqueNm: input.torqueNm ?? null,
    doors: input.doors ?? null,
    seats: input.seats ?? null,
    wheelDiameterIn: input.wheelDiameterIn ?? null,
    disabledRuleKeys: input.disabledRuleKeys ?? [],
    createdAt,
    updatedAt,
  };
}

export class DrizzleVehicleRepository implements VehicleRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async list(): Promise<Vehicle[]> {
    const rows = await this.db.select().from(vehicles);
    return rows.map(rowToVehicle);
  }

  async getById(id: string): Promise<Vehicle | null> {
    const [row] = await this.db.select().from(vehicles).where(eq(vehicles.id, id));
    return row ? rowToVehicle(row) : null;
  }

  async create(input: NewVehicleInput): Promise<Vehicle> {
    const now = new Date().toISOString();
    const row = inputToRow(generateId(), input, now, now);
    await this.db.insert(vehicles).values(row);
    return rowToVehicle(row);
  }

  async update(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`Vehicle not found: ${id}`);
    const row = inputToRow(id, input, existing.createdAt, new Date().toISOString());
    await this.db.update(vehicles).set(row).where(eq(vehicles.id, id));
    return rowToVehicle(row);
  }

  async replaceAll(restored: readonly Vehicle[]): Promise<void> {
    await this.db.delete(vehicles);
    for (const chunk of chunked(restored)) {
      await this.db
        .insert(vehicles)
        .values(
          chunk.map((vehicle) =>
            inputToRow(vehicle.id, vehicle, vehicle.createdAt, vehicle.updatedAt),
          ),
        );
    }
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(vehicles).where(eq(vehicles.id, id));
  }
}
