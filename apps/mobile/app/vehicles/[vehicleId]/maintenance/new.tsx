import { useLocalSearchParams, useRouter } from 'expo-router';

import { MaintenanceRecordForm } from '../../../../src/components/MaintenanceRecordForm';
import { useCreateMaintenanceRecord } from '../../../../src/hooks/useMaintenanceRecords';

export default function NewMaintenanceRecordScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();
  const createRecord = useCreateMaintenanceRecord(vehicleId);

  return (
    <MaintenanceRecordForm
      vehicleId={vehicleId}
      submitLabel="Ajouter"
      onSubmit={async (input) => {
        await createRecord.mutateAsync(input);
        router.replace(`/vehicles/${vehicleId}`);
      }}
    />
  );
}
