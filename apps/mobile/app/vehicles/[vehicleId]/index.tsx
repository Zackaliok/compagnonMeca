import { formatMileage } from '@compagnon-meca/domain';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { ExportVehicleCsvButton } from '../../../src/components/ExportVehicleCsvButton';
import { MaintenanceList } from '../../../src/components/MaintenanceList';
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
  const deleteVehicle = useDeleteVehicle();
  const deleteRecord = useDeleteMaintenanceRecord(vehicleId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
      </View>
    );
  }
  if (!vehicle) {
    return (
      <View className="flex-1 bg-white p-4">
        <Text className="text-danger-600">Véhicule introuvable.</Text>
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
    <ScrollView className="flex-1 bg-white p-4" contentContainerClassName="gap-6 pb-8">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 flex-row items-center gap-4">
          {vehicle.photoUri ? (
            <Image source={{ uri: vehicle.photoUri }} className="h-20 w-20 rounded-md" />
          ) : (
            <View className="h-20 w-20 items-center justify-center rounded-md bg-neutral-100">
              <Text className="text-2xl text-neutral-400">
                {vehicleTypeLabels[vehicle.type][0]}
              </Text>
            </View>
          )}
          <View className="flex-1 gap-0.5">
            <Text className="text-xl font-semibold text-neutral-900">
              {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
            </Text>
            <Text className="text-neutral-500">
              {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
              {vehicle.year ? ` · ${vehicle.year}` : ''}
            </Text>
            <Text className="text-neutral-500">{formatMileage(vehicle.currentMileage)}</Text>
            {vehicle.registration && (
              <Text className="text-neutral-500">{vehicle.registration}</Text>
            )}
          </View>
        </View>
        <View className="gap-2">
          <Link href={`/vehicles/${vehicle.id}/edit`} asChild>
            <Pressable>
              <Text className="text-primary-600">Modifier</Text>
            </Pressable>
          </Link>
          <Pressable onPress={handleDeleteVehicle}>
            <Text className="text-danger-600">Supprimer</Text>
          </Pressable>
        </View>
      </View>

      <ExportVehicleCsvButton vehicleId={vehicle.id} label="Exporter le carnet (CSV)" />

      {vehicle.notes && <Text className="text-neutral-600">{vehicle.notes}</Text>}

      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-semibold text-neutral-900">Historique mécanique</Text>
        <Link href={`/vehicles/${vehicle.id}/maintenance/new`} asChild>
          <Pressable className="rounded-md bg-primary-600 px-4 py-2">
            <Text className="font-medium text-white">Ajouter</Text>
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
