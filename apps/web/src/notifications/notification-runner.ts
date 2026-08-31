import type { AppNotification } from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from '@/data/dexie-db';

import { notificationServiceWorker } from './service-worker';

/**
 * How late a notification may be and still be worth showing.
 *
 * The browser only fires what the page is open for. Someone who closes
 * the laptop at 18h and opens it at 9h the next morning should still get
 * the 8h30 rappel — that is the whole point. Someone coming back after a
 * fortnight should not get a fortnight of them: those deadlines have
 * moved on, and the next sync will schedule whatever is true today.
 */
export const MISSED_NOTIFICATION_GRACE_MS = 12 * 60 * 60 * 1000;

/** How often an open tab looks for something due. */
export const RUNNER_INTERVAL_MS = 60_000;

/**
 * Drains the queue: shows what is due, drops what is too late to matter.
 *
 * A shown notification is removed from the queue — it has happened. The
 * next `runNotificationSync()` re-plans the same reminder at its next
 * occasion (a week later for something still not done), which is what
 * makes "one rappel a week" true here as well as on the phones.
 */
export async function flushDueNotifications(
  db: CompagnonMecaDb,
  now: Date = new Date(),
): Promise<AppNotification[]> {
  const due = await db.notificationQueue
    .where('deliverAt')
    .belowOrEqual(now.toISOString())
    .toArray();
  if (due.length === 0) return [];

  const registration = await notificationServiceWorker();
  const shown: AppNotification[] = [];

  for (const row of due) {
    const lateBy = now.getTime() - Date.parse(row.deliverAt);

    if (registration && lateBy <= MISSED_NOTIFICATION_GRACE_MS) {
      try {
        await registration.showNotification(row.notification.title, {
          body: row.notification.body,
          // Same tag as the key: a rappel that fires again next week
          // replaces the one still sitting in the tray instead of
          // stacking a second copy of the same sentence under it.
          tag: row.key,
          data: { route: row.notification.route ?? '/', key: row.key },
          icon: '/icons/notification.svg',
          badge: '/icons/notification-badge.svg',
        });
        shown.push(row.notification);
      } catch (error) {
        // Permission revoked between the sync and now, or a browser that
        // refuses from this context: leave the row for the next pass
        // rather than losing the reminder silently.
        console.warn('Could not show a notification', error);
        continue;
      }
    }

    // Dropped or shown, it leaves the queue either way: keeping a stale
    // row would have it fire on the next tab that opens.
    await db.notificationQueue.delete(row.key);
  }

  return shown;
}

/**
 * Watches the queue for as long as the tab lives.
 *
 * The interval is the floor, not the mechanism: browsers throttle timers
 * in background tabs, so a `visibilitychange` check catches up the moment
 * the user comes back — which is also the moment a late rappel is most
 * likely to still be worth reading.
 */
export function startNotificationRunner(db: CompagnonMecaDb): () => void {
  let stopped = false;

  const tick = () => {
    if (stopped) return;
    flushDueNotifications(db).catch((error: unknown) => {
      console.warn('Notification runner failed', error);
    });
  };

  const onVisible = () => {
    if (document.visibilityState === 'visible') tick();
  };

  tick();
  const interval = setInterval(tick, RUNNER_INTERVAL_MS);
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    stopped = true;
    clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
