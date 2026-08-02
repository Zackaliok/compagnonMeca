import { describe, expect, it } from 'vitest';

import { monthlyActivity } from './activity';
import { makeRecord, makeVehicle } from './test-fixtures';

const today = '2026-08-14';

describe('monthlyActivity', () => {
  it('counts only the entretiens of the calendar month on screen', () => {
    const result = monthlyActivity({
      vehicles: [makeVehicle()],
      records: [
        makeRecord({ id: 'a', date: '2026-08-01', cost: 48 }),
        makeRecord({ id: 'b', date: '2026-08-31', cost: 62 }),
        makeRecord({ id: 'c', date: '2026-07-31', cost: 500 }),
      ],
      today,
    });

    expect(result.serviceCount).toBe(2);
    expect(result.spent).toBe(110);
  });

  it('treats an entretien with no cost as zero, not as missing', () => {
    const result = monthlyActivity({
      vehicles: [makeVehicle()],
      records: [makeRecord({ date: '2026-08-02' })],
      today,
    });

    expect(result.serviceCount).toBe(1);
    expect(result.spent).toBe(0);
  });

  it('adds up what every vehicle covers in a month', () => {
    const result = monthlyActivity({
      vehicles: [
        makeVehicle({ id: 'a', type: 'motorcycle' }),
        makeVehicle({ id: 'b', type: 'car' }),
      ],
      records: [],
      today,
    });

    // No history on either, so both fall back to their per-type average:
    // 6 000 + 12 000 km/year over 30 days.
    expect(result.estimatedKm).toBe(Math.round(((6000 + 12000) / 365) * 30));
  });

  it('reports zeroes for an empty garage', () => {
    expect(monthlyActivity({ vehicles: [], records: [], today })).toEqual({
      serviceCount: 0,
      spent: 0,
      estimatedKm: 0,
    });
  });
});
