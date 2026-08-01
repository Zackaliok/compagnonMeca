import { useColorScheme } from 'nativewind';

import { palette, type MobileColorName } from '../../theme.config';

export type { MobileColorName } from '../../theme.config';

/**
 * The semantic colors resolved for the scheme currently on screen.
 *
 * Most of the UI never needs this — `className="bg-surface"` already
 * follows the theme. It's for the React Native props that take a color
 * value and no class: the stack header, an ActivityIndicator, a
 * TextInput's placeholder, an SVG stroke.
 *
 * Reads apps/mobile/theme.config.js, the same module the Tailwind config
 * loads, so a class and a prop can't disagree about what `accent` is.
 */
export function useThemeColors(): Record<MobileColorName, string> {
  const { colorScheme } = useColorScheme();
  return palette[colorScheme === 'dark' ? 'dark' : 'light'];
}
