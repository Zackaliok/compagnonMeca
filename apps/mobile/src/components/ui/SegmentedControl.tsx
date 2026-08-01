import { Pressable, Text, View } from 'react-native';

/**
 * The two-up switch the maquette uses for Aperçu/Journal and À
 * venir/Historique: a sunken track with the active half raised out of it.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <View className="flex-row gap-1.5 rounded-lg bg-surface-raised p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`h-10 flex-1 items-center justify-center rounded-md ${
              active ? 'bg-surface' : ''
            }`}
          >
            <Text
              className={`text-[13px] font-semibold ${
                active ? 'text-foreground' : 'text-foreground-subtle'
              }`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
