import { vehicleDisplayName } from '@compagnon-meca/domain';
import { Link, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { MaintenanceTimeline } from '../src/components/MaintenanceTimeline';
import { useFleetCalendar } from '../src/hooks/useFleetBriefing';
import { useVehicles } from '../src/hooks/useVehicles';

export default function CalendarScreen() {
  const { vehicule } = useLocalSearchParams<{ vehicule?: string }>();
  const { data: vehicles } = useVehicles();
  const { entries, isLoading } = useFleetCalendar(vehicule);

  const vehiclesById = useMemo(
    () => new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  // The two halves read in opposite directions: what is coming starts
  // with the most urgent, what is done starts with the most recent.
  const todo = entries.filter((entry) => entry.kind !== 'record');
  const history = entries.filter((entry) => entry.kind === 'record').reverse();

  const selected = vehicule ? vehiclesById.get(vehicule) : undefined;

  return (
    <ScrollView className="flex-1 bg-background p-4" contentContainerClassName="gap-6 pb-8">
      {vehicles && vehicles.length > 1 && (
        <View className="flex-row flex-wrap gap-2">
          <FilterChip href="/calendrier" active={!vehicule} label="Tous" />
          {vehicles.map((vehicle) => (
            <FilterChip
              key={vehicle.id}
              href={{ pathname: '/calendrier', params: { vehicule: vehicle.id } }}
              active={vehicule === vehicle.id}
              label={vehicleDisplayName(vehicle)}
            />
          ))}
        </View>
      )}

      {isLoading && <ActivityIndicator />}

      {selected && (
        <Link href={`/vehicles/${selected.id}/entretiens/planifier`} asChild>
          <Pressable className="items-center rounded-md bg-accent px-4 py-3">
            <Text className="font-medium text-on-accent">Planifier un entretien</Text>
          </Pressable>
        </Link>
      )}

      <View className="gap-3">
        <Text className="text-xl font-semibold text-foreground">
          À effectuer{todo.length > 0 ? ` (${todo.length})` : ''}
        </Text>
        <Text className="text-sm text-foreground-subtle">
          Les entretiens que vous avez planifiés à une date précise, et les jalons suggérés
          automatiquement — ces derniers glissent d&apos;une semaine à chaque rappel tant
          qu&apos;ils ne sont pas validés.
        </Text>
        <MaintenanceTimeline
          entries={todo}
          vehiclesById={vehiclesById}
          showVehicle={!vehicule}
          emptyMessage="Rien à effectuer pour le moment."
        />
      </View>

      <View className="gap-3">
        <Text className="text-xl font-semibold text-foreground">
          Entretiens passés{history.length > 0 ? ` (${history.length})` : ''}
        </Text>
        <MaintenanceTimeline
          entries={history}
          vehiclesById={vehiclesById}
          showVehicle={!vehicule}
          emptyMessage="Aucun entretien enregistré pour l'instant."
        />
      </View>

      {vehicles && vehicles.length === 0 && (
        <Text className="text-foreground-subtle">
          Ajoutez un véhicule pour voir apparaître son calendrier d&apos;entretien.
        </Text>
      )}
    </ScrollView>
  );
}

function FilterChip({
  href,
  active,
  label,
}: {
  href: React.ComponentProps<typeof Link>['href'];
  active: boolean;
  label: string;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        className={`rounded-full px-3 py-1 ${active ? 'bg-accent' : 'border border-line-strong'}`}
      >
        <Text
          className={`text-sm font-medium ${active ? 'text-on-accent' : 'text-foreground-muted'}`}
        >
          {label}
        </Text>
      </Pressable>
    </Link>
  );
}
