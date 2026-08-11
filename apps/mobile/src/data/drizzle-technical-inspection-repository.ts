import { generateId } from '@compagnon-meca/domain';
import type {
  NewTechnicalInspectionInput,
  TechnicalInspection,
  TechnicalInspectionRepository,
  UpdateTechnicalInspectionInput,
} from '@compagnon-meca/domain';
import { eq } from 'drizzle-orm';

import { chunked } from './chunked';
import { technicalInspections } from './schema';
import type { SqliteDatabase } from './sqlite-database';

type TechnicalInspectionRow = typeof technicalInspections.$inferSelect;

function rowToInspection(row: TechnicalInspectionRow): TechnicalInspection {
  return {
    id: row.id,
    vehicleId: row.vehicleId,
    date: row.date,
    kind: row.kind as TechnicalInspection['kind'],
    result: row.result as TechnicalInspection['result'],
    mileage: row.mileage,
    centerName: row.centerName ?? undefined,
    reportNumber: row.reportNumber ?? undefined,
    cost: row.cost ?? undefined,
    validUntil: row.validUntil ?? undefined,
    counterVisitBefore: row.counterVisitBefore ?? undefined,
    notes: row.notes ?? undefined,
    defects: row.defects,
    attachments: row.attachments,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function inputToRow(
  id: string,
  input: NewTechnicalInspectionInput | UpdateTechnicalInspectionInput,
  createdAt: string,
  updatedAt: string,
): TechnicalInspectionRow {
  return {
    id,
    vehicleId: input.vehicleId,
    date: input.date,
    kind: input.kind,
    result: input.result,
    mileage: input.mileage,
    centerName: input.centerName ?? null,
    reportNumber: input.reportNumber ?? null,
    cost: input.cost ?? null,
    validUntil: input.validUntil ?? null,
    counterVisitBefore: input.counterVisitBefore ?? null,
    notes: input.notes ?? null,
    defects: input.defects,
    attachments: input.attachments,
    createdAt,
    updatedAt,
  };
}

export class DrizzleTechnicalInspectionRepository implements TechnicalInspectionRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async listAll(): Promise<TechnicalInspection[]> {
    const rows = await this.db.select().from(technicalInspections);
    return rows.map(rowToInspection);
  }

  async listByVehicle(vehicleId: string): Promise<TechnicalInspection[]> {
    const rows = await this.db
      .select()
      .from(technicalInspections)
      .where(eq(technicalInspections.vehicleId, vehicleId));
    return rows.map(rowToInspection);
  }

  async getById(id: string): Promise<TechnicalInspection | null> {
    const [row] = await this.db
      .select()
      .from(technicalInspections)
      .where(eq(technicalInspections.id, id));
    return row ? rowToInspection(row) : null;
  }

  async create(input: NewTechnicalInspectionInput): Promise<TechnicalInspection> {
    const now = new Date().toISOString();
    const row = inputToRow(generateId(), input, now, now);
    await this.db.insert(technicalInspections).values(row);
    return rowToInspection(row);
  }

  async update(id: string, input: UpdateTechnicalInspectionInput): Promise<TechnicalInspection> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`TechnicalInspection not found: ${id}`);
    const row = inputToRow(id, input, existing.createdAt, new Date().toISOString());
    await this.db.update(technicalInspections).set(row).where(eq(technicalInspections.id, id));
    return rowToInspection(row);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(technicalInspections).where(eq(technicalInspections.id, id));
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.delete(technicalInspections).where(eq(technicalInspections.vehicleId, vehicleId));
  }

  async replaceAll(restored: readonly TechnicalInspection[]): Promise<void> {
    await this.db.delete(technicalInspections);
    for (const chunk of chunked(restored)) {
      await this.db
        .insert(technicalInspections)
        .values(
          chunk.map((inspection) =>
            inputToRow(inspection.id, inspection, inspection.createdAt, inspection.updatedAt),
          ),
        );
    }
  }
}
