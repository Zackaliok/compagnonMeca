import { describe, expect, it } from 'vitest';

import { applyTripToOdometer, tripsAwaitingOdometer } from './apply-to-odometer';
import { makeTrip, makeVehicle } from './test-fixtures';

const attributed = (overrides = {}) =>
  makeTrip({ status: 'attributed', vehicleId: 'vehicle-1', ...overrides });

describe('applyTripToOdometer', () => {
  it('carries the kilometres to the counter', () => {
    const vehicle = makeVehicle({ currentMileage: 32000 });
    const application = applyTripToOdometer(attributed({ distanceKm: 12.4 }), vehicle);

    expect(application?.mileageAfter).toBe(32012);
    expect(application?.addedKm).toBe(12);
    expect(application?.vehicleInput.currentMileage).toBe(32012);
    expect(application?.tripInput.appliedMileage).toBe(32012);
  });

  it('keeps the counter a whole number, rounding both ways', () => {
    const vehicle = makeVehicle({ currentMileage: 32000 });
    expect(applyTripToOdometer(attributed({ distanceKm: 12.6 }), vehicle)?.mileageAfter).toBe(
      32013,
    );
    expect(applyTripToOdometer(attributed({ distanceKm: 12.4 }), vehicle)?.mileageAfter).toBe(
      32012,
    );
  });

  it('passes the fiche through its own schema, keeping the other fields', () => {
    const vehicle = makeVehicle({ currentMileage: 32000, nickname: 'La grise', cylinders: 2 });
    const application = applyTripToOdometer(attributed({ distanceKm: 12.4 }), vehicle);

    expect(application?.vehicleInput.nickname).toBe('La grise');
    expect(application?.vehicleInput.cylinders).toBe(2);
    // `id` n'est pas un champ éditable : la fiche part telle que
    // `VehicleRepository.update` l'attend.
    expect('id' in (application?.vehicleInput ?? {})).toBe(false);
  });

  it('refuses to count a trip twice', () => {
    const vehicle = makeVehicle({ currentMileage: 32012 });
    const already = attributed({ distanceKm: 12.4, appliedMileage: 32012 });

    expect(applyTripToOdometer(already, vehicle)).toBe(null);
  });

  it('does nothing for a trip nobody has attributed yet', () => {
    const vehicle = makeVehicle();
    expect(applyTripToOdometer(makeTrip({ status: 'pending' }), vehicle)).toBe(null);
  });

  it('does nothing when handed the wrong vehicle', () => {
    const other = makeVehicle({ id: 'vehicle-2' });
    expect(applyTripToOdometer(attributed(), other)).toBe(null);
  });

  it('does nothing when the trip would not move the counter', () => {
    const vehicle = makeVehicle({ currentMileage: 32000 });
    expect(applyTripToOdometer(attributed({ distanceKm: 0.4 }), vehicle)).toBe(null);
  });

  it('dates the attribution when the caller had not', () => {
    const vehicle = makeVehicle({ currentMileage: 32000 });
    const application = applyTripToOdometer(
      attributed({ distanceKm: 12.4, attributedAt: undefined }),
      vehicle,
      new Date('2026-04-12T08:40:00.000Z'),
    );

    expect(application?.tripInput.attributedAt).toBe('2026-04-12T08:40:00.000Z');
  });
});

describe('tripsAwaitingOdometer', () => {
  it('finds the trips attributed but never carried over', () => {
    const waiting = tripsAwaitingOdometer([
      makeTrip({ id: 'a', status: 'attributed', vehicleId: 'vehicle-1' }),
      makeTrip({ id: 'b', status: 'attributed', vehicleId: 'vehicle-1', appliedMileage: 32012 }),
      makeTrip({ id: 'c', status: 'pending' }),
      makeTrip({ id: 'd', status: 'discarded' }),
    ]);

    expect(waiting.map((trip) => trip.id)).toEqual(['a']);
  });
});
