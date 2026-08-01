import { generateId } from '@compagnon-meca/domain';
import type {
  MaintenanceRecord,
  MaintenanceRecordRepository,
  NewMaintenanceRecordInput,
  UpdateMaintenanceRecordInput,
} from '@compagnon-meca/domain';
import { eq } from 'drizzle-orm';

import { chunked } from './chunked';
import { maintenanceRecords } from './schema';
import type { SqliteDatabase } from './sqlite-database';

type MaintenanceRecordRow = typeof maintenanceRecords.$inferSelect;

function rowToRecord(row: MaintenanceRecordRow): MaintenanceRecord {
  return {
    id: row.id,
    vehicleId: row.vehicleId,
    date: row.date,
    mileageAtService: row.mileageAtService,
    title: row.title,
    description: row.description ?? undefined,
    cost: row.cost ?? undefined,
    attachments: row.attachments,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function inputToRow(
  id: string,
  input: NewMaintenanceRecordInput | UpdateMaintenanceRecordInput,
  createdAt: string,
  updatedAt: string,
): MaintenanceRecordRow {
  return {
    id,
    vehicleId: input.vehicleId,
    date: input.date,
    mileageAtService: input.mileageAtService,
    title: input.title,
    description: input.description ?? null,
    cost: input.cost ?? null,
    attachments: input.attachments,
    createdAt,
    updatedAt,
  };
}

export class DrizzleMaintenanceRecordRepository implements MaintenanceRecordRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async listAll(): Promise<MaintenanceRecord[]> {
    const rows = await this.db.select().from(maintenanceRecords);
    return rows.map(rowToRecord);
  }

  async listByVehicle(vehicleId: string): Promise<MaintenanceRecord[]> {
    const rows = await this.db
      .select()
      .from(maintenanceRecords)
      .where(eq(maintenanceRecords.vehicleId, vehicleId));
    return rows.map(rowToRecord);
  }

  async getById(id: string): Promise<MaintenanceRecord | null> {
    const [row] = await this.db
      .select()
      .from(maintenanceRecords)
      .where(eq(maintenanceRecords.id, id));
    return row ? rowToRecord(row) : null;
  }

  async create(input: NewMaintenanceRecordInput): Promise<MaintenanceRecord> {
    const now = new Date().toISOString();
    const row = inputToRow(generateId(), input, now, now);
    await this.db.insert(maintenanceRecords).values(row);
    return rowToRecord(row);
  }

  async update(id: string, input: UpdateMaintenanceRecordInput): Promise<MaintenanceRecord> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`MaintenanceRecord not found: ${id}`);
    const row = inputToRow(id, input, existing.createdAt, new Date().toISOString());
    await this.db.update(maintenanceRecords).set(row).where(eq(maintenanceRecords.id, id));
    return rowToRecord(row);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(maintenanceRecords).where(eq(maintenanceRecords.id, id));
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.delete(maintenanceRecords).where(eq(maintenanceRecords.vehicleId, vehicleId));
  }

  async replaceAll(restored: readonly MaintenanceRecord[]): Promise<void> {
    await this.db.delete(maintenanceRecords);
    for (const chunk of chunked(restored)) {
      await this.db
        .insert(maintenanceRecords)
        .values(
          chunk.map((record) => inputToRow(record.id, record, record.createdAt, record.updatedAt)),
        );
    }
  }
}
