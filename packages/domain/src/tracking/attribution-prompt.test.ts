import { describe, expect, it } from 'vitest';

import { tripAttributionPrompt, tripAttributionPrompts } from './attribution-prompt';
import { makeTrip, makeVehicle } from './test-fixtures';

const fleet = [
  makeVehicle({ id: 'vehicle-1', model: 'SV650S' }),
  makeVehicle({ id: 'vehicle-2', make: 'Yamaha', model: 'MT-07' }),
  makeVehicle({ id: 'vehicle-3', make: 'Honda', model: 'CB500F' }),
];

const pending = (overrides = {}) =>
  makeTrip({
    status: 'pending',
    candidateVehicleIds: ['vehicle-1', 'vehicle-2'],
    endedAt: '2026-04-12T08:40:00.000Z',
    distanceKm: 12.4,
    ...overrides,
  });

describe('tripAttributionPrompt', () => {
  it('asks which vehicle, naming both and what was measured', () => {
    const prompt = tripAttributionPrompt(pending(), fleet);

    expect(prompt?.title).toBe('Quel véhicule ?');
    expect(prompt?.body).toContain('12,4 km');
    expect(prompt?.body).toContain('Suzuki SV650S ou Yamaha MT-07');
    expect(prompt?.body).toContain('Cardo PACKTALK');
  });

  it('spells three choices out as a French list', () => {
    const prompt = tripAttributionPrompt(
      pending({ candidateVehicleIds: ['vehicle-1', 'vehicle-2', 'vehicle-3'] }),
      fleet,
    );

    expect(prompt?.body).toContain('Suzuki SV650S, Yamaha MT-07 ou Honda CB500F');
  });

  it('carries a key stable across runs, so asking twice does not stack', () => {
    const first = tripAttributionPrompt(pending(), fleet);
    const second = tripAttributionPrompt(pending(), fleet);

    expect(first?.key).toBe('trip-attribution:trip-1');
    expect(second?.key).toBe(first?.key);
  });

  it('lands on the trip it is about', () => {
    const prompt = tripAttributionPrompt(pending(), fleet);

    expect(prompt?.route).toBe('/trajets?trip=trip-1');
    expect(prompt?.data).toEqual({ tripId: 'trip-1' });
  });

  it('says nothing about a trip that needs no answer', () => {
    expect(tripAttributionPrompt(makeTrip({ status: 'attributed' }), fleet)).toBe(null);
    expect(tripAttributionPrompt(makeTrip({ status: 'active' }), fleet)).toBe(null);
  });

  it('says nothing when the choice has collapsed to one, or to none', () => {
    // Un véhicule supprimé depuis : il n'y a plus de question à poser,
    // et l'écran attribuera de lui-même.
    expect(
      tripAttributionPrompt(pending({ candidateVehicleIds: ['vehicle-1', 'vehicle-gone'] }), fleet),
    ).toBe(null);
    expect(tripAttributionPrompt(pending({ candidateVehicleIds: [] }), fleet)).toBe(null);
  });

  it('falls back to the departure time when the trip has no end', () => {
    const prompt = tripAttributionPrompt(pending({ endedAt: undefined }), fleet);
    expect(prompt?.body).toContain('terminé à');
  });
});

describe('tripAttributionPrompts', () => {
  it('keeps only the trips actually worth asking about', () => {
    const prompts = tripAttributionPrompts(
      [
        pending({ id: 'trip-1' }),
        makeTrip({ id: 'trip-2', status: 'attributed' }),
        pending({ id: 'trip-3', candidateVehicleIds: ['vehicle-1'] }),
      ],
      fleet,
    );

    expect(prompts.map((prompt) => prompt.data.tripId)).toEqual(['trip-1']);
  });
});
