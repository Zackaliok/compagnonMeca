import {
  runBluetoothDeviceLinkRepositoryContractTests,
  runMaintenanceRecordRepositoryContractTests,
  runMaintenanceReminderRepositoryContractTests,
  runTechnicalInspectionRepositoryContractTests,
  runTripRepositoryContractTests,
  runVehicleRepositoryContractTests,
} from '@compagnon-meca/domain/testing';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';

import { DrizzleBluetoothDeviceLinkRepository } from './drizzle-bluetooth-device-link-repository';
import { DrizzleMaintenanceRecordRepository } from './drizzle-maintenance-record-repository';
import { DrizzleMaintenanceReminderRepository } from './drizzle-maintenance-reminder-repository';
import { DrizzleTechnicalInspectionRepository } from './drizzle-technical-inspection-repository';
import { DrizzleTripRepository } from './drizzle-trip-repository';
import { DrizzleVehicleRepository } from './drizzle-vehicle-repository';
import * as schema from './schema';
import type { SqliteDatabase } from './sqlite-database';

/**
 * Uses the better-sqlite3 driver (not expo-sqlite) so the repository
 * contract suite runs in plain Node without a device/simulator, against
 * the exact same schema and generated migrations expo-sqlite uses
 * on-device — validating the Drizzle schema, not the driver.
 */
function makeDb(): SqliteDatabase {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: './src/data/migrations' });
  return db;
}

runVehicleRepositoryContractTests(() => new DrizzleVehicleRepository(makeDb()), {
  describe,
  it,
  expect,
});
runMaintenanceRecordRepositoryContractTests(
  () => new DrizzleMaintenanceRecordRepository(makeDb()),
  {
    describe,
    it,
    expect,
  },
);
runMaintenanceReminderRepositoryContractTests(
  () => new DrizzleMaintenanceReminderRepository(makeDb()),
  {
    describe,
    it,
    expect,
  },
);
runTechnicalInspectionRepositoryContractTests(
  () => new DrizzleTechnicalInspectionRepository(makeDb()),
  {
    describe,
    it,
    expect,
  },
);
runBluetoothDeviceLinkRepositoryContractTests(
  () => new DrizzleBluetoothDeviceLinkRepository(makeDb()),
  {
    describe,
    it,
    expect,
  },
);
runTripRepositoryContractTests(() => new DrizzleTripRepository(makeDb()), {
  describe,
  it,
  expect,
});
