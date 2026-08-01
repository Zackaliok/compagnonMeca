import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { MaintenanceRecordForm } from '../../../../../src/components/MaintenanceRecordForm';
import {
  useMaintenanceRecord,
  useUpdateMaintenanceRecord,
} from '../../../../../src/hooks/useMaintenanceRecords';

export default function EditMaintenanceRecordScreen() {
  const { vehicleId, recordId } = useLocalSearchParams<{ vehicleId: string; recordId: string }>();
  const router = useRouter();

  const { data: record, isLoading } = useMaintenanceRecord(recordId);
  const updateRecord = useUpdateMaintenanceRecord(recordId, vehicleId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }
  if (!record) {
    return (
      <View className="flex-1 bg-background p-4">
        <Text className="text-danger">Entretien introuvable.</Text>
      </View>
    );
  }

  return (
    <MaintenanceRecordForm
      vehicleId={vehicleId}
      defaultValues={record}
      title="Modifier l'entretien"
      submitLabel="Enregistrer"
      onSubmit={async (input) => {
        await updateRecord.mutateAsync(input);
        router.replace(`/vehicles/${vehicleId}`);
      }}
    />
  );
}
