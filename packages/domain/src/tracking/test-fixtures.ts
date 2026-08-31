import type { BluetoothDeviceLink } from '../entities/bluetooth-device-link';
import type { Trip } from '../entities/trip';
import type { Vehicle } from '../entities/vehicle';

/**
 * Builders for the tracking suites, like `maintenance/test-fixtures.ts`
 * and for the same reason: not part of the package's API, just here to
 * keep the tests below readable.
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

export function makeLink(overrides: Partial<BluetoothDeviceLink> = {}): BluetoothDeviceLink {
  return {
    id: 'link-1',
    address: 'AA:BB:CC:DD:EE:FF',
    name: 'Cardo PACKTALK',
    vehicleIds: ['vehicle-1'],
    autoTrack: true,
    createdAt: '2026-01-01T09:00:00.000Z',
    updatedAt: '2026-01-01T09:00:00.000Z',
    ...overrides,
  };
}

export function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 'trip-1',
    deviceAddress: 'AA:BB:CC:DD:EE:FF',
    deviceName: 'Cardo PACKTALK',
    vehicleId: null,
    candidateVehicleIds: ['vehicle-1'],
    startedAt: '2026-04-12T08:00:00.000Z',
    distanceKm: 12.4,
    status: 'active',
    source: 'bluetooth',
    createdAt: '2026-04-12T08:00:00.000Z',
    updatedAt: '2026-04-12T08:00:00.000Z',
    ...overrides,
  };
}
