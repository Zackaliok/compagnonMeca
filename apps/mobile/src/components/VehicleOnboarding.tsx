import type { VehicleInput, VehicleType } from '@compagnon-meca/domain';
import {
  describeInterval,
  listBrandLabels,
  listModels,
  rulesForVehicleType,
  VEHICLE_TYPES,
  vehicleInputSchema,
} from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { vehicleTypeLabels } from '../lib/vehicle-type-labels';
import { useThemeColors } from '../theme/useThemeColors';

import { FormComboField } from './FormComboField';
import { FormTextField } from './FormTextField';
import { PhotoField } from './PhotoField';
import { Icon } from './ui/Icon';
import { Checkbox } from './ui/Toggle';
import { VehicleSilhouette } from './ui/VehicleSilhouette';
import { VehicleTechFields } from './VehicleTechFields';

/** What each type is known for, in the one line the cards have room for. */
const TYPE_BLURB: Record<VehicleType, string> = {
  motorcycle: 'chaîne · vidange · contrôle technique',
  car: 'contrôle technique · distribution · vidange',
  bicycle: 'transmission · freins · révision',
  other: 'révision annuelle',
};

const STEPS = 3;

/**
 * Adding a vehicle in three passes rather than one long form: what it is,
 * what it is, and what it will ask for.
 *
 * The third step is the one that earns the split. The rules the app is
 * about to start reminding about are shown *before* the first reminder
 * fires, with their real intervals, and anything unchecked is written to
 * `disabledRuleKeys` — so the fleet arrives already tuned instead of
 * needing to be argued with for a week.
 */
