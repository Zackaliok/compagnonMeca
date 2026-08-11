import { supportsTechnicalInspection, vehicleDisplayName } from '@compagnon-meca/domain';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { TechnicalInspectionList } from '../../../../src/components/TechnicalInspectionList';
import { ScreenHeader } from '../../../../src/components/ui/ScreenHeader';
import { SectionLabel } from '../../../../src/components/ui/Surface';
import {
  useDeleteTechnicalInspection,
  useInspectionStanding,
  useTechnicalInspections,
} from '../../../../src/hooks/useTechnicalInspections';
import { useVehicle } from '../../../../src/hooks/useVehicles';
import {
  describeInspectionDeadline,
  inspectionStatusStyles,
} from '../../../../src/lib/inspection-presentation';
import { vehicleTypeLabels } from '../../../../src/lib/vehicle-type-labels';

export default function VehicleInspectionsScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: inspections } = useTechnicalInspections(vehicleId);
  const standing = useInspectionStanding(vehicleId);
  const deleteInspection = useDeleteTechnicalInspection(vehicleId);

  function handleDelete(id: string) {
    Alert.alert('Supprimer ce contrôle technique ?', 'Les défaillances saisies partiront avec.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteInspection.mutate(id) },
    ]);
  }

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!vehicle) {
    return (
      <View className="flex-1 bg-background p-5">
        <Text className="text-danger">Véhicule introuvable.</Text>
      </View>
    );
  }

  // Un vélo ou une remorque n'en passe pas : plutôt que de masquer un
  // écran atteignable par son adresse, on dit pourquoi il est vide.
  if (!supportsTechnicalInspection(vehicle.type)) {
    return (
      <View className="flex-1 gap-4 bg-background px-5 pt-1">
        <ScreenHeader title="Contrôle technique" onBack={() => router.back()} />
        <Text className="text-[13px] leading-5 text-foreground-muted">
          Le contrôle technique ne concerne que les voitures et les motos. Ce véhicule est
          enregistré comme « {vehicleTypeLabels[vehicle.type].toLowerCase()} ».
        </Text>
      </View>
    );
  }

  const style = inspectionStatusStyles[standing?.status ?? 'none'];

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-5 pb-28 pt-1">
        <ScreenHeader title="Contrôle technique" onBack={() => router.back()} />

        <View className={`gap-2 rounded-2xl p-4 ${style.fill}`}>
          <Text className={`font-display text-base font-bold ${style.text}`}>{style.label}</Text>
          {standing && (
            <Text className="font-mono text-[11px] leading-4 text-foreground-muted">
              {describeInspectionDeadline(standing)}
            </Text>
          )}
          {standing && standing.outstandingDefects > 0 && (
            <Text className="text-[13px] leading-5 text-foreground-muted">
              {standing.outstandingDefects === 1
                ? '1 défaillance reste à réparer'
                : `${standing.outstandingDefects} défaillances restent à réparer`}{' '}
              avant la contre-visite. Cochez-les au fur et à mesure sur le contrôle concerné.
            </Text>
          )}
        </View>

        <View className="gap-2.5">
          <SectionLabel>
            {vehicleDisplayName(vehicle)} · {vehicleTypeLabels[vehicle.type]}
          </SectionLabel>
          <TechnicalInspectionList
            vehicleId={vehicle.id}
            inspections={inspections ?? []}
            onDelete={handleDelete}
          />
        </View>
      </ScrollView>

      <View className="absolute inset-x-0 bottom-0 border-t border-line bg-background px-5 pb-7 pt-3.5">
        <Link href={`/vehicles/${vehicle.id}/controle-technique/new`} asChild>
          <Pressable className="h-14 items-center justify-center rounded-xl bg-accent">
            <Text className="font-display text-sm font-bold text-on-accent">
              Enregistrer un contrôle
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
