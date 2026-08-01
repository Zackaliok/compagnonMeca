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
  describeEntryRemaining,
  describeEntryTiming,
  statusStyles,
} from '../lib/maintenance-presentation';

import { Chip } from './ui/Chip';
import { Checkbox } from './ui/Toggle';
import { useToast } from './ui/Toast';

/**
 * One line of the agenda: a past entretien, or one still to do with what
 * can be done about it.
 *
 * The maquette puts a checkbox in front of every échéance, and that is the
 * primary gesture here too — "c'est fait" writes a minimal record straight
 * away, because the common case is an entretien done last Saturday that
 * nobody is going to fill a form for. The two smaller links underneath
 * cover the rest: the full form when the coût and the facture matter, and
 * refusing the jalon outright.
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
  const toast = useToast();

  const style = statusStyles[entry.status];
  const busy = complete.isPending || dismiss.isPending || remove.isPending;
  const isRecord = entry.kind === 'record';

  function confirmComplete() {
    if (!entry.reminder || !vehicle) return;
    Alert.alert(
      'Marquer comme fait',
      `« ${entry.title} » sera ajouté à l'historique du véhicule, daté d'aujourd'hui et au kilométrage de la fiche.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () =>
            complete.mutate(
              { reminder: entry.reminder!, vehicle },
              { onSuccess: () => toast.show('Entretien enregistré') },
            ),
        },
      ],
    );
  }

  function confirmDismiss() {
    if (!entry.reminder) return;
    Alert.alert('Ignorer ce jalon', `Ne plus proposer « ${entry.title} » pour ce véhicule ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Ignorer',
        onPress: () =>
          dismiss.mutate(entry.reminder!, { onSuccess: () => toast.show('Jalon ignoré') }),
      },
    ]);
  }

  return (
    <View className="gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5">
      <View className="flex-row items-center gap-3">
        {isRecord ? (
          <View className="h-10 w-10 items-center justify-center rounded-md bg-surface-raised">
            <View className="h-3 w-3 rotate-45 rounded-sm border-2 border-accent" />
          </View>
        ) : (
          <Checkbox
            checked={false}
            onPress={confirmComplete}
            label={`Marquer « ${entry.title} » comme fait`}
          />
        )}

        <View className="flex-1 gap-1">
          <Text className="text-sm font-semibold leading-[18px] text-foreground">
            {entry.title}
          </Text>
          <Text className="font-mono text-[11px] text-foreground-subtle">
            {showVehicle && vehicle ? `${vehicleDisplayName(vehicle)} · ` : ''}
            {describeEntryTiming(entry)}
          </Text>
        </View>

        {isRecord ? (
          entry.record?.cost != null && (
            <Text className="font-display text-[13px] font-semibold text-foreground">
              {formatCost(entry.record.cost)}
            </Text>
          )
        ) : (
          <Chip
            label={vehicle ? describeEntryRemaining(entry, vehicle.currentMileage) : style.label}
            text={style.text}
            fill={style.fill}
          />
        )}
      </View>

      {entry.reminder?.description && (
        <Text className="text-[13px] leading-[18px] text-foreground-muted">
          {entry.reminder.description}
        </Text>
      )}

      <View className="flex-row flex-wrap gap-4">
        {isRecord && (
          <Link href={`/vehicles/${entry.vehicleId}/maintenance/${entry.id}/edit`} asChild>
            <Pressable hitSlop={6}>
              <Text className="text-xs font-semibold text-accent">Modifier</Text>
            </Pressable>
          </Link>
        )}

        {entry.reminder && (
          <>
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
              <Pressable hitSlop={6}>
                <Text className="text-xs font-semibold text-accent">Enregistrer…</Text>
              </Pressable>
            </Link>
            {entry.kind === 'milestone' ? (
              <Pressable hitSlop={6} onPress={confirmDismiss} disabled={busy}>
                <Text className="text-xs font-semibold text-foreground-subtle">Ignorer</Text>
              </Pressable>
            ) : (
              <Pressable
                hitSlop={6}
                onPress={() =>
                  remove.mutate(entry.id, { onSuccess: () => toast.show('Entretien retiré') })
                }
                disabled={busy}
              >
                <Text className="text-xs font-semibold text-danger">Supprimer</Text>
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  );
}
