import type { Vehicle, VehicleInput } from '@compagnon-meca/domain';
import {
  listBrandLabels,
  listModels,
  VEHICLE_TECH_FIELDS,
  VEHICLE_TYPES,
  vehicleInputSchema,
} from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { vehicleTypeLabels } from '../lib/vehicle-type-labels';

import { FormComboField } from './FormComboField';
import { FormTextField } from './FormTextField';
import { PhotoField } from './PhotoField';
import { ChipButton } from './ui/Chip';
import { ScreenHeader } from './ui/ScreenHeader';
import { SectionLabel } from './ui/Surface';
import { VehicleTechFields } from './VehicleTechFields';

export interface VehicleFormProps {
  defaultValues?: Vehicle;
  onSubmit: (input: VehicleInput) => Promise<void>;
  submitLabel: string;
  title: string;
}

/**
 * Editing an existing vehicle: one page, everything at once.
 *
 * Adding one goes through `VehicleOnboarding` instead — a first vehicle
 * deserves to be walked through, an edit does not, and the two would fight
 * over what "step 3" means when the reminders already exist.
 */
export function VehicleForm({ defaultValues, onSubmit, submitLabel, title }: VehicleFormProps) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<VehicleInput>({
    resolver: zodResolver(vehicleInputSchema),
    defaultValues: defaultValues ?? { type: 'car', currentMileage: 0, disabledRuleKeys: [] },
  });

  // Folded away by default, open from the start when the vehicle already
  // carries any of it — an edit form that hides what someone filled in is an
  // edit form that loses it.
  const [showTech, setShowTech] = useState(() =>
    VEHICLE_TECH_FIELDS.some((field) => defaultValues?.[field] != null),
  );

  const type = useWatch({ control, name: 'type' });
  const photoUri = useWatch({ control, name: 'photoUri' });
  const make = useWatch({ control, name: 'make' });

  // Only cars and motorcycles have a catalogue — a bicycle or an "autre"
  // gets empty lists, which turns the combo fields back into plain ones.
  const catalogKind = type === 'car' || type === 'motorcycle' ? type : undefined;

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
        <ScreenHeader title={title} onBack={() => router.back()} />

        <View className="gap-2.5">
          <SectionLabel>Type</SectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {VEHICLE_TYPES.map((option) => (
              <ChipButton
                key={option}
                label={vehicleTypeLabels[option]}
                selected={type === option}
                onPress={() => setValue('type', option, { shouldDirty: true })}
              />
            ))}
          </View>
        </View>

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <FormComboField
              control={control}
              name="make"
              label="Marque"
              suggestions={catalogKind ? listBrandLabels(catalogKind) : []}
              error={errors.make?.message}
            />
          </View>
          <View className="flex-1">
            <FormComboField
              control={control}
              name="model"
              label="Modèle"
              suggestions={catalogKind ? listModels(make, catalogKind) : []}
              error={errors.model?.message}
            />
          </View>
        </View>

        <FormTextField control={control} name="nickname" label="Surnom (optionnel)" />

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <FormTextField
              control={control}
              name="year"
              label="Année"
              numeric
              error={errors.year?.message}
            />
          </View>
          <View className="flex-1">
            <FormTextField
              control={control}
              name="currentMileage"
              label="Compteur (km)"
              numeric
              error={errors.currentMileage?.message}
            />
          </View>
        </View>

        <View className="flex-row gap-2.5">
          <View className="flex-1">
            <FormTextField
              control={control}
              name="engine"
              label="Motorisation (optionnel)"
              placeholder="645 cm³ · V-twin"
            />
          </View>
          <View className="flex-1">
            <FormTextField
              control={control}
              name="oilGrade"
              label="Huile (optionnel)"
              placeholder="10W40"
            />
          </View>
        </View>

        <FormTextField control={control} name="registration" label="Immatriculation (optionnel)" />

        <FormTextField
          control={control}
          name="insuranceUntil"
          label="Assurance jusqu'au (AAAA-MM-JJ, optionnel)"
          placeholder="2027-04-30"
          error={errors.insuranceUntil?.message}
        />

        <View className="gap-3 rounded-xl border border-line bg-surface p-4">
          <Pressable
            onPress={() => setShowTech(!showTech)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showTech }}
            className="flex-row items-center justify-between gap-3"
          >
            <View className="flex-1 gap-1">
              <Text className="text-sm font-medium text-foreground-muted">
                Informations avancées (optionnel)
              </Text>
              <Text className="font-mono text-[11px] leading-[15px] text-foreground-subtle">
                Moteur, transmission, carburant, jantes
              </Text>
            </View>
            <Text className="text-xs font-semibold text-accent">
              {showTech ? 'Masquer' : 'Afficher'}
            </Text>
          </Pressable>

          {showTech && (
            <VehicleTechFields
              control={control}
              setValue={setValue}
              getValues={getValues}
              errors={errors}
            />
          )}
        </View>

        <PhotoField
          photoUri={photoUri}
          onChange={(uri) => setValue('photoUri', uri, { shouldDirty: true })}
        />

        <FormTextField
          control={control}
          name="notes"
          label="Notes (optionnel)"
          multiline
          numberOfLines={3}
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
