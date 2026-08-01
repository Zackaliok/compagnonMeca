import { describe, expect, it } from 'vitest';

import { makeRecord, makeVehicle } from './test-fixtures';
import { daysUntilMileage, estimateDailyMileage, projectedMileageOn } from './usage-rate';

describe('estimateDailyMileage', () => {
  it('falls back to a per-type average without enough history', () => {
    const estimate = estimateDailyMileage(makeVehicle({ type: 'car' }), []);

    expect(estimate.source).toBe('default');
    expect(estimate.kmPerDay).toBeCloseTo(12000 / 365, 5);
  });

  it('measures the real rate between the oldest record and the fiche', () => {
    const vehicle = makeVehicle({
      currentMileage: 36000,
      updatedAt: '2026-07-01T09:00:00.000Z',
    });
    const records = [makeRecord({ date: '2026-01-01', mileageAtService: 30000 })];

    const estimate = estimateDailyMileage(vehicle, records);

    expect(estimate.source).toBe('history');
    expect(estimate.observedDays).toBe(181);
    expect(estimate.kmPerDay).toBeCloseTo(6000 / 181, 5);
  });

  it('ignores two readings too close together to mean anything', () => {
    const vehicle = makeVehicle({ currentMileage: 30500, updatedAt: '2026-01-20T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-01-01', mileageAtService: 30000 })];

    expect(estimateDailyMileage(vehicle, records).source).toBe('default');
  });

  it('ignores an implausible rate rather than projecting nonsense', () => {
    // A typo turning 30 000 into 3 000 would otherwise read as +330 km/day.
    const vehicle = makeVehicle({ currentMileage: 90000, updatedAt: '2026-04-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-01-01', mileageAtService: 3000 })];

    expect(estimateDailyMileage(vehicle, records).source).toBe('default');
  });

  it('ignores an odometer that went backwards', () => {
    const vehicle = makeVehicle({ currentMileage: 29000, updatedAt: '2026-07-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-01-01', mileageAtService: 30000 })];

    expect(estimateDailyMileage(vehicle, records).source).toBe('default');
  });
});

describe('projectedMileageOn', () => {
  it('extrapolates forward from the day the odometer was last known', () => {
    const vehicle = makeVehicle({ currentMileage: 30000, updatedAt: '2026-01-01T09:00:00.000Z' });

    expect(projectedMileageOn(vehicle, '2026-01-11', 20)).toBe(30200);
  });

  it('extrapolates backwards, without going below zero', () => {
    const vehicle = makeVehicle({ currentMileage: 100, updatedAt: '2026-01-01T09:00:00.000Z' });

    expect(projectedMileageOn(vehicle, '2025-01-01', 20)).toBe(0);
  });
});

describe('daysUntilMileage', () => {
  it('counts the days to a target still ahead', () => {
    const vehicle = makeVehicle({ currentMileage: 30000, updatedAt: '2026-01-01T09:00:00.000Z' });

    expect(daysUntilMileage(vehicle, 30200, 20, '2026-01-01')).toBe(10);
  });

  it('goes negative for a target the odometer has already passed', () => {
    const vehicle = makeVehicle({ currentMileage: 30000, updatedAt: '2026-01-01T09:00:00.000Z' });

    expect(daysUntilMileage(vehicle, 29800, 20, '2026-01-01')).toBe(-10);
  });
});
