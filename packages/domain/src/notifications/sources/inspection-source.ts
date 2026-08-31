import { supportsTechnicalInspection } from '../../inspections/eligibility';
import { inspectionStanding, type InspectionStanding } from '../../inspections/validity';
import {
  daysBetween,
  formatDayDistance,
  formatIsoDate,
  todayIsoDate,
  type IsoDate,
} from '../../logic/date';
import { vehicleDisplayName } from '../../logic/format';
import { deadlineReminderInstant } from '../delivery';
import { notificationKey, type AppNotification } from '../notification';
import type { NotificationContext, NotificationSource } from '../source';

export const INSPECTION_SOURCE_ID = 'inspection';

/**
 * A contrôle technique cannot be done on the way home from work: a centre
 * has to be called and a slot found. Whatever lead time the user set for
 * his entretiens, this one is never warned about later than a month
 * ahead — the notification exists to make the appointment possible, not
 * to announce that it is too late.
 */
export const INSPECTION_MINIMUM_LEAD_DAYS = 30;

/**
 * One notification per vehicle that has a regulatory deadline coming:
 * the end of a valid contrôle, or the limit for a contre-visite.
 *
 * Only vehicles the app tracks a contrôle for (see `eligibility.ts`), and
 * only those with at least one contrôle recorded — inventing a deadline
 * for a vehicle whose history the app has never seen would be a guess,
 * and a guess delivered by the OS at 8h30 is worse than silence.
 */
export const inspectionNotificationSource: NotificationSource = {
  id: INSPECTION_SOURCE_ID,
  channel: 'inspection',
  build(context: NotificationContext): AppNotification[] {
    const { vehicles, inspections, preferences, today, now } = context;
    const leadDays = Math.max(preferences.leadDays, INSPECTION_MINIMUM_LEAD_DAYS);

    return vehicles.flatMap((vehicle) => {
      if (!supportsTechnicalInspection(vehicle.type)) return [];

      const standing = inspectionStanding(
        inspections.filter((inspection) => inspection.vehicleId === vehicle.id),
        today,
      );
      if (!standing.deadline) return [];

      const deliverAt = deadlineReminderInstant({
        dueDate: standing.deadline,
        leadDays,
        timeOfDay: preferences.timeOfDay,
        now,
      });
      if (!deliverAt) return [];

      return [
        {
          key: notificationKey(INSPECTION_SOURCE_ID, vehicle.id),
          channel: 'inspection' as const,
          title: isCounterVisit(standing) ? 'Contre-visite à passer' : 'Contrôle technique',
          body: `${vehicleDisplayName(vehicle)} · ${describeStanding(standing, todayIsoDate(deliverAt))}`,
          deliverAt: deliverAt.toISOString(),
          route: `/vehicles/${vehicle.id}/controle-technique`,
          data: { vehicleId: vehicle.id, status: standing.status },
          threadKey: vehicle.id,
        },
      ];
    });
  },
};

function isCounterVisit(standing: InspectionStanding): boolean {
  return standing.status === 'counter-visit-due' || standing.status === 'counter-visit-overdue';
}

/** Written from the day it will be read, like the entretien reminders. */
function describeStanding(standing: InspectionStanding, deliveryDay: IsoDate): string {
  const deadline = standing.deadline as IsoDate;
  const days = daysBetween(deliveryDay, deadline);

  if (isCounterVisit(standing)) {
    const defects =
      standing.outstandingDefects > 0
        ? `, ${standing.outstandingDefects} défaillance${standing.outstandingDefects > 1 ? 's' : ''} à réparer`
        : '';
    return days < 0
      ? `date limite dépassée depuis le ${formatIsoDate(deadline)}${defects}`
      : `à repasser avant le ${formatIsoDate(deadline)}${defects}`;
  }

  return days < 0
    ? `plus valable depuis le ${formatIsoDate(deadline)}`
    : `valable jusqu'au ${formatIsoDate(deadline)}, ${formatDayDistance(days)}`;
}
