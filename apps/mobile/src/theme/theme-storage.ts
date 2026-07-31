import {
  isThemePreference,
  THEME_PREFERENCE_STORAGE_KEY,
  type ThemePreference,
} from '@compagnon-meca/design-tokens';
import Storage from 'expo-sqlite/kv-store';

/**
 * The theme preference lives in expo-sqlite's key/value store rather than
 * the app's own database: it's a device setting, not fleet data, so it has
 * no business in the Drizzle schema (nor in the JSON backup, which is
 * meant to be portable between devices).
 */

export async function readThemePreference(): Promise<ThemePreference> {
  try {
    const stored = await Storage.getItemAsync(THEME_PREFERENCE_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    // A theme is never worth blocking startup over.
    return 'system';
  }
}

export async function storeThemePreference(preference: ThemePreference): Promise<void> {
  try {
    await Storage.setItemAsync(THEME_PREFERENCE_STORAGE_KEY, preference);
  } catch {
    // Preference lost on restart, but the current session still switches.
  }
}
