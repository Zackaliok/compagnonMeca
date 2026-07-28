import type { Vehicle } from '@compagnon-meca/domain';
import { formatMileage } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

import { vehicleTypeLabels } from '../lib/vehicle-type-labels';

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  return (
    <Link href={`/vehicles/${vehicle.id}`} asChild>
      <Pressable className="flex-row items-center gap-4 rounded-lg border border-neutral-200 p-4">
        {vehicle.photoUri ? (
          <Image source={{ uri: vehicle.photoUri }} className="h-16 w-16 rounded-md" />
        ) : (
          <View className="h-16 w-16 items-center justify-center rounded-md bg-neutral-100">
            <Text className="text-neutral-400">{vehicleTypeLabels[vehicle.type][0]}</Text>
          </View>
        )}
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold text-neutral-900">
            {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
          </Text>
          <Text className="text-sm text-neutral-500">
            {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
          </Text>
          <Text className="text-sm text-neutral-500">{formatMileage(vehicle.currentMileage)}</Text>
        </View>
      </Pressable>
    </Link>
  );
}
