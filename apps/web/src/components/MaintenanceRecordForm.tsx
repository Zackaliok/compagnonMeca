'use client';

import type { MaintenanceRecord, MaintenanceRecordInput } from '@compagnon-meca/domain';
import { getInvoice, maintenanceRecordInputSchema, withInvoice } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { INVOICE_STRINGS, PdfAttachmentField } from '@/components/PdfAttachmentField';
import { Field } from '@/components/ui/Field';
import { buttonStyles, fieldStyles } from '@/lib/ui';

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
    register,
    handleSubmit,
    setValue,
    control,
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

  // useWatch rather than the form's watch(): the latter can't be memoized,
  // which opts the whole component out of the React Compiler.
  const attachments = useWatch({ control, name: 'attachments' }) ?? [];

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
      aria-label="Formulaire d'entretien"
    >
      <Field id="title" label="Intervention" error={errors.title?.message}>
        <input
          id="title"
          placeholder="Vidange, plaquettes de frein..."
          {...register('title')}
          className={`${fieldStyles.input} font-sans`}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="date" label="Date" error={errors.date?.message}>
          <input id="date" type="date" {...register('date')} className={fieldStyles.input} />
        </Field>

        <Field
          id="mileageAtService"
          label="Kilométrage"
          error={errors.mileageAtService?.message}
          suffix="km"
        >
          <input
            id="mileageAtService"
            type="number"
            {...register('mileageAtService', { valueAsNumber: true })}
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

      <Field id="description" label="Pièces & notes (optionnel)">
        <textarea
          id="description"
          rows={3}
          placeholder="Motul 7100 10W40, filtre HF138, joint de vidange neuf…"
          {...register('description')}
          className={fieldStyles.textarea}
        />
      </Field>

      <PdfAttachmentField
        kind="invoice"
        strings={INVOICE_STRINGS}
        attachment={getInvoice({ attachments })}
        onChange={(invoice) =>
          setValue('attachments', withInvoice(attachments, invoice), { shouldDirty: true })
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
