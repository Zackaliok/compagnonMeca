import type { DiscoveredBluetoothDevice } from '@compagnon-meca/domain';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useRepositories } from '../data/repository-context';

import {
  getBluetoothMonitor,
  type BluetoothAvailability,
  type BluetoothMonitor,
} from './bluetooth-monitor';
import { expoLocationTracker } from './location-tracker';
import { TripTracker, type ActiveTripState } from './trip-tracker';

/**
 * Le service de trajets, monté une fois pour toute l'application.
 *
 * Il vit à la racine et non dans l'écran des trajets : une connexion
 * Bluetooth arrive pendant qu'on regarde la fiche d'un véhicule, ou
 * qu'on ne regarde rien du tout, et un service qui ne tourne que
 * lorsqu'un écran est ouvert ne compterait presque rien.
 */

interface TripTrackingContextValue {
  activeTrip: ActiveTripState | null;
  bluetooth: BluetoothAvailability;
  /** Démarre un trajet à la main — voir `bluetooth-monitor.ts`. */
  startManualTrip: (device: DiscoveredBluetoothDevice) => Promise<void>;
  endTrip: () => Promise<void>;
  monitor: BluetoothMonitor;
}

const TripTrackingContext = createContext<TripTrackingContextValue | null>(null);

export function TripTrackingProvider({ children }: { children: ReactNode }) {
  const { tripRepository, bluetoothDeviceLinkRepository, vehicleRepository } = useRepositories();
  const queryClient = useQueryClient();
  const [activeTrip, setActiveTrip] = useState<ActiveTripState | null>(null);
  const [bluetooth, setBluetooth] = useState<BluetoothAvailability>('unsupported');

  const monitor = useMemo(() => getBluetoothMonitor(), []);

  const tracker = useMemo(() => {
    // Le service a besoin de se rappeler lui-même quand quelque chose a
    // changé ; il passe par ce porte-valeur plutôt que par une
    // référence à sa propre `const`, qui n'existe pas encore au moment
    // où on la lui donnerait.
    const holder: { instance: TripTracker | null } = { instance: null };
    holder.instance = new TripTracker({
      tripRepository,
      bluetoothDeviceLinkRepository,
      vehicleRepository,
      bluetooth: monitor,
      location: expoLocationTracker,
      onChange: () => {
        setActiveTrip(holder.instance?.getActiveTrip() ?? null);
        // Un trajet porté au compteur change la fiche du véhicule, son
        // score santé et ses échéances au kilomètre : tout est
        // concerné, autant tout relire.
        void queryClient.invalidateQueries();
      },
    });
    return holder.instance;
  }, [tripRepository, bluetoothDeviceLinkRepository, vehicleRepository, monitor, queryClient]);

  useEffect(() => {
    let cancelled = false;

    void monitor.getAvailability().then((availability) => {
      if (!cancelled) setBluetooth(availability);
    });
    void tracker.start().catch((error: unknown) => {
      console.error('Failed to start trip tracking', error);
    });

    return () => {
      cancelled = true;
      void tracker.stop();
    };
  }, [tracker, monitor]);

  const value = useMemo<TripTrackingContextValue>(
    () => ({
      activeTrip,
      bluetooth,
      monitor,
      startManualTrip: async (device) => {
        await tracker.startManualTrip(device);
        setActiveTrip(tracker.getActiveTrip());
      },
      endTrip: async () => {
        await tracker.endTrip();
        setActiveTrip(tracker.getActiveTrip());
      },
    }),
    [activeTrip, bluetooth, monitor, tracker],
  );

  return <TripTrackingContext.Provider value={value}>{children}</TripTrackingContext.Provider>;
}

export function useTripTracking(): TripTrackingContextValue {
  const value = useContext(TripTrackingContext);
  if (!value) throw new Error('useTripTracking must be used within a TripTrackingProvider');
  return value;
}
