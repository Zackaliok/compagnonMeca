import { describe, expect, it } from 'vitest';

import {
  deadlineReminderInstant,
  deliveryInstant,
  nextDeliverySlot,
  parseTimeOfDay,
  OVERDUE_CADENCE_DAYS,
} from './delivery';

/** Local time, like everything this module produces. */
function local(iso: string): Date {
  const [year, month, day, hour, minute] = iso.split(/[- :]/).map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0, 0, 0);
}

describe('parseTimeOfDay', () => {
  it('reads a HH:MM', () => {
    expect(parseTimeOfDay('08:30')).toEqual({ hour: 8, minute: 30 });
    expect(parseTimeOfDay('00:00')).toEqual({ hour: 0, minute: 0 });
    expect(parseTimeOfDay('23:59')).toEqual({ hour: 23, minute: 59 });
  });

  it('falls back rather than producing an invalid instant', () => {
    expect(parseTimeOfDay('25:00')).toEqual({ hour: 8, minute: 30 });
    expect(parseTimeOfDay('nope')).toEqual({ hour: 8, minute: 30 });
  });
});

describe('deliveryInstant', () => {
  it('puts the time on the date, in the local timezone', () => {
    const instant = deliveryInstant('2026-09-15', '08:30');

    expect(instant.getFullYear()).toBe(2026);
    expect(instant.getMonth()).toBe(8);
    expect(instant.getDate()).toBe(15);
    expect(instant.getHours()).toBe(8);
    expect(instant.getMinutes()).toBe(30);
  });
});

describe('nextDeliverySlot', () => {
  it("uses today's slot when it is still ahead", () => {
    expect(nextDeliverySlot(local('2026-09-15 07:00'), '08:30')).toEqual(local('2026-09-15 08:30'));
  });

  it('rolls to tomorrow once the slot has passed', () => {
    expect(nextDeliverySlot(local('2026-09-15 09:00'), '08:30')).toEqual(local('2026-09-16 08:30'));
  });

  it('treats the slot itself as passed, so it cannot fire in the same second', () => {
    expect(nextDeliverySlot(local('2026-09-15 08:30'), '08:30')).toEqual(local('2026-09-16 08:30'));
  });
});

describe('deadlineReminderInstant', () => {
  const timeOfDay = '08:30';

  it('warns leadDays ahead of the date', () => {
    const instant = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-01 10:00'),
    });

    expect(instant).toEqual(local('2026-09-12 08:30'));
  });

  it('falls back to the day itself once the heads-up has passed', () => {
    const instant = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-13 10:00'),
    });

    expect(instant).toEqual(local('2026-09-15 08:30'));
  });

  it('asks again a week later once the date is past', () => {
    const instant = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-15 09:00'),
    });

    expect(instant).toEqual(local('2026-09-22 08:30'));
  });

  it('does not skip a week when the run lands exactly on a cadence day', () => {
    // 08:00 on the 22nd: that day's slot is still ahead and is the one to use.
    const instant = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-22 08:00'),
    });

    expect(instant).toEqual(local('2026-09-22 08:30'));
  });

  it('lands on a future weekly slot however long the deadline has been ignored', () => {
    for (let daysLate = 0; daysLate <= 400; daysLate += 1) {
      const now = new Date(local('2026-09-15 08:30').getTime() + daysLate * 86_400_000 + 60_000);
      const instant = deadlineReminderInstant({
        dueDate: '2026-09-15',
        leadDays: 3,
        timeOfDay,
        now,
        horizonDays: 10_000,
      });

      expect(instant).not.toBeNull();
      expect(instant!.getTime()).toBeGreaterThan(now.getTime());
      // Always on the cadence, never drifting to "a week from whenever
      // the app happened to be opened".
      const offsetDays = Math.round(
        (instant!.getTime() - local('2026-09-15 08:30').getTime()) / 86_400_000,
      );
      expect(offsetDays % OVERDUE_CADENCE_DAYS).toBe(0);
    }
  });

  it('is stable across two runs on the same day, so nothing is rescheduled', () => {
    const morning = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-20 09:00'),
    });
    const evening = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-20 21:00'),
    });

    expect(morning).toEqual(evening);
  });

  it('says nothing at all about a deadline beyond the horizon', () => {
    const instant = deadlineReminderInstant({
      dueDate: '2030-09-15',
      leadDays: 3,
      timeOfDay,
      now: local('2026-09-01 10:00'),
    });

    expect(instant).toBeNull();
  });

  it('treats a zero lead time as "on the day"', () => {
    const instant = deadlineReminderInstant({
      dueDate: '2026-09-15',
      leadDays: 0,
      timeOfDay,
      now: local('2026-09-01 10:00'),
    });

    expect(instant).toEqual(local('2026-09-15 08:30'));
  });
});
