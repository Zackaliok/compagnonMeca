'use client';

import type { PlannedMaintenanceFormValues } from '@compagnon-meca/domain';
import { plannedMaintenanceFormSchema, todayIsoDate } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Field } from '@/components/ui/Field';
import { buttonStyles, fieldStyles } from '@/lib/ui';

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
      className="flex flex-col gap-5"
      aria-label="Formulaire d'entretien à prévoir"
    >
      <Field id="title" label="Intervention" error={errors.title?.message}>
        <input
          id="title"
          placeholder="Contrôle technique, passage au garage..."
          {...register('title')}
          className={`${fieldStyles.input} font-sans`}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="dueDate" label="Date prévue" error={errors.dueDate?.message}>
          <input id="dueDate" type="date" {...register('dueDate')} className={fieldStyles.input} />
        </Field>

        <Field
          id="dueMileage"
          label="Au kilométrage (optionnel)"
          error={errors.dueMileage?.message}
          suffix="km"
        >
          <input
            id="dueMileage"
            type="number"
            {...register('dueMileage', {
              setValueAs: (value) => (value === '' ? undefined : Number(value)),
            })}
            className={fieldStyles.input}
          />
        </Field>
      </div>

      <Field id="description" label="Notes (optionnel)">
        <textarea
          id="description"
          rows={3}
          {...register('description')}
          className={fieldStyles.textarea}
        />
      </Field>

      <p className="max-w-prose font-sans text-[13px] leading-relaxed text-foreground-subtle">
        Un entretien planifié reste à la date que vous choisissez. Il n&apos;est pas repoussé
        automatiquement : passé cette date, il apparaît simplement en retard.
      </p>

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
