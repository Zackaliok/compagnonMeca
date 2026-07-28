import { describe, expect, it } from 'vitest';

import type { MaintenanceRecord } from '../entities/maintenance-record';

import { getLastServiceRecord, getTotalCost, sortByDateDesc } from './aggregate';

function record(overrides: Partial<MaintenanceRecord>): MaintenanceRecord {
  return {
    id: 'id',
    vehicleId: 'vehicle-1',
    date: '2026-01-01',
    mileageAtService: 0,
    title: 'Entretien',
    attachments: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('sortByDateDesc', () => {
  it('orders most recent date first', () => {
    const records = [
      record({ id: 'a', date: '2026-01-01' }),
      record({ id: 'b', date: '2026-06-01' }),
    ];

    expect(sortByDateDesc(records).map((r) => r.id)).toEqual(['b', 'a']);
  });
});

describe('getLastServiceRecord', () => {
  it('returns the most recent record', () => {
    const records = [
      record({ id: 'a', date: '2026-01-01' }),
      record({ id: 'b', date: '2026-06-01' }),
    ];
    expect(getLastServiceRecord(records)?.id).toBe('b');
  });

  it('returns null for an empty list', () => {
    expect(getLastServiceRecord([])).toBe(null);
  });
});

describe('getTotalCost', () => {
  it('sums costs, treating missing cost as zero', () => {
    const records = [record({ cost: 50 }), record({ cost: undefined }), record({ cost: 30.5 })];
    expect(getTotalCost(records)).toBe(80.5);
  });
});
