import type {
  MaintenanceReminder,
  NewMaintenanceReminderInput,
  UpdateMaintenanceReminderInput,
} from '../entities/maintenance-reminder';
import { generateId } from '../logic/id';
import type { MaintenanceReminderRepository } from '../repositories/maintenance-reminder-repository';

export class InMemoryMaintenanceReminderRepository implements MaintenanceReminderRepository {
  private readonly reminders = new Map<string, MaintenanceReminder>();

  async listAll(): Promise<MaintenanceReminder[]> {
    return [...this.reminders.values()];
  }

  async listByVehicle(vehicleId: string): Promise<MaintenanceReminder[]> {
    return [...this.reminders.values()].filter((reminder) => reminder.vehicleId === vehicleId);
  }

  async getById(id: string): Promise<MaintenanceReminder | null> {
    return this.reminders.get(id) ?? null;
  }

  async create(input: NewMaintenanceReminderInput): Promise<MaintenanceReminder> {
    const now = new Date().toISOString();
    const reminder: MaintenanceReminder = {
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    this.reminders.set(reminder.id, reminder);
    return reminder;
  }

  async update(id: string, input: UpdateMaintenanceReminderInput): Promise<MaintenanceReminder> {
    const existing = this.reminders.get(id);
    if (!existing) throw new Error(`MaintenanceReminder not found: ${id}`);
    const updated: MaintenanceReminder = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.reminders.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.reminders.delete(id);
  }

  async deleteByVehicle(vehicleId: string): Promise<void> {
    for (const [id, reminder] of this.reminders) {
      if (reminder.vehicleId === vehicleId) this.reminders.delete(id);
    }
  }

  async replaceAll(reminders: readonly MaintenanceReminder[]): Promise<void> {
    this.reminders.clear();
    for (const reminder of reminders) this.reminders.set(reminder.id, reminder);
  }
}
