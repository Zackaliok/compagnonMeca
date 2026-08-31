import type { NotificationChannelId } from './channels';

/**
 * One notification the app wants the OS to deliver at a given instant.
 *
 * It is a *description*, not a handle: nothing here knows whether it will
 * be handed to `expo-notifications`, to a service worker or to a fake in
 * a test. The planner produces these, the scheduler port takes them.
 */
export interface AppNotification {
  /**
   * Identity across planning runs. Two runs that see the same fleet must
   * produce the same key for the same reminder, otherwise every app
   * launch would pile a duplicate onto the previous one instead of
   * replacing it. Built with `notificationKey()`.
   */
  key: string;
  channel: NotificationChannelId;
  /** Bold line. Short: Android truncates around 40 characters. */
  title: string;
  body: string;
  /** The instant the OS should deliver it, ISO 8601 with an offset. */
  deliverAt: string;
  /** Where a tap should land in the app — an app route, e.g. `/vehicles/abc`. */
  route?: string;
  /** Whatever the source wants handed back on tap. Strings only, so it survives a round trip through the OS. */
  data?: Record<string, string>;
  /** Groups related notifications in the tray (Android group, iOS thread). */
  threadKey?: string;
}

/**
 * `maintenance:reminder:abc123` — the parts are joined rather than
 * concatenated freely so that a source can never accidentally collide
 * with another one by naming its subject the same way.
 *
 * Separators are stripped from the parts for the same reason: a subject
 * id containing `:` would otherwise shift the meaning of every field
 * after it.
 */
export function notificationKey(sourceId: string, ...parts: string[]): string {
  return [sourceId, ...parts].map((part) => part.replace(/:/g, '_')).join(':');
}

/**
 * Everything about a notification that, if it changed, means the pending
 * one is stale and has to be replaced.
 *
 * This is what makes the sync idempotent: a second run over an unchanged
 * fleet computes the same digests, finds nothing to do, and touches
 * nothing. Only fields the user would actually see a difference in are
 * included — reordering `data` must not cause a reschedule.
 */
export function notificationDigest(notification: AppNotification): string {
  return [
    notification.key,
    notification.channel,
    notification.deliverAt,
    notification.title,
    notification.body,
    notification.route ?? '',
  ].join('|');
}

/** What a scheduler can tell us about a notification already pending. */
export interface ScheduledNotificationRef {
  key: string;
  /** The digest stored alongside it when it was scheduled. */
  digest: string;
}
