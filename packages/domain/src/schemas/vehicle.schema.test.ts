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
