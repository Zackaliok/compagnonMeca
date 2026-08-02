import type { PlannedMaintenanceFormValues } from '@compagnon-meca/domain';
import { plannedMaintenanceFormSchema, todayIsoDate } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text } from 'react-native';

import { FormTextField } from './FormTextField';
import { ScreenHeader } from './ui/ScreenHeader';

export function PlannedMaintenanceForm({
  onSubmit,
  submitLabel,
}: {
  onSubmit: (values: PlannedMaintenanceFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const router = useRouter();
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
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        contentContainerClassName="gap-4 px-5 pb-10 pt-1"
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title="Planifier un entretien" onBack={() => router.back()} />

        <FormTextField
          control={control}
          name="title"
          label="Intervention"
          placeholder="Contrôle technique, passage au garage…"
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

        <Text className="font-mono text-[11px] leading-[16px] text-foreground-faint">
          Un entretien planifié reste à la date que vous choisissez. Il n&apos;est pas repoussé
          automatiquement : passé cette date, il apparaît simplement en retard.
        </Text>

        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          className="mt-1 items-center rounded-xl bg-accent px-4 py-4"
        >
          <Text className="font-display text-[15px] font-bold text-on-accent">{submitLabel}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
