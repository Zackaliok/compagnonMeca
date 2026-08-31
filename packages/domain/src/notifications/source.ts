import type { MaintenanceRecord } from '../entities/maintenance-record';
import type { MaintenanceReminder } from '../entities/maintenance-reminder';
import type { TechnicalInspection } from '../entities/technical-inspection';
import type { Vehicle } from '../entities/vehicle';
import { todayIsoDate, type IsoDate } from '../logic/date';

import type { NotificationChannelId } from './channels';
import type { AppNotification } from './notification';
import { DEFAULT_NOTIFICATION_PREFERENCES, type NotificationPreferences } from './preferences';

/**
 * Everything a source is allowed to look at.
 *
 * One read of the fleet, shared by every source, so that adding a source
 * never adds a database round trip — and so that two sources can never
 * disagree about what is late because they read at different moments.
 */
export interface NotificationContext {
  vehicles: readonly Vehicle[];
  records: readonly MaintenanceRecord[];
  reminders: readonly MaintenanceReminder[];
  inspections: readonly TechnicalInspection[];
  preferences: NotificationPreferences;
  today: IsoDate;
  now: Date;
}

/**
 * A thing the app has to say, and the rule that decides when to say it.
 *
 * **This is the extension point.** To notify about something new —
 * an assurance that expires, a facture unpaid, a pièce ordered — write a
 * source, register it in `sources/index.ts`, and everything downstream
 * (permissions, the user's switches, deduplication, the OS queue limit,
 * cancelling what no longer applies) already works. A source is a pure
 * function: given the fleet, it returns what it would like delivered and
 * when. It never talks to the OS, never writes anything, and is free to
 * return the same notification twice — the planner dedupes on `key`.
 */
export interface NotificationSource {
  /** Prefix of every key this source produces; must be unique and permanent. */
  id: string;
  /** Which switch turns it off. Several sources may share a channel. */
  channel: NotificationChannelId;
  build(context: NotificationContext): AppNotification[];
}

export interface BuildNotificationContextInput {
  vehicles: readonly Vehicle[];
  records: readonly MaintenanceRecord[];
  reminders: readonly MaintenanceReminder[];
  /** Optional: an app without the contrôle technique screens can omit it. */
  inspections?: readonly TechnicalInspection[];
  preferences?: NotificationPreferences;
  today?: IsoDate;
  now?: Date;
}

export function buildNotificationContext({
  vehicles,
  records,
  reminders,
  inspections = [],
  preferences = DEFAULT_NOTIFICATION_PREFERENCES,
  now = new Date(),
  today = todayIsoDate(now),
}: BuildNotificationContextInput): NotificationContext {
  return { vehicles, records, reminders, inspections, preferences, today, now };
}
