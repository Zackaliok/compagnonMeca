import { describe, expect, it } from 'vitest';

import { vehicleInputSchema } from './vehicle.schema';

const valid = {
  type: 'car' as const,
  make: 'Renault',
  model: 'Clio',
  currentMileage: 120000,
};

describe('vehicleInputSchema', () => {
  it('accepts a minimal valid vehicle', () => {
    expect(vehicleInputSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an empty make', () => {
    const result = vehicleInputSchema.safeParse({ ...valid, make: '  ' });
    expect(result.success).toBe(false);
  });

  it('rejects a negative mileage', () => {
    const result = vehicleInputSchema.safeParse({ ...valid, currentMileage: -1 });
    expect(result.success).toBe(false);
  });

  it('rejects an unrealistic year', () => {
    const result = vehicleInputSchema.safeParse({ ...valid, year: 1850 });
    expect(result.success).toBe(false);
  });

  it('rejects an unknown vehicle type', () => {
    const result = vehicleInputSchema.safeParse({ ...valid, type: 'spaceship' });
    expect(result.success).toBe(false);
  });

  it('allows omitting optional fields', () => {
    const result = vehicleInputSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });
});

describe('vehicleInputSchema — informations avancées', () => {
  it('accepts a fully described vehicle', () => {
    const result = vehicleInputSchema.safeParse({
      ...valid,
      engineType: 'combustion',
      drivetrain: 'front',
      fuel: 'diesel',
      engineCycle: 'four-stroke',
      cylinders: 4,
      powerKw: 66,
      torqueNm: 200,
      gearbox: 'manual',
      doors: 5,
      seats: 5,
      wheelDiameterIn: 16,
    });
    expect(result.success).toBe(true);
  });

  it('leaves them all optional', () => {
    const parsed = vehicleInputSchema.parse(valid);
    expect(parsed.engineType).toBeUndefined();
    expect(parsed.cylinders).toBeUndefined();
    expect(parsed.wheelDiameterIn).toBeUndefined();
  });

  it('rejects a value from outside the closed lists', () => {
    expect(vehicleInputSchema.safeParse({ ...valid, fuel: 'kérosène' }).success).toBe(false);
    expect(vehicleInputSchema.safeParse({ ...valid, gearbox: 'crabot' }).success).toBe(false);
  });

  it('rejects counts that are negative, fractional or out of proportion', () => {
    expect(vehicleInputSchema.safeParse({ ...valid, cylinders: -1 }).success).toBe(false);
    expect(vehicleInputSchema.safeParse({ ...valid, cylinders: 2.5 }).success).toBe(false);
    expect(vehicleInputSchema.safeParse({ ...valid, doors: 42 }).success).toBe(false);
  });

  it('rejects a measure of zero — it means "unknown", and unknown is absent', () => {
    expect(vehicleInputSchema.safeParse({ ...valid, powerKw: 0 }).success).toBe(false);
    expect(vehicleInputSchema.safeParse({ ...valid, wheelDiameterIn: 0 }).success).toBe(false);
  });

  it('accepts a half-inch rim, which trailers and vans really do use', () => {
    expect(vehicleInputSchema.safeParse({ ...valid, wheelDiameterIn: 17.5 }).success).toBe(true);
  });

  it('keeps a field the vehicle no longer shows rather than failing on it', () => {
    // A car switched to électrique still carries the cylinder count it was
    // saved with; hiding it on the fiche is the presentation's job, not a
    // reason to refuse the save.
    const result = vehicleInputSchema.safeParse({
      ...valid,
      engineType: 'electric',
      cylinders: 4,
    });
    expect(result.success).toBe(true);
  });
});
