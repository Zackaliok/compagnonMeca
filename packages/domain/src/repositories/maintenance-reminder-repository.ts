import type {
  MaintenanceReminder,
  NewMaintenanceReminderInput,
  UpdateMaintenanceReminderInput,
} from '../entities/maintenance-reminder';

export interface MaintenanceReminderRepository {
  /**
   * Every reminder of the whole fleet. Unlike maintenance records — always
   * read one vehicle at a time, from that vehicle's screen — reminders are
   * mostly consumed fleet-wide (the calendar, the dashboard, the launch
   * briefing), and doing that as one read per vehicle would be a query
   * fan-out for no reason.
   */
  listAll(): Promise<MaintenanceReminder[]>;
  listByVehicle(vehicleId: string): Promise<MaintenanceReminder[]>;
  getById(id: string): Promise<MaintenanceReminder | null>;
  create(input: NewMaintenanceReminderInput): Promise<MaintenanceReminder>;
  update(id: string, input: UpdateMaintenanceReminderInput): Promise<MaintenanceReminder>;
  delete(id: string): Promise<void>;
  /** Called when a vehicle is deleted, to cascade-delete its reminders. */
  deleteByVehicle(vehicleId: string): Promise<void>;
  /**
   * Wipes the collection and writes these reminders as-is, ids and
   * timestamps included. Only used by backup restore.
   */
  replaceAll(reminders: readonly MaintenanceReminder[]): Promise<void>;
}
