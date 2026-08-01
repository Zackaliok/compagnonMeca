import type { IsoDate } from '@compagnon-meca/domain';
import Storage from 'expo-sqlite/kv-store';

const STORAGE_KEY = 'compagnon-meca:briefing-seen-on';

/**
 * The day the launch summary was last dismissed.
 *
 * Once a day, not once a session: a phone app is backgrounded far more
 * often than it is closed, and a summary that reappears every time the
 * user switches back gets dismissed without being read — which is the one
 * failure a reminder cannot afford.
 *
 * Stored in the key/value store rather than the app's own database: it is
 * a device fact, not fleet data, so it has no business in the backup —
 * same reasoning as the theme preference.
 */
export async function readBriefingSeenOn(): Promise<IsoDate | null> {
  try {
    return await Storage.getItemAsync(STORAGE_KEY);
  } catch {
    // Show it again rather than risk swallowing it: the safe side.
    return null;
  }
}

export async function storeBriefingSeenOn(date: IsoDate): Promise<void> {
  try {
    await Storage.setItemAsync(STORAGE_KEY, date);
  } catch {
    // Nothing to do — it will simply be shown again.
  }
}
