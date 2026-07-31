import { semanticColors, type SemanticColorName } from '@compagnon-meca/design-tokens';
import { useColorScheme } from 'nativewind';

/**
 * The semantic colors resolved for the scheme currently on screen.
 *
 * Most of the UI never needs this — `className="bg-surface"` already
 * follows the theme. It's for the React Navigation / React Native props
 * that take a color value and no class: the stack header, an
 * ActivityIndicator, a TextInput's placeholder.
 */
export function useThemeColors(): Record<SemanticColorName, string> {
  const { colorScheme } = useColorScheme();
  return semanticColors[colorScheme === 'dark' ? 'dark' : 'light'];
}
