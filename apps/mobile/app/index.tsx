import {
  formatCost,
  formatMileage,
  monthlyActivity,
  plural,
  summarizeBriefing,
} from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { Chip } from '../src/components/ui/Chip';
import { Icon } from '../src/components/ui/Icon';
import { ScoreDial } from '../src/components/ui/ScoreRing';
import { SectionLabel, StatTile } from '../src/components/ui/Surface';
import { VehicleSilhouette } from '../src/components/ui/VehicleSilhouette';
import { useFleetBriefing } from '../src/hooks/useFleetBriefing';
import { useAllMaintenanceRecords } from '../src/hooks/useMaintenanceRecords';
import { useToday } from '../src/hooks/useToday';
import { useVehicles } from '../src/hooks/useVehicles';
import { healthStyles, statusStyles } from '../src/lib/maintenance-presentation';
import { useThemeColors } from '../src/theme/useThemeColors';

const longDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** The app's home: what the véhicules need, before the list of what is owned. */
export default function HomeScreen() {
  const { briefing, isLoading } = useFleetBriefing();
  const { data: vehicles } = useVehicles();
  const { data: records } = useAllMaintenanceRecords();
  const today = useToday();
  const colors = useThemeColors();

  const activity = useMemo(
    () => monthlyActivity({ vehicles: vehicles ?? [], records: records ?? [], today }),
    [vehicles, records, today],
  );

  // The one thing to deal with first, across the whole fleet.
  const next = briefing?.vehicles.flatMap((entry) => entry.health.pending).at(0);
  const nextVehicle = briefing?.vehicles.find((entry) => entry.vehicle.id === next?.vehicleId);
  const unread = (briefing?.totalOverdue ?? 0) + (briefing?.totalDueSoon ?? 0);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-5 pb-8 pt-1">
      <View className="flex-row items-center justify-between">
        <View className="gap-1">
          <Text className="font-mono text-xs uppercase tracking-[1.2px] text-foreground-subtle">
            {longDate.format(new Date(`${today}T00:00:00Z`))}
          </Text>
          <Text className="font-display text-[26px] font-bold tracking-tight text-foreground">
            Tableau de bord
          </Text>
        </View>

        <Link href="/rappels" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Rappels${unread > 0 ? `, ${unread} en attente` : ''}`}
            className="h-12 w-12 items-center justify-center rounded-lg border border-line bg-surface"
          >
            <Icon name="bell" color={colors.foreground} size={19} />
            {unread > 0 && (
              <View className="absolute right-2.5 top-2.5 h-[9px] w-[9px] rounded-full border-2 border-surface bg-accent" />
            )}
          </Pressable>
        </Link>
      </View>

      {isLoading && <ActivityIndicator color={colors['foreground-subtle']} />}

      {briefing && briefing.fleet.vehicles === 0 && (
        <View className="gap-3 rounded-2xl border border-line bg-surface p-5">
          <Text className="text-foreground-muted">
            Aucun véhicule pour l&apos;instant. Ajoutez-en un : l&apos;application en déduira les
            entretiens à prévoir et vous les rappellera.
          </Text>
          <Link href="/vehicles/new" asChild>
            <Pressable className="items-center rounded-lg bg-accent px-4 py-3.5">
              <Text className="font-display font-bold text-on-accent">Ajouter un véhicule</Text>
            </Pressable>
          </Link>
        </View>
      )}

      {briefing && briefing.fleet.vehicles > 0 && (
        <>
          <View className="flex-row items-center gap-4 rounded-2xl border border-line bg-surface p-5">
            <ScoreDial score={briefing.fleet.score} status={briefing.fleet.status} />
            <View className="flex-1 gap-2">
              <Text className="font-display text-[17px] font-bold text-foreground">
                Santé de la flotte
              </Text>
              <Text className="text-[13px] leading-[19px] text-foreground-subtle">
                {briefing.fleet.vehicles} véhicule{plural(briefing.fleet.vehicles)} suivi
                {plural(briefing.fleet.vehicles)}. {summarizeBriefing(briefing)}.
              </Text>
              {briefing.totalOverdue > 0 && (
                <View className="flex-row items-center gap-2">
                  <View className={`h-[7px] w-[7px] rounded-full ${healthStyles.urgent.bar}`} />
                  <Text className="font-mono text-xs font-semibold text-foreground">
                    {briefing.totalOverdue} échéance{plural(briefing.totalOverdue)} en retard
                  </Text>
                </View>
              )}
            </View>
          </View>

          {next && nextVehicle && (
            <Link href={`/vehicles/${next.vehicleId}`} asChild>
              <Pressable className="flex-row items-center gap-3.5 rounded-2xl bg-accent-soft p-4">
                <View className="h-12 w-12 items-center justify-center rounded-lg bg-accent">
                  <Icon name="agenda" color={colors['on-accent']} size={20} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="font-display text-[15px] font-bold text-foreground">
                    {next.title}
                  </Text>
                  <Text className="font-mono text-xs text-accent">
                    {nextVehicle.name} · {statusStyles[next.status].label.toLowerCase()}
                  </Text>
                </View>
                <Icon name="chevron" color={colors.accent} size={16} />
              </Pressable>
            </Link>
          )}

          <View className="mt-1 flex-row items-baseline justify-between">
            <SectionLabel>Mes véhicules</SectionLabel>
            <Link href="/vehicles" asChild>
              <Pressable>
                <Text className="text-xs font-semibold text-accent">Tout voir</Text>
              </Pressable>
            </Link>
          </View>

          <View className="gap-2.5">
            {briefing.vehicles.map((entry) => (
              <Link key={entry.vehicle.id} href={`/vehicles/${entry.vehicle.id}`} asChild>
                <Pressable className="flex-row items-center gap-3.5 rounded-2xl border border-line bg-surface px-4 py-3.5">
                  {/* The photo when the fiche has one, the silhouette until
                      then — both in the same box so the rows stay aligned. */}
                  <View className="h-[52px] w-[92px] items-center justify-center overflow-hidden rounded-lg">
                    {entry.vehicle.photoUri ? (
                      <Image source={{ uri: entry.vehicle.photoUri }} className="h-full w-full" />
                    ) : (
                      <VehicleSilhouette type={entry.vehicle.type} width={92} />
                    )}
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="font-display text-[15px] font-bold text-foreground">
                      {entry.name}
                    </Text>
                    <Text className="font-mono text-[11px] text-foreground-subtle">
                      {formatMileage(entry.vehicle.currentMileage)}
                      {entry.vehicle.year ? ` · ${entry.vehicle.year}` : ''}
                    </Text>
                  </View>
                  <Chip
                    label={String(entry.health.score)}
                    text={healthStyles[entry.health.status].text}
                  />
                </Pressable>
              </Link>
            ))}
          </View>

          <View className="mt-1 flex-row gap-2.5">
            <StatTile
              value={String(activity.serviceCount)}
              label={`entretien${plural(activity.serviceCount)}\nce mois`}
            />
            <StatTile value={formatCost(activity.spent)} label={'dépensés\nce mois'} />
            <StatTile
              value={activity.estimatedKm.toLocaleString('fr-FR')}
              label={'km/mois\nestimés'}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}
