import { Link } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { HealthBadge } from '../../src/components/HealthBadge';
import { VehicleCard } from '../../src/components/VehicleCard';
import { useFleetBriefing } from '../../src/hooks/useFleetBriefing';
import { useVehicles } from '../../src/hooks/useVehicles';

export default function VehiclesScreen() {
  const { data: vehicles, isLoading, isError } = useVehicles();
  const { briefing } = useFleetBriefing();

  const healthByVehicle = new Map(
    (briefing?.vehicles ?? []).map((entry) => [entry.vehicle.id, entry.health]),
  );

  return (
    <View className="flex-1 bg-background p-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-2xl font-semibold text-foreground">Ma flotte</Text>
        <View className="flex-row items-center gap-4">
          <Link href="/" asChild>
            <Pressable>
              <Text className="text-accent">Tableau de bord</Text>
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
        renderItem={({ item }) => {
          const health = healthByVehicle.get(item.id);
          return (
            <View className="gap-1">
              <VehicleCard vehicle={item} />
              {health && (
                <View className="flex-row flex-wrap items-center gap-2 pl-1">
                  <HealthBadge status={health.status} score={health.score} />
                  {health.next && (
                    <Text className="text-sm text-foreground-subtle">
                      Prochain : {health.next.title}
                    </Text>
                  )}
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
