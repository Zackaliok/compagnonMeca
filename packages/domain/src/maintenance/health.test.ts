import { describe, expect, it } from 'vitest';

import { computeFleetHealth, computeVehicleHealth } from './health';
import { makeRecord, makeReminder, makeVehicle } from './test-fixtures';

const today = '2026-08-01';
const vehicle = makeVehicle();
/** Recent enough not to trip the "no history" and "stale history" penalties. */
const recentHistory = [makeRecord({ date: '2026-06-01' })];

function health(reminders: Parameters<typeof makeReminder>[0][] = [], records = recentHistory) {
  return computeVehicleHealth({
    vehicle,
    records,
    reminders: reminders.map((overrides) => makeReminder(overrides)),
    today,
  });
}

describe('computeVehicleHealth', () => {
  it('scores a vehicle with nothing pending at 100', () => {
    const result = health();

    expect(result.score).toBe(100);
    expect(result.status).toBe('good');
    expect(result.next).toBe(null);
  });

  it('does not reward a long history — it only counts what is still owed', () => {
    const many = Array.from({ length: 30 }, (_, index) =>
      makeRecord({ id: `record-${index}`, date: '2026-06-01' }),
    );

    expect(health([], many).score).toBe(100);
  });

  it('penalizes a vehicle with no history at all', () => {
    expect(health([], []).score).toBe(90);
  });

  it('penalizes a history nobody has touched in over 18 months', () => {
    expect(health([], [makeRecord({ date: '2024-01-01' })]).score).toBe(90);
  });

  it('costs more for a late entretien than for one merely coming up', () => {
    const late = health([{ id: 'a', kind: 'scheduled', dueDate: '2026-07-01' }]);
    const soon = health([{ id: 'a', kind: 'scheduled', dueDate: '2026-08-20' }]);

    expect(late.score).toBe(85);
    expect(soon.score).toBe(96);
    expect(late.overdue).toHaveLength(1);
    expect(soon.dueSoon).toHaveLength(1);
  });

  it('adds a little for each extra week a milestone has been sliding', () => {
    const once = health([{ dueDate: '2026-08-05', postponedCount: 1 }]);
    const fourTimes = health([{ dueDate: '2026-08-05', postponedCount: 4 }]);

    expect(once.score).toBe(85);
    expect(fourTimes.score).toBe(79);
  });

  it('never goes below zero, however bad it gets', () => {
    const overdue = Array.from({ length: 12 }, (_, index) => ({
      id: `late-${index}`,
      kind: 'scheduled' as const,
      dueDate: '2026-01-01',
    }));

    expect(health(overdue, []).score).toBe(0);
  });

  it('points at the next thing to deal with, late items first', () => {
    const result = health([
      { id: 'later', dueDate: '2026-12-01' },
      { id: 'late', kind: 'scheduled', dueDate: '2026-06-15' },
    ]);

    expect(result.next?.id).toBe('late');
  });

  it('refuses to call a vehicle up to date while something is late', () => {
    // 85/100 on the arithmetic alone — but one entretien is late.
    const result = health([{ id: 'late', kind: 'scheduled', dueDate: '2026-07-25' }]);

    expect(result.score).toBe(85);
    expect(result.status).toBe('attention');
  });

  it('calls a month of lateness urgent whatever the score says', () => {
    const byDate = health([{ id: 'late', kind: 'scheduled', dueDate: '2026-06-20' }]);
    const byReminders = health([{ id: 'nagged', dueDate: '2026-08-04', postponedCount: 4 }]);

    expect(byDate.status).toBe('urgent');
    expect(byReminders.status).toBe('urgent');
  });

  it('reports the last entretien and how long ago it was', () => {
    const result = health([], [makeRecord({ date: '2026-06-01' })]);

    expect(result.lastServiceDate).toBe('2026-06-01');
    expect(result.daysSinceLastService).toBe(61);
  });

  it('counts only its own vehicle when handed the whole fleet', () => {
    const result = computeVehicleHealth({
      vehicle,
      records: [...recentHistory, makeRecord({ id: 'other', vehicleId: 'vehicle-2' })],
      reminders: [makeReminder({ id: 'other', vehicleId: 'vehicle-2', dueDate: '2026-06-01' })],
      today,
    });

    expect(result.recordCount).toBe(1);
    expect(result.pending).toEqual([]);
    expect(result.score).toBe(100);
  });
});

describe('computeFleetHealth', () => {
  it('averages the vehicles and names the one to look at first', () => {
    const good = health();
    const bad = computeVehicleHealth({
      vehicle: makeVehicle({ id: 'vehicle-2' }),
      records: [],
      reminders: [
        makeReminder({ vehicleId: 'vehicle-2', kind: 'scheduled', dueDate: '2026-01-01' }),
      ],
      today,
    });

    const fleet = computeFleetHealth([good, bad]);

    expect(fleet.vehicles).toBe(2);
    expect(fleet.score).toBe(Math.round((good.score + bad.score) / 2));
    expect(fleet.overdue).toBe(1);
    expect(fleet.worst?.vehicleId).toBe('vehicle-2');
  });

  it('is never gentler than its worst vehicle', () => {
    const good = health();
    const urgent = computeVehicleHealth({
      vehicle: makeVehicle({ id: 'vehicle-2' }),
      records: [makeRecord({ vehicleId: 'vehicle-2', date: '2026-06-01' })],
      reminders: [
        makeReminder({ vehicleId: 'vehicle-2', kind: 'scheduled', dueDate: '2026-05-01' }),
      ],
      today,
    });

    expect(urgent.status).toBe('urgent');
    // The average alone would call this fleet "à surveiller".
    expect(computeFleetHealth([good, good, good, urgent]).status).toBe('urgent');
  });

  it('calls an empty garage healthy rather than unknown', () => {
    expect(computeFleetHealth([])).toMatchObject({ vehicles: 0, score: 100, status: 'good' });
  });
});
