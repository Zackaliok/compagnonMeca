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

  return (
    <VehicleForm
      defaultValues={vehicle}
      title="Modifier le véhicule"
      submitLabel="Enregistrer"
      onSubmit={async (input) => {
        await updateVehicle.mutateAsync(input);
        router.replace(`/vehicles/${vehicleId}`);
      }}
    />
  );
}