export function VehicleOnboarding({
  onSubmit,
  submitLabel = 'Ajouter au garage',
}: {
  onSubmit: (input: VehicleInput) => Promise<void>;
  submitLabel?: string;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const [step, setStep] = useState(1);
  const [enabledKeys, setEnabledKeys] = useState<Set<string> | null>(null);

  const [showTech, setShowTech] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<VehicleInput>({
    resolver: zodResolver(vehicleInputSchema),
    defaultValues: { type: 'motorcycle', currentMileage: 0, disabledRuleKeys: [] },
  });

  const type = useWatch({ control, name: 'type' }) ?? 'motorcycle';
  const photoUri = useWatch({ control, name: 'photoUri' });
  const make = useWatch({ control, name: 'make' });
  const rules = useMemo(() => rulesForVehicleType(type), [type]);

  // Only cars and motorcycles have a catalogue — a bicycle or an "autre"
  // gets empty lists, which turns the combo fields back into plain ones.
  const catalogKind = type === 'car' || type === 'motorcycle' ? type : undefined;

  // Everything is on until the user says otherwise, and changing the type
  // on step 1 starts that list over — the rules aren't the same ones.
  const enabled = enabledKeys ?? new Set(rules.map((rule) => rule.key));

  function toggleRule(key: string) {
    const next = new Set(enabled);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setEnabledKeys(next);
  }

  async function goNext() {
    if (step === 2 && !(await trigger(['make', 'model', 'currentMileage', 'year']))) return;
    if (step < STEPS) {
      setStep(step + 1);
      return;
    }
    setValue(
      'disabledRuleKeys',
      rules.map((rule) => rule.key).filter((key) => !enabled.has(key)),
    );
    await handleSubmit(onSubmit)();
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View className="flex-row items-center gap-3.5 px-5 pt-1">
        <Pressable
          onPress={() => (step === 1 ? router.back() : setStep(step - 1))}
          accessibilityRole="button"
          accessibilityLabel="Étape précédente"
          className="h-11 w-11 items-center justify-center rounded-md border border-line bg-surface"
        >
          <View style={{ transform: [{ rotate: '180deg' }] }}>
            <Icon name="chevron" size={18} color={colors.foreground} />
          </View>
        </Pressable>
        <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-raised">
          <View
            className="h-full rounded-full bg-accent"
            style={{ width: `${(step / STEPS) * 100}%` }}
          />
        </View>
        <Text className="font-mono text-[11px] font-semibold text-foreground-subtle">
          {step}/{STEPS}
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-8 pt-5"
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <>
            <StepIntro
              title="Quel type de véhicule ?"
              subtitle="On adapte les intervalles d'entretien recommandés en fonction."
            />
            <View className="gap-2.5">
              {VEHICLE_TYPES.map((option) => {
                const selected = option === type;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setValue('type', option);
                      setEnabledKeys(null);
                    }}
                    className={`flex-row items-center gap-3.5 rounded-xl border-[1.5px] bg-surface p-4 ${
                      selected ? 'border-accent' : 'border-line'
                    }`}
                  >
                    <View
                      className={`h-12 w-12 items-center justify-center overflow-hidden rounded-md ${
                        selected ? 'bg-accent-soft' : 'bg-surface-raised'
                      }`}
                    >
                      <VehicleSilhouette type={option} width={40} />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="font-display text-[15px] font-bold text-foreground">
                        {vehicleTypeLabels[option]}
                      </Text>
                      <Text className="font-mono text-[11px] text-foreground-subtle">
                        {TYPE_BLURB[option]}
                      </Text>
                    </View>
                    <View
                      className={`h-5 w-5 rounded-full border-2 ${
                        selected ? 'border-accent bg-accent' : 'border-line'
                      }`}
                    />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <StepIntro
              title="Sa carte d'identité"
              subtitle="Ces infos servent à calculer le score de santé et les échéances."
            />
            <FormComboField
              control={control}
              name="make"
              label="Marque"
              placeholder="Suzuki"
              suggestions={catalogKind ? listBrandLabels(catalogKind) : []}
              error={errors.make?.message}
            />
            <FormComboField
              control={control}
              name="model"
              label="Modèle"
              placeholder="SV650S"
              suggestions={catalogKind ? listModels(make, catalogKind) : []}
              error={errors.model?.message}
            />
            <FormTextField
              control={control}
              name="nickname"
              label="Surnom (optionnel)"
              placeholder="La bleue"
            />
            <View className="flex-row gap-2.5">
              <View className="flex-1">
                <FormTextField
                  control={control}
                  name="year"
                  label="Année"
                  placeholder="2003"
                  numeric
                  error={errors.year?.message}
                />
              </View>
              <View className="flex-1">
                <FormTextField
                  control={control}
                  name="currentMileage"
                  label="Compteur (km)"
                  placeholder="62480"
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
            <FormTextField
              control={control}
              name="registration"
              label="Immatriculation (optionnel)"
              placeholder="AB-123-CD"
            />
            {/* Offered, never imposed: three steps is already the most a
                first vehicle should cost, so the mechanics stay one tap away
                rather than becoming a fourth screen to get through. */}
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
          </>
        )}

        {step === 3 && (
          <>
            <StepIntro
              title="Rappels automatiques"
              subtitle="Déclenchés au premier des deux termes atteint : kilométrage ou date. Décochez ce qui ne concerne pas ce véhicule."
            />
            <View className="gap-2.5">
              {rules.map((rule) => {
                const on = enabled.has(rule.key);
                return (
                  <Pressable
                    key={rule.key}
                    onPress={() => toggleRule(rule.key)}
                    className={`flex-row items-center gap-3 rounded-xl border bg-surface px-4 py-3.5 ${
                      on ? 'border-accent-strong' : 'border-line'
                    }`}
                  >
                    <View className="flex-1 gap-1">
                      <Text className="text-sm font-semibold text-foreground">{rule.label}</Text>
                      <Text className="font-mono text-[11px] text-foreground-subtle">
                        {describeInterval(rule).toLowerCase()}
                      </Text>
                    </View>
                    <Checkbox
                      checked={on}
                      onPress={() => toggleRule(rule.key)}
                      label={rule.label}
                    />
                  </Pressable>
                );
              })}
            </View>
            <Text className="font-mono text-[11px] leading-[16px] text-foreground-faint">
              Rien n&apos;est définitif : chaque jalon peut être ignoré plus tard depuis
              l&apos;agenda.
            </Text>
          </>
        )}
      </ScrollView>

      <View className="border-t border-line bg-background px-5 pb-7 pt-3">
        <Pressable
          onPress={goNext}
          disabled={isSubmitting}
          className="items-center rounded-xl bg-accent px-4 py-4"
        >
          <Text className="font-display text-[15px] font-bold text-on-accent">
            {step === STEPS ? submitLabel : 'Continuer'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View className="gap-2">
      <Text className="font-display text-[25px] font-bold leading-[29px] tracking-tight text-foreground">
        {title}
      </Text>
      <Text className="text-[13px] leading-[19px] text-foreground-subtle">{subtitle}</Text>
    </View>
  );
}
