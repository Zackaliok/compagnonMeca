'use client';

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
import { useForm, useWatch, type FieldErrors } from 'react-hook-form';

import { InspectionDefectsField } from '@/components/InspectionDefectsField';
import { INSPECTION_REPORT_STRINGS, PdfAttachmentField } from '@/components/PdfAttachmentField';
import { Field } from '@/components/ui/Field';
import { buttonStyles, fieldStyles } from '@/lib/ui';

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
  onSubmit: (input: TechnicalInspectionInput) => Promise<void>;
  submitLabel: string;
}

export function TechnicalInspectionForm({
  vehicleId,
  vehicleType,
  currentMileage,
  lastPeriodicDate,
  defaultValues,
  onSubmit,
  submitLabel,
}: TechnicalInspectionFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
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

  // useWatch rather than the form's watch(): the latter can't be memoized,
  // which opts the whole component out of the React Compiler.
  const attachments = useWatch({ control, name: 'attachments' }) ?? [];
  const defects = useWatch({ control, name: 'defects' }) ?? [];
  const date = useWatch({ control, name: 'date' });
  const kind = useWatch({ control, name: 'kind' });
  const result = useWatch({ control, name: 'result' });

  const unfavourable = result !== 'pass';

  /**
   * Les deux échéances sont proposées, jamais imposées : le formulaire les
   * remplit d'un geste explicite plutôt qu'en écrivant par-dessus ce que
   * l'utilisateur a saisi. Un véhicule de collection, un utilitaire ou un
   * PV étranger ne suivent pas les périodicités par défaut, et c'est le
   * document qui fait foi.
   */
  const suggestedValidUntil =
    date && suggestValidUntil({ vehicleType, kind, result, date, periodicDate: lastPeriodicDate });
  const suggestedCounterVisit = date ? suggestCounterVisitBefore(result, date) : undefined;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-6"
      aria-label="Formulaire de contrôle technique"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="kind" label="Nature de la visite" error={errors.kind?.message}>
          <select id="kind" {...register('kind')} className={`${fieldStyles.input} font-sans`}>
            {INSPECTION_KINDS.map((value) => (
              <option key={value} value={value}>
                {inspectionKindLabels[value]}
              </option>
            ))}
          </select>
        </Field>

        <Field id="result" label="Résultat" error={errors.result?.message}>
          <select id="result" {...register('result')} className={`${fieldStyles.input} font-sans`}>
            {INSPECTION_RESULTS.map((value) => (
              <option key={value} value={value}>
                {inspectionResultCodes[value]} — {inspectionResultLabels[value]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="date" label="Date du contrôle" error={errors.date?.message}>
          <input id="date" type="date" {...register('date')} className={fieldStyles.input} />
        </Field>

        <Field id="mileage" label="Kilométrage relevé" error={errors.mileage?.message} suffix="km">
          <input
            id="mileage"
            type="number"
            {...register('mileage', { valueAsNumber: true })}
            className={fieldStyles.input}
          />
        </Field>

        <Field id="cost" label="Coût en € (optionnel)" error={errors.cost?.message}>
          <input
            id="cost"
            type="number"
            step="0.01"
            {...register('cost', {
              setValueAs: (value) => (value === '' ? undefined : Number(value)),
            })}
            className={fieldStyles.input}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="centerName" label="Centre de contrôle (optionnel)">
          <input
            id="centerName"
            placeholder="Autosur, Dekra, Sécuritest…"
            {...register('centerName')}
            className={`${fieldStyles.input} font-sans`}
          />
        </Field>

        <Field id="reportNumber" label="N° de procès-verbal (optionnel)">
          <input id="reportNumber" {...register('reportNumber')} className={fieldStyles.input} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="validUntil"
          label="Valable jusqu'au"
          error={errors.validUntil?.message}
          hint={
            unfavourable
              ? "Un résultat défavorable n'ouvre aucune validité : c'est la contre-visite qui la rendra."
              : undefined
          }
        >
          <input
            id="validUntil"
            type="date"
            {...register('validUntil', {
              setValueAs: (value: string) => value || undefined,
            })}
            className={fieldStyles.input}
          />
        </Field>

        <Field
          id="counterVisitBefore"
          label="Contre-visite avant le"
          error={errors.counterVisitBefore?.message}
        >
          <input
            id="counterVisitBefore"
            type="date"
            {...register('counterVisitBefore', {
              setValueAs: (value: string) => value || undefined,
            })}
            className={fieldStyles.input}
          />
        </Field>
      </div>

      {(suggestedValidUntil || suggestedCounterVisit) && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-muted px-4 py-3">
          <span className="font-sans text-[13px] text-foreground-muted">
            D&apos;après la périodicité habituelle :
          </span>
          {suggestedValidUntil && (
            <button
              type="button"
              onClick={() => setValue('validUntil', suggestedValidUntil, { shouldDirty: true })}
              className={buttonStyles.link}
            >
              valable jusqu&apos;au {suggestedValidUntil}
            </button>
          )}
          {suggestedCounterVisit && (
            <button
              type="button"
              onClick={() =>
                setValue('counterVisitBefore', suggestedCounterVisit, { shouldDirty: true })
              }
              className={buttonStyles.link}
            >
              contre-visite avant le {suggestedCounterVisit}
            </button>
          )}
        </div>
      )}

      <InspectionDefectsField
        defects={defects}
        onChange={(next) => setValue('defects', next, { shouldDirty: true })}
        issues={collectDefectIssues(errors.defects)}
      />

      <Field id="notes" label="Observations du contrôleur (optionnel)">
        <textarea
          id="notes"
          rows={3}
          placeholder="Corrosion perforante naissante sur le berceau arrière, à surveiller…"
          {...register('notes')}
          className={fieldStyles.textarea}
        />
      </Field>

      <PdfAttachmentField
        kind="inspection-report"
        icon="inspection"
        strings={INSPECTION_REPORT_STRINGS}
        attachment={getInspectionReport({ attachments })}
        onChange={(report) =>
          setValue('attachments', withInspectionReport(attachments, report), {
            shouldDirty: true,
          })
        }
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className={`${buttonStyles.primary} h-12 self-start px-7`}
      >
        {submitLabel}
      </button>
    </form>
  );
}

/**
 * Les erreurs de défaillance, ramenées à un message par ligne.
 *
 * zod les rend sur des chemins imbriqués (`defects.2.severity`) que
 * react-hook-form reproduit tels quels : les afficher au niveau du champ
 * `defects` ne montrerait rien du tout, et c'est justement là que se
 * trouve la contradiction « contrôle favorable, défaillance majeure ».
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
