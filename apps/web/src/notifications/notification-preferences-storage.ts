import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  parseNotificationPreferencesJson,
  pruneUnknownChannels,
  type NotificationPreferences,
} from '@compagnon-meca/domain';

const STORAGE_KEY = 'compagnon-meca:notification-preferences';

/**
 * The notification settings, in `localStorage` next to the theme.
 *
 * A browser setting, not fleet data: permission is granted per origin per
 * browser, and a JSON backup restored on another machine has no business
 * turning notifications on there. Reads and writes are wrapped because
 * `localStorage` throws outright — not merely returns null — when the
 * browser blocks storage for the origin.
 */
export function readNotificationPreferences(): NotificationPreferences {
  try {
    return parseNotificationPreferencesJson(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export function storeNotificationPreferences(preferences: NotificationPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pruneUnknownChannels(preferences)));
  } catch {
    // Lost on reload; the current session still behaves as asked.
  }
}
