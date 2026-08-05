'use client';

import type { VehicleInput, VehicleTechField } from '@compagnon-meca/domain';
import {
  DRIVETRAINS,
  ENGINE_CYCLES,
  ENGINE_TYPES,
  FUELS,
  GEARBOXES,
  drivetrainLabels,
  engineCycleLabels,
  engineTypeLabels,
  fuelLabels,
  gearboxLabels,
  suggestTechSpecs,
  techFieldLabels,
  techFieldsFor,
} from '@compagnon-meca/domain';
import { useState } from 'react';
import type {
  Control,
  FieldErrors,
  UseFormGetValues,
  UseFormRegister,
  UseFormSetValue,
} from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { Field } from '@/components/ui/Field';
import { buttonStyles, fieldStyles } from '@/lib/ui';

/**
 * Every closed-list field, described once and keyed by its domain name. What
 * isn't here is numeric, and `NUMBERS` below has to cover exactly the rest —
 * both maps are typed off `VehicleTechField`, so adding a field to the domain
 * without describing it here fails to compile rather than rendering blank.
 */
const CHOICES = {
  engineType: { options: ENGINE_TYPES, labels: engineTypeLabels },
  drivetrain: { options: DRIVETRAINS, labels: drivetrainLabels },
  fuel: { options: FUELS, labels: fuelLabels },
  engineCycle: { options: ENGINE_CYCLES, labels: engineCycleLabels },
  gearbox: { options: GEARBOXES, labels: gearboxLabels },
} as const;

type ChoiceField = keyof typeof CHOICES;
type NumberField = Exclude<VehicleTechField, ChoiceField>;

/** Splits the eleven fields into the two shapes the form knows how to draw. */
function isChoiceField(field: VehicleTechField): field is ChoiceField {
  return field in CHOICES;
}

export interface VehicleTechFieldsProps {
  register: UseFormRegister<VehicleInput>;
  control: Control<VehicleInput>;
  setValue: UseFormSetValue<VehicleInput>;
  getValues: UseFormGetValues<VehicleInput>;
  errors: FieldErrors<VehicleInput>;
}

/**
 * The informations avancées: what the vehicle is made of, as opposed to what
 * it is called.
 *
 * None of it is required and none of it is shown until asked for — a fleet
 * gets added in a hurry, and a form that opens with eleven mechanical
 * questions is a form that doesn't get filled. The fields follow the vehicle:
 * a motorcycle is never asked how many doors it has, and an electric one is
 * never asked about its cylinders (`techFieldsFor`).
 */
export function VehicleTechFields({
  register,
  control,
  setValue,
  getValues,
  errors,
}: VehicleTechFieldsProps) {
  const [applied, setApplied] = useState(false);

  const type = useWatch({ control, name: 'type' }) ?? 'car';
  const engineType = useWatch({ control, name: 'engineType' });
  const make = useWatch({ control, name: 'make' });
  const model = useWatch({ control, name: 'model' });
  const powerKw = useWatch({ control, name: 'powerKw' });

  const fields = techFieldsFor(type, engineType);
  const suggestion = suggestTechSpecs(make, model, type);
  const hasSuggestion = Object.keys(suggestion).length > 0;

  /**
   * Fills the blanks only. Overwriting what the user typed with a figure that
   * describes the model rather than their vehicle is exactly the confusion
   * the fiche technique is built to avoid (ADR 0011) — so the register gets
   * to answer the questions left open, and nothing else.
   */
  function applySuggestion() {
    for (const [field, value] of Object.entries(suggestion) as [
      keyof typeof suggestion,
      number,
    ][]) {
      if (getValues(field) == null) setValue(field, value, { shouldDirty: true });
    }
    setApplied(true);
  }

  function renderField(field: VehicleTechField) {
    const error = errors[field]?.message;

    if (isChoiceField(field)) {
      const { options, labels } = CHOICES[field];
      return (
        <Field key={field} id={field} label={techFieldLabels[field]} error={error}>
          <select
            id={field}
            // An emptied <select> reports '', which is not a member of any of
            // these enums; absent is what "je ne sais pas" means here.
            {...register(field, { setValueAs: (value) => (value === '' ? undefined : value) })}
            className={`${fieldStyles.input} font-sans`}
          >
            <option value="">—</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {(labels as Record<string, string>)[option]}
              </option>
            ))}
          </select>
        </Field>
      );
    }

    const { suffix, step, hint } = NUMBERS[field];
    return (
      <Field
        key={field}
        id={field}
        label={techFieldLabels[field]}
        error={error}
        suffix={suffix}
        hint={field === 'powerKw' ? horsepowerHint(powerKw) : hint}
      >
        <input
          id={field}
          type="number"
          step={step}
          min={0}
          {...register(field, {
            setValueAs: (value) => (value === '' || value == null ? undefined : Number(value)),
          })}
          className={fieldStyles.input}
        />
      </Field>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {hasSuggestion && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-muted px-4 py-3.5">
          <p className="font-sans text-xs leading-relaxed text-foreground-subtle">
            {applied
              ? 'Valeurs du registre reportées dans les champs vides — corrigez ce qui ne colle pas à votre exemplaire.'
              : 'Le registre européen connaît ce modèle. On peut remplir ce qui est encore vide.'}
          </p>
          <button type="button" onClick={applySuggestion} className={buttonStyles.secondary}>
            Compléter depuis le registre
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{fields.map(renderField)}</div>
    </div>
  );
}

/** The numeric fields' unit, precision and standing hint. */
const NUMBERS: Record<NumberField, { suffix?: string; step: number; hint?: string }> = {
  cylinders: { step: 1 },
  // kW like the carte grise (P.2); the ch equivalent appears under the field
  // as it's typed, because that's the number people actually say.
  powerKw: { suffix: 'kW', step: 1 },
  torqueNm: { suffix: 'N·m', step: 1 },
  doors: { step: 1 },
  seats: { step: 1 },
  wheelDiameterIn: {
    suffix: '″',
    step: 0.5,
    hint: 'En pouces — 17 sur la plupart des motos, 28 sur un vélo de route',
  },
};

function horsepowerHint(powerKw: number | undefined): string | undefined {
  if (powerKw == null || !Number.isFinite(powerKw) || powerKw <= 0) return undefined;
  return `≈ ${Math.round(powerKw * 1.35962)} ch`;
}
