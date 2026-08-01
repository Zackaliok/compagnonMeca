import type { MaintenanceRecord, MaintenanceRecordInput } from '@compagnon-meca/domain';
import { getInvoice, maintenanceRecordInputSchema, withInvoice } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { FormTextField } from './FormTextField';
import { InvoiceField } from './InvoiceField';

export interface MaintenanceRecordFormProps {
  vehicleId: string;
  defaultValues?: MaintenanceRecord;
  /** Prefills the intervention when the form is opened from a rappel. */
  initialTitle?: string;
  onSubmit: (input: MaintenanceRecordInput) => Promise<void>;
  submitLabel: string;
}

export function MaintenanceRecordForm({
  vehicleId,
  defaultValues,
  initialTitle,
  onSubmit,
  submitLabel,
}: MaintenanceRecordFormProps) {
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<MaintenanceRecordInput>({
    resolver: zodResolver(maintenanceRecordInputSchema),
    defaultValues: defaultValues ?? {
      vehicleId,
      date: new Date().toISOString().slice(0, 10),
      title: initialTitle,
      attachments: [],
    },
  });

  const attachments = watch('attachments') ?? [];

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        className="flex-1 bg-background p-4"
        contentContainerClassName="gap-4 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        <FormTextField
          control={control}
          name="title"
          label="Intervention"
          placeholder="Vidange, plaquettes de frein..."
          error={errors.title?.message}
        />

        <View className="flex-row gap-4">
          <View className="flex-1">
            <FormTextField
              control={control}
              name="date"
              label="Date (AAAA-MM-JJ)"
              error={errors.date?.message}
            />
          </View>
          <View className="flex-1">
            <FormTextField
              control={control}
              name="mileageAtService"
              label="Kilométrage"
              error={errors.mileageAtService?.message}
              numeric
              placeholder="0"
            />
          </View>
        </View>

        <FormTextField
          control={control}
          name="cost"
          label="Coût en € (optionnel)"
          error={errors.cost?.message}
          numeric
          placeholder="0"
        />

        <FormTextField
          control={control}
          name="description"
          label="Notes (optionnel)"
          multiline
          numberOfLines={3}
        />

        <InvoiceField
          invoice={getInvoice({ attachments })}
          onChange={(invoice) =>
            setValue('attachments', withInvoice(attachments, invoice), { shouldDirty: true })
          }
        />

        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          className="mt-2 items-center rounded-md bg-accent px-4 py-3 disabled:opacity-50"
        >
          <Text className="font-medium text-on-accent">{submitLabel}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
