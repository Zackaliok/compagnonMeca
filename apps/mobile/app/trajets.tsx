import {
  formatTripDistance,
  resolveCandidates,
  totalsByVehicle,
  vehicleDisplayName,
  type Trip,
} from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { SectionLabel } from '../src/components/ui/Surface';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { useToast } from '../src/components/ui/Toast';
import { useAttributeTrip, useDiscardTrip, useTrips } from '../src/hooks/useTrips';
import { useVehicles } from '../src/hooks/useVehicles';
import {
  describeTrip,
  describeTripEffect,
  describeTripStart,
  tripStatusStyles,
} from '../src/lib/trip-presentation';
import { describeBluetoothAvailability } from '../src/tracking/bluetooth-monitor';
import { useTripTracking } from '../src/tracking/trip-tracker-context';
import { useThemeColors } from '../src/theme/useThemeColors';

/**
 * Les trajets mesurés, et la seule question que le comptage automatique
 * ne sait pas trancher tout seul : de quel véhicule s'agissait-il ?
 *
 * Elle est posée ici et pas ailleurs, en haut de l'écran, parce qu'un
 * trajet sans réponse est un trajet dont les kilomètres n'atteignent
 * aucun compteur — c'est la seule chose sur cet écran qui demande
 * quelque chose à quelqu'un.
 */
