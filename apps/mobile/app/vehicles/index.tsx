import { Link } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { VehicleCard } from '../../src/components/VehicleCard';
import { useVehicles } from '../../src/hooks/useVehicles';

export default function VehiclesScreen() {
  const { data: vehicles, isLoading, isError } = useVehicles();

  return (
    <View className="flex-1 bg-background p-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-2xl font-semibold text-foreground">Ma flotte</Text>
        <View className="flex-row items-center gap-4">
          <Link href="/sauvegarde" asChild>
            <Pressable>
              <Text className="text-accent">Réglages</Text>
            </Pressable>
          </Link>
          <Link href="/vehicles/new" asChild>
            <Pressable className="rounded-md bg-accent px-4 py-2">
              <Text className="font-medium text-on-accent">Ajouter</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {isLoading && <ActivityIndicator />}
      {isError && <Text className="text-danger">Impossible de charger vos véhicules.</Text>}

      {vehicles && vehicles.length === 0 && (
        <Text className="text-foreground-subtle">
          Aucun véhicule pour l&apos;instant. Ajoutez-en un pour commencer à suivre son entretien.
        </Text>
      )}

      <FlatList
        data={vehicles ?? []}
        keyExtractor={(vehicle) => vehicle.id}
        contentContainerClassName="gap-3"
        renderItem={({ item }) => <VehicleCard vehicle={item} />}
      />
    </View>
  );
}
