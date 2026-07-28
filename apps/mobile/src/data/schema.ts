import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';
import type { Attachment } from '@compagnon-meca/domain';

/**
 * Drizzle schema mirroring the domain entities. Kept driver-agnostic
 * (sqlite-core) so the exact same schema is used both by the real
 * expo-sqlite driver on-device and by the better-sqlite3 driver the
 * repository contract tests run against in Node.
 */
export const vehicles = sqliteTable('vehicles', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  make: text('make').notNull(),
  model: text('model').notNull(),
  nickname: text('nickname'),
  year: integer('year'),
  registration: text('registration'),
  currentMileage: real('current_mileage').notNull(),
  photoUri: text('photo_uri'),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const maintenanceRecords = sqliteTable('maintenance_records', {
  id: text('id').primaryKey(),
  vehicleId: text('vehicle_id').notNull(),
  date: text('date').notNull(),
  mileageAtService: real('mileage_at_service').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  cost: real('cost'),
  // Stored as a JSON-serialized array; attachments are few per record and
  // never queried on their own, so a dedicated table would be overhead
  // without benefit for v1.
  attachments: text('attachments', { mode: 'json' }).notNull().$type<Attachment[]>(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
