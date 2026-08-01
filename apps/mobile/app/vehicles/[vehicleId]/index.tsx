import { formatIsoDate, formatMileage } from '@compagnon-meca/domain';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { ExportVehicleCsvButton } from '../../../src/components/ExportVehicleCsvButton';
import { HealthBadge } from '../../../src/components/HealthBadge';
import { MaintenanceEntryCard } from '../../../src/components/MaintenanceEntryCard';
import { MaintenanceList } from '../../../src/components/MaintenanceList';
import { useVehicleHealth } from '../../../src/hooks/useFleetBriefing';
import {
  useDeleteMaintenanceRecord,
  useMaintenanceRecords,
} from '../../../src/hooks/useMaintenanceRecords';
import { useDeleteVehicle, useVehicle } from '../../../src/hooks/useVehicles';
import { vehicleTypeLabels } from '../../../src/lib/vehicle-type-labels';

export default function VehicleDetailScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: records } = useMaintenanceRecords(vehicleId);
  const health = useVehicleHealth(vehicleId);
  const deleteVehicle = useDeleteVehicle();
  const deleteRecord = useDeleteMaintenanceRecord(vehicleId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }
  if (!vehicle) {
    return (
      <View className="flex-1 bg-background p-4">
        <Text className="text-danger">Véhicule introuvable.</Text>
      </View>
    );
  }

  function handleDeleteVehicle() {
    Alert.alert('Supprimer ce véhicule ?', 'Tout son historique sera aussi supprimé.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteVehicle.mutateAsync(vehicleId);
          router.replace('/vehicles');
        },
      },
    ]);
  }

  function handleDeleteRecord(id: string) {
    Alert.alert('Supprimer cet entretien ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteRecord.mutate(id) },
    ]);
  }

  return (
    <ScrollView className="flex-1 bg-background p-4" contentContainerClassName="gap-6 pb-8">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 flex-row items-center gap-4">
          {vehicle.photoUri ? (
            <Image source={{ uri: vehicle.photoUri }} className="h-20 w-20 rounded-md" />
          ) : (
            <View className="h-20 w-20 items-center justify-center rounded-md bg-surface-muted">
              <Text className="text-2xl text-foreground-faint">
                {vehicleTypeLabels[vehicle.type][0]}
              </Text>
            </View>
          )}
          <View className="flex-1 gap-0.5">
            <Text className="text-xl font-semibold text-foreground">
              {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
            </Text>
            <Text className="text-foreground-subtle">
              {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
              {vehicle.year ? ` · ${vehicle.year}` : ''}
            </Text>
            <Text className="text-foreground-subtle">{formatMileage(vehicle.currentMileage)}</Text>
            {vehicle.registration && (
              <Text className="text-foreground-subtle">{vehicle.registration}</Text>
            )}
          </View>
        </View>
        <View className="gap-2">
          <Link href={`/vehicles/${vehicle.id}/edit`} asChild>
            <Pressable>
              <Text className="text-accent">Modifier</Text>
            </Pressable>
          </Link>
          <Pressable onPress={handleDeleteVehicle}>
            <Text className="text-danger">Supprimer</Text>
          </Pressable>
        </View>
      </View>

      <ExportVehicleCsvButton vehicleId={vehicle.id} label="Exporter le carnet (CSV)" />

      {vehicle.notes && <Text className="text-foreground-muted">{vehicle.notes}</Text>}

      <View className="gap-3">
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text className="text-lg font-semibold text-foreground">Entretiens à venir</Text>
          <View className="flex-row items-center gap-3">
            {health && <HealthBadge status={health.status} score={health.score} />}
            <Link href={`/vehicles/${vehicle.id}/entretiens/planifier`} asChild>
              <Pressable>
                <Text className="text-accent">Planifier</Text>
              </Pressable>
            </Link>
          </View>
        </View>

        {health && health.pending.length === 0 && (
          <Text className="text-foreground-subtle">
            Rien de prévu. L&apos;application proposera des jalons dès qu&apos;un entretien
            approchera.
          </Text>
        )}

        {health?.pending.slice(0, 5).map((entry) => (
          <MaintenanceEntryCard key={`${entry.kind}-${entry.id}`} entry={entry} vehicle={vehicle} />
        ))}

        {health && health.pending.length > 5 && (
          <Link href={{ pathname: '/calendrier', params: { vehicule: vehicle.id } }} asChild>
            <Pressable>
              <Text className="text-accent">
                Voir les {health.pending.length} entretiens du calendrier
              </Text>
            </Pressable>
          </Link>
        )}

        {health?.lastServiceDate && (
          <Text className="text-sm text-foreground-faint">
            Dernier entretien enregistré le {formatIsoDate(health.lastServiceDate)}.
          </Text>
        )}
      </View>

      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-semibold text-foreground">Historique mécanique</Text>
        <Link href={`/vehicles/${vehicle.id}/maintenance/new`} asChild>
          <Pressable className="rounded-md bg-accent px-4 py-2">
            <Text className="font-medium text-on-accent">Ajouter</Text>
          </Pressable>
        </Link>
      </View>

      <MaintenanceList
        vehicleId={vehicle.id}
        records={records ?? []}
        onDelete={handleDeleteRecord}
      />
    </ScrollView>
  );
}
