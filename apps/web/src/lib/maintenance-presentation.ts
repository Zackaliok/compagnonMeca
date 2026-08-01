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
 * across the screens, so the calendrier, the fiche véhicule and the popup
 * can't drift into calling the same thing by two different colors.
 */
export const statusStyles: Record<CalendarEntryStatus, { badge: string; label: string }> = {
  overdue: { badge: 'bg-danger-soft text-danger', label: 'En retard' },
  'due-soon': { badge: 'bg-warning-soft text-warning', label: 'Bientôt' },
  upcoming: { badge: 'bg-surface-muted text-foreground-muted', label: 'À venir' },
  done: { badge: 'bg-success-soft text-success', label: 'Fait' },
};

export const healthStyles: Record<HealthStatus, { badge: string; dot: string; bar: string }> = {
  good: { badge: 'bg-success-soft text-success', dot: 'bg-success', bar: 'bg-success' },
  attention: { badge: 'bg-warning-soft text-warning', dot: 'bg-warning', bar: 'bg-warning' },
  urgent: { badge: 'bg-danger-soft text-danger', dot: 'bg-danger', bar: 'bg-danger' },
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
