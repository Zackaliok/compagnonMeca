import { describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  addMonthsToKey,
  daysBetween,
  daysInMonth,
  leadingBlankDays,
  formatDayDistance,
  formatIsoDate,
  formatMonth,
  isoDateOf,
  minIsoDate,
  monthKey,
  todayIsoDate,
} from './date';

describe('todayIsoDate', () => {
  it('reads the local calendar day, not the UTC one', () => {
    // 00:30 in Paris on 15 June is still 22:30 on the 14th in UTC.
    const localMidnightish = new Date(2026, 5, 15, 0, 30);
    expect(todayIsoDate(localMidnightish)).toBe('2026-06-15');
  });

  it('pads single-digit months and days', () => {
    expect(todayIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('addDays', () => {
  it('crosses a month boundary', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02');
  });

  it('goes backwards', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('crosses a DST change without losing a day', () => {
    // Europe/Paris springs forward on 2026-03-29.
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });

  it('handles a leap day', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
  });
});

describe('addMonths', () => {
  it('keeps the day of month', () => {
    expect(addMonths('2026-01-15', 6)).toBe('2026-07-15');
  });

  it('clamps to the end of a shorter target month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('crosses years', () => {
    expect(addMonths('2026-11-10', 14)).toBe('2028-01-10');
  });
});

describe('daysBetween', () => {
  it('counts forward', () => {
    expect(daysBetween('2026-01-01', '2026-01-31')).toBe(30);
  });

  it('is negative for a past date', () => {
    expect(daysBetween('2026-01-31', '2026-01-01')).toBe(-30);
  });

  it('is zero for the same day', () => {
    expect(daysBetween('2026-01-01', '2026-01-01')).toBe(0);
  });

  it('is unaffected by a DST change in between', () => {
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
  });
});

describe('isoDateOf / monthKey / minIsoDate', () => {
  it('extracts the date part of a timestamp', () => {
    expect(isoDateOf('2026-05-10T14:22:03.000Z')).toBe('2026-05-10');
  });

  it('groups by month', () => {
    expect(monthKey('2026-05-10')).toBe('2026-05');
  });

  it('picks the earlier date', () => {
    expect(minIsoDate('2026-05-10', '2026-04-30')).toBe('2026-04-30');
  });
});

describe('month grids', () => {
  it('counts the days of a month, leap years included', () => {
    expect(daysInMonth('2026-08')).toBe(31);
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2024-02')).toBe(29);
    expect(daysInMonth('2026-04')).toBe(30);
  });

  it('offsets the first day from Monday, not Sunday', () => {
    // 1 August 2026 is a Saturday: five blanks before it.
    expect(leadingBlankDays('2026-08')).toBe(5);
    // 1 June 2026 is a Monday: none.
    expect(leadingBlankDays('2026-06')).toBe(0);
    // 1 November 2026 is a Sunday: the last cell of the week, so six.
    expect(leadingBlankDays('2026-11')).toBe(6);
  });

  it('steps a month key forwards and backwards across a year', () => {
    expect(addMonthsToKey('2026-08', 1)).toBe('2026-09');
    expect(addMonthsToKey('2026-01', -1)).toBe('2025-12');
    expect(addMonthsToKey('2026-12', 1)).toBe('2027-01');
  });
});

describe('formatting', () => {
  it('spells a date out in French', () => {
    expect(formatIsoDate('2026-03-12')).toBe('12 mars 2026');
  });

  it('spells a month out from a date or a month key', () => {
    expect(formatMonth('2026-03')).toBe('mars 2026');
    expect(formatMonth('2026-03-12')).toBe('mars 2026');
  });

  it.each([
    [0, "aujourd'hui"],
    [1, 'demain'],
    [-1, 'hier'],
    [5, 'dans 5 jours'],
    [-5, 'il y a 5 jours'],
    [21, 'dans 3 semaines'],
    [90, 'dans 3 mois'],
    [365, 'dans 1 an'],
    [-400, 'il y a 1,1 ans'],
    [-1100, 'il y a 3 ans'],
  ])('describes a distance of %i days as "%s"', (days, expected) => {
    expect(formatDayDistance(days)).toBe(expected);
  });
});
