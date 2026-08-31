import type {
  AppNotification,
  NotificationChannelDefinition,
  NotificationPermission,
  NotificationScheduler,
  ScheduledNotificationRef,
} from '../notifications';
import { notificationDigest } from '../notifications';

/**
 * A scheduler that keeps its queue in a Map — for the domain's own tests,
 * and as the reference the platform adapters are checked against by
 * `runNotificationSchedulerContractTests`.
 */
export class InMemoryNotificationScheduler implements NotificationScheduler {
  private queue = new Map<string, AppNotification>();
  private permission: NotificationPermission;
  private supported: boolean;

  /** Channels handed to `configureChannels`, for tests that assert on them. */
  configuredChannels: NotificationChannelDefinition[] = [];

  constructor({
    permission = 'granted',
    supported = true,
  }: { permission?: NotificationPermission; supported?: boolean } = {}) {
    this.permission = permission;
    this.supported = supported;
  }

  isSupported(): boolean {
    return this.supported;
  }

  getPermission(): Promise<NotificationPermission> {
    return Promise.resolve(this.permission);
  }

  requestPermission(): Promise<NotificationPermission> {
    if (this.permission === 'undetermined') this.permission = 'granted';
    return Promise.resolve(this.permission);
  }

  configureChannels(channels: readonly NotificationChannelDefinition[]): Promise<void> {
    this.configuredChannels = [...channels];
    return Promise.resolve();
  }

  listScheduled(): Promise<ScheduledNotificationRef[]> {
    return Promise.resolve(
      [...this.queue.values()].map((notification) => ({
        key: notification.key,
        digest: notificationDigest(notification),
      })),
    );
  }

  schedule(notification: AppNotification): Promise<void> {
    this.queue.set(notification.key, notification);
    return Promise.resolve();
  }

  cancel(key: string): Promise<void> {
    this.queue.delete(key);
    return Promise.resolve();
  }

  cancelAll(): Promise<void> {
    this.queue.clear();
    return Promise.resolve();
  }

  /** Test helper: the notifications actually pending, soonest first. */
  pending(): AppNotification[] {
    return [...this.queue.values()].sort(
      (a, b) => Date.parse(a.deliverAt) - Date.parse(b.deliverAt),
    );
  }

  /** Test helper: pretend the user answered the OS prompt this way. */
  setPermission(permission: NotificationPermission): void {
    this.permission = permission;
  }
}
