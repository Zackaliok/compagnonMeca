import { describe, expect, it } from 'vitest';

import { buildFleetBriefing, summarizeBriefing } from './briefing';
import { makeRecord, makeReminder, makeVehicle } from './test-fixtures';

const today = '2026-08-01';

const bike = makeVehicle({ id: 'bike', nickname: 'La SV' });
const car = makeVehicle({ id: 'car', type: 'car', make: 'Renault', model: 'Clio' });

describe('buildFleetBriefing', () => {
  it('reports every vehicle, worst first', () => {
    const briefing = buildFleetBriefing({
      vehicles: [bike, car],
      records: [makeRecord({ vehicleId: 'bike' }), makeRecord({ vehicleId: 'car' })],
      reminders: [
        makeReminder({ id: 'r1', vehicleId: 'car', kind: 'scheduled', dueDate: '2026-06-01' }),
      ],
      today,
    });

    expect(briefing.vehicles.map((entry) => entry.vehicle.id)).toEqual(['car', 'bike']);
    expect(briefing.vehicles[0]?.name).toBe('Renault Clio');
    expect(briefing.vehicles[1]?.name).toBe('La SV');
    expect(briefing.vehicles[1]?.clear).toBe(true);
  });

  it('counts what is late and what is coming across the whole fleet', () => {
    const briefing = buildFleetBriefing({
      vehicles: [bike, car],
      records: [],
      reminders: [
        makeReminder({ id: 'r1', vehicleId: 'bike', kind: 'scheduled', dueDate: '2026-06-01' }),
        makeReminder({ id: 'r2', vehicleId: 'car', kind: 'scheduled', dueDate: '2026-07-01' }),
        makeReminder({ id: 'r3', vehicleId: 'car', dueDate: '2026-08-15' }),
      ],
      today,
    });

    expect(briefing.totalOverdue).toBe(2);
    expect(briefing.totalDueSoon).toBe(1);
    expect(briefing.fleet.vehicles).toBe(2);
    expect(briefing.worthShowing).toBe(true);
  });

  it('is not worth showing when the fleet has nothing due', () => {
    const briefing = buildFleetBriefing({
      vehicles: [bike],
      records: [makeRecord({ vehicleId: 'bike' })],
      reminders: [makeReminder({ vehicleId: 'bike', dueDate: '2027-01-01' })],
      today,
    });

    expect(briefing.worthShowing).toBe(false);
    expect(briefing.vehicles[0]?.clear).toBe(true);
  });

  it('is not worth showing for an empty garage', () => {
    const briefing = buildFleetBriefing({ vehicles: [], records: [], reminders: [], today });

    expect(briefing.worthShowing).toBe(false);
    expect(briefing.vehicles).toEqual([]);
    expect(briefing.fleet.score).toBe(100);
  });

  it('carries the day it describes, so it can be shown once per day', () => {
    expect(buildFleetBriefing({ vehicles: [], records: [], reminders: [], today }).date).toBe(
      today,
    );
  });
});

describe('summarizeBriefing', () => {
  const summarize = (reminders: Parameters<typeof makeReminder>[0][]) =>
    summarizeBriefing(
      buildFleetBriefing({
        vehicles: [bike],
        records: [makeRecord({ vehicleId: 'bike' })],
        reminders: reminders.map((overrides) =>
          makeReminder({ vehicleId: 'bike', kind: 'scheduled', ...overrides }),
        ),
        today,
      }),
    );

  it('counts both halves', () => {
    expect(
      summarize([
        { id: 'a', dueDate: '2026-06-01' },
        { id: 'b', dueDate: '2026-07-01' },
        { id: 'c', dueDate: '2026-08-10' },
      ]),
    ).toBe('2 entretiens en retard · 1 à venir');
  });

  it('stays singular for one', () => {
    expect(summarize([{ id: 'a', dueDate: '2026-07-01' }])).toBe('1 entretien en retard');
  });

  it('says so when there is nothing', () => {
    expect(summarize([])).toBe('Rien de prévu');
  });
});
