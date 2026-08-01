import { generateId } from '@compagnon-meca/domain';
import type {
  MaintenanceReminder,
  MaintenanceReminderRepository,
  NewMaintenanceReminderInput,
  UpdateMaintenanceReminderInput,
} from '@compagnon-meca/domain';
import { eq } from 'drizzle-orm';

import { chunked } from './chunked';
import { maintenanceReminders } from './schema';
import type { SqliteDatabase } from './sqlite-database';

type MaintenanceReminderRow = typeof maintenanceReminders.$inferSelect;

/**
 * SQLite gives back `null` for empty nullable columns; the domain type
 * uses `undefined` for absent optional fields. These two functions are
 * the only place that translation happens — same split as the other two
 * Drizzle repositories.
 */
function rowToReminder(row: MaintenanceReminderRow): MaintenanceReminder {
  return {
    id: row.id,
    vehicleId: row.vehicleId,
    kind: row.kind as MaintenanceReminder['kind'],
    status: row.status as MaintenanceReminder['status'],
    title: row.title,
    description: row.description ?? undefined,
    dueDate: row.dueDate,
    dueMileage: row.dueMileage ?? undefined,
    ruleKey: row.ruleKey ?? undefined,
    anchorRecordId: row.anchorRecordId ?? undefined,
    postponedCount: row.postponedCount,
    lastRemindedAt: row.lastRemindedAt ?? undefined,
    completedAt: row.completedAt ?? undefined,
    completedRecordId: row.completedRecordId ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function inputToRow(
  id: string,
  input: NewMaintenanceReminderInput | UpdateMaintenanceReminderInput,
  createdAt: string,
  updatedAt: string,
): MaintenanceReminderRow {
  return {
    id,
    vehicleId: input.vehicleId,
    kind: input.kind,
    status: input.status,
    title: input.title,
    description: input.description ?? null,
    dueDate: input.dueDate,
    dueMileage: input.dueMileage ?? null,
    ruleKey: input.ruleKey ?? null,
    anchorRecordId: input.anchorRecordId ?? null,
    postponedCount: input.postponedCount,
    lastRemindedAt: input.lastRemindedAt ?? null,
    completedAt: input.completedAt ?? null,
    completedRecordId: input.completedRecordId ?? null,
    createdAt,
    updatedAt,
  };
}

export class DrizzleMaintenanceReminderRepository implements MaintenanceReminderRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async listAll(): Promise<MaintenanceReminder[]> {
    const rows = await this.db.select().from(maintenanceReminders);
    return rows.map(rowToReminder);
  }

  async listByVehicle(vehicleId: string): Promise<MaintenanceReminder[]> {
    const rows = await this.db
      .select()
      .from(maintenanceReminders)
      .where(eq(maintenanceReminders.vehicleId, vehicleId));
    return rows.map(rowToReminder);
  }

  async getById(id: string): Promise<MaintenanceReminder | null> {
    const [row] = await this.db
      .select()
      .from(maintenanceReminders)
      .where(eq(maintenanceReminders.id, id));
    return row ? rowToReminder(row) : null;
  }

  async create(input: NewMaintenanceReminderInput): Promise<MaintenanceReminder> {
    const now = new Date().toISOString();
    const row = inputToRow(generateId(), input, now, now);
    await this.db.insert(maintenanceReminders).values(row);
    return rowToReminder(row);
  }

  async update(id: string, input: UpdateMaintenanceReminderInput): Promise<MaintenanceReminder> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`MaintenanceReminder not found: ${id}`);
    const row = inputToRow(id, input, existing.createdAt, new Date().toISOString());
    await this.db.update(maintenanceReminders).set(row).where(eq(maintenanceReminders.id, id));
    return rowToReminder(row);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(maintenanceReminders).where(eq(maintenanceReminders.id, id));
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.delete(maintenanceReminders).where(eq(maintenanceReminders.vehicleId, vehicleId));
  }

  async replaceAll(restored: readonly MaintenanceReminder[]): Promise<void> {
    await this.db.delete(maintenanceReminders);
    for (const chunk of chunked(restored)) {
      await this.db
        .insert(maintenanceReminders)
        .values(
          chunk.map((reminder) =>
            inputToRow(reminder.id, reminder, reminder.createdAt, reminder.updatedAt),
          ),
        );
    }
  }
}
