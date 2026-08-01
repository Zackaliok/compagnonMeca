import { THEME_PREFERENCE_LABELS, THEME_PREFERENCES } from '@compagnon-meca/design-tokens';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '../theme/theme-context';

/**
 * Three explicit choices rather than a light/dark toggle: "Système" has to
 * stay reachable, otherwise the first tap would permanently stop the app
 * from following the device.
 */
export function ThemeSwitcher() {
  const { preference, setPreference } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      className="flex-row self-start gap-1 rounded-md border border-line p-1"
    >
      {THEME_PREFERENCES.map((option) => {
        const selected = option === preference;

        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => setPreference(option)}
            className={`rounded-sm px-3 py-2 ${selected ? 'bg-accent' : ''}`}
          >
            <Text
              className={`font-medium ${selected ? 'text-on-accent' : 'text-foreground-muted'}`}
            >
              {THEME_PREFERENCE_LABELS[option]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
