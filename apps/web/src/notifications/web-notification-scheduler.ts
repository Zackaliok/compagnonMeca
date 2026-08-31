import {
  notificationDigest,
  type AppNotification,
  type NotificationChannelDefinition,
  type NotificationPermission,
  type NotificationScheduler,
  type ScheduledNotificationRef,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from '@/data/dexie-db';

/**
 * The domain's scheduler port over the browser.
 *
 * Where the phones hand a date to the OS and forget about it, the browser
 * has nowhere to put one: this keeps the queue in IndexedDB and
 * `NotificationRunner` drains it while a tab is open. The split matters —
 * everything about *what* to show and *when* stays in the domain and is
 * identical to mobile; only the holding of the queue differs.
 */
export class WebNotificationScheduler implements NotificationScheduler {
  constructor(private readonly db: CompagnonMecaDb) {}

  isSupported(): boolean {
    // Both halves are needed: the permission model comes from
    // `Notification`, and a notification shown from a page rather than
    // from a service worker registration cannot survive the tab closing
    // — nor be clicked usefully.
    return (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      'serviceWorker' in navigator &&
      typeof indexedDB !== 'undefined'
    );
  }

  getPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return Promise.resolve('unsupported');
    return Promise.resolve(toPermission(Notification.permission));
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'unsupported';
    return toPermission(await Notification.requestPermission());
  }

  configureChannels(_channels: readonly NotificationChannelDefinition[]): Promise<void> {
    // The web has no equivalent of an Android channel: the user's only
    // control is the site-wide permission. The per-channel switches in
    // the settings screen are the app's own, and the planner enforces
    // them before anything reaches here.
    void _channels;
    return Promise.resolve();
  }

  async listScheduled(): Promise<ScheduledNotificationRef[]> {
    if (!this.isSupported()) return [];
    const rows = await this.db.notificationQueue.toArray();
    return rows.map((row) => ({ key: row.key, digest: row.digest }));
  }

  async schedule(notification: AppNotification): Promise<void> {
    if (!this.isSupported()) return;
    // `put`, keyed on `key`: scheduling the same one twice replaces it,
    // exactly as it does on the phones.
    await this.db.notificationQueue.put({
      key: notification.key,
      digest: notificationDigest(notification),
      deliverAt: notification.deliverAt,
      notification,
    });
  }

  async cancel(key: string): Promise<void> {
    if (!this.isSupported()) return;
    await this.db.notificationQueue.delete(key);
  }

  async cancelAll(): Promise<void> {
    if (!this.isSupported()) return;
    await this.db.notificationQueue.clear();
  }
}

function toPermission(permission: NotificationPermission | string): NotificationPermission {
  if (permission === 'granted') return 'granted';
  if (permission === 'denied') return 'denied';
  return 'undetermined';
}
