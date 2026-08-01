'use client';

import type { ThemePreference } from '@compagnon-meca/design-tokens';
import { useEffect, useSyncExternalStore } from 'react';

import {
  applyThemePreference,
  readThemePreference,
  storeThemePreference,
} from '@/theme/theme-preference';

/**
 * The preference lives in `localStorage`, not in React state: the document
 * head script has already read it and themed <html> before React starts,
 * and a second copy in a provider would only be a chance for the two to
 * disagree. `useSyncExternalStore` subscribes the UI to that one value —
 * and gives the server `system` to render, so hydration matches the HTML
 * whatever the visitor saved.
 */
export function useThemePreference(): {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
} {
  const preference = useSyncExternalStore(subscribe, readThemePreference, getServerPreference);

  return {
    preference,
    setPreference(next: ThemePreference) {
      storeThemePreference(next);
      applyThemePreference(next);
      for (const listener of listeners) listener();
    },
  };
}

/**
 * Keeps <html> in step with things happening outside this page: the OS
 * theme changing while the preference is `system`, and another tab of the
 * app picking a different theme. Mounted once, app-wide — the switcher
 * isn't on screen for either of those.
 */
export function DeviceThemeWatcher() {
  const { preference } = useThemePreference();

  useEffect(() => {
    if (preference !== 'system') return;

    const media = matchMedia('(prefers-color-scheme: dark)');
    const followDevice = () => applyThemePreference('system');
    media.addEventListener('change', followDevice);
    return () => media.removeEventListener('change', followDevice);
  }, [preference]);

  useEffect(() => {
    const followOtherTabs = () => applyThemePreference(readThemePreference());
    addEventListener('storage', followOtherTabs);
    return () => removeEventListener('storage', followOtherTabs);
  }, []);

  return null;
}

const listeners = new Set<() => void>();

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  // `storage` only fires in the *other* tabs, which is exactly who needs
  // to hear about a preference this tab didn't make.
  addEventListener('storage', onStoreChange);

  return () => {
    listeners.delete(onStoreChange);
    removeEventListener('storage', onStoreChange);
  };
}

/** No storage on the server; it renders the same default for everyone. */
function getServerPreference(): ThemePreference {
  return 'system';
}
