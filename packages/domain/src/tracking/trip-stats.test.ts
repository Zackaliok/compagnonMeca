import { describe, expect, it } from 'vitest';

import { makeTrip } from './test-fixtures';
import {
  activeTrips,
  distanceSince,
  formatTripDistance,
  formatTripDuration,
  pendingTrips,
  totalsByVehicle,
  tripDurationMinutes,
  tripsForVehicle,
} from './trip-stats';

const attributed = (id: string, vehicleId: string, distanceKm: number, startedAt: string) =>
  makeTrip({ id, vehicleId, distanceKm, startedAt, status: 'attributed' });

describe('trip lists', () => {
  const trips = [
    attributed('a', 'vehicle-1', 12.4, '2026-04-10T08:00:00.000Z'),
    attributed('b', 'vehicle-1', 30, '2026-04-12T08:00:00.000Z'),
    attributed('c', 'vehicle-2', 8, '2026-04-11T08:00:00.000Z'),
    makeTrip({ id: 'd', status: 'pending', startedAt: '2026-04-13T08:00:00.000Z' }),
    makeTrip({ id: 'e', status: 'active', startedAt: '2026-04-14T08:00:00.000Z' }),
    makeTrip({ id: 'f', status: 'discarded' }),
  ];

  it('lists what is waiting for an answer, newest first', () => {
    expect(pendingTrips(trips).map((trip) => trip.id)).toEqual(['d']);
  });

  it('lists what is running', () => {
    expect(activeTrips(trips).map((trip) => trip.id)).toEqual(['e']);
  });

  it("lists a vehicle's trips, newest first", () => {
    expect(tripsForVehicle(trips, 'vehicle-1').map((trip) => trip.id)).toEqual(['b', 'a']);
  });

  it('totals what each vehicle drove', () => {
    const totals = totalsByVehicle(trips);
    expect(totals.get('vehicle-1')).toEqual({ count: 2, km: 42.4 });
    expect(totals.get('vehicle-2')).toEqual({ count: 1, km: 8 });
    // Un trajet écarté ou en attente ne compte pour personne.
    expect(totals.size).toBe(2);
  });

  it('counts what a vehicle drove since a date', () => {
    expect(distanceSince(trips, 'vehicle-1', '2026-04-11')).toEqual({ count: 1, km: 30 });
    expect(distanceSince(trips, 'vehicle-1', '2026-01-01')).toEqual({ count: 2, km: 42.4 });
  });
});

describe('tripDurationMinutes', () => {
  it('measures a finished trip', () => {
    const trip = makeTrip({
      startedAt: '2026-04-12T08:00:00.000Z',
      endedAt: '2026-04-12T08:40:00.000Z',
    });
    expect(tripDurationMinutes(trip)).toBe(40);
  });

  it('says nothing about a trip still running', () => {
    expect(tripDurationMinutes(makeTrip({ endedAt: undefined }))).toBe(null);
  });
});

describe('formatting', () => {
  it('shows a trip to the tenth of a kilometre', () => {
    expect(formatTripDistance(12.42)).toBe('12,4 km');
    expect(formatTripDistance(0)).toBe('0 km');
  });

  it('shows a duration the way a driver says it', () => {
    expect(formatTripDuration(35)).toBe('35 min');
    expect(formatTripDuration(65)).toBe('1 h 05');
    expect(formatTripDuration(180)).toBe('3 h 00');
  });
});
