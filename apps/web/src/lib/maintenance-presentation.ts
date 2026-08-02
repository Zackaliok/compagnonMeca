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
 * across the screens, so the agenda, the fiche véhicule and the popup
 * can't drift into calling the same thing by two different colors.
 * Mirrors apps/mobile/src/lib/maintenance-presentation.ts.
 */
export const statusStyles: Record<
  CalendarEntryStatus,
  { badge: string; fill: string; text: string; label: string }
> = {
  overdue: {
    badge: 'bg-danger-soft text-danger',
    fill: 'bg-danger',
    text: 'text-danger',
    label: 'En retard',
  },
  'due-soon': {
    badge: 'bg-warning-soft text-warning',
    fill: 'bg-warning',
    text: 'text-warning',
    label: 'Bientôt',
  },
  upcoming: {
    badge: 'bg-surface-muted text-foreground-muted',
    fill: 'bg-foreground-faint',
    text: 'text-foreground-muted',
    label: 'À venir',
  },
  done: {
    badge: 'bg-success-soft text-success',
    fill: 'bg-success',
    text: 'text-success',
    label: 'Fait',
  },
};

export const healthStyles: Record<
  HealthStatus,
  { badge: string; dot: string; bar: string; text: string }
> = {
  good: {
    badge: 'bg-success-soft text-success',
    dot: 'bg-success',
    bar: 'bg-success',
    text: 'text-success',
  },
  attention: {
    badge: 'bg-warning-soft text-warning',
    dot: 'bg-warning',
    bar: 'bg-warning',
    text: 'text-warning',
  },
  urgent: {
    badge: 'bg-danger-soft text-danger',
    dot: 'bg-danger',
    bar: 'bg-danger',
    text: 'text-danger',
  },
};

export const entryKindLabels: Record<CalendarEntry['kind'], string> = {
  record: 'Entretien réalisé',
  scheduled: 'Entretien planifié',
  milestone: 'Suggestion automatique',
};

/**
 * How far through its wait an entretien à venir is, 0 to 1, for the bar
 * on the fiche véhicule.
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
 * `12 août 2026 ou 63 000 km` — what an échéance answers to, in the
 * order it will most likely come: the app triggers on whichever is
 * reached first, so both belong on the line, joined by the "ou" that says
 * so.
 */
export function describeEntryTarget(entry: CalendarEntry): string {
  const dueMileage = entry.reminder?.dueMileage;
  const target = [formatIsoDate(entry.date), dueMileage != null ? formatMileage(dueMileage) : null]
    .filter(Boolean)
    .join(' ou ');

  return entry.weeksPostponed > 0 ? `${target} · reporté ${entry.weeksPostponed} fois` : target;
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
