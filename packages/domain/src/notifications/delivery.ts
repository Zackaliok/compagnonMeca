import { addDays, daysBetween, todayIsoDate, type IsoDate } from '../logic/date';

/**
 * Turning a due *date* into a delivery *instant*.
 *
 * The rest of the app stores calendar dates (`2026-09-15`) on purpose —
 * see `logic/date.ts`. A notification, on the other hand, has to fire at
 * a precise moment, in the timezone the phone is actually in. This is the
 * one place in the domain that crosses that line, and it does it in local
 * time deliberately: "8h30" means the user's 8h30, wherever he is.
 */

export interface TimeOfDay {
  hour: number;
  minute: number;
}

/** `08:30` → `{ hour: 8, minute: 30 }`; anything unparseable falls back to 8h30. */
export function parseTimeOfDay(value: string): TimeOfDay {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return { hour: 8, minute: 30 };
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

/** The local instant at which `date` reaches `timeOfDay`. */
export function deliveryInstant(date: IsoDate, timeOfDay: string): Date {
  const { hour, minute } = parseTimeOfDay(timeOfDay);
  const [year, month, day] = date.split('-').map(Number);
  // Local constructor, not Date.UTC: the user's 8h30, not London's.
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour, minute, 0, 0);
}

/** The next time the clock reaches `timeOfDay` — today's slot if it is still ahead. */
export function nextDeliverySlot(now: Date, timeOfDay: string): Date {
  const today = todayIsoDate(now);
  const slot = deliveryInstant(today, timeOfDay);
  return slot.getTime() > now.getTime() ? slot : deliveryInstant(addDays(today, 1), timeOfDay);
}

/** How long a deadline keeps asking once it has passed. */
export const OVERDUE_CADENCE_DAYS = 7;

/**
 * How far ahead the app is willing to schedule at all.
 *
 * Both platforms hold a limited queue of pending notifications, and a
 * reminder set two years out is one the user will have dealt with, moved
 * or forgotten long before it fires. The plan is refreshed on every
 * launch, so anything past the horizon gets its turn later.
 */
export const NOTIFICATION_HORIZON_DAYS = 400;

export interface DeadlineReminderOptions {
  /** The day the thing is due. */
  dueDate: IsoDate;
  /** Days before `dueDate` the first notification goes out. */
  leadDays: number;
  timeOfDay: string;
  now: Date;
  /** How often to keep asking once the date has passed. */
  cadenceDays?: number;
  horizonDays?: number;
}

/**
 * When to ring about a deadline: once ahead of it, then once a week for
 * as long as it stays undone.
 *
 * The weekly cadence is counted from the due date itself rather than from
 * "now", which is what makes this stable: two runs on the same day
 * compute the same instant, the digest doesn't change, and nothing gets
 * rescheduled. Anchoring on the run time instead would push the reminder
 * a little further out every time the app is opened — a reminder that
 * politely steps aside whenever you look at it.
 *
 * Returns `null` when the next occasion falls beyond the horizon.
 */
export function deadlineReminderInstant({
  dueDate,
  leadDays,
  timeOfDay,
  now,
  cadenceDays = OVERDUE_CADENCE_DAYS,
  horizonDays = NOTIFICATION_HORIZON_DAYS,
}: DeadlineReminderOptions): Date | null {
  const instant = firstFutureOccasion({ dueDate, leadDays, timeOfDay, now, cadenceDays });
  const horizon = deliveryInstant(addDays(todayIsoDate(now), horizonDays), timeOfDay);
  return instant.getTime() > horizon.getTime() ? null : instant;
}

function firstFutureOccasion({
  dueDate,
  leadDays,
  timeOfDay,
  now,
  cadenceDays,
}: Required<Omit<DeadlineReminderOptions, 'horizonDays'>>): Date {
  const headsUp = deliveryInstant(addDays(dueDate, -Math.max(0, leadDays)), timeOfDay);
  if (headsUp.getTime() > now.getTime()) return headsUp;

  const onTheDay = deliveryInstant(dueDate, timeOfDay);
  if (onTheDay.getTime() > now.getTime()) return onTheDay;

  // Past due: jump straight to roughly the right week rather than
  // stepping a week at a time, so a deadline years old costs the same as
  // one from yesterday.
  const overdueDays = Math.max(0, daysBetween(dueDate, todayIsoDate(now)));
  const period = Math.max(1, cadenceDays);
  let weeks = Math.max(1, Math.floor(overdueDays / period));

  let instant = deliveryInstant(addDays(dueDate, weeks * period), timeOfDay);
  while (instant.getTime() <= now.getTime()) {
    weeks += 1;
    instant = deliveryInstant(addDays(dueDate, weeks * period), timeOfDay);
  }
  return instant;
}
