import {
  discardTrip,
  mergeDevices,
  pendingTrips,
  tripAttributionPrompts,
  type DeviceListEntry,
  type DiscoveredBluetoothDevice,
  type Trip,
} from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '../data/repository-context';
import { attributeAndApply } from '../tracking/trip-tracker';
import { useTripTracking } from '../tracking/trip-tracker-context';

import { useVehicles } from './useVehicles';

const tripsKey = ['trips'] as const;
const linksKey = ['bluetooth-device-links'] as const;
const devicesKey = ['bluetooth-devices'] as const;

export function useTrips() {
  const { tripRepository } = useRepositories();
  return useQuery({ queryKey: tripsKey, queryFn: () => tripRepository.listAll() });
}

export function useBluetoothDeviceLinks() {
  const { bluetoothDeviceLinkRepository } = useRepositories();
  return useQuery({ queryKey: linksKey, queryFn: () => bluetoothDeviceLinkRepository.list() });
}

/**
 * Les trajets qui attendent une réponse, et les véhicules à proposer
 * pour chacun.
 *
 * `tripAttributionPrompts` n'en garde que ceux qui ont encore un vrai
 * choix : un trajet dont les candidats se sont réduits à un seul
 * véhicule depuis (l'autre a été supprimé) n'a plus de question à
 * poser, et l'écran des trajets le règle d'un appui.
 */
export function usePendingTripPrompts() {
  const { data: trips } = useTrips();
  const { data: vehicles } = useVehicles();
  return tripAttributionPrompts(pendingTrips(trips ?? []), vehicles ?? []);
}

/**
 * La liste de l'écran « Appareils » : ce que la base connaît, ce que le
 * téléphone voit, et ce qui est connecté maintenant.
 */
export function useBluetoothDevices() {
  const { monitor } = useTripTracking();
  const { data: links } = useBluetoothDeviceLinks();
  const { data: vehicles } = useVehicles();

  const discovered = useQuery({
    queryKey: devicesKey,
    queryFn: async () => ({
      known: await monitor.listKnownDevices(),
      connected: await monitor.listConnectedDevices(),
    }),
  });

  const entries: DeviceListEntry[] = mergeDevices({
    links: links ?? [],
    discovered: discovered.data?.known ?? [],
    connectedAddresses: (discovered.data?.connected ?? []).map((device) => device.address),
    vehicles: vehicles ?? [],
  });

  return { entries, isLoading: discovered.isLoading, refetch: discovered.refetch };
}

/** Répond à la question « quel véhicule ? », et porte les kilomètres au compteur. */
export function useAttributeTrip() {
  const { tripRepository, vehicleRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ trip, vehicleId }: { trip: Trip; vehicleId: string }) =>
      attributeAndApply({ tripRepository, vehicleRepository }, trip, vehicleId),
    // Le compteur du véhicule a bougé, donc son score santé et ses
    // échéances au kilomètre aussi.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

/** « Ce n'était pas moi qui conduisais. » */
export function useDiscardTrip() {
  const { tripRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trip: Trip) => tripRepository.update(trip.id, discardTrip(trip)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tripsKey }),
  });
}

export function useCreateDeviceLink() {
  const { bluetoothDeviceLinkRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      device,
      vehicleIds,
    }: {
      device: DiscoveredBluetoothDevice;
      vehicleIds: readonly string[];
    }) =>
      bluetoothDeviceLinkRepository.create({
        address: device.address,
        name: device.name,
        vehicleIds: [...vehicleIds],
        autoTrack: true,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
}

export function useUpdateDeviceLink() {
  const { bluetoothDeviceLinkRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof bluetoothDeviceLinkRepository.update>[1];
    }) => bluetoothDeviceLinkRepository.update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
}

export function useDeleteDeviceLink() {
  const { bluetoothDeviceLinkRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => bluetoothDeviceLinkRepository.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
}
