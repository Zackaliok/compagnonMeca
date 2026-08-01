'use client';

import type { PlannedMaintenanceFormValues } from '@compagnon-meca/domain';
import { plannedMaintenanceFormSchema, todayIsoDate } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

export function PlannedMaintenanceForm({
  onSubmit,
  submitLabel,
}: {
  onSubmit: (values: PlannedMaintenanceFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PlannedMaintenanceFormValues>({
    resolver: zodResolver(plannedMaintenanceFormSchema),
    defaultValues: { dueDate: todayIsoDate() },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex max-w-lg flex-col gap-4"
      aria-label="Formulaire d'entretien à prévoir"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">
          Intervention
        </label>
        <input
          id="title"
          placeholder="Contrôle technique, passage au garage..."
          {...register('title')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.title && <p className="text-sm text-danger">{errors.title.message}</p>}
      </div>

      <div className="flex gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="dueDate" className="text-sm font-medium">
            Date prévue
          </label>
          <input
            id="dueDate"
            type="date"
            {...register('dueDate')}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
          {errors.dueDate && <p className="text-sm text-danger">{errors.dueDate.message}</p>}
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="dueMileage" className="text-sm font-medium">
            Au kilométrage (optionnel)
          </label>
          <input
            id="dueMileage"
            type="number"
            {...register('dueMileage', {
              setValueAs: (value) => (value === '' ? undefined : Number(value)),
            })}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
          {errors.dueMileage && <p className="text-sm text-danger">{errors.dueMileage.message}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">
          Notes (optionnel)
        </label>
        <textarea
          id="description"
          rows={3}
          {...register('description')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
      </div>

      <p className="text-sm text-foreground-subtle">
        Un entretien planifié reste à la date que vous choisissez. Il n&apos;est pas repoussé
        automatiquement : passé cette date, il apparaît simplement en retard.
      </p>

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
