import type { ThemePreference } from '@compagnon-meca/design-tokens';
import { colorScheme } from 'nativewind';
import { createContext, useContext, useState, type ReactNode } from 'react';

import { readThemePreference, storeThemePreference } from './theme-storage';

interface ThemeContextValue {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Reads the saved preference and hands it to NativeWind, which is what
 * actually flips `dark:` variants and the semantic color variables.
 * `system` resets the override so the device setting takes back over,
 * including later changes to it while the app is running.
 *
 * Called during startup, before the first screen renders, so the app never
 * paints light and then snaps to dark.
 */
export async function loadThemePreference(): Promise<ThemePreference> {
  const preference = await readThemePreference();
  colorScheme.set(preference);
  return preference;
}

export function ThemeProvider({
  initialPreference,
  children,
}: {
  initialPreference: ThemePreference;
  children: ReactNode;
}) {
  const [preference, setPreferenceState] = useState(initialPreference);

  function setPreference(next: ThemePreference) {
    setPreferenceState(next);
    colorScheme.set(next);
    void storeThemePreference(next);
  }

  return (
    <ThemeContext.Provider value={{ preference, setPreference }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}
