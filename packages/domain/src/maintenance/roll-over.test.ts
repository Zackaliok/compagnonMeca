import { describe, expect, it } from 'vitest';

import { applyRollOver, rollOverdueMilestones } from './roll-over';
import { makeReminder } from './test-fixtures';

const today = '2026-08-01';

describe('rollOverdueMilestones', () => {
  it('pushes a milestone that just came due to the following week', () => {
    const reminder = makeReminder({ dueDate: '2026-07-31' });

    const [rolled] = rollOverdueMilestones([reminder], today);

    expect(rolled?.weeksLate).toBe(1);
    expect(rolled?.nextDueDate).toBe('2026-08-07');
  });

  it('catches up in whole weeks when the app was not opened for a while', () => {
    // 24 days late: three weeks would still land in the past, so it takes four.
    const reminder = makeReminder({ dueDate: '2026-07-08' });

    const [rolled] = rollOverdueMilestones([reminder], today);

    expect(rolled?.weeksLate).toBe(4);
    expect(rolled?.nextDueDate).toBe('2026-08-05');
    expect(rolled!.nextDueDate > today).toBe(true);
  });

  it('always lands on a future date, so it cannot fire twice in a week', () => {
    for (let daysLate = 1; daysLate <= 60; daysLate++) {
      const dueDate = new Date(Date.UTC(2026, 7, 1) - daysLate * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const [rolled] = rollOverdueMilestones([makeReminder({ dueDate })], today);
      expect(rolled!.nextDueDate >= today).toBe(true);
    }
  });

  it('does not count weeks from before the milestone existed', () => {
    // A vehicle added today with years of history: its first vidange
    // jalon lands two years back, but it has only asked once — now.
    const justDiscovered = makeReminder({
      dueDate: '2024-05-01',
      createdAt: '2026-08-01T09:00:00.000Z',
    });

    expect(rollOverdueMilestones([justDiscovered], today)).toEqual([]);
  });

  it('starts sliding a just-discovered milestone a week after it appeared', () => {
    const justDiscovered = makeReminder({
      dueDate: '2024-05-01',
      createdAt: '2026-07-29T09:00:00.000Z',
    });

    const [rolled] = rollOverdueMilestones([justDiscovered], today);

    expect(rolled?.weeksLate).toBe(1);
    expect(rolled?.nextDueDate).toBe('2026-08-05');
  });

  it('leaves a milestone still ahead of its date alone', () => {
    expect(rollOverdueMilestones([makeReminder({ dueDate: '2026-08-02' })], today)).toEqual([]);
    expect(rollOverdueMilestones([makeReminder({ dueDate: today })], today)).toEqual([]);
  });

  it('never moves a date the user chose', () => {
    const planned = makeReminder({ kind: 'scheduled', dueDate: '2026-06-01' });

    expect(rollOverdueMilestones([planned], today)).toEqual([]);
  });

  it('ignores validated and dismissed milestones', () => {
    const reminders = [
      makeReminder({ id: 'done', dueDate: '2026-06-01', status: 'done' }),
      makeReminder({ id: 'dismissed', dueDate: '2026-06-01', status: 'dismissed' }),
    ];

    expect(rollOverdueMilestones(reminders, today)).toEqual([]);
  });
});

describe('applyRollOver', () => {
  it('counts the weeks and stamps the reminder', () => {
    const reminder = makeReminder({ dueDate: '2026-07-08', postponedCount: 2 });
    const [rolled] = rollOverdueMilestones([reminder], today);

    const updated = applyRollOver(rolled!, new Date('2026-08-01T07:00:00.000Z'));

    expect(updated.dueDate).toBe('2026-08-05');
    expect(updated.postponedCount).toBe(6);
    expect(updated.lastRemindedAt).toBe('2026-08-01T07:00:00.000Z');
  });
});
