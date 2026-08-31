import {
  generateId,
  toggleLinkedVehicle,
  vehicleDisplayName,
  type DeviceListEntry,
} from '@compagnon-meca/domain';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { SectionLabel } from '../src/components/ui/Surface';
import { Toggle } from '../src/components/ui/Toggle';
import {
  useBluetoothDevices,
  useCreateDeviceLink,
  useDeleteDeviceLink,
  useUpdateDeviceLink,
} from '../src/hooks/useTrips';
import { useVehicles } from '../src/hooks/useVehicles';
import { describeBluetoothAvailability } from '../src/tracking/bluetooth-monitor';
import { useTripTracking } from '../src/tracking/trip-tracker-context';
import { useThemeColors } from '../src/theme/useThemeColors';

/**
 * Lier un appareil Bluetooth à un ou plusieurs véhicules.
 *
 * C'est ici que se joue toute la différence entre une voiture et une
 * moto : l'autoradio d'une voiture ne sert qu'à elle et se coche une
 * fois pour toutes, un intercom suit son propriétaire et se coche pour
 * chacune des motos qu'il peut équiper. Un appareil qui en désigne
 * plusieurs ne rend pas l'application moins utile — il la fait poser
 * une question, à l'arrivée, plutôt que de deviner.
 */
export default function DevicesScreen() {
  const { entries, isLoading } = useBluetoothDevices();
  const { data: vehicles } = useVehicles();
  const { bluetooth, activeTrip, startManualTrip, endTrip } = useTripTracking();
  const createLink = useCreateDeviceLink();
  const updateLink = useUpdateDeviceLink();
  const deleteLink = useDeleteDeviceLink();
  const colors = useThemeColors();

  const [newName, setNewName] = useState('');
  const fleet = vehicles ?? [];

  async function handleToggleVehicle(entry: DeviceListEntry, vehicleId: string) {
    if (!entry.link) {
      await createLink.mutateAsync({
        device: { address: entry.address, name: entry.name },
        vehicleIds: [vehicleId],
      });
      return;
    }
    const next = toggleLinkedVehicle(entry.link, vehicleId);
    if (next.vehicleIds.length === 0) {
      // Un appareil sans véhicule ne déclenche plus rien : autant le
      // retirer de la liste plutôt que de le laisser en apparence lié.
      await deleteLink.mutateAsync(entry.link.id);
      return;
    }
    await updateLink.mutateAsync({ id: entry.link.id, input: next });
  }

  async function handleAddByHand() {
    const name = newName.trim();
    if (!name) return;
    // Sans détection Bluetooth, l'utilisateur ne connaît pas l'adresse
    // de son autoradio. On lui en fabrique une, stable et à lui : elle
    // sert de déclencheur manuel aujourd'hui, et il recollera l'appareil
    // réel le jour où la détection existe.
    await createLink.mutateAsync({
      device: { address: `manuel:${generateId()}`, name },
      vehicleIds: [],
    });
    setNewName('');
  }

  function confirmDelete(entry: DeviceListEntry) {
    if (!entry.link) return;
    Alert.alert('Oublier cet appareil ?', 'Les trajets déjà mesurés sont conservés.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Oublier',
        style: 'destructive',
        onPress: () => deleteLink.mutate(entry.link!.id),
      },
    ]);
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-5 pb-8 pt-1">
      <ScreenHeader title="Appareils" />

      <View className="gap-2 rounded-2xl border border-line bg-surface p-4">
        <Text className="font-display text-[15px] font-bold text-foreground">Détection</Text>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          {describeBluetoothAvailability(bluetooth)}
        </Text>
      </View>

      {isLoading && <ActivityIndicator color={colors['foreground-subtle']} />}

      {entries.length > 0 && <SectionLabel>Appareils connus</SectionLabel>}

      {entries.map((entry) => (
        <View key={entry.address} className="gap-3 rounded-2xl border border-line bg-surface p-4">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text className="font-display text-[15px] font-bold text-foreground">
                {entry.name ?? entry.address}
              </Text>
              <Text className="font-mono text-[11px] text-foreground-subtle">
                {entry.connected ? 'Connecté · ' : ''}
                {entry.vehicles.length === 0
                  ? 'Aucun véhicule'
                  : entry.vehicles.map(vehicleDisplayName).join(' ou ')}
              </Text>
            </View>
            {entry.link && (
              <Toggle
                value={entry.link.autoTrack}
                onValueChange={(autoTrack) =>
                  updateLink.mutate({
                    id: entry.link!.id,
                    input: {
                      address: entry.link!.address,
                      name: entry.link!.name,
                      vehicleIds: entry.link!.vehicleIds,
                      autoTrack,
                      lastSeenAt: entry.link!.lastSeenAt,
                    },
                  })
                }
                label={`Compter les trajets de ${entry.name ?? entry.address}`}
              />
            )}
          </View>

          <View className="flex-row flex-wrap gap-2">
            {fleet.map((vehicle) => {
              const linked = entry.link?.vehicleIds.includes(vehicle.id) ?? false;
              return (
                <Pressable
                  key={vehicle.id}
                  onPress={() => void handleToggleVehicle(entry, vehicle.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: linked }}
                  className={`rounded-md border px-3.5 py-2.5 ${
                    linked ? 'border-accent bg-accent-soft' : 'border-line'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      linked ? 'text-accent' : 'text-foreground-subtle'
                    }`}
                  >
                    {vehicleDisplayName(vehicle)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {entry.vehicles.length > 1 && (
            <Text className="text-[13px] leading-[19px] text-foreground-muted">
              Cet appareil désigne plusieurs véhicules : l&apos;application demandera lequel à la
              fin de chaque trajet.
            </Text>
          )}

          {entry.link && (
            <View className="flex-row gap-3">
              {activeTrip?.deviceAddress === entry.address ? (
                <Pressable
                  onPress={() => void endTrip()}
                  accessibilityRole="button"
                  className="h-11 flex-1 items-center justify-center rounded-xl bg-accent"
                >
                  <Text className="font-display text-sm font-bold text-on-accent">
                    Terminer le trajet
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() =>
                    void startManualTrip({ address: entry.address, name: entry.name }).catch(
                      (error: unknown) =>
                        Alert.alert(
                          'Impossible de démarrer',
                          error instanceof Error ? error.message : 'Réessayez.',
                        ),
                    )
                  }
                  disabled={entry.vehicles.length === 0 || activeTrip != null}
                  accessibilityRole="button"
                  className={`h-11 flex-1 items-center justify-center rounded-xl border border-line ${
                    entry.vehicles.length === 0 || activeTrip != null ? 'opacity-50' : ''
                  }`}
                >
                  <Text className="text-sm font-semibold text-foreground">Démarrer un trajet</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => confirmDelete(entry)}
                accessibilityRole="button"
                className="h-11 items-center justify-center rounded-xl border border-line px-4"
              >
                <Text className="text-sm font-semibold text-danger">Oublier</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}

      <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
        <Text className="font-display text-[15px] font-bold text-foreground">
          Ajouter un appareil
        </Text>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          Tant que la détection Bluetooth n&apos;est pas disponible, donnez un nom à l&apos;appareil
          — « Autoradio Clio », « Intercom » — pour pouvoir démarrer ses trajets à la main.
        </Text>
        <View className="rounded-xl border border-line bg-surface-raised px-4">
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Nom de l'appareil"
            placeholderTextColor={colors['foreground-faint']}
            accessibilityLabel="Nom de l'appareil"
            className="h-12 text-sm text-foreground"
          />
        </View>
        <Pressable
          onPress={() => void handleAddByHand()}
          disabled={newName.trim() === '' || createLink.isPending}
          accessibilityRole="button"
          className={`h-11 items-center justify-center rounded-xl bg-accent ${
            newName.trim() === '' || createLink.isPending ? 'opacity-50' : ''
          }`}
        >
          <Text className="font-display text-sm font-bold text-on-accent">Ajouter</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
