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
      className="flex w-fit gap-1 rounded-md bg-surface-muted p-1"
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
            className={`h-9 rounded-sm px-4 font-sans text-[12.5px] font-semibold transition-colors ${
              selected
                ? 'bg-surface text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.18)]'
                : 'text-foreground-subtle hover:text-foreground'
            }`}
          >
            {THEME_PREFERENCE_LABELS[option]}
          </button>
        );
      })}
    </div>
  );
}
