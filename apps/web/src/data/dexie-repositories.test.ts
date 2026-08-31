import {
  runBluetoothDeviceLinkRepositoryContractTests,
  runMaintenanceRecordRepositoryContractTests,
  runMaintenanceReminderRepositoryContractTests,
  runTechnicalInspectionRepositoryContractTests,
  runTripRepositoryContractTests,
  runVehicleRepositoryContractTests,
} from '@compagnon-meca/domain/testing';
import { describe, expect, it } from 'vitest';

import { DexieBluetoothDeviceLinkRepository } from './dexie-bluetooth-device-link-repository';
import { createDb } from './dexie-db';
import { DexieMaintenanceRecordRepository } from './dexie-maintenance-record-repository';
import { DexieMaintenanceReminderRepository } from './dexie-maintenance-reminder-repository';
import { DexieTechnicalInspectionRepository } from './dexie-technical-inspection-repository';
import { DexieTripRepository } from './dexie-trip-repository';
import { DexieVehicleRepository } from './dexie-vehicle-repository';

let dbCounter = 0;
// Each contract test creates a fresh, uniquely-named database so tests
// never see another test's data.
const nextDb = () => createDb(`test-db-${dbCounter++}`);

runVehicleRepositoryContractTests(() => new DexieVehicleRepository(nextDb()), {
  describe,
  it,
  expect,
});
runMaintenanceRecordRepositoryContractTests(() => new DexieMaintenanceRecordRepository(nextDb()), {
  describe,
  it,
  expect,
});
runMaintenanceReminderRepositoryContractTests(
  () => new DexieMaintenanceReminderRepository(nextDb()),
  { describe, it, expect },
);
runTechnicalInspectionRepositoryContractTests(
  () => new DexieTechnicalInspectionRepository(nextDb()),
  { describe, it, expect },
);
runBluetoothDeviceLinkRepositoryContractTests(
  () => new DexieBluetoothDeviceLinkRepository(nextDb()),
  { describe, it, expect },
);
runTripRepositoryContractTests(() => new DexieTripRepository(nextDb()), { describe, it, expect });
