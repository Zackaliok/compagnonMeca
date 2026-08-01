import {
  formatDayDistance,
  formatIsoDate,
  formatMileage,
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
