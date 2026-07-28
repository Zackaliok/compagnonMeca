import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { VehicleForm } from '../../../src/components/VehicleForm';
import { useUpdateVehicle, useVehicle } from '../../../src/hooks/useVehicles';

export default function EditVehicleScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const updateVehicle = useUpdateVehicle(vehicleId);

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

  return (
    <VehicleForm
      defaultValues={vehicle}
      submitLabel="Enregistrer"
      onSubmit={async (input) => {
        await updateVehicle.mutateAsync(input);
        router.replace(`/vehicles/${vehicleId}`);
      }}
    />
  );
}
