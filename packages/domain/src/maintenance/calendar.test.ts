import { describe, expect, it } from 'vitest';

import { buildCalendar, groupByMonth } from './calendar';
import { makeRecord, makeReminder } from './test-fixtures';

const today = '2026-08-01';

describe('buildCalendar', () => {
  it('puts past entretiens and things to do on one timeline, oldest first', () => {
    const entries = buildCalendar({
      records: [makeRecord({ id: 'past', date: '2026-02-15' })],
      reminders: [
        makeReminder({ id: 'later', dueDate: '2026-11-01' }),
        makeReminder({ id: 'sooner', kind: 'scheduled', dueDate: '2026-08-20' }),
      ],
      today,
    });

    expect(entries.map((entry) => entry.id)).toEqual(['past', 'sooner', 'later']);
    expect(entries.map((entry) => entry.kind)).toEqual(['record', 'scheduled', 'milestone']);
  });

  it('marks a past entretien done and counts the days back to it', () => {
    const [entry] = buildCalendar({
      records: [makeRecord({ date: '2026-07-22' })],
      reminders: [],
      today,
    });

    expect(entry?.status).toBe('done');
    expect(entry?.daysFromToday).toBe(-10);
  });

  it('marks a user-planned date late once it has passed', () => {
    const [entry] = buildCalendar({
      records: [],
      reminders: [makeReminder({ kind: 'scheduled', dueDate: '2026-07-01' })],
      today,
    });

    expect(entry?.status).toBe('overdue');
    expect(entry?.daysFromToday).toBe(-31);
  });

  it('treats a milestone that has already slid as late, future date or not', () => {
    const [entry] = buildCalendar({
      records: [],
      reminders: [makeReminder({ dueDate: '2026-08-05', postponedCount: 3 })],
      today,
    });

    // Sliding is what a milestone does instead of turning red on its own.
    expect(entry?.daysFromToday).toBe(4);
    expect(entry?.status).toBe('overdue');
    expect(entry?.weeksPostponed).toBe(3);
    expect(entry?.originalDate).toBe('2026-07-15');
  });

  it('separates what is coming up from what is merely planned', () => {
    const entries = buildCalendar({
      records: [],
      reminders: [
        makeReminder({ id: 'soon', dueDate: '2026-08-20' }),
        makeReminder({ id: 'far', dueDate: '2026-12-01' }),
      ],
      today,
    });

    expect(entries.map((entry) => entry.status)).toEqual(['due-soon', 'upcoming']);
  });

  it('leaves validated and dismissed reminders off the calendar', () => {
    const entries = buildCalendar({
      records: [],
      reminders: [
        makeReminder({ id: 'done', status: 'done' }),
        makeReminder({ id: 'dismissed', status: 'dismissed' }),
      ],
      today,
    });

    expect(entries).toEqual([]);
  });
});

describe('groupByMonth', () => {
  it('groups consecutive entries by month, keeping their order', () => {
    const entries = buildCalendar({
      records: [
        makeRecord({ id: 'a', date: '2026-02-15' }),
        makeRecord({ id: 'b', date: '2026-02-28' }),
      ],
      reminders: [makeReminder({ id: 'c', dueDate: '2026-03-10' })],
      today,
    });

    expect(groupByMonth(entries)).toEqual([
      { key: '2026-02', entries: [entries[0], entries[1]] },
      { key: '2026-03', entries: [entries[2]] },
    ]);
  });

  it('returns nothing for an empty calendar', () => {
    expect(groupByMonth([])).toEqual([]);
  });
});
