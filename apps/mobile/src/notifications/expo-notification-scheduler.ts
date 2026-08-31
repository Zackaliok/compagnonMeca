import {
  NOTIFICATION_CHANNEL_DEFINITIONS,
  type AppNotification,
  type NotificationChannelDefinition,
  type NotificationPermission,
  type NotificationScheduler,
  type ScheduledNotificationRef,
} from '@compagnon-meca/domain';
import { notificationDigest } from '@compagnon-meca/domain';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Keys we put in the notification's own `data` payload.
 *
 * The domain identifies a notification by *its* key, not by the string
 * expo-notifications hands back, so that a reminder stays recognisable
 * across app restarts without the app keeping a second index of its own
 * next to the OS queue. The identifier we schedule with is the domain
 * key, and the digest rides along in the payload — read back by
 * `listScheduled()` and compared by `reconcileNotifications()`.
 */
const KEY_FIELD = 'notificationKey';
const DIGEST_FIELD = 'notificationDigest';

export const NOTIFICATION_ROUTE_FIELD = 'route';

/** Whether this build can schedule anything at all. */
export function supportsNotifications(): boolean {
  // Web is served by the Next.js app, which has its own adapter; the
  // Expo web target exists only so `expo start --web` keeps working.
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/**
 * `expo-notifications` behind the domain's port.
 *
 * Everything scheduled here is a **local** notification: the device
 * itself holds the queue and fires at the appointed time, with no server
 * and no network. That is the whole reason the feature fits an
 * application that stores nothing online (ADR 0003) — see ADR 0014 for
 * the reasoning, and for what a real remote push would cost.
 */
export class ExpoNotificationScheduler implements NotificationScheduler {
  isSupported(): boolean {
    return supportsNotifications();
  }

  async getPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'unsupported';
    return toPermission(await Notifications.getPermissionsAsync());
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'unsupported';

    // Android needs its channels to exist before the prompt, otherwise
    // the system settings the user is sent to show nothing to tune.
    await this.configureChannels(Object.values(NOTIFICATION_CHANNEL_DEFINITIONS));

    return toPermission(
      await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      }),
    );
  }

  async configureChannels(channels: readonly NotificationChannelDefinition[]): Promise<void> {
    if (Platform.OS !== 'android') return;

    for (const channel of channels) {
      await Notifications.setNotificationChannelAsync(channel.id, {
        name: channel.label,
        description: channel.description,
        importance:
          channel.importance === 'high'
            ? Notifications.AndroidImportance.HIGH
            : Notifications.AndroidImportance.DEFAULT,
      });
    }
  }

  async listScheduled(): Promise<ScheduledNotificationRef[]> {
    if (!this.isSupported()) return [];

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();

    return scheduled.flatMap((request) => {
      const data = request.content.data as Record<string, unknown> | null | undefined;
      const key = data?.[KEY_FIELD];
      const digest = data?.[DIGEST_FIELD];
      // Anything without our payload was not scheduled by this code —
      // leave it alone rather than reporting a key the planner would
      // then feel entitled to cancel.
      if (typeof key !== 'string' || typeof digest !== 'string') return [];
      return [{ key, digest }];
    });
  }

  async schedule(notification: AppNotification): Promise<void> {
    if (!this.isSupported()) return;

    await Notifications.scheduleNotificationAsync({
      // The domain key doubles as the OS identifier: scheduling the same
      // key twice replaces rather than duplicates, which is exactly what
      // the reconciliation expects.
      identifier: notification.key,
      content: {
        title: notification.title,
        body: notification.body,
        data: {
          ...notification.data,
          [KEY_FIELD]: notification.key,
          [DIGEST_FIELD]: notificationDigest(notification),
          ...(notification.route ? { [NOTIFICATION_ROUTE_FIELD]: notification.route } : {}),
        },
        // `threadIdentifier` is read-only on this SDK, so grouping in the
        // tray is left to the OS. What can be set is how loudly iOS
        // presents it, which is what the channel's importance means there.
        ...(NOTIFICATION_CHANNEL_DEFINITIONS[notification.channel].importance === 'high'
          ? { interruptionLevel: 'timeSensitive' as const }
          : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(notification.deliverAt),
        ...(Platform.OS === 'android' ? { channelId: notification.channel } : {}),
      },
    });
  }

  async cancel(key: string): Promise<void> {
    if (!this.isSupported()) return;
    // Cancelling something already gone is not an error on either
    // platform, which is what lets the reconciliation stay declarative.
    await Notifications.cancelScheduledNotificationAsync(key);
  }

  async cancelAll(): Promise<void> {
    if (!this.isSupported()) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

/**
 * iOS answers a first request with `granted: false, canAskAgain: true`
 * before the user has decided anything; conflating that with a refusal
 * would have the settings screen tell him to go to the system settings
 * for a prompt he has never seen.
 */
function toPermission(status: Notifications.NotificationPermissionsStatus): NotificationPermission {
  if (status.granted) return 'granted';
  if (status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}
