import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  parseNotificationPreferencesJson,
  pruneUnknownChannels,
  type NotificationPreferences,
} from '@compagnon-meca/domain';
import Storage from 'expo-sqlite/kv-store';

const STORAGE_KEY = 'compagnon-meca:notification-preferences';

/**
 * Where the notification settings live: the key/value store, next to the
 * theme and to the day the launch summary was last dismissed — not the
 * Drizzle schema, and not the JSON backup.
 *
 * A backup is meant to be restored onto another device, and permission to
 * notify is granted per install. Carrying "notifications on, 8h30" across
 * would either be a lie (the new device never asked) or an app that
 * starts notifying on a phone whose owner never agreed to it.
 */
export async function readNotificationPreferences(): Promise<NotificationPreferences> {
  try {
    return parseNotificationPreferencesJson(await Storage.getItemAsync(STORAGE_KEY));
  } catch {
    // Silence rather than a crash, and silence rather than a guess.
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export async function storeNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<void> {
  try {
    await Storage.setItemAsync(STORAGE_KEY, JSON.stringify(pruneUnknownChannels(preferences)));
  } catch {
    // Lost on restart; the current session still behaves as asked.
  }
}
