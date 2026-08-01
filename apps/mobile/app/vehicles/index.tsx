import { formatMileage } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Icon } from '../../src/components/ui/Icon';
import { VehicleSilhouette } from '../../src/components/ui/VehicleSilhouette';
import { useFleetBriefing } from '../../src/hooks/useFleetBriefing';
import { healthStyles } from '../../src/lib/maintenance-presentation';
import { vehicleTypeLabels } from '../../src/lib/vehicle-type-labels';
import { useThemeColors } from '../../src/theme/useThemeColors';

export default function GarageScreen() {
  const { briefing, isLoading } = useFleetBriefing();
  const [query, setQuery] = useState('');
  const colors = useThemeColors();

  // Memoized rather than defaulted inline: a fresh `[]` on every render
  // would re-run the filter below every time, briefing or not.
  const entries = useMemo(() => briefing?.vehicles ?? [], [briefing]);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter((entry) =>
      [entry.name, entry.vehicle.make, entry.vehicle.model, entry.vehicle.registration]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(needle)),
    );
  }, [entries, query]);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-5 pb-8 pt-1">
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-[26px] font-bold tracking-tight text-foreground">
          Garage
        </Text>
        <Link href="/vehicles/new" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ajouter un véhicule"
            className="h-12 w-12 items-center justify-center rounded-lg bg-accent"
          >
            <Icon name="plus" color={colors['on-accent']} size={20} />
          </Pressable>
        </Link>
      </View>

      {entries.length > 1 && (
        <View className="h-12 flex-row items-center gap-2.5 rounded-lg border border-line bg-surface px-3.5">
          <View className="h-3 w-3 rounded-full border-2 border-foreground-subtle" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Rechercher un véhicule"
            placeholderTextColor={colors['foreground-faint']}
            className="flex-1 text-sm font-medium text-foreground"
          />
        </View>
      )}

      {isLoading && <ActivityIndicator color={colors['foreground-subtle']} />}

      {entries.length > 0 && matches.length === 0 && (
        <Text className="text-foreground-subtle">Aucun véhicule ne correspond à « {query} ».</Text>
      )}

      {matches.map((entry) => {
        const { vehicle, health } = entry;
        const next = health.next;
        return (
          <Link key={vehicle.id} href={`/vehicles/${vehicle.id}`} asChild>
            <Pressable className="gap-3.5 rounded-2xl border border-line bg-surface p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text className="font-display text-[19px] font-bold text-foreground">
                    {entry.name}
                  </Text>
                  <Text className="font-mono text-[11px] text-foreground-subtle">
                    {[
                      vehicle.year,
                      vehicle.engine,
                      vehicle.engine ? undefined : vehicleTypeLabels[vehicle.type],
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2 rounded-md bg-surface-raised px-2.5 py-2">
                  <View
                    className={`h-[7px] w-[7px] rounded-full ${healthStyles[health.status].bar}`}
                  />
                  <Text className="font-mono text-xs font-semibold text-foreground">
                    {health.score}
                  </Text>
                </View>
              </View>

              <View className="h-28 items-center justify-center overflow-hidden rounded-xl bg-surface-raised">
                {vehicle.photoUri ? (
                  <Image source={{ uri: vehicle.photoUri }} className="h-full w-full" />
                ) : (
                  <VehicleSilhouette type={vehicle.type} width={200} />
                )}
              </View>

              <View className="flex-row items-center justify-between gap-3">
                <Text className="font-mono text-[11px] text-foreground-subtle">
                  {formatMileage(vehicle.currentMileage)}
                </Text>
                {next ? (
                  <View className="flex-1 flex-row items-center justify-end gap-1.5">
                    <View
                      className={`h-1.5 w-1.5 rounded-full ${healthStyles[health.status].bar}`}
                    />
                    <Text
                      numberOfLines={1}
                      className="shrink text-xs font-semibold text-foreground"
                    >
                      {next.title}
                    </Text>
                  </View>
                ) : (
                  <Text className="text-xs font-semibold text-foreground-subtle">
                    Rien de prévu
                  </Text>
                )}
              </View>
            </Pressable>
          </Link>
        );
      })}

      <Link href="/vehicles/new" asChild>
        <Pressable className="h-14 flex-row items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-line">
          <Text className="text-sm font-semibold text-foreground-subtle">Ajouter un véhicule</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}
