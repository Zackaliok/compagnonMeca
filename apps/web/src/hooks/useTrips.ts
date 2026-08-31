'use client';

import {
  applyTripToOdometer,
  attributeTrip,
  discardTrip,
  mergeDevices,
  type BluetoothDeviceLink,
  type DiscoveredBluetoothDevice,
  type Trip,
  type UpdateBluetoothDeviceLinkInput,
} from '@compagnon-meca/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRepositories } from '@/data/repository-context';
import { useVehicles } from '@/hooks/useVehicles';

const tripsKey = ['trips'] as const;
const linksKey = ['bluetooth-device-links'] as const;

export function useTrips() {
  const { tripRepository } = useRepositories();
  return useQuery({ queryKey: tripsKey, queryFn: () => tripRepository.listAll() });
}

export function useBluetoothDeviceLinks() {
  const { bluetoothDeviceLinkRepository } = useRepositories();
  return useQuery({ queryKey: linksKey, queryFn: () => bluetoothDeviceLinkRepository.list() });
}

/**
 * Les appareils tels que le web les connaît : ce que la base contient,
 * et rien de plus.
 *
 * Le navigateur ne sait pas dire quel autoradio est connecté au
 * téléphone — l'API Web Bluetooth ne voit que le BLE, et seulement
 * après un appairage explicite dans un onglet ouvert. La détection est
 * donc l'affaire du mobile ; le web sert à relire, à corriger et à
 * lier, ce qui se fait bien mieux au clavier de toute façon.
 */
export function useDeviceEntries() {
  const { data: links } = useBluetoothDeviceLinks();
  const { data: vehicles } = useVehicles();
  return mergeDevices({ links: links ?? [], vehicles: vehicles ?? [] });
}

/**
 * Répond à la question « quel véhicule ? » et porte les kilomètres au
 * compteur, dans cet ordre.
 *
 * La fiche est écrite avant le trajet : une coupure entre les deux
 * laisse un trajet que le mobile rejouera au prochain lancement, et
 * `appliedMileage` — encore vide — empêchera alors le double comptage.
 */
export function useAttributeTrip() {
  const { tripRepository, vehicleRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ trip, vehicleId }: { trip: Trip; vehicleId: string }) => {
      const attributed = await tripRepository.update(trip.id, attributeTrip(trip, vehicleId));

      const vehicle = await vehicleRepository.getById(vehicleId);
      if (!vehicle) return attributed;

      const application = applyTripToOdometer(attributed, vehicle);
      if (!application) return attributed;

      await vehicleRepository.update(vehicle.id, application.vehicleInput);
      return tripRepository.update(attributed.id, application.tripInput);
    },
    // Le compteur a bougé : le score santé et les échéances au kilomètre
    // avec lui.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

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
      vehicleIds = [],
    }: {
      device: DiscoveredBluetoothDevice;
      vehicleIds?: readonly string[];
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
    mutationFn: ({ id, input }: { id: string; input: UpdateBluetoothDeviceLinkInput }) =>
      bluetoothDeviceLinkRepository.update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
}

export function useDeleteDeviceLink() {
  const { bluetoothDeviceLinkRepository } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (link: BluetoothDeviceLink) => bluetoothDeviceLinkRepository.delete(link.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: linksKey }),
  });
}
