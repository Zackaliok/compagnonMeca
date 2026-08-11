import { index, sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';
import type { Attachment, InspectionDefect } from '@compagnon-meca/domain';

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
  engine: text('engine'),
  oilGrade: text('oil_grade'),
  insuranceUntil: text('insurance_until'),
  // Informations avancées. All nullable: they're optional in the domain, and
  // every vehicle saved before they existed reads back as "not filled in".
  // The enums are plain text rather than a CHECK constraint — zod already
  // guards the values on the way in, and a constraint here would turn adding
  // a fuel type into a table rebuild.
  engineType: text('engine_type'),
  drivetrain: text('drivetrain'),
  fuel: text('fuel'),
  engineCycle: text('engine_cycle'),
  cylinders: integer('cylinders'),
  powerKw: real('power_kw'),
  torqueNm: real('torque_nm'),
  gearbox: text('gearbox'),
  doors: integer('doors'),
  seats: integer('seats'),
  wheelDiameterIn: real('wheel_diameter_in'),
  // JSON-serialized like `maintenance_records.attachments`: a handful of
  // strings per vehicle, never queried on their own. The default matters
  // — SQLite refuses to add a NOT NULL column without one to a table that
  // already has rows, which is every existing install.
  disabledRuleKeys: text('disabled_rule_keys', { mode: 'json' })
    .notNull()
    .$type<string[]>()
    .default([]),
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

/**
 * Entretiens à venir: the ones the user planned on a date, and the jalons
 * the planning engine projects. `vehicle_id` and `due_date` are indexed
 * because every screen reads them either per vehicle or in date order.
 */
export const maintenanceReminders = sqliteTable(
  'maintenance_reminders',
  {
    id: text('id').primaryKey(),
    vehicleId: text('vehicle_id').notNull(),
    kind: text('kind').notNull(),
    status: text('status').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    dueDate: text('due_date').notNull(),
    dueMileage: real('due_mileage'),
    ruleKey: text('rule_key'),
    anchorRecordId: text('anchor_record_id'),
    postponedCount: integer('postponed_count').notNull(),
    lastRemindedAt: text('last_reminded_at'),
    completedAt: text('completed_at'),
    completedRecordId: text('completed_record_id'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  // Drizzle 0.36 takes the extra config as an object, not the array form
  // the newer docs show.
  (table) => ({
    vehicleIdIdx: index('maintenance_reminders_vehicle_id_idx').on(table.vehicleId),
    dueDateIdx: index('maintenance_reminders_due_date_idx').on(table.dueDate),
  }),
);

/**
 * Les contrôles techniques. `defects` est sérialisé en JSON comme les
 * pièces jointes : une poignée de lignes par contrôle, jamais interrogées
 * pour elles-mêmes, et une table dédiée coûterait une jointure à chaque
 * lecture pour rien.
 *
 * `vehicle_id` est indexé parce que la fiche véhicule les lit toujours
 * par véhicule, et `date` parce que l'ordre chronologique est le seul dans
 * lequel elles se lisent.
 */
export const technicalInspections = sqliteTable(
  'technical_inspections',
  {
    id: text('id').primaryKey(),
    vehicleId: text('vehicle_id').notNull(),
    date: text('date').notNull(),
    kind: text('kind').notNull(),
    result: text('result').notNull(),
    mileage: real('mileage').notNull(),
    centerName: text('center_name'),
    reportNumber: text('report_number'),
    cost: real('cost'),
    validUntil: text('valid_until'),
    counterVisitBefore: text('counter_visit_before'),
    notes: text('notes'),
    defects: text('defects', { mode: 'json' }).notNull().$type<InspectionDefect[]>(),
    attachments: text('attachments', { mode: 'json' }).notNull().$type<Attachment[]>(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  // Drizzle 0.36 takes the extra config as an object, not the array form
  // the newer docs show.
  (table) => ({
    vehicleIdIdx: index('technical_inspections_vehicle_id_idx').on(table.vehicleId),
    dateIdx: index('technical_inspections_date_idx').on(table.date),
  }),
);
