import type { MaintenanceRecord, MaintenanceRecordInput } from '@compagnon-meca/domain';
import { getInvoice, maintenanceRecordInputSchema, withInvoice } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ChipButton } from './ui/Chip';
import { FormTextField } from './FormTextField';
import { INVOICE_STRINGS, PdfAttachmentField } from './PdfAttachmentField';
import { ScreenHeader } from './ui/ScreenHeader';
import { SectionLabel } from './ui/Surface';

export interface MaintenanceRecordFormProps {
  vehicleId: string;
  defaultValues?: MaintenanceRecord;
  /** Prefills the intervention when the form is opened from a rappel. */
  initialTitle?: string;
  title: string;
  onSubmit: (input: MaintenanceRecordInput) => Promise<void>;
  submitLabel: string;
}

/**
 * The intervention shortcuts from the maquette. They only fill the field —
 * `title` stays free text, because the real variety of interventions is
 * too wide to enumerate (see the domain model). Tapping one is a shortcut,
 * not a choice between six options.
 */
const COMMON_TYPES = ['Vidange', 'Freins', 'Pneus', 'Chaîne', 'Révision', 'Filtres'];

export function MaintenanceRecordForm({
  vehicleId,
  defaultValues,
  initialTitle,
  title,
  onSubmit,
  submitLabel,
}: MaintenanceRecordFormProps) {
  const router = useRouter();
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
  const currentTitle = watch('title');

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="gap-4 px-5 pb-10 pt-1"
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title={title} onBack={() => router.back()} />

        <View className="gap-2.5">
          <SectionLabel>Type d&apos;intervention</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {COMMON_TYPES.map((type) => (
              <ChipButton
                key={type}
                label={type}
                selected={currentTitle === type}
                onPress={() => setValue('title', type, { shouldDirty: true })}
              />
            ))}
          </View>
        </View>

        <FormTextField
          control={control}
          name="title"
          label="Intervention"
          placeholder="Vidange + filtre à huile"
          error={errors.title?.message}
        />

        <View className="flex-row gap-2.5">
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
              label="Compteur (km)"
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
          label="Pièces & notes (optionnel)"
          placeholder="Motul 7100 10W40, filtre HF138…"
          multiline
          numberOfLines={3}
        />

        <PdfAttachmentField
          kind="invoice"
          strings={INVOICE_STRINGS}
          attachment={getInvoice({ attachments })}
          onChange={(invoice) =>
            setValue('attachments', withInvoice(attachments, invoice), { shouldDirty: true })
          }
        />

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
