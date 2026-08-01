import { useLocalSearchParams, useRouter } from 'expo-router';

import { MaintenanceRecordForm } from '../../../../src/components/MaintenanceRecordForm';
import { useCreateMaintenanceRecord } from '../../../../src/hooks/useMaintenanceRecords';
import { useMarkReminderDone } from '../../../../src/hooks/useMaintenanceReminders';

export default function NewMaintenanceRecordScreen() {
  // `intervention` and `rappel` are set when the form was opened from a
  // rappel: the intervention is prefilled, and saving validates it.
  const { vehicleId, intervention, rappel } = useLocalSearchParams<{
    vehicleId: string;
    intervention?: string;
    rappel?: string;
  }>();
  const router = useRouter();
  const createRecord = useCreateMaintenanceRecord(vehicleId);
  const markDone = useMarkReminderDone();

  return (
    <MaintenanceRecordForm
      vehicleId={vehicleId}
      initialTitle={intervention}
      title="Nouvel entretien"
      submitLabel="Ajouter"
      onSubmit={async (input) => {
        const record = await createRecord.mutateAsync(input);
        if (rappel) await markDone.mutateAsync({ id: rappel, recordId: record.id });
        router.replace(`/vehicles/${vehicleId}`);
      }}
    />
  );
}
