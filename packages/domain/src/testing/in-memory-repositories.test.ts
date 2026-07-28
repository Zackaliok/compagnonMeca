import { describe, expect, it } from 'vitest';

import { InMemoryMaintenanceRecordRepository } from './in-memory-maintenance-record-repository';
import { InMemoryVehicleRepository } from './in-memory-vehicle-repository';
import {
  runMaintenanceRecordRepositoryContractTests,
  runVehicleRepositoryContractTests,
} from './repository-contract';

runVehicleRepositoryContractTests(() => new InMemoryVehicleRepository(), { describe, it, expect });
runMaintenanceRecordRepositoryContractTests(() => new InMemoryMaintenanceRecordRepository(), {
  describe,
  it,
  expect,
});
