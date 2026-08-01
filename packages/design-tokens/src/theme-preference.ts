/**
 * What the user picked in the theme switcher. `system` is the default and
 * means "keep following the device", which is why it's a value of its own
 * rather than the absence of a stored preference: once someone has chosen
 * light or dark by hand, only picking `system` again gives the device
 * setting back control.
 */
export type ThemePreference = 'system' | 'light' | 'dark';

/** In switcher order. */
export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export const THEME_PREFERENCE_LABELS: Record<ThemePreference, string> = {
  system: 'Système',
  light: 'Clair',
  dark: 'Sombre',
};

/**
 * Where the preference is persisted — `localStorage` on web, the SQLite
 * key/value store on mobile. Namespaced because web shares the origin's
 * storage with whatever else is served from it.
 */
export const THEME_PREFERENCE_STORAGE_KEY = 'compagnon-meca:theme';

/** Guards against a hand-edited or outdated stored value. */
export function isThemePreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference);
}
