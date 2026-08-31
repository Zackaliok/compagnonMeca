import { describe, expect, it } from 'vitest';

import { InMemoryBluetoothDeviceLinkRepository } from './in-memory-bluetooth-device-link-repository';
import { InMemoryMaintenanceRecordRepository } from './in-memory-maintenance-record-repository';
import { InMemoryMaintenanceReminderRepository } from './in-memory-maintenance-reminder-repository';
import { InMemoryTechnicalInspectionRepository } from './in-memory-technical-inspection-repository';
import { InMemoryTripRepository } from './in-memory-trip-repository';
import { InMemoryVehicleRepository } from './in-memory-vehicle-repository';
import {
  runBluetoothDeviceLinkRepositoryContractTests,
  runMaintenanceRecordRepositoryContractTests,
  runMaintenanceReminderRepositoryContractTests,
  runTechnicalInspectionRepositoryContractTests,
  runTripRepositoryContractTests,
  runVehicleRepositoryContractTests,
} from './repository-contract';

runVehicleRepositoryContractTests(() => new InMemoryVehicleRepository(), { describe, it, expect });
runMaintenanceRecordRepositoryContractTests(() => new InMemoryMaintenanceRecordRepository(), {
  describe,
  it,
  expect,
});
runMaintenanceReminderRepositoryContractTests(() => new InMemoryMaintenanceReminderRepository(), {
  describe,
  it,
  expect,
});
runTechnicalInspectionRepositoryContractTests(() => new InMemoryTechnicalInspectionRepository(), {
  describe,
  it,
  expect,
});
runBluetoothDeviceLinkRepositoryContractTests(() => new InMemoryBluetoothDeviceLinkRepository(), {
  describe,
  it,
  expect,
});
runTripRepositoryContractTests(() => new InMemoryTripRepository(), { describe, it, expect });
