import { useLocalSearchParams, useRouter } from 'expo-router';

import { PlannedMaintenanceForm } from '../../../../src/components/PlannedMaintenanceForm';
import { usePlanMaintenance } from '../../../../src/hooks/useMaintenanceReminders';

export default function PlanMaintenanceScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();
  const planMaintenance = usePlanMaintenance(vehicleId);

  return (
    <PlannedMaintenanceForm
      submitLabel="Ajouter au calendrier"
      onSubmit={async (values) => {
        await planMaintenance.mutateAsync(values);
        router.back();
      }}
    />
  );
}
