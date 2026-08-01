import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { MaintenanceReminder } from '../entities/maintenance-reminder';
import { addDays, daysBetween, monthKey, todayIsoDate, type IsoDate } from '../logic/date';

/**
 * `record` is history — an entretien that happened. The other two are the
 * two ways one can still be waiting: a date the user committed to, and a
 * jalon the app projected.
 */
export type CalendarEntryKind = 'record' | 'scheduled' | 'milestone';

export type CalendarEntryStatus = 'done' | 'overdue' | 'due-soon' | 'upcoming';

export interface CalendarEntry {
  /** The id of the underlying record or reminder — unique across kinds. */
  id: string;
  vehicleId: string;
  kind: CalendarEntryKind;
  status: CalendarEntryStatus;
  date: IsoDate;
  title: string;
  /** Days from today: negative in the past, 0 today. */
  daysFromToday: number;
  /**
   * Weeks a milestone has been asking without being validated. Zero for
   * everything else — a scheduled entretien doesn't move, it just gets
   * late (`daysFromToday` says by how much).
   */
  weeksPostponed: number;
  /** The date the milestone first asked for, before it started sliding. */
  originalDate?: IsoDate;
  record?: MaintenanceRecord;
  reminder?: MaintenanceReminder;
}

export interface CalendarOptions {
  records: readonly MaintenanceRecord[];
  reminders: readonly MaintenanceReminder[];
  today?: IsoDate;
  /** How far ahead still counts as "bientôt". */
  dueSoonDays?: number;
}

export const DEFAULT_DUE_SOON_DAYS = 30;

/**
 * Everything on one timeline, past and future, oldest first.
 *
 * Validated and dismissed reminders drop out: a validated one is already
 * in the timeline as the maintenance record that validated it, and
 * showing both would double-count the same entretien.
 */
export function buildCalendar({
  records,
  reminders,
  today = todayIsoDate(),
  dueSoonDays = DEFAULT_DUE_SOON_DAYS,
}: CalendarOptions): CalendarEntry[] {
  const entries: CalendarEntry[] = [
    ...records.map((record) => recordEntry(record, today)),
    ...reminders
      .filter((reminder) => reminder.status === 'pending')
      .map((reminder) => reminderEntry(reminder, today, dueSoonDays)),
  ];

  return entries.sort(
    (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || a.title.localeCompare(b.title),
  );
}

function recordEntry(record: MaintenanceRecord, today: IsoDate): CalendarEntry {
  return {
    id: record.id,
    vehicleId: record.vehicleId,
    kind: 'record',
    status: 'done',
    date: record.date,
    title: record.title,
    daysFromToday: daysBetween(today, record.date),
    weeksPostponed: 0,
    record,
  };
}

function reminderEntry(
  reminder: MaintenanceReminder,
  today: IsoDate,
  dueSoonDays: number,
): CalendarEntry {
  const daysFromToday = daysBetween(today, reminder.dueDate);
  const isMilestone = reminder.kind === 'milestone';

  return {
    id: reminder.id,
    vehicleId: reminder.vehicleId,
    kind: isMilestone ? 'milestone' : 'scheduled',
    status: entryStatus(daysFromToday, isMilestone ? reminder.postponedCount : 0, dueSoonDays),
    date: reminder.dueDate,
    title: reminder.title,
    daysFromToday,
    weeksPostponed: isMilestone ? reminder.postponedCount : 0,
    originalDate:
      isMilestone && reminder.postponedCount > 0
        ? addDays(reminder.dueDate, -7 * reminder.postponedCount)
        : undefined,
    reminder,
  };
}

/**
 * A milestone that has already slid is late even though its date is in
 * the future — sliding is precisely what it does instead of going red on
 * the calendar, so `postponedCount` is where its lateness is written.
 */
function entryStatus(
  daysFromToday: number,
  weeksPostponed: number,
  dueSoonDays: number,
): CalendarEntryStatus {
  if (daysFromToday < 0 || weeksPostponed > 0) return 'overdue';
  return daysFromToday <= dueSoonDays ? 'due-soon' : 'upcoming';
}

export interface CalendarMonth {
  /** `2026-07`. */
  key: string;
  entries: CalendarEntry[];
}

/** Groups a calendar into months, in the order the entries already have. */
export function groupByMonth(entries: readonly CalendarEntry[]): CalendarMonth[] {
  const months: CalendarMonth[] = [];
  for (const entry of entries) {
    const key = monthKey(entry.date);
    const last = months[months.length - 1];
    if (last?.key === key) last.entries.push(entry);
    else months.push({ key, entries: [entry] });
  }
  return months;
}

export function isPending(entry: CalendarEntry): boolean {
  return entry.kind !== 'record';
}

export function isOverdue(entry: CalendarEntry): boolean {
  return entry.status === 'overdue';
}

export function isDueSoon(entry: CalendarEntry): boolean {
  return entry.status === 'due-soon';
}
