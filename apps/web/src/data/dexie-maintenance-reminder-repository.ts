import { generateId } from '@compagnon-meca/domain';
import type {
  MaintenanceReminder,
  MaintenanceReminderRepository,
  NewMaintenanceReminderInput,
  UpdateMaintenanceReminderInput,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

export class DexieMaintenanceReminderRepository implements MaintenanceReminderRepository {
  constructor(private readonly db: CompagnonMecaDb) {}

  async listAll(): Promise<MaintenanceReminder[]> {
    return this.db.maintenanceReminders.toArray();
  }

  async listByVehicle(vehicleId: string): Promise<MaintenanceReminder[]> {
    return this.db.maintenanceReminders.where('vehicleId').equals(vehicleId).toArray();
  }

  async getById(id: string): Promise<MaintenanceReminder | null> {
    const reminder = await this.db.maintenanceReminders.get(id);
    return reminder ?? null;
  }

  async create(input: NewMaintenanceReminderInput): Promise<MaintenanceReminder> {
    const now = new Date().toISOString();
    const reminder: MaintenanceReminder = {
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.maintenanceReminders.add(reminder);
    return reminder;
  }

  async update(id: string, input: UpdateMaintenanceReminderInput): Promise<MaintenanceReminder> {
    const existing = await this.db.maintenanceReminders.get(id);
    if (!existing) throw new Error(`MaintenanceReminder not found: ${id}`);
    const updated: MaintenanceReminder = {
      ...existing,
      ...input,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    await this.db.maintenanceReminders.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.maintenanceReminders.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    await this.db.maintenanceReminders.where('vehicleId').equals(vehicleId).delete();
  }

  async replaceAll(reminders: readonly MaintenanceReminder[]): Promise<void> {
    await this.db.transaction('rw', this.db.maintenanceReminders, async () => {
      await this.db.maintenanceReminders.clear();
      await this.db.maintenanceReminders.bulkAdd(reminders as MaintenanceReminder[]);
    });
  }
}
