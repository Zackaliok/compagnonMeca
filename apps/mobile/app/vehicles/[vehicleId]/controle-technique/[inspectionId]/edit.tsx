import { sortInspectionsByDateDesc, supportsTechnicalInspection } from '@compagnon-meca/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { TechnicalInspectionForm } from '../../../../../src/components/TechnicalInspectionForm';
import {
  useTechnicalInspection,
  useTechnicalInspections,
  useUpdateTechnicalInspection,
} from '../../../../../src/hooks/useTechnicalInspections';
import { useVehicle } from '../../../../../src/hooks/useVehicles';

export default function EditTechnicalInspectionScreen() {
  const { vehicleId, inspectionId } = useLocalSearchParams<{
    vehicleId: string;
    inspectionId: string;
  }>();
  const router = useRouter();

  const { data: vehicle } = useVehicle(vehicleId);
  const { data: inspection, isLoading } = useTechnicalInspection(inspectionId);
  const { data: inspections } = useTechnicalInspections(vehicleId);
  const updateInspection = useUpdateTechnicalInspection(inspectionId, vehicleId);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!inspection || !vehicle || !supportsTechnicalInspection(vehicle.type)) {
    return (
      <View className="flex-1 bg-background p-5">
        <Text className="text-danger">Contrôle technique introuvable.</Text>
      </View>
    );
  }

  // La périodique de référence pour la validité d'une contre-visite —
  // celle qu'on modifie ne peut pas être sa propre référence.
  const lastPeriodic = sortInspectionsByDateDesc(inspections ?? []).find(
    (entry) => entry.kind === 'periodic' && entry.id !== inspection.id,
  );

  return (
    <TechnicalInspectionForm
      vehicleId={vehicleId}
      vehicleType={vehicle.type}
      currentMileage={vehicle.currentMileage}
      lastPeriodicDate={lastPeriodic?.date}
      defaultValues={inspection}
      title="Modifier le contrôle"
      submitLabel="Enregistrer"
      onSubmit={async (input) => {
        await updateInspection.mutateAsync(input);
        router.replace(`/vehicles/${vehicleId}/controle-technique`);
      }}
    />
  );
}
