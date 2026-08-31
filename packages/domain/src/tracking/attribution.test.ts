import { describe, expect, it } from 'vitest';

import {
  attributeTrip,
  attributionFor,
  canReattribute,
  closeTrip,
  discardTrip,
  linkedVehicles,
  resolveCandidates,
} from './attribution';
import { makeLink, makeTrip, makeVehicle } from './test-fixtures';

const moto = makeVehicle({ id: 'vehicle-1', model: 'SV650S' });
const autre = makeVehicle({ id: 'vehicle-2', make: 'Yamaha', model: 'MT-07' });
const fleet = [moto, autre];

describe('attributionFor', () => {
  it('resolves a device that names a single vehicle — the car case', () => {
    expect(attributionFor(['vehicle-1'], fleet)).toEqual({
      kind: 'resolved',
      vehicleId: 'vehicle-1',
    });
  });

  it('asks when a device names several — the intercom case', () => {
    expect(attributionFor(['vehicle-1', 'vehicle-2'], fleet)).toEqual({
      kind: 'ambiguous',
      vehicleIds: ['vehicle-1', 'vehicle-2'],
    });
  });

  it('resolves when all but one of the candidates have been deleted', () => {
    expect(attributionFor(['vehicle-1', 'vehicle-gone'], fleet)).toEqual({
      kind: 'resolved',
      vehicleId: 'vehicle-1',
    });
  });

  it('knows nothing about a device that names no vehicle we still own', () => {
    expect(attributionFor(['vehicle-gone'], fleet)).toEqual({ kind: 'unknown' });
    expect(attributionFor([], fleet)).toEqual({ kind: 'unknown' });
  });
});

describe('resolveCandidates', () => {
  it('keeps the order the user linked them in', () => {
    expect(resolveCandidates(['vehicle-2', 'vehicle-1'], fleet).map((v) => v.id)).toEqual([
      'vehicle-2',
      'vehicle-1',
    ]);
  });
});

describe('linkedVehicles', () => {
  it('is empty for a device the app has never seen', () => {
    expect(linkedVehicles(null, fleet)).toEqual([]);
  });

  it('lists what a link names', () => {
    const link = makeLink({ vehicleIds: ['vehicle-1', 'vehicle-2'] });
    expect(linkedVehicles(link, fleet).map((v) => v.id)).toEqual(['vehicle-1', 'vehicle-2']);
  });
});

describe('closeTrip', () => {
  const now = new Date('2026-04-12T08:40:00.000Z');

  it('attributes straight away when the device names one vehicle', () => {
    const closed = closeTrip(makeTrip(), {
      link: makeLink({ vehicleIds: ['vehicle-1'] }),
      vehicles: fleet,
      distanceKm: 12.4,
      now,
    });

    expect(closed.status).toBe('attributed');
    expect(closed.vehicleId).toBe('vehicle-1');
    expect(closed.endedAt).toBe('2026-04-12T08:40:00.000Z');
    expect(closed.attributedAt).toBe('2026-04-12T08:40:00.000Z');
  });

  it('asks when the device names two, and freezes the choices offered', () => {
    const closed = closeTrip(makeTrip(), {
      link: makeLink({ vehicleIds: ['vehicle-1', 'vehicle-2'] }),
      vehicles: fleet,
      distanceKm: 12.4,
      now,
    });

    expect(closed.status).toBe('pending');
    expect(closed.vehicleId).toBe(null);
    expect(closed.candidateVehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
  });

  it('reads the link as it is now, not as it was at the start', () => {
    // Le trajet a été ouvert quand l'intercom ne désignait qu'une moto ;
    // l'utilisateur en a lié une deuxième pendant qu'il roulait.
    const closed = closeTrip(makeTrip({ candidateVehicleIds: ['vehicle-1'] }), {
      link: makeLink({ vehicleIds: ['vehicle-1', 'vehicle-2'] }),
      vehicles: fleet,
      distanceKm: 12.4,
      now,
    });

    expect(closed.status).toBe('pending');
    expect(closed.candidateVehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
  });

  it('discards a trip too short to be one', () => {
    const closed = closeTrip(makeTrip(), {
      link: makeLink({ vehicleIds: ['vehicle-1'] }),
      vehicles: fleet,
      distanceKm: 0.2,
      now,
    });

    expect(closed.status).toBe('discarded');
    expect(closed.vehicleId).toBe(null);
    // Écarté, pas supprimé : il reste lisible dans l'historique.
    expect(closed.distanceKm).toBe(0.2);
  });

  it('keeps the kilometres of a device unlinked mid-trip, and asks', () => {
    const closed = closeTrip(makeTrip(), { link: null, vehicles: fleet, distanceKm: 12.4, now });

    expect(closed.status).toBe('pending');
    expect(closed.candidateVehicleIds).toEqual([]);
    expect(closed.distanceKm).toBe(12.4);
  });

  it('rounds the measurement to ten metres', () => {
    const closed = closeTrip(makeTrip(), {
      link: makeLink(),
      vehicles: fleet,
      distanceKm: 12.345_678,
      now,
    });

    expect(closed.distanceKm).toBe(12.35);
  });
});

describe('attributeTrip', () => {
  it('records the user’s answer', () => {
    const answered = attributeTrip(
      makeTrip({ status: 'pending', candidateVehicleIds: ['vehicle-1', 'vehicle-2'] }),
      'vehicle-2',
      new Date('2026-04-12T19:00:00.000Z'),
    );

    expect(answered.status).toBe('attributed');
    expect(answered.vehicleId).toBe('vehicle-2');
    expect(answered.attributedAt).toBe('2026-04-12T19:00:00.000Z');
  });
});

describe('discardTrip', () => {
  it('drops the vehicle along with the trip', () => {
    const discarded = discardTrip(makeTrip({ status: 'pending', vehicleId: 'vehicle-1' }));
    expect(discarded.status).toBe('discarded');
    expect(discarded.vehicleId).toBe(null);
  });
});

describe('canReattribute', () => {
  it('allows correcting a trip not yet carried to an odometer', () => {
    expect(canReattribute(makeTrip({ status: 'attributed', vehicleId: 'vehicle-1' }))).toBe(true);
  });

  it('refuses once the kilometres are on a counter — a counter does not go down', () => {
    expect(
      canReattribute(
        makeTrip({ status: 'attributed', vehicleId: 'vehicle-1', appliedMileage: 32012 }),
      ),
    ).toBe(false);
  });
});
