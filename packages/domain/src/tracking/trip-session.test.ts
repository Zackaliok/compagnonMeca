import { describe, expect, it } from 'vitest';

import type { GeoPoint } from './distance';
import { recordPosition, roundKm, startTripSession, tripFromSession } from './trip-session';

const at = (latitude: number, longitude: number, overrides: Partial<GeoPoint> = {}): GeoPoint => ({
  latitude,
  longitude,
  timestamp: 0,
  accuracyM: 8,
  ...overrides,
});

function drive(points: GeoPoint[]) {
  return points.reduce(
    (session, point) => recordPosition(session, point),
    startTripSession({ deviceAddress: 'AA:BB', now: new Date('2026-04-12T08:00:00.000Z') }),
  );
}

describe('trip session', () => {
  it('starts empty, with no origin', () => {
    const session = startTripSession({
      deviceAddress: 'AA:BB',
      deviceName: 'Clio',
      now: new Date('2026-04-12T08:00:00.000Z'),
    });

    expect(session.distanceKm).toBe(0);
    expect(session.anchor).toBe(null);
    expect(session.startedAt).toBe('2026-04-12T08:00:00.000Z');
  });

  it('counts nothing on the first point — we do not know where we came from', () => {
    const session = drive([at(45.75, 4.85, { timestamp: 0 })]);

    expect(session.distanceKm).toBe(0);
    expect(session.anchor).not.toBe(null);
  });

  it('refuses a first point too vague to start from', () => {
    const session = drive([at(45.75, 4.85, { timestamp: 0, accuracyM: 500 })]);

    expect(session.anchor).toBe(null);
    expect(session.rejectedSegments.accuracy).toBe(1);
  });

  it('adds up the segments it drove', () => {
    const session = drive([
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.76, 4.85, { timestamp: 60_000 }),
      at(45.77, 4.85, { timestamp: 120_000 }),
    ]);

    expect(session.countedSegments).toBe(2);
    expect(session.distanceKm).toBeCloseTo(2.22, 1);
  });

  it('does not drift while parked', () => {
    // Vingt relevés bruités autour du même point : un compteur naïf
    // aurait ajouté trois cents mètres à un véhicule à l'arrêt.
    const noise = Array.from({ length: 20 }, (_, index) =>
      at(45.75 + (index % 2 === 0 ? 0.00008 : -0.00008), 4.85, { timestamp: index * 5_000 }),
    );
    const session = drive([at(45.75, 4.85, { timestamp: 0 }), ...noise]);

    expect(session.distanceKm).toBe(0);
    expect(session.rejectedSegments.jitter).toBe(20);
  });

  it('keeps its origin when a reading is refused, so refused noise cannot add up', () => {
    const session = drive([
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.750_05, 4.85, { timestamp: 5_000 }),
      at(45.750_10, 4.85, { timestamp: 10_000 }),
      // Enfin un vrai déplacement : mesuré depuis le point de départ,
      // pas depuis la dernière position bruitée.
      at(45.76, 4.85, { timestamp: 60_000 }),
    ]);

    expect(session.countedSegments).toBe(1);
    expect(session.distanceKm).toBeCloseTo(1.11, 1);
  });

  it('picks the count back up after a jump it refused', () => {
    const session = drive([
      at(45.75, 4.85, { timestamp: 0 }),
      // Saut invraisemblable : refusé, et l'origine ne bouge pas.
      at(46.5, 4.85, { timestamp: 5_000 }),
      // Dix minutes plus tard, un déplacement normal repart tout seul.
      at(45.76, 4.85, { timestamp: 600_000 }),
    ]);

    expect(session.rejectedSegments.speed).toBe(1);
    expect(session.countedSegments).toBe(1);
    expect(session.distanceKm).toBeCloseTo(1.11, 1);
  });

  it('leaves the session it was given untouched', () => {
    const before = startTripSession({ deviceAddress: 'AA:BB' });
    const after = recordPosition(before, at(45.75, 4.85));

    expect(before.anchor).toBe(null);
    expect(after).not.toBe(before);
  });

  it('opens a trip carrying the device, the start time and the candidates', () => {
    const session = drive([
      at(45.75, 4.85, { timestamp: 0 }),
      at(45.76, 4.85, { timestamp: 60_000 }),
    ]);
    const trip = tripFromSession(session, ['vehicle-1', 'vehicle-2']);

    expect(trip.status).toBe('active');
    expect(trip.source).toBe('bluetooth');
    expect(trip.vehicleId).toBe(null);
    expect(trip.candidateVehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
    expect(trip.startedAt).toBe('2026-04-12T08:00:00.000Z');
  });
});

describe('roundKm', () => {
  it('keeps ten metres, and no false precision beyond', () => {
    expect(roundKm(12.345_678)).toBe(12.35);
    expect(roundKm(0)).toBe(0);
  });
});
