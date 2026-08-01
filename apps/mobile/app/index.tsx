import { formatIsoDate, formatMileage, plural, summarizeBriefing } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { HealthBadge, HealthBar } from '../src/components/HealthBadge';
import { MaintenanceEntryCard } from '../src/components/MaintenanceEntryCard';
import { useFleetBriefing } from '../src/hooks/useFleetBriefing';
import { vehicleTypeLabels } from '../src/lib/vehicle-type-labels';

/**
 * The app's home: what the véhicules need, before the list of what is
 * owned. Same reasoning as the web app's `/` redirect to /tableau-de-bord.
 */
export default function DashboardScreen() {
  const { briefing, isLoading } = useFleetBriefing();

  return (
    <ScrollView className="flex-1 bg-background p-4" contentContainerClassName="gap-4 pb-8">
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Text className="text-2xl font-semibold text-foreground">Tableau de bord</Text>
        <View className="flex-row gap-4">
          <Link href="/calendrier" asChild>
            <Pressable>
              <Text className="text-accent">Calendrier</Text>
            </Pressable>
          </Link>
          <Link href="/vehicles" asChild>
            <Pressable>
              <Text className="text-accent">Ma flotte</Text>
            </Pressable>
          </Link>
          <Link href="/sauvegarde" asChild>
            <Pressable>
              <Text className="text-accent">Réglages</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {isLoading && <ActivityIndicator />}

      {briefing && briefing.fleet.vehicles === 0 && (
        <View className="gap-3 rounded-lg border border-line p-4">
          <Text className="text-foreground-muted">
            Aucun véhicule pour l&apos;instant. Ajoutez-en un : l&apos;application en déduira les
            entretiens à prévoir et vous les rappellera.
          </Text>
          <Link href="/vehicles/new" asChild>
            <Pressable className="items-center rounded-md bg-accent px-4 py-3">
              <Text className="font-medium text-on-accent">Ajouter un véhicule</Text>
            </Pressable>
          </Link>
        </View>
      )}

      {briefing && briefing.fleet.vehicles > 0 && (
        <>
          <View className="gap-3 rounded-lg border border-line p-4">
            <View className="flex-row flex-wrap items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-lg font-semibold text-foreground">
                  {briefing.fleet.vehicles} véhicule{plural(briefing.fleet.vehicles)} suivi
                  {plural(briefing.fleet.vehicles)}
                </Text>
                <Text className="text-foreground-muted">{summarizeBriefing(briefing)}</Text>
              </View>
              <HealthBadge status={briefing.fleet.status} score={briefing.fleet.score} />
            </View>
            <HealthBar status={briefing.fleet.status} score={briefing.fleet.score} />
          </View>

          {briefing.vehicles.map((entry) => (
            <View key={entry.vehicle.id} className="gap-3 rounded-lg border border-line p-4">
              <View className="flex-row flex-wrap items-start justify-between gap-2">
                <View className="flex-1">
                  <Link href={`/vehicles/${entry.vehicle.id}`} asChild>
                    <Pressable>
                      <Text className="text-lg font-semibold text-foreground">{entry.name}</Text>
                    </Pressable>
                  </Link>
                  <Text className="text-sm text-foreground-subtle">
                    {vehicleTypeLabels[entry.vehicle.type]} ·{' '}
                    {formatMileage(entry.vehicle.currentMileage)}
                  </Text>
                  <Text className="text-sm text-foreground-subtle">
                    {entry.health.lastServiceDate
                      ? `Dernier entretien le ${formatIsoDate(entry.health.lastServiceDate)}`
                      : 'Aucun entretien enregistré'}
                  </Text>
                </View>
                <HealthBadge status={entry.health.status} score={entry.health.score} />
              </View>

              {entry.clear ? (
                <Text className="text-foreground-subtle">
                  Rien à prévoir dans les prochaines semaines.
                </Text>
              ) : (
                [...entry.overdue, ...entry.dueSoon].map((item) => (
                  <MaintenanceEntryCard
                    key={`${item.kind}-${item.id}`}
                    entry={item}
                    vehicle={entry.vehicle}
                  />
                ))
              )}

              <View className="flex-row flex-wrap gap-4">
                <Link
                  href={{ pathname: '/calendrier', params: { vehicule: entry.vehicle.id } }}
                  asChild
                >
                  <Pressable>
                    <Text className="text-accent">Voir son calendrier</Text>
                  </Pressable>
                </Link>
                <Link href={`/vehicles/${entry.vehicle.id}/entretiens/planifier`} asChild>
                  <Pressable>
                    <Text className="text-accent">Planifier un entretien</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}
