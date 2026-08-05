import type { VehicleInput, VehicleTechField } from '@compagnon-meca/domain';
import {
  DRIVETRAINS,
  drivetrainLabels,
  ENGINE_CYCLES,
  ENGINE_TYPES,
  engineCycleLabels,
  engineTypeLabels,
  FUELS,
  fuelLabels,
  GEARBOXES,
  gearboxLabels,
  suggestTechSpecs,
  techFieldLabels,
  techFieldsFor,
} from '@compagnon-meca/domain';
import { useState } from 'react';
import type { Control, FieldErrors, UseFormGetValues, UseFormSetValue } from 'react-hook-form';
import { useWatch } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { FormTextField } from './FormTextField';
import { ChipButton } from './ui/Chip';

/** Every closed-list field, described once and keyed by its domain name. */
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

/** The numeric fields, with the unit that belongs in their label. */
const UNITS: Record<NumberField, string> = {
  cylinders: '',
  powerKw: ' (kW)',
  torqueNm: ' (N·m)',
  doors: '',
  seats: '',
  wheelDiameterIn: ' (pouces)',
};

export interface VehicleTechFieldsProps {
  control: Control<VehicleInput>;
  setValue: UseFormSetValue<VehicleInput>;
  getValues: UseFormGetValues<VehicleInput>;
  errors: FieldErrors<VehicleInput>;
}

/**
 * The informations avancées, on a phone: chips for the closed lists, numeric
 * fields for the rest.
 *
 * Chips rather than a picker because there are never more than nine options
 * and a picker on Android is a modal — three taps to say "essence" instead of
 * one. Tapping the selected chip again clears it, which is the only way back
 * to "je ne sais pas" once something has been chosen.
 */
export function VehicleTechFields({
  control,
  setValue,
  getValues,
  errors,
}: VehicleTechFieldsProps) {
  const [applied, setApplied] = useState(false);

  const type = useWatch({ control, name: 'type' }) ?? 'car';
  const make = useWatch({ control, name: 'make' });
  const model = useWatch({ control, name: 'model' });
  // The chips are drawn from the form's values, so they have to be watched
  // rather than read: `getValues` doesn't re-render, and a chip that doesn't
  // light up when tapped reads as a broken button.
  const [engineType, drivetrain, fuel, engineCycle, gearbox] = useWatch({
    control,
    name: ['engineType', 'drivetrain', 'fuel', 'engineCycle', 'gearbox'],
  });
  const chosen = { engineType, drivetrain, fuel, engineCycle, gearbox };

  const fields = techFieldsFor(type, engineType);
  const suggestion = suggestTechSpecs(make, model, type);
  const hasSuggestion = Object.keys(suggestion).length > 0;

  /** Fills what is still blank, never what the owner already answered. */
  function applySuggestion() {
    for (const [field, value] of Object.entries(suggestion) as [
      keyof typeof suggestion,
      number,
    ][]) {
      if (getValues(field) == null) setValue(field, value, { shouldDirty: true });
    }
    setApplied(true);
  }

  return (
    <View className="gap-4">
      {hasSuggestion && (
        <View className="gap-2.5 rounded-xl border border-line bg-surface p-3.5">
          <Text className="font-mono text-[11px] leading-[16px] text-foreground-subtle">
            {applied
              ? 'Valeurs du registre reportées dans les champs vides — corrigez ce qui ne colle pas à votre exemplaire.'
              : 'Le registre européen connaît ce modèle. On peut remplir ce qui est encore vide.'}
          </Text>
          <Pressable
            onPress={applySuggestion}
            accessibilityRole="button"
            className="items-center rounded-md border border-line-strong px-3 py-2.5"
          >
            <Text className="text-xs font-semibold text-foreground">
              Compléter depuis le registre
            </Text>
          </Pressable>
        </View>
      )}

      {fields.map((field) => {
        if (isChoiceField(field)) {
          const { options, labels } = CHOICES[field];
          const selected: string | undefined = chosen[field];
          return (
            <View key={field} className="gap-2">
              <Text className="text-sm font-medium text-foreground-muted">
                {techFieldLabels[field]}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {options.map((option) => (
                  <ChipButton
                    key={option}
                    label={(labels as Record<string, string>)[option] ?? option}
                    selected={selected === option}
                    onPress={() =>
                      setValue(field, selected === option ? undefined : option, {
                        shouldDirty: true,
                      })
                    }
                  />
                ))}
              </View>
            </View>
          );
        }

        return (
          <FormTextField
            key={field}
            control={control}
            name={field}
            label={`${techFieldLabels[field]}${UNITS[field]}`}
            numeric
            error={errors[field]?.message}
          />
        );
      })}
    </View>
  );
}
