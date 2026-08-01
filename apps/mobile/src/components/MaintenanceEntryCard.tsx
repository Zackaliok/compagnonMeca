import type { CalendarEntry, Vehicle } from '@compagnon-meca/domain';
import { formatCost, vehicleDisplayName } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';

import {
  useCompleteReminder,
  useDeleteReminder,
  useDismissReminder,
} from '../hooks/useMaintenanceReminders';
import {
  describeEntryTiming,
  entryKindLabels,
  statusStyles,
} from '../lib/maintenance-presentation';

/**
 * One line of the calendrier: a past entretien, or one still to do with
 * what can be done about it.
 *
 * The two ways of validating are both offered on purpose. "C'est fait"
 * writes a minimal record straight away, because the common case is an
 * entretien done last Saturday that nobody is going to fill a form for;
 * "Enregistrer…" opens that form for when the coût and the facture
 * matter.
 */
export function MaintenanceEntryCard({
  entry,
  vehicle,
  showVehicle = false,
}: {
  entry: CalendarEntry;
  vehicle?: Vehicle;
  showVehicle?: boolean;
}) {
  const complete = useCompleteReminder();
  const dismiss = useDismissReminder();
  const remove = useDeleteReminder();
  const style = statusStyles[entry.status];
  const busy = complete.isPending || dismiss.isPending || remove.isPending;

  function confirmComplete() {
    if (!entry.reminder || !vehicle) return;
    Alert.alert(
      'Marquer comme fait',
      `« ${entry.title} » sera ajouté à l'historique du véhicule, daté d'aujourd'hui et au kilométrage de la fiche.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () => complete.mutate({ reminder: entry.reminder!, vehicle }),
        },
      ],
    );
  }

  function confirmDismiss() {
    if (!entry.reminder) return;
    Alert.alert('Ignorer ce jalon', `Ne plus proposer « ${entry.title} » pour ce véhicule ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Ignorer', onPress: () => dismiss.mutate(entry.reminder!) },
    ]);
  }

  return (
    <View className="gap-2 rounded-lg border border-line p-3">
      <View className="flex-row flex-wrap items-center gap-2">
        <View className={`rounded-full px-2 py-0.5 ${style.fill}`}>
          <Text className={`text-xs font-medium ${style.text}`}>{style.label}</Text>
        </View>
        <Text className="flex-1 font-medium text-foreground">{entry.title}</Text>
      </View>

      <Text className="text-sm text-foreground-subtle">{describeEntryTiming(entry)}</Text>

      <Text className="text-xs text-foreground-faint">
        {entryKindLabels[entry.kind]}
        {showVehicle && vehicle ? ` · ${vehicleDisplayName(vehicle)}` : ''}
        {entry.record?.cost != null ? ` · ${formatCost(entry.record.cost)}` : ''}
      </Text>

      {entry.reminder?.description && (
        <Text className="text-sm text-foreground-muted">{entry.reminder.description}</Text>
      )}
      {entry.record?.description && (
        <Text className="text-sm text-foreground-muted">{entry.record.description}</Text>
      )}

      <View className="flex-row flex-wrap gap-4 pt-1">
        {entry.kind === 'record' && (
          <Link href={`/vehicles/${entry.vehicleId}/maintenance/${entry.id}/edit`} asChild>
            <Pressable>
              <Text className="text-accent">Modifier</Text>
            </Pressable>
          </Link>
        )}

        {entry.reminder && (
          <>
            <Pressable onPress={confirmComplete} disabled={busy || !vehicle}>
              <Text className={busy || !vehicle ? 'text-foreground-faint' : 'text-accent'}>
                C&apos;est fait
              </Text>
            </Pressable>
            <Link
              href={{
                pathname: '/vehicles/[vehicleId]/maintenance/new',
                params: {
                  vehicleId: entry.vehicleId,
                  intervention: entry.title,
                  rappel: entry.reminder.id,
                },
              }}
              asChild
            >
              <Pressable>
                <Text className="text-accent">Enregistrer…</Text>
              </Pressable>
            </Link>
            {entry.kind === 'milestone' ? (
              <Pressable onPress={confirmDismiss} disabled={busy}>
                <Text className="text-foreground-subtle">Ignorer</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => remove.mutate(entry.id)} disabled={busy}>
                <Text className="text-danger">Supprimer</Text>
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  );
}
