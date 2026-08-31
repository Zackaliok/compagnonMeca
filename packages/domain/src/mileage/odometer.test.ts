import { describe, expect, it } from 'vitest';

import { makeRecord, makeVehicle } from '../maintenance/test-fixtures';

import {
  checkMileageReading,
  lastKnownMileage,
  mileageSteps,
  suggestMileageToday,
  withMileage,
} from './odometer';

describe('lastKnownMileage', () => {
  it('reads the fiche when nothing else is known', () => {
    const vehicle = makeVehicle({ currentMileage: 32000, updatedAt: '2026-03-01T09:00:00.000Z' });

    expect(lastKnownMileage(vehicle, [])).toEqual({
      km: 32000,
      date: '2026-03-01',
      source: 'fiche',
    });
  });

  it('prefers a maintenance record that saw a higher odometer', () => {
    const vehicle = makeVehicle({ currentMileage: 32000, updatedAt: '2026-01-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-02-10', mileageAtService: 33500 })];

    expect(lastKnownMileage(vehicle, records)).toEqual({
      km: 33500,
      date: '2026-02-10',
      source: 'entretien',
    });
  });

  it('keeps the fiche when it is ahead of every record', () => {
    const vehicle = makeVehicle({ currentMileage: 40000, updatedAt: '2026-03-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-02-10', mileageAtService: 33500 })];

    expect(lastKnownMileage(vehicle, records).source).toBe('fiche');
  });
});

describe('suggestMileageToday', () => {
  it('projects from the rate measured on the user own readings', () => {
    // 6 000 km sur 181 jours ≈ 33 km/j, poursuivis sur 30 jours de plus.
    const vehicle = makeVehicle({ currentMileage: 36000, updatedAt: '2026-07-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-01-01', mileageAtService: 30000 })];

    const suggestion = suggestMileageToday(vehicle, records, '2026-07-31');

    expect(suggestion?.km).toBe(36990);
    expect(suggestion?.sinceDays).toBe(30);
  });

  it('suggests nothing when the rate is only a per-type average', () => {
    const vehicle = makeVehicle({ currentMileage: 32000, updatedAt: '2026-07-01T09:00:00.000Z' });

    expect(suggestMileageToday(vehicle, [], '2026-07-31')).toBeNull();
  });

  it('suggests nothing when it would only repeat what is already known', () => {
    const vehicle = makeVehicle({ currentMileage: 36000, updatedAt: '2026-07-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-01-01', mileageAtService: 30000 })];

    expect(suggestMileageToday(vehicle, records, '2026-07-01')).toBeNull();
  });
});

describe('checkMileageReading', () => {
  const last = { km: 32000, date: '2026-03-01', source: 'fiche' } as const;

  it('accepts a plausible reading', () => {
    expect(checkMileageReading(32400, last, '2026-03-20')).toBeNull();
  });

  it('refuses an empty field', () => {
    expect(checkMileageReading(undefined, last, '2026-03-20')?.level).toBe('error');
  });

  it('refuses an odometer that goes backwards, and says where the floor comes from', () => {
    const issue = checkMileageReading(31000, last, '2026-03-20');

    expect(issue?.level).toBe('error');
    // `formatMileage` sépare les milliers par une espace fine insécable.
    expect(issue?.message.replace(/\s/g, ' ')).toContain('32 000 km');
  });

  it('names the entretien when the floor comes from one', () => {
    const issue = checkMileageReading(
      31000,
      { km: 33500, date: '2026-02-10', source: 'entretien' },
      '2026-03-20',
    );

    expect(issue?.message).toContain('entretien');
  });

  it('warns about a jump too big to be real without blocking it', () => {
    // 32 000 tapé 320 000 : le cas que ce garde-fou existe pour attraper.
    const issue = checkMileageReading(320000, last, '2026-03-20');

    expect(issue?.level).toBe('warning');
  });

  it('lets a long road trip through', () => {
    expect(checkMileageReading(32600, last, '2026-03-02')).toBeNull();
  });

  it('refuses a negative reading and one beyond any odometer', () => {
    expect(checkMileageReading(-1, last)?.level).toBe('error');
    expect(checkMileageReading(3_000_000, last)?.level).toBe('error');
  });
});

describe('mileageSteps', () => {
  it('offers steps sized to what the vehicle actually does', () => {
    expect(mileageSteps('car')).toEqual([100, 500, 1000]);
    expect(mileageSteps('bicycle')).toEqual([10, 50, 100]);
    expect(mileageSteps('motorcycle')).toEqual([50, 200, 500]);
  });
});

describe('withMileage', () => {
  it('keeps every editable field and drops what the repository generates', () => {
    const vehicle = makeVehicle({ currentMileage: 32000, nickname: 'La rouge', cylinders: 2 });

    const input = withMileage(vehicle, 32400);

    expect(input.currentMileage).toBe(32400);
    expect(input.nickname).toBe('La rouge');
    expect(input.cylinders).toBe(2);
    expect(input).not.toHaveProperty('id');
    expect(input).not.toHaveProperty('createdAt');
    expect(input).not.toHaveProperty('updatedAt');
  });
});
