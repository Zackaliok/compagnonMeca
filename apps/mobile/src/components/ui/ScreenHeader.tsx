import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/useThemeColors';

import { Icon } from './Icon';

/**
 * The header the maquette gives its pushed screens: a square back button,
 * a centred title, and whatever the screen puts on the right — kept
 * balanced by an empty box of the same width when there is nothing.
 */
export function ScreenHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const router = useRouter();
  const colors = useThemeColors();

  return (
    <View className="flex-row items-center justify-between gap-3">
      <Pressable
        onPress={onBack ?? (() => router.back())}
        accessibilityRole="button"
        accessibilityLabel="Retour"
        className="h-11 w-11 items-center justify-center rounded-md border border-line bg-surface"
      >
        <View style={{ transform: [{ rotate: '180deg' }] }}>
          <Icon name="chevron" size={18} color={colors.foreground} />
        </View>
      </Pressable>

      <Text className="flex-1 text-center font-display text-base font-bold text-foreground">
        {title}
      </Text>

      <View className="h-11 w-11 items-center justify-center">{right}</View>
    </View>
  );
}
