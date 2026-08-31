import { describe, expect, it } from 'vitest';

import { InMemoryMaintenanceRecordRepository } from './in-memory-maintenance-record-repository';
import { InMemoryMaintenanceReminderRepository } from './in-memory-maintenance-reminder-repository';
import { InMemoryTechnicalInspectionRepository } from './in-memory-technical-inspection-repository';
import { InMemoryVehicleRepository } from './in-memory-vehicle-repository';
import {
  runMaintenanceRecordRepositoryContractTests,
  runMaintenanceReminderRepositoryContractTests,
  runTechnicalInspectionRepositoryContractTests,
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
