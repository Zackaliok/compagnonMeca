import type { MaintenanceReminder } from '../entities/maintenance-reminder';
import { addDays, daysBetween, isoDateOf, todayIsoDate, type IsoDate } from '../logic/date';

/**
 * A milestone that came due without being validated, and the week it is
 * being pushed to. One of these is one reminder owed to the user.
 */
export interface MilestoneRollOver {
  reminder: MaintenanceReminder;
  /** Weeks skipped — more than one when the app wasn't opened for a while. */
  weeksLate: number;
  nextDueDate: IsoDate;
}

/**
 * Milestones are estimates, so a date going by doesn't mean the entretien
 * was missed — it means the app should ask again. Each pending milestone
 * whose date has passed slides to the following week and counts as one
 * reminder; because the new date is always in the future, the next slide
 * cannot happen before another seven days. That is what makes "once a
 * week" true without storing a schedule anywhere.
 *
 * User-planned entretiens are left alone on purpose: the user chose that
 * date, and moving it would be the app overruling them. They simply read
 * as en retard until they're dealt with.
 */
export function rollOverdueMilestones(
  reminders: readonly MaintenanceReminder[],
  today: IsoDate = todayIsoDate(),
): MilestoneRollOver[] {
  const rollOvers: MilestoneRollOver[] = [];

  for (const reminder of reminders) {
    if (reminder.kind !== 'milestone' || reminder.status !== 'pending') continue;

    const since = askingSince(reminder);
    if (since >= today) continue;

    // Ceiling, so a milestone one day late still moves a full week ahead
    // rather than landing on today and firing again tomorrow.
    const weeksLate = Math.ceil(daysBetween(since, today) / 7);
    rollOvers.push({ reminder, weeksLate, nextDueDate: addDays(since, weeksLate * 7) });
  }

  return rollOvers;
}

/**
 * The day this milestone started asking — its date, or the day it was
 * created if that came later.
 *
 * The second case is a vehicle added with years of history behind it: its
 * first vidange milestone can land two years in the past, and counting a
 * hundred weekly reminders for weeks during which the vehicle wasn't even
 * in the app would be a lie. It has asked once, today.
 */
function askingSince(reminder: MaintenanceReminder): IsoDate {
  const createdOn = isoDateOf(reminder.createdAt);
  return reminder.dueDate > createdOn ? reminder.dueDate : createdOn;
}

/** The reminder as it should be stored once its roll-over is applied. */
export function applyRollOver(
  { reminder, weeksLate, nextDueDate }: MilestoneRollOver,
  now: Date = new Date(),
): MaintenanceReminder {
  return {
    ...reminder,
    dueDate: nextDueDate,
    postponedCount: reminder.postponedCount + weeksLate,
    lastRemindedAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
