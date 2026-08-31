import {
  daysBetween,
  formatDayDistance,
  formatIsoDate,
  todayIsoDate,
  type IsoDate,
} from '../../logic/date';
import { vehicleDisplayName } from '../../logic/format';
import { buildCalendar, isPending, type CalendarEntry } from '../../maintenance/calendar';
import { deadlineReminderInstant } from '../delivery';
import { notificationKey, type AppNotification } from '../notification';
import type { NotificationContext, NotificationSource } from '../source';

export const MAINTENANCE_SOURCE_ID = 'maintenance';

/**
 * One notification per entretien still waiting — planned by the user or
 * projected by the app, the two `MaintenanceReminder` kinds of ADR 0007.
 *
 * The status comes from `buildCalendar()` rather than from comparing
 * dates here: a jalon that has been sliding is late even though its date
 * is in the future, and that rule has exactly one home.
 */
export const maintenanceNotificationSource: NotificationSource = {
  id: MAINTENANCE_SOURCE_ID,
  channel: 'maintenance',
  build(context: NotificationContext): AppNotification[] {
    const { vehicles, records, reminders, preferences, today, now } = context;
    const names = new Map(vehicles.map((vehicle) => [vehicle.id, vehicleDisplayName(vehicle)]));

    const entries = buildCalendar({ records, reminders, today }).filter(
      // A reminder whose vehicle is gone has nothing to say: the fiche a
      // tap would open no longer exists.
      (entry) => isPending(entry) && names.has(entry.vehicleId),
    );

    return entries.flatMap((entry) => {
      const deliverAt = deadlineReminderInstant({
        dueDate: entry.date,
        leadDays: preferences.leadDays,
        timeOfDay: preferences.timeOfDay,
        now,
      });
      if (!deliverAt) return [];

      const vehicleName = names.get(entry.vehicleId) ?? '';

      return [
        {
          key: notificationKey(MAINTENANCE_SOURCE_ID, entry.id),
          channel: 'maintenance' as const,
          title: entry.title,
          body: `${vehicleName} · ${describeDeadline(entry, todayIsoDate(deliverAt))}`,
          deliverAt: deliverAt.toISOString(),
          route: `/vehicles/${entry.vehicleId}`,
          data: { vehicleId: entry.vehicleId, reminderId: entry.id, kind: entry.kind },
          threadKey: entry.vehicleId,
        },
      ];
    });
  },
};

/**
 * The half-sentence after the vehicle's name.
 *
 * Written from the point of view of `deliveryDay`, not of today: a
 * notification prepared three days ahead is read on the day it fires, and
 * "dans 3 jours" computed now would be a day-and-a-half wrong by then.
 *
 * A jalon that has slid says how many times it has asked rather than a
 * date, because its date has been moving and quoting it would make the
 * app sound like it had only just thought of this.
 */
function describeDeadline(entry: CalendarEntry, deliveryDay: IsoDate): string {
  if (entry.weeksPostponed > 0) {
    const since = entry.originalDate ?? entry.date;
    return `rappelé ${entry.weeksPostponed} fois depuis le ${formatIsoDate(since)}`;
  }

  const days = daysBetween(deliveryDay, entry.date);
  if (days < 0) return `en retard depuis le ${formatIsoDate(entry.date)}`;

  return `à faire ${formatDayDistance(days)}, le ${formatIsoDate(entry.date)}`;
}
