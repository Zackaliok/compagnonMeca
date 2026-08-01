import {
  isThemePreference,
  THEME_PREFERENCE_STORAGE_KEY,
  type ThemePreference,
} from '@compagnon-meca/design-tokens';

/**
 * Reading and applying the saved theme, browser-side. Every entry point
 * here assumes a DOM; the server never calls them.
 *
 * `localStorage` access is wrapped because it throws outright — not just
 * returns null — when the browser blocks storage for the origin (Safari's
 * private mode historically, third-party iframes today). A user who can't
 * persist a preference should still get a working app on the device theme.
 */

export function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_PREFERENCE_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function storeThemePreference(preference: ThemePreference): void {
  try {
    localStorage.setItem(THEME_PREFERENCE_STORAGE_KEY, preference);
  } catch {
    // Preference lost on reload, but the current session still switches.
  }
}

export function applyThemePreference(preference: ThemePreference): void {
  const dark =
    preference === 'dark' ||
    (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

/**
 * The same decision as `applyThemePreference`, as a string to be inlined
 * in the document head. It runs while the browser is still parsing the
 * HTML, so the saved theme is on <html> before the first paint — a React
 * effect would only get there after the page has already been painted
 * light. See node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md.
 *
 * Kept deliberately dumb (no imports, no optional chaining) since it ships
 * as-is to the browser, unbundled and untranspiled.
 */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  THEME_PREFERENCE_STORAGE_KEY,
)});var dark=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark)}catch(e){}})()`;
