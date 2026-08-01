import { Pressable, Text, View } from 'react-native';

/** The pill switch from the maquette's settings rows. */
export function Toggle({
  value,
  onValueChange,
  label,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      className={`h-7 w-12 shrink-0 justify-center rounded-full p-[3px] ${
        value ? 'bg-accent' : 'bg-line-strong'
      }`}
    >
      <View
        className={`h-[22px] w-[22px] rounded-full bg-surface ${value ? 'self-end' : 'self-start'}`}
      />
    </Pressable>
  );
}

/** The square check the maquette puts in front of a deadline or a preset. */
export function Checkbox({
  checked,
  onPress,
  label,
}: {
  checked: boolean;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      hitSlop={8}
      className={`h-6 w-6 shrink-0 items-center justify-center rounded-sm border-2 ${
        checked ? 'border-accent bg-accent' : 'border-line'
      }`}
    >
      {checked && <Text className="text-[13px] font-bold leading-none text-on-accent">{'✓'}</Text>}
    </Pressable>
  );
}
