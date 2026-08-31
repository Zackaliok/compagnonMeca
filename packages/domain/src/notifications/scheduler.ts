import { NOTIFICATION_CHANNEL_LIST, type NotificationChannelDefinition } from './channels';
import type { AppNotification, ScheduledNotificationRef } from './notification';
import { planNotifications, reconcileNotifications } from './plan';
import type { NotificationContext, NotificationSource } from './source';

/**
 * What the OS currently allows.
 *
 * `unsupported` is its own value rather than a flavour of `denied`: a
 * browser without the Notification API, or Expo Go on Android since SDK
 * 53, is not a user who said no, and the settings screen has to say
 * something quite different in each case.
 */
export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

/**
 * The port each app implements over its platform's notification API —
 * `expo-notifications` on mobile, the Notification API and a service
 * worker on the web.
 *
 * Deliberately narrow, and deliberately keyed by our own `key` rather
 * than by whatever identifier the platform hands back: the planner has to
 * be able to say "this exact reminder is already pending" across app
 * restarts, and a platform identifier we would have to store somewhere is
 * one more thing to keep in sync with the OS. Implementations store the
 * key and the digest inside the notification's own payload.
 */
export interface NotificationScheduler {
  /** Whether the platform can do this at all — checked before anything else. */
  isSupported(): boolean;
  getPermission(): Promise<NotificationPermission>;
  /** Prompts the user. Only ever called from something the user just tapped. */
  requestPermission(): Promise<NotificationPermission>;
  /**
   * Declares the channels to the OS. Android needs them to exist before a
   * notification can name one; elsewhere this is a no-op.
   */
  configureChannels(channels: readonly NotificationChannelDefinition[]): Promise<void>;
  listScheduled(): Promise<ScheduledNotificationRef[]>;
  schedule(notification: AppNotification): Promise<void>;
  cancel(key: string): Promise<void>;
  cancelAll(): Promise<void>;
}

/**
 * Why a sync did nothing, when it did nothing. `synced` is the normal
 * case; the rest are what the settings screen turns into a sentence.
 */
export type NotificationSyncStatus = 'synced' | 'unsupported' | 'disabled' | 'permission-missing';

export interface NotificationSyncResult {
  status: NotificationSyncStatus;
  scheduled: number;
  cancelled: number;
  unchanged: number;
  /** What is pending after the run, soonest first. Empty unless `synced`. */
  pending: AppNotification[];
}

export interface SyncNotificationsOptions {
  scheduler: NotificationScheduler;
  context: NotificationContext;
  sources?: readonly NotificationSource[];
  channels?: readonly NotificationChannelDefinition[];
}

const EMPTY_COUNTS = { scheduled: 0, cancelled: 0, unchanged: 0, pending: [] as AppNotification[] };

/**
 * Brings what the OS is holding in line with what the fleet says it
 * should be holding.
 *
 * The counterpart of `runMaintenancePlanning()` for notifications, and
 * run right after it for the same reason: the projections it just moved
 * are what the notifications are about. Idempotent — a second run over an
 * unchanged fleet makes no OS calls beyond the one read.
 *
 * Turning the feature off, or having permission revoked from the system
 * settings, cancels everything: a notification firing for an app the user
 * has muted is the fastest way to have it muted at the OS level, which
 * cannot be undone from here.
 */
export async function syncNotifications({
  scheduler,
  context,
  sources,
  channels = NOTIFICATION_CHANNEL_LIST,
}: SyncNotificationsOptions): Promise<NotificationSyncResult> {
  if (!scheduler.isSupported()) return { status: 'unsupported', ...EMPTY_COUNTS };

  if (!context.preferences.enabled) {
    const cancelled = await cancelEverything(scheduler);
    return { status: 'disabled', ...EMPTY_COUNTS, cancelled };
  }

  if ((await scheduler.getPermission()) !== 'granted') {
    const cancelled = await cancelEverything(scheduler);
    return { status: 'permission-missing', ...EMPTY_COUNTS, cancelled };
  }

  await scheduler.configureChannels(channels);

  const desired = planNotifications({ context, sources });
  const diff = reconcileNotifications(desired, await scheduler.listScheduled());

  // Cancel first, then schedule: an interrupted run then leaves the user
  // with a missing reminder — which the next launch recreates — rather
  // than two notifications for the same entretien. Same ordering, and the
  // same reasoning, as the milestone planner.
  for (const key of diff.toCancel) await scheduler.cancel(key);
  for (const notification of diff.toSchedule) await scheduler.schedule(notification);

  return {
    status: 'synced',
    scheduled: diff.toSchedule.length,
    cancelled: diff.toCancel.length,
    unchanged: diff.unchanged.length,
    pending: desired,
  };
}

async function cancelEverything(scheduler: NotificationScheduler): Promise<number> {
  const pending = await scheduler.listScheduled();
  if (pending.length > 0) await scheduler.cancelAll();
  return pending.length;
}
