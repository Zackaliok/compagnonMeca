import type {
  InspectableVehicleType,
  TechnicalInspection,
  TechnicalInspectionInput,
} from '@compagnon-meca/domain';
import {
  INSPECTION_KINDS,
  INSPECTION_RESULTS,
  getInspectionReport,
  inspectionKindLabels,
  inspectionResultCodes,
  inspectionResultLabels,
  suggestCounterVisitBefore,
  suggestValidUntil,
  technicalInspectionInputSchema,
  withInspectionReport,
} from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm, type FieldErrors } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { FormTextField } from './FormTextField';
import { InspectionDefectsField } from './InspectionDefectsField';
import { INSPECTION_REPORT_STRINGS, PdfAttachmentField } from './PdfAttachmentField';
import { ChipButton } from './ui/Chip';
import { ScreenHeader } from './ui/ScreenHeader';
import { SectionLabel } from './ui/Surface';

export interface TechnicalInspectionFormProps {
  vehicleId: string;
  vehicleType: InspectableVehicleType;
  /** Le compteur actuel, prérempli faute de mieux : le PV le corrige. */
  currentMileage: number;
  /**
   * La dernière visite périodique connue, pour dater correctement la
   * validité que rend une contre-visite favorable.
   */
  lastPeriodicDate?: string;
  defaultValues?: TechnicalInspection;
  title: string;
  onSubmit: (input: TechnicalInspectionInput) => Promise<void>;
  submitLabel: string;
}

export function TechnicalInspectionForm({
  vehicleId,
  vehicleType,
  currentMileage,
  lastPeriodicDate,
  defaultValues,
  title,
  onSubmit,
  submitLabel,
}: TechnicalInspectionFormProps) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TechnicalInspectionInput>({
    resolver: zodResolver(technicalInspectionInputSchema),
    defaultValues: defaultValues ?? {
      vehicleId,
      date: new Date().toISOString().slice(0, 10),
      kind: 'periodic',
      result: 'pass',
      mileage: currentMileage,
      defects: [],
      attachments: [],
    },
  });

  const attachments = watch('attachments') ?? [];
  const defects = watch('defects') ?? [];
  const date = watch('date');
  const kind = watch('kind');
  const result = watch('result');

  /**
   * Les deux échéances sont proposées, jamais imposées : c'est le
   * procès-verbal qui fait foi, et un véhicule de collection ou un PV
   * étranger ne suivent pas les périodicités par défaut.
   */
  const suggestedValidUntil =
    date && suggestValidUntil({ vehicleType, kind, result, date, periodicDate: lastPeriodicDate });
  const suggestedCounterVisit = date ? suggestCounterVisitBefore(result, date) : undefined;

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
          <SectionLabel>Nature de la visite</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {INSPECTION_KINDS.map((value) => (
              <ChipButton
                key={value}
                label={inspectionKindLabels[value]}
                selected={kind === value}
                onPress={() => setValue('kind', value, { shouldDirty: true })}
              />
            ))}
          </View>
        </View>

        <View className="gap-2.5">
          <SectionLabel>Résultat</SectionLabel>
          <View className="gap-2">
            {INSPECTION_RESULTS.map((value) => (
              <ChipButton
                key={value}
                label={`${inspectionResultCodes[value]} — ${inspectionResultLabels[value]}`}
                selected={result === value}
                onPress={() => setValue('result', value, { shouldDirty: true })}
              />
            ))}
          </View>
        </View>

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
              name="mileage"
              label="Compteur (km)"
              error={errors.mileage?.message}
              numeric
              placeholder="0"
            />
          </View>
        </View>

        <FormTextField
          control={control}
          name="centerName"
          label="Centre de contrôle (optionnel)"
          placeholder="Autosur, Dekra, Sécuritest…"
        />

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <FormTextField control={control} name="reportNumber" label="N° de PV (optionnel)" />
          </View>
          <View className="flex-1">
            <FormTextField
              control={control}
              name="cost"
              label="Coût en € (optionnel)"
              error={errors.cost?.message}
              numeric
              placeholder="0"
            />
          </View>
        </View>

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <FormTextField
              control={control}
              name="validUntil"
              label="Valable jusqu’au"
              error={errors.validUntil?.message}
              placeholder="AAAA-MM-JJ"
            />
          </View>
          <View className="flex-1">
            <FormTextField
              control={control}
              name="counterVisitBefore"
              label="Contre-visite avant le"
              error={errors.counterVisitBefore?.message}
              placeholder="AAAA-MM-JJ"
            />
          </View>
        </View>

        {(suggestedValidUntil || suggestedCounterVisit) && (
          <View className="gap-2 rounded-xl bg-surface-raised p-3.5">
            <Text className="text-sm text-foreground-muted">
              D’après la périodicité habituelle :
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {suggestedValidUntil && (
                <ChipButton
                  label={`Valable jusqu’au ${suggestedValidUntil}`}
                  selected={false}
                  onPress={() => setValue('validUntil', suggestedValidUntil, { shouldDirty: true })}
                />
              )}
              {suggestedCounterVisit && (
                <ChipButton
                  label={`Contre-visite avant le ${suggestedCounterVisit}`}
                  selected={false}
                  onPress={() =>
                    setValue('counterVisitBefore', suggestedCounterVisit, { shouldDirty: true })
                  }
                />
              )}
            </View>
          </View>
        )}

        <InspectionDefectsField
          defects={defects}
          onChange={(next) => setValue('defects', next, { shouldDirty: true })}
          issues={collectDefectIssues(errors.defects)}
        />

        <FormTextField
          control={control}
          name="notes"
          label="Observations du contrôleur (optionnel)"
          placeholder="Corrosion naissante sur le berceau arrière, à surveiller…"
          multiline
          numberOfLines={3}
        />

        <PdfAttachmentField
          kind="inspection-report"
          strings={INSPECTION_REPORT_STRINGS}
          attachment={getInspectionReport({ attachments })}
          onChange={(report) =>
            setValue('attachments', withInspectionReport(attachments, report), {
              shouldDirty: true,
            })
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

/**
 * Les erreurs de défaillance, ramenées à un message par ligne — zod les
 * rend sur des chemins imbriqués (`defects.2.severity`) que react-hook-form
 * reproduit tels quels, et c'est là que se trouve la contradiction
 * « contrôle favorable, défaillance majeure ».
 */
function collectDefectIssues(
  defectErrors: FieldErrors<TechnicalInspectionInput>['defects'],
): Record<number, string> {
  if (!Array.isArray(defectErrors)) return {};

  return Object.fromEntries(
    defectErrors.flatMap((entry, index) => {
      const message =
        entry?.severity?.message ??
        entry?.label?.message ??
        entry?.code?.message ??
        entry?.notes?.message;
      return message ? [[index, message] as const] : [];
    }),
  );
}
