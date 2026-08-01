'use client';

import { THEME_PREFERENCE_LABELS, THEME_PREFERENCES } from '@compagnon-meca/design-tokens';

import { useThemePreference } from '@/theme/theme';

/**
 * Three explicit choices rather than a light/dark toggle: "Système" has to
 * stay reachable, otherwise the first tap on a toggle would permanently
 * stop the app from following the device.
 */
export function ThemeSwitcher() {
  const { preference, setPreference } = useThemePreference();

  return (
    <div
      role="radiogroup"
      aria-label="Thème"
      className="flex w-fit gap-1 rounded-md border border-line p-1"
    >
      {THEME_PREFERENCES.map((option) => {
        const selected = option === preference;

        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setPreference(option)}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium ${
              selected ? 'bg-accent text-on-accent' : 'text-foreground-muted hover:bg-surface-muted'
            }`}
          >
            {THEME_PREFERENCE_LABELS[option]}
          </button>
        );
      })}
    </div>
  );
}
