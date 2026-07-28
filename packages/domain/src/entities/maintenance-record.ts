import type { z } from 'zod';

import type {
  MaintenanceRecordInput,
  maintenanceRecordSchema,
} from '../schemas/maintenance-record.schema';

export type { MaintenanceRecordInput } from '../schemas/maintenance-record.schema';
export type MaintenanceRecord = z.infer<typeof maintenanceRecordSchema>;

export type NewMaintenanceRecordInput = MaintenanceRecordInput;
export type UpdateMaintenanceRecordInput = MaintenanceRecordInput;
