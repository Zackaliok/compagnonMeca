import type { MaintenanceRecord } from '@compagnon-meca/domain';
import { formatCost, formatMileage, sortByDateDesc } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export function MaintenanceList({
  vehicleId,
  records,
  onDelete,
}: {
  vehicleId: string;
  records: MaintenanceRecord[];
  onDelete: (id: string) => void;
}) {
  if (records.length === 0) {
    return <Text className="text-neutral-500">Aucun entretien enregistré pour ce véhicule.</Text>;
  }

  return (
    <View className="gap-3">
      {sortByDateDesc(records).map((record) => (
        <View
          key={record.id}
          className="flex-row items-center justify-between rounded-lg border border-neutral-200 p-3"
        >
          <View className="flex-1 gap-0.5">
            <Text className="font-medium text-neutral-900">{record.title}</Text>
            <Text className="text-sm text-neutral-500">
              {record.date} · {formatMileage(record.mileageAtService)}
              {record.cost != null ? ` · ${formatCost(record.cost)}` : ''}
            </Text>
            {record.description && (
              <Text className="text-sm text-neutral-600">{record.description}</Text>
            )}
          </View>
          <View className="flex-row gap-3">
            <Link href={`/vehicles/${vehicleId}/maintenance/${record.id}/edit`} asChild>
              <Pressable>
                <Text className="text-primary-600">Modifier</Text>
              </Pressable>
            </Link>
            <Pressable onPress={() => onDelete(record.id)}>
              <Text className="text-danger-600">Supprimer</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}
