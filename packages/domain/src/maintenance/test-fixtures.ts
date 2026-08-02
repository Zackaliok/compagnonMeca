import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { MaintenanceReminder } from '../entities/maintenance-reminder';
import type { Vehicle } from '../entities/vehicle';

/**
 * Builders for the planning tests. Not exported from the package: the
 * public test helpers live in `src/testing/`, this is only here to keep
 * the suites below readable.
 */

export function makeVehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'vehicle-1',
    type: 'motorcycle',
    make: 'Suzuki',
    model: 'SV650S',
    currentMileage: 32000,
    disabledRuleKeys: [],
    createdAt: '2026-01-01T09:00:00.000Z',
    updatedAt: '2026-01-01T09:00:00.000Z',
    ...overrides,
  };
}

export function makeRecord(overrides: Partial<MaintenanceRecord> = {}): MaintenanceRecord {
  return {
    id: 'record-1',
    vehicleId: 'vehicle-1',
    date: '2026-01-10',
    mileageAtService: 30000,
    title: 'Vidange',
    attachments: [],
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
    ...overrides,
  };
}

export function makeReminder(overrides: Partial<MaintenanceReminder> = {}): MaintenanceReminder {
  return {
    id: 'reminder-1',
    vehicleId: 'vehicle-1',
    kind: 'milestone',
    status: 'pending',
    title: 'Vidange + filtre à huile',
    dueDate: '2026-06-01',
    postponedCount: 0,
    // Well before the dates the suites use as "today", so a fixture is
    // never mistaken for a milestone that has only just appeared.
    createdAt: '2026-01-01T09:00:00.000Z',
    updatedAt: '2026-01-01T09:00:00.000Z',
    ...overrides,
  };
}
