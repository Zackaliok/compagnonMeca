import { formatTripDistance, vehicleDisplayName } from '@compagnon-meca/domain';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import {
  useAttributeTrip,
  useDiscardTrip,
  usePendingTripPrompts,
  useTrips,
} from '../hooks/useTrips';

/**
 * « Quel véhicule ? », posée au retour dans l'application.
 *
 * Le même texte que la future notification système (il vient du même
 * endroit, `tripAttributionPrompt` côté domaine), pour que la question
 * lue sur l'écran verrouillé et celle lue dans l'application soient la
 * même question — et non deux formulations qu'il faudrait rapprocher de
 * tête.
 *
 * Une seule à la fois : trois trajets à arbitrer d'affilée, c'est un
 * formulaire, pas une question. Les suivants attendent sur l'écran des
 * trajets.
 */
export function TripAttributionGate() {
  const prompts = usePendingTripPrompts();
  const { data: trips } = useTrips();
  const attribute = useAttributeTrip();
  const discard = useDiscardTrip();
  const [dismissed, setDismissed] = useState<string[]>([]);

  const prompt = prompts.find((candidate) => !dismissed.includes(candidate.data.tripId));
  const trip = trips?.find((candidate) => candidate.id === prompt?.data.tripId);
  if (!prompt || !trip) return null;

  const close = () => setDismissed((current) => [...current, prompt.data.tripId]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View className="flex-1 justify-end">
        <Pressable
          onPress={close}
          accessibilityLabel="Fermer"
          className="absolute inset-0 bg-sand-950/60"
        />

        <View className="gap-4 rounded-t-3xl border-t border-line bg-surface px-5 pb-9 pt-5">
          <View className="gap-1">
            <Text className="font-display text-xl font-bold tracking-tight text-foreground">
              {prompt.title}
            </Text>
            <Text className="text-[13px] leading-[19px] text-foreground-subtle">{prompt.body}</Text>
          </View>

          <View className="gap-2">
            {prompt.choices.map((vehicle) => (
              <Pressable
                key={vehicle.id}
                onPress={() => {
                  attribute.mutate({ trip, vehicleId: vehicle.id });
                  close();
                }}
                accessibilityRole="button"
                className="h-13 items-center justify-center rounded-xl border border-accent py-4"
              >
                <Text className="text-sm font-semibold text-accent">
                  {vehicleDisplayName(vehicle)} · +{formatTripDistance(trip.distanceKm)}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="flex-row gap-3">
            <Pressable
              onPress={() => {
                discard.mutate(trip);
                close();
              }}
              accessibilityRole="button"
              className="h-13 flex-1 items-center justify-center rounded-xl border border-line py-4"
            >
              <Text className="text-sm font-semibold text-foreground-subtle">Aucun / passager</Text>
            </Pressable>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              className="h-13 flex-1 items-center justify-center rounded-xl border border-line py-4"
            >
              <Text className="text-sm font-semibold text-foreground">Plus tard</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
