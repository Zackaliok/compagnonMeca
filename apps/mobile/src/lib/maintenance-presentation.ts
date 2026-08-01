import {
  daysBetween,
  formatDayDistance,
  formatIsoDate,
  formatMileage,
  isoDateOf,
  type CalendarEntry,
  type CalendarEntryStatus,
  type HealthStatus,
} from '@compagnon-meca/domain';

/**
 * How each state is drawn. Kept in one table rather than in conditionals
 * across the screens, so the calendrier, the fiche véhicule and the
 * launch summary can't drift into calling the same thing by two
 * different colors. Mirrors apps/web/src/lib/maintenance-presentation.ts.
 */
/**
 * Fill and text colors are separate here, unlike on web: React Native has
 * no text inheritance, so the label is its own <Text> inside the pill —
 * and handing it the fill class too would paint a second background
 * behind the letters.
 */
export const statusStyles: Record<
  CalendarEntryStatus,
  { fill: string; text: string; label: string }
> = {
  overdue: { fill: 'bg-danger-soft', text: 'text-danger', label: 'En retard' },
  'due-soon': { fill: 'bg-warning-soft', text: 'text-warning', label: 'Bientôt' },
  upcoming: { fill: 'bg-surface-muted', text: 'text-foreground-muted', label: 'À venir' },
  done: { fill: 'bg-success-soft', text: 'text-success', label: 'Fait' },
};

export const healthStyles: Record<HealthStatus, { fill: string; text: string; bar: string }> = {
  good: { fill: 'bg-success-soft', text: 'text-success', bar: 'bg-success' },
  attention: { fill: 'bg-warning-soft', text: 'text-warning', bar: 'bg-warning' },
  urgent: { fill: 'bg-danger-soft', text: 'text-danger', bar: 'bg-danger' },
};

export const entryKindLabels: Record<CalendarEntry['kind'], string> = {
  record: 'Entretien réalisé',
  scheduled: 'Entretien planifié',
  milestone: 'Suggestion automatique',
};

/**
 * How far through its wait an entretien à venir is, 0 to 1, for the bar
 * on the vehicle sheet.
 *
 * Measured in days between the day the reminder appeared and the day it
 * is due, because that is the one span the app always knows. A jalon that
 * has been sliding sits at 1 and stays there, which is the right picture:
 * it is not making progress, it is waiting.
 */
export function entryProgress(entry: CalendarEntry): number {
  const reminder = entry.reminder;
  if (!reminder) return 1;

  const span = daysBetween(isoDateOf(reminder.createdAt), reminder.dueDate);
  if (span <= 0) return 1;

  const elapsed = span - entry.daysFromToday;
  return Math.max(0, Math.min(1, elapsed / span));
}

/** `520 km` or `dans 3 semaines` — whichever unit the entretien is really keyed to. */
export function describeEntryRemaining(entry: CalendarEntry, currentMileage: number): string {
  const dueMileage = entry.reminder?.dueMileage;
  if (dueMileage != null && dueMileage > currentMileage) {
    return formatMileage(dueMileage - currentMileage);
  }
  return formatDayDistance(entry.daysFromToday);
}

/**
 * The one line under an entry's title: when it is, how far off that is,
 * and — for a jalon that has been sliding — how long it has been asking.
 */
export function describeEntryTiming(entry: CalendarEntry): string {
  const parts = [formatIsoDate(entry.date), formatDayDistance(entry.daysFromToday)];

  if (entry.weeksPostponed > 0) {
    parts.push(
      `reporté ${entry.weeksPostponed} fois depuis le ${formatIsoDate(entry.originalDate ?? entry.date)}`,
    );
  }
  if (entry.reminder?.dueMileage != null) {
    parts.push(`vers ${formatMileage(entry.reminder.dueMileage)}`);
  }
  if (entry.record) {
    parts.push(formatMileage(entry.record.mileageAtService));
  }

  return parts.join(' · ');
}
