'use client';

import type { MaintenanceRecord, MaintenanceRecordInput } from '@compagnon-meca/domain';
import { getInvoice, maintenanceRecordInputSchema, withInvoice } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { InvoiceField } from '@/components/InvoiceField';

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
      className="flex flex-col gap-4 max-w-lg"
      aria-label="Formulaire d'entretien"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">
          Intervention
        </label>
        <input
          id="title"
          placeholder="Vidange, plaquettes de frein..."
          {...register('title')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.title && <p className="text-sm text-danger">{errors.title.message}</p>}
      </div>

      <div className="flex gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="date" className="text-sm font-medium">
            Date
          </label>
          <input
            id="date"
            type="date"
            {...register('date')}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
          {errors.date && <p className="text-sm text-danger">{errors.date.message}</p>}
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="mileageAtService" className="text-sm font-medium">
            Kilométrage
          </label>
          <input
            id="mileageAtService"
            type="number"
            {...register('mileageAtService', { valueAsNumber: true })}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
          {errors.mileageAtService && (
            <p className="text-sm text-danger">{errors.mileageAtService.message}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="cost" className="text-sm font-medium">
          Coût en € (optionnel)
        </label>
        <input
          id="cost"
          type="number"
          step="0.01"
          {...register('cost', {
            setValueAs: (value) => (value === '' ? undefined : Number(value)),
          })}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.cost && <p className="text-sm text-danger">{errors.cost.message}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">
          Notes (optionnel)
        </label>
        <textarea
          id="description"
          {...register('description')}
          rows={3}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
      </div>

      <InvoiceField
        invoice={getInvoice({ attachments })}
        onChange={(invoice) =>
          setValue('attachments', withInvoice(attachments, invoice), { shouldDirty: true })
        }
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 rounded-md bg-accent px-4 py-2 font-medium text-on-accent disabled:opacity-50"
      >
        {submitLabel}
      </button>
    </form>
  );
}
