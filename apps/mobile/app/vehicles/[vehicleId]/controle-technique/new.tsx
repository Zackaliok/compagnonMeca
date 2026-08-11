import { sortInspectionsByDateDesc, supportsTechnicalInspection } from '@compagnon-meca/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { TechnicalInspectionForm } from '../../../../src/components/TechnicalInspectionForm';
import {
  useCreateTechnicalInspection,
  useTechnicalInspections,
} from '../../../../src/hooks/useTechnicalInspections';
import { useVehicle } from '../../../../src/hooks/useVehicles';

export default function NewTechnicalInspectionScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: inspections } = useTechnicalInspections(vehicleId);
  const createInspection = useCreateTechnicalInspection(vehicleId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!vehicle || !supportsTechnicalInspection(vehicle.type)) {
    return (
      <View className="flex-1 bg-background p-5">
        <Text className="text-danger">
          {vehicle
            ? 'Le contrôle technique ne concerne que les voitures et les motos.'
            : 'Véhicule introuvable.'}
        </Text>
      </View>
    );
  }

  const lastPeriodic = sortInspectionsByDateDesc(inspections ?? []).find(
    (inspection) => inspection.kind === 'periodic',
  );

  return (
    <TechnicalInspectionForm
      vehicleId={vehicle.id}
      vehicleType={vehicle.type}
      currentMileage={vehicle.currentMileage}
      lastPeriodicDate={lastPeriodic?.date}
      title="Nouveau contrôle technique"
      submitLabel="Enregistrer"
      onSubmit={async (input) => {
        await createInspection.mutateAsync(input);
        router.replace(`/vehicles/${vehicle.id}/controle-technique`);
      }}
    />
  );
}