export default function TripsScreen() {
  const { data: trips, isLoading } = useTrips();
  const { data: vehicles } = useVehicles();
  const { activeTrip, bluetooth, endTrip } = useTripTracking();
  const attribute = useAttributeTrip();
  const discard = useDiscardTrip();
  const toast = useToast();
  const colors = useThemeColors();

  const fleet = vehicles ?? [];

  const { waiting, history, totals } = useMemo(() => {
    const sorted = [...(trips ?? [])].sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
    return {
      waiting: sorted.filter((trip) => trip.status === 'pending'),
      history: sorted.filter((trip) => trip.status !== 'active' && trip.status !== 'pending'),
      totals: totalsByVehicle(sorted),
    };
  }, [trips]);

  async function handleAttribute(trip: Trip, vehicleId: string) {
    await attribute.mutateAsync({ trip, vehicleId });
    const vehicle = fleet.find((candidate) => candidate.id === vehicleId);
    toast.show(
      `${formatTripDistance(trip.distanceKm)} portés à ${
        vehicle ? vehicleDisplayName(vehicle) : 'ce véhicule'
      }.`,
    );
  }

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-5 pb-8 pt-1">
      <ScreenHeader title="Trajets" />

      {activeTrip && (
        <View className="gap-3 rounded-2xl bg-accent-soft p-4">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-display text-[15px] font-bold text-foreground">
              Trajet en cours
            </Text>
            <Text className="font-mono text-[11px] font-semibold text-accent">
              {formatTripDistance(activeTrip.distanceKm)}
            </Text>
          </View>
          <Text className="text-[13px] leading-[19px] text-foreground-muted">
            {activeTrip.deviceName ?? activeTrip.deviceAddress}
            {activeTrip.measuring ? '' : ' · en attente du premier point GPS'}
          </Text>
          <Pressable
            onPress={() => void endTrip()}
            accessibilityRole="button"
            className="h-11 items-center justify-center rounded-xl bg-accent"
          >
            <Text className="font-display text-sm font-bold text-on-accent">
              Terminer le trajet
            </Text>
          </Pressable>
        </View>
      )}

      {waiting.length > 0 && (
        <View className="gap-2.5">
          <SectionLabel>
            {waiting.length === 1
              ? '1 trajet à attribuer'
              : `${waiting.length} trajets à attribuer`}
          </SectionLabel>
          {waiting.map((trip) => {
            // Les candidats gelés au trajet, moins les véhicules
            // supprimés depuis. Aucun candidat vivant (l'appareil a été
            // délié en route) : la flotte entière fait l'affaire.
            const candidates = resolveCandidates(trip.candidateVehicleIds, fleet);
            const choices = candidates.length > 0 ? candidates : fleet;

            return (
              <View
                key={trip.id}
                className="gap-3 rounded-2xl border border-warning bg-surface p-4"
              >
                <View className="gap-1">
                  <Text className="font-display text-[15px] font-bold text-foreground">
                    {describeTrip(trip)}
                  </Text>
                  <Text className="font-mono text-[11px] text-foreground-subtle">
                    {describeTripStart(trip)}
                    {trip.deviceName ? ` · ${trip.deviceName}` : ''}
                  </Text>
                </View>

                <Text className="text-[13px] leading-[19px] text-foreground-muted">
                  Quel véhicule avez-vous utilisé ?
                </Text>

                <View className="flex-row flex-wrap gap-2">
                  {choices.map((vehicle) => (
                    <Pressable
                      key={vehicle.id}
                      onPress={() => void handleAttribute(trip, vehicle.id)}
                      disabled={attribute.isPending}
                      accessibilityRole="button"
                      className="rounded-md border border-accent px-3.5 py-2.5"
                    >
                      <Text className="text-xs font-semibold text-accent">
                        {vehicleDisplayName(vehicle)}
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable
                    onPress={() => discard.mutate(trip)}
                    accessibilityRole="button"
                    className="rounded-md border border-line px-3.5 py-2.5"
                  >
                    <Text className="text-xs font-semibold text-foreground-subtle">
                      Aucun / passager
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Link href="/appareils" asChild>
        <Pressable className="gap-1.5 rounded-2xl border border-line bg-surface p-4">
          <Text className="font-display text-[15px] font-bold text-foreground">
            Appareils Bluetooth
          </Text>
          <Text className="text-[13px] leading-[19px] text-foreground-subtle">
            {describeBluetoothAvailability(bluetooth)}
          </Text>
        </Pressable>
      </Link>

      {totals.size > 0 && (
        <View className="gap-2.5">
          <SectionLabel>Kilomètres mesurés</SectionLabel>
          <View className="gap-px overflow-hidden rounded-xl border border-line bg-line">
            {[...totals.entries()].map(([vehicleId, total]) => {
              const vehicle = fleet.find((candidate) => candidate.id === vehicleId);
              if (!vehicle) return null;
              return (
                <View
                  key={vehicleId}
                  className="flex-row items-center justify-between bg-surface px-4 py-4"
                >
                  <Text className="text-[13px] text-foreground-subtle">
                    {vehicleDisplayName(vehicle)}
                  </Text>
                  <Text className="text-[13px] font-semibold text-foreground">
                    {formatTripDistance(total.km)} · {total.count} trajets
                  </Text>
                </View>
              );
            })}
          </View>
          <Text className="font-mono text-[10px] leading-[14px] text-foreground-faint">
            Ce que l&apos;application a mesuré, pas le kilométrage du véhicule : les trajets faits
            sans le téléphone n&apos;y sont pas.
          </Text>
        </View>
      )}

      {isLoading && <ActivityIndicator color={colors['foreground-subtle']} />}

      {!isLoading && (trips?.length ?? 0) === 0 && (
        <View className="gap-2 rounded-2xl border border-line bg-surface p-5">
          <Text className="font-display text-[15px] font-bold text-foreground">
            Aucun trajet mesuré
          </Text>
          <Text className="text-[13px] leading-[19px] text-foreground-subtle">
            Liez l&apos;autoradio de votre voiture ou l&apos;intercom de votre moto à un véhicule :
            les kilomètres se compteront tout seuls à chaque connexion.
          </Text>
        </View>
      )}

      {history.length > 0 && (
        <View className="gap-2.5">
          <SectionLabel>Historique</SectionLabel>
          {history.map((trip) => {
            const style = tripStatusStyles[trip.status];
            const vehicle = fleet.find((candidate) => candidate.id === trip.vehicleId);
            const effect = describeTripEffect(trip);

            return (
              <View
                key={trip.id}
                className="flex-row items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5"
              >
                <View className="flex-1 gap-1">
                  <Text className="text-sm font-semibold leading-[18px] text-foreground">
                    {describeTrip(trip)}
                    {vehicle ? ` · ${vehicleDisplayName(vehicle)}` : ''}
                  </Text>
                  <Text className="font-mono text-[11px] text-foreground-subtle">
                    {describeTripStart(trip)}
                    {effect ? ` · ${effect}` : ''}
                  </Text>
                </View>
                <View className={`rounded-md px-2.5 py-1.5 ${style.fill}`}>
                  <Text className={`font-mono text-[10px] font-semibold ${style.text}`}>
                    {style.label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
