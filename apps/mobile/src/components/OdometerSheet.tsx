import type { MaintenanceRecord, Vehicle } from '@compagnon-meca/domain';
import {
  checkMileageReading,
  daysBetween,
  formatDayDistance,
  formatMileage,
  lastKnownMileage,
  mileageSteps,
  suggestMileageToday,
  vehicleDisplayName,
  withMileage,
} from '@compagnon-meca/domain';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useToday } from '../hooks/useToday';
import { useUpdateVehicle } from '../hooks/useVehicles';
import { useThemeColors } from '../theme/useThemeColors';

/**
 * Relever le compteur, sans repasser par le formulaire du véhicule.
 *
 * Le kilométrage est le seul champ de la fiche qui change tout seul entre
 * deux entretiens, et c'est celui dont dépendent toutes les échéances au
 * km. Une feuille par le bas plutôt qu'un écran poussé : on la remplit
 * debout à côté du véhicule, le pouce sur le pavé numérique.
 */
export function OdometerSheet({
  vehicle,
  records,
  onClose,
}: {
  vehicle: Vehicle;
  records: readonly MaintenanceRecord[];
  onClose: () => void;
}) {
  const colors = useThemeColors();
  const today = useToday();
  const updateVehicle = useUpdateVehicle(vehicle.id);

  const last = lastKnownMileage(vehicle, records);
  const suggestion = suggestMileageToday(vehicle, records, today);

  const [text, setText] = useState(() => String(vehicle.currentMileage));
  const [failed, setFailed] = useState(false);

  const parsed = text.trim() === '' ? undefined : Math.round(Number(text));
  const km = parsed != null && Number.isNaN(parsed) ? undefined : parsed;
  const issue = checkMileageReading(km, last, today);
  const blocked = issue?.level === 'error';

  function bump(step: number) {
    setText(String((km ?? last.km) + step));
  }

  async function handleSave() {
    if (blocked || km == null) return;
    setFailed(false);
    try {
      await updateVehicle.mutateAsync(withMileage(vehicle, km));
      onClose();
    } catch {
      setFailed(true);
    }
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1 justify-end"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Le fond ferme la feuille, comme n'importe quelle feuille. */}
        <Pressable
          onPress={onClose}
          accessibilityLabel="Fermer"
          className="absolute inset-0 bg-sand-950/60"
        />

        <View className="gap-4 rounded-t-3xl border-t border-line bg-surface px-5 pb-9 pt-5">
          <View className="gap-1">
            <Text className="font-display text-xl font-bold tracking-tight text-foreground">
              Relever le compteur
            </Text>
            <Text className="font-mono text-[11px] text-foreground-subtle">
              {vehicleDisplayName(vehicle)}
            </Text>
          </View>

          <View className="flex-row items-center gap-3 rounded-xl border border-line bg-surface-raised px-4">
            <TextInput
              value={text}
              onChangeText={setText}
              keyboardType="number-pad"
              autoFocus
              selectTextOnFocus
              accessibilityLabel="Kilométrage relevé"
              placeholder="0"
              placeholderTextColor={colors['foreground-faint']}
              className="h-16 flex-1 font-display text-2xl font-bold text-foreground"
            />
            <Text className="font-mono text-xs text-foreground-subtle">km</Text>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {mileageSteps(vehicle.type).map((step) => (
              <Pressable
                key={step}
                onPress={() => bump(step)}
                accessibilityRole="button"
                className="rounded-md border border-line bg-surface-raised px-3.5 py-2.5"
              >
                <Text className="font-mono text-xs font-semibold text-foreground">+{step}</Text>
              </Pressable>
            ))}
            {suggestion && (
              <Pressable
                onPress={() => setText(String(suggestion.km))}
                accessibilityRole="button"
                className="rounded-md border border-accent px-3.5 py-2.5"
              >
                <Text className="font-mono text-xs font-semibold text-accent">
                  ≈ {formatMileage(suggestion.km)}
                </Text>
              </Pressable>
            )}
          </View>

          <Text className="text-xs leading-[17px] text-foreground-subtle">
            Dernier relevé : {formatMileage(last.km)}
            {last.source === 'entretien' && ' (sur un entretien)'} ·{' '}
            {formatDayDistance(daysBetween(today, last.date))}.
            {suggestion
              ? ` D'après vos relevés, il devrait afficher environ ${formatMileage(suggestion.km)}.`
              : ''}
          </Text>

          {issue && (
            <Text
              className={`text-xs leading-[17px] ${
                issue.level === 'error' ? 'text-danger' : 'text-foreground-muted'
              }`}
            >
              {issue.message}
              {blocked &&
                (last.source === 'entretien'
                  ? ' Corrigez-le depuis le journal si besoin.'
                  : ' Corrigez-la depuis Modifier si besoin.')}
            </Text>
          )}

          {failed && (
            <Text className="text-xs text-danger">Impossible d&apos;enregistrer. Réessayez.</Text>
          )}

          <View className="flex-row gap-3">
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              className="h-13 flex-1 items-center justify-center rounded-xl border border-line py-4"
            >
              <Text className="text-sm font-semibold text-foreground">Annuler</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={blocked || updateVehicle.isPending}
              accessibilityRole="button"
              className={`h-13 flex-1 items-center justify-center rounded-xl bg-accent py-4 ${
                blocked || updateVehicle.isPending ? 'opacity-50' : ''
              }`}
            >
              <Text className="font-display text-sm font-bold text-on-accent">Enregistrer</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
