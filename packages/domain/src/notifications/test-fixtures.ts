import type { TechnicalInspection } from '../entities/technical-inspection';

/**
 * Builders for the notification suites. Not exported from the package —
 * the vehicle/record/reminder builders live in `maintenance/test-fixtures`
 * and are reused here; only the contrôle technique needed one of its own.
 */
export function makeInspection(overrides: Partial<TechnicalInspection> = {}): TechnicalInspection {
  return {
    id: 'inspection-1',
    vehicleId: 'vehicle-1',
    date: '2025-09-01',
    kind: 'periodic',
    result: 'pass',
    mileage: 31000,
    validUntil: '2028-09-01',
    defects: [],
    attachments: [],
    createdAt: '2025-09-01T09:00:00.000Z',
    updatedAt: '2025-09-01T09:00:00.000Z',
    ...overrides,
  };
}
