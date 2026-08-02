import { Pressable, Text, View } from 'react-native';

/** The small state pill: `En retard`, `Bientôt`, `520 km`. */
export function Chip({
  label,
  fill = 'bg-surface-raised',
  text = 'text-foreground-subtle',
}: {
  label: string;
  fill?: string;
  text?: string;
}) {
  return (
    <View className={`shrink-0 rounded-md px-2.5 py-1.5 ${fill}`}>
      <Text className={`font-mono text-[11px] font-semibold ${text}`}>{label}</Text>
    </View>
  );
}

/** A chip you can tap: filter rows, intervention types, vehicle pickers. */
export function ChipButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={`rounded-md border px-3.5 py-2.5 ${
        selected ? 'border-transparent bg-accent' : 'border-line bg-surface'
      }`}
    >
      <Text
        className={`text-xs font-semibold ${selected ? 'text-on-accent' : 'text-foreground-subtle'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
