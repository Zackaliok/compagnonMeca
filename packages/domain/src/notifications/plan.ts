import {
  notificationDigest,
  type AppNotification,
  type ScheduledNotificationRef,
} from './notification';
import { isChannelEnabled } from './preferences';
import type { NotificationContext, NotificationSource } from './source';
import { DEFAULT_NOTIFICATION_SOURCES } from './sources';

/**
 * How many notifications the app is willing to leave pending.
 *
 * iOS keeps only the 64 soonest local notifications an app has scheduled
 * and silently drops the rest — a fleet of six vehicles is enough to go
 * past that, and going past it silently means losing the *last* ones,
 * which are the ones the user has not dealt with yet. Capping here, on
 * the soonest first, makes the loss deliberate and puts it at the far end
 * of the queue instead. The plan is recomputed on every launch, so what
 * falls off the end comes back as the front of the queue empties.
 */
export const MAX_SCHEDULED_NOTIFICATIONS = 60;

export interface PlanNotificationsOptions {
  context: NotificationContext;
  sources?: readonly NotificationSource[];
  limit?: number;
}

/**
 * What the OS should be holding right now, given the fleet and the user's
 * switches: sources asked in order, silenced channels dropped, past
 * instants dropped, duplicates dropped, soonest first, capped.
 *
 * Pure — it schedules nothing. `syncNotifications()` is what turns this
 * into calls on a scheduler.
 */
export function planNotifications({
  context,
  sources = DEFAULT_NOTIFICATION_SOURCES,
  limit = MAX_SCHEDULED_NOTIFICATIONS,
}: PlanNotificationsOptions): AppNotification[] {
  if (!context.preferences.enabled) return [];

  const nowMs = context.now.getTime();
  const byKey = new Map<string, AppNotification>();

  for (const source of sources) {
    if (!isChannelEnabled(context.preferences, source.channel)) continue;

    for (const notification of source.build(context)) {
      // A notification the OS would have to deliver in the past is one it
      // either fires immediately or refuses outright, depending on the
      // platform. Neither is what the source meant.
      if (Date.parse(notification.deliverAt) <= nowMs) continue;
      // First source wins: the registry order is the tie-break, and it is
      // stable, which is what the digest comparison needs.
      if (!byKey.has(notification.key)) byKey.set(notification.key, notification);
    }
  }

  return [...byKey.values()]
    .sort(
      (a, b) =>
        Date.parse(a.deliverAt) - Date.parse(b.deliverAt) ||
        (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
    )
    .slice(0, Math.max(0, limit));
}

export interface NotificationPlanDiff {
  /** To hand to the scheduler: new, or changed since it was scheduled. */
  toSchedule: AppNotification[];
  /** Keys the OS is still holding that the plan no longer wants. */
  toCancel: string[];
  /** Already pending, identical — the whole point of the digest. */
  unchanged: AppNotification[];
}

/**
 * The difference between what should be pending and what is.
 *
 * Same shape and same reasoning as `planMilestones()`: recomputing the
 * whole plan and diffing it is what makes a run idempotent, so opening
 * the app twice in a minute costs one read and zero OS calls. A changed
 * notification is cancelled and rescheduled rather than edited, because
 * neither platform lets a pending notification be edited in place.
 */
export function reconcileNotifications(
  desired: readonly AppNotification[],
  scheduled: readonly ScheduledNotificationRef[],
): NotificationPlanDiff {
  const pending = new Map(scheduled.map((ref) => [ref.key, ref.digest]));
  const wanted = new Map(
    desired.map((notification) => [notification.key, notificationDigest(notification)]),
  );

  const toSchedule: AppNotification[] = [];
  const unchanged: AppNotification[] = [];

  for (const notification of desired) {
    if (pending.get(notification.key) === wanted.get(notification.key)) {
      unchanged.push(notification);
    } else {
      toSchedule.push(notification);
    }
  }

  // Everything pending that the plan no longer wants, plus everything it
  // still wants but differently: the stale one has to go before its
  // replacement is scheduled, or the OS would hold both.
  const toCancel = scheduled
    .filter((ref) => wanted.get(ref.key) !== ref.digest)
    .map((ref) => ref.key);

  return { toSchedule, toCancel, unchanged };
}
