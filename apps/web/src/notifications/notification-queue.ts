import type { AppNotification } from '@compagnon-meca/domain';

/**
 * A notification the page has been asked to show, and when.
 *
 * The browser has no way to hold a scheduled notification: there is no
 * equivalent of the OS queue the phones keep, the Notification Triggers
 * API never shipped, and a service worker cannot wake itself on a timer.
 * So the queue is ours — a table in IndexedDB, drained by the page while
 * it is open. See ADR 0014 for what that means for the user, and why it
 * is still worth having.
 */
export interface QueuedNotificationRow {
  /** The domain key: what `reconcileNotifications()` addresses it by. */
  key: string;
  digest: string;
  /** ISO 8601, and the index the runner queries by. */
  deliverAt: string;
  /** The whole notification, so showing it needs no second lookup. */
  notification: AppNotification;
}
