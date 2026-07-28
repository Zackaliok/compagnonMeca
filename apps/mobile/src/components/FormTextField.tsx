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
  /** Coerces the text input's value to a number (or undefined when empty and `optional`). */
  numeric?: boolean;
  optional?: boolean;
}

/** Shared text field for VehicleForm/MaintenanceRecordForm — wraps a Controller since RN's TextInput isn't ref-registrable like a DOM <input>. */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  numeric,
  optional,
  ...inputProps
}: FormTextFieldProps<T>) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-neutral-700">{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            onBlur={onBlur}
            onChangeText={(text) => {
              if (!numeric) {
                onChange(text);
                return;
              }
              onChange(text === '' ? (optional ? undefined : NaN) : Number(text));
            }}
            value={value == null ? '' : String(value)}
            keyboardType={numeric ? 'numeric' : 'default'}
            className="rounded-md border border-neutral-300 px-3 py-2 text-base"
            placeholderTextColor="#94a3b8"
            {...inputProps}
          />
        )}
      />
      {error && <Text className="text-sm text-danger-600">{error}</Text>}
    </View>
  );
}
