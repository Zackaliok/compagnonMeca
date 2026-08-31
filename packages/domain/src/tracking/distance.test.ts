import { describe, expect, it } from 'vitest';

import { haversineKm, measureSegment, type GeoPoint } from './distance';

const at = (latitude: number, longitude: number, overrides: Partial<GeoPoint> = {}): GeoPoint => ({
  latitude,
  longitude,
  timestamp: 0,
  ...overrides,
});

describe('haversineKm', () => {
  it('is zero between a point and itself', () => {
    expect(haversineKm(at(45.75, 4.85), at(45.75, 4.85))).toBe(0);
  });

  it('measures a known distance — Lyon to Paris, about 390 km', () => {
    const km = haversineKm(at(45.7578, 4.832), at(48.8566, 2.3522));
    expect(km).toBeGreaterThan(385);
    expect(km).toBeLessThan(395);
  });

  it('is symmetric', () => {
    const a = at(45.7578, 4.832);
    const b = at(43.6045, 1.4442);
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 9);
  });
});

describe('measureSegment', () => {
  it('counts a plain stretch of road', () => {
    // ~1,1 km vers le nord, en une minute : 67 km/h, plausible.
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.76, 4.85, { timestamp: 60_000 }),
    );
    expect(verdict.counted).toBe(true);
    if (verdict.counted) expect(verdict.km).toBeCloseTo(1.11, 1);
  });

  it('refuses a point the phone is not sure of', () => {
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.76, 4.85, { timestamp: 60_000, accuracyM: 400 }),
    );
    expect(verdict).toEqual({ counted: false, reason: 'accuracy' });
  });

  it('accepts a point whose accuracy the platform did not report', () => {
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.76, 4.85, { timestamp: 60_000 }),
    );
    expect(verdict.counted).toBe(true);
  });

  it('refuses the jitter of a phone standing still', () => {
    // Une dizaine de mètres, la dérive typique d'un GPS à l'arrêt.
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.75009, 4.85, { timestamp: 5_000, accuracyM: 12 }),
    );
    expect(verdict).toEqual({ counted: false, reason: 'jitter' });
  });

  it('refuses the jump the GPS makes coming out of a tunnel', () => {
    // 11 km en dix secondes : personne ne roule à 4 000 km/h.
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.85, 4.85, { timestamp: 10_000, accuracyM: 8 }),
    );
    expect(verdict).toEqual({ counted: false, reason: 'speed' });
  });

  it('refuses two readings stamped at the same instant', () => {
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 1_000 }),
      at(45.76, 4.85, { timestamp: 1_000 }),
    );
    expect(verdict).toEqual({ counted: false, reason: 'speed' });
  });

  it('lets a motorway stretch through', () => {
    // 11 km en cinq minutes : 133 km/h. Rapide, mais pas impossible.
    const verdict = measureSegment(
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.85, 4.85, { timestamp: 300_000, accuracyM: 8 }),
    );
    expect(verdict.counted).toBe(true);
  });
});
