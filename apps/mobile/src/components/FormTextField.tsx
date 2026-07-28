import { useState } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

export interface FormTextFieldProps<T extends FieldValues> extends Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur'
> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  error?: string;
  /** Coerces the text input's value to a number (or undefined once empty). */
  numeric?: boolean;
}

/** Shared text field for VehicleForm/MaintenanceRecordForm — wraps a Controller since RN's TextInput isn't ref-registrable like a DOM <input>. */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  numeric,
  ...inputProps
}: FormTextFieldProps<T>) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-neutral-700">{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <NumericAwareInput
            numeric={numeric}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            inputProps={inputProps}
          />
        )}
      />
      {error && <Text className="text-sm text-danger-600">{error}</Text>}
    </View>
  );
}

/**
 * Tracks its own displayed text separately from the numeric value it
 * reports to react-hook-form. Deriving the displayed text directly from
 * the numeric value (`String(value)`) meant clearing the field re-derived
 * "NaN" from `Number('')` and re-displayed it — impossible to leave
 * empty. Here, what's on screen is always exactly what was typed; empty
 * or unparseable text reports `undefined` upstream instead of NaN.
 */
function NumericAwareInput({
  numeric,
  value,
  onChange,
  onBlur,
  inputProps,
}: {
  numeric: boolean | undefined;
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  inputProps: Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'>;
}) {
  const [text, setText] = useState(() => (value == null ? '' : String(value)));

  return (
    <TextInput
      value={text}
      onBlur={onBlur}
      onChangeText={(nextText) => {
        setText(nextText);
        if (!numeric) {
          onChange(nextText);
          return;
        }
        const parsed = Number(nextText);
        onChange(nextText.trim() === '' || Number.isNaN(parsed) ? undefined : parsed);
      }}
      keyboardType={numeric ? 'numeric' : 'default'}
      className="rounded-md border border-neutral-300 px-3 py-2 text-base"
      placeholderTextColor="#94a3b8"
      {...inputProps}
    />
  );
}
