import { toBrandSlug } from '@compagnon-meca/domain';
import { useState } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

/** Enough to be useful, few enough that the list doesn't cover the form. */
const MAX_SUGGESTIONS = 6;

export interface FormComboFieldProps<T extends FieldValues> extends Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur'
> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  error?: string;
  /** Catalogue entries to propose. An empty list makes this a plain field. */
  suggestions: readonly string[];
}

/**
 * A text field that proposes known values while you type — marque and
 * modèle. It stays a `TextInput`, never a picker: the catalogue covers the
 * mainstream brands, and the vehicle it doesn't know has to remain just as
 * easy to enter as the one it does.
 *
 * `FormTextField` is the sibling to reach for when there's nothing to
 * suggest; this one only adds the list underneath.
 */
export function FormComboField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  suggestions,
  ...inputProps
}: FormComboFieldProps<T>) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-foreground-muted">{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <SuggestingInput
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            suggestions={suggestions}
            inputProps={inputProps}
          />
        )}
      />
      {error && <Text className="text-sm text-danger">{error}</Text>}
    </View>
  );
}

function SuggestingInput({
  value,
  onChange,
  onBlur,
  suggestions,
  inputProps,
}: {
  value: unknown;
  onChange: (value: string) => void;
  onBlur: () => void;
  suggestions: readonly string[];
  inputProps: Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'>;
}) {
  const [focused, setFocused] = useState(false);
  const colors = useThemeColors();

  const text = typeof value === 'string' ? value : '';
  const typed = toBrandSlug(text);

  // `toBrandSlug` on both sides so "moto guzzi" finds "Moto Guzzi" and
  // "cb500" finds "CB500F" — the same accent- and punctuation-blind fold the
  // catalogue uses to recognise a brand.
  const matches = suggestions
    .filter((suggestion) => {
      const candidate = toBrandSlug(suggestion);
      // An exact hit means the user has already picked: nothing left to
      // suggest, and the list gets out of the way.
      return typed !== candidate && (typed === '' || candidate.includes(typed));
    })
    .slice(0, MAX_SUGGESTIONS);

  const open = focused && matches.length > 0;

  return (
    <View>
      <TextInput
        value={text}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur();
        }}
        autoCorrect={false}
        className="rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-foreground"
        placeholderTextColor={colors['foreground-faint']}
        {...inputProps}
      />

      {open && (
        <View className="mt-1 overflow-hidden rounded-md border border-line bg-surface-raised">
          {matches.map((suggestion, index) => (
            <Pressable
              key={suggestion}
              accessibilityRole="button"
              // The parent ScrollView carries `keyboardShouldPersistTaps`,
              // without which this first tap would only dismiss the keyboard.
              onPress={() => {
                onChange(suggestion);
                setFocused(false);
              }}
              className={`px-3 py-2.5 ${index > 0 ? 'border-t border-line' : ''}`}
            >
              <Text className="text-sm text-foreground">{suggestion}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
