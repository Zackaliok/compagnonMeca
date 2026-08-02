import { semanticColors, type SemanticColorName } from '@compagnon-meca/design-tokens';
import { useColorScheme } from 'nativewind';

export type { SemanticColorName } from '@compagnon-meca/design-tokens';

/**
 * The semantic colors resolved for the scheme currently on screen.
 *
 * Most of the UI never needs this — `className="bg-surface"` already
 * follows the theme. It's for the React Native props that take a color
 * value and no class: the stack header, an ActivityIndicator, a
 * TextInput's placeholder, an SVG stroke.
 *
 * Reads `@compagnon-meca/design-tokens`, whose CommonJS mirror the
 * Tailwind config compiles into the `--cm-*` variables, so a class and a
 * prop can't disagree about what `accent` is.
 */
export function useThemeColors(): Record<SemanticColorName, string> {
  const { colorScheme } = useColorScheme();
  return semanticColors[colorScheme === 'dark' ? 'dark' : 'light'];
}
