import type { PlannedMaintenanceFormValues } from '@compagnon-meca/domain';
import { plannedMaintenanceFormSchema, todayIsoDate } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text } from 'react-native';

import { FormTextField } from './FormTextField';

export function PlannedMaintenanceForm({
  onSubmit,
  submitLabel,
}: {
  onSubmit: (values: PlannedMaintenanceFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PlannedMaintenanceFormValues>({
    resolver: zodResolver(plannedMaintenanceFormSchema),
    defaultValues: { dueDate: todayIsoDate() },
  });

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
          placeholder="Contrôle technique, passage au garage..."
          error={errors.title?.message}
        />

        <FormTextField
          control={control}
          name="dueDate"
          label="Date prévue (AAAA-MM-JJ)"
          error={errors.dueDate?.message}
        />

        <FormTextField
          control={control}
          name="dueMileage"
          label="Au kilométrage (optionnel)"
          error={errors.dueMileage?.message}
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

        <Text className="text-sm text-foreground-subtle">
          Un entretien planifié reste à la date que vous choisissez. Il n&apos;est pas repoussé
          automatiquement : passé cette date, il apparaît simplement en retard.
        </Text>

        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          className="mt-2 items-center rounded-md bg-accent px-4 py-3"
        >
          <Text className="font-medium text-on-accent">{submitLabel}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
