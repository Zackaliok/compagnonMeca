import type { GeoPoint } from '@compagnon-meca/domain';
import * as Location from 'expo-location';

/**
 * Mesurer la distance parcourue pendant qu'un trajet est ouvert.
 *
 * Le Bluetooth dit *quand* on roule et *avec quoi* ; il ne dit rien de
 * *combien*. Les kilomètres viennent du GPS, et rien d'autre : ni le
 * temps de connexion (une heure dans les bouchons ne fait pas cent
 * kilomètres), ni une vitesse moyenne supposée.
 *
 * Un port, comme le moniteur Bluetooth, pour que le service de trajets
 * se teste sans démarrer de GPS.
 */

export type LocationAvailability = 'available' | 'denied' | 'off';

export interface LocationTracker {
  requestAccess(): Promise<LocationAvailability>;
  /** Rend la fonction d'arrêt. */
  watch(onPosition: (point: GeoPoint) => void): Promise<() => void>;
}

/**
 * Un relevé toutes les cinq secondes ou tous les cinquante mètres,
 * selon ce qui vient en premier.
 *
 * `BestForNavigation` coûte cher en batterie et n'apporte rien ici : on
 * ne trace pas une carte, on additionne des segments, et le filtre de
 * `tracking/distance.ts` écarte de toute façon tout ce qui est plus fin
 * que vingt mètres. Cinquante mètres, c'est aussi la distance en
 * dessous de laquelle il n'y a rien à compter.
 */
const WATCH_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 5_000,
  distanceInterval: 50,
};

export const expoLocationTracker: LocationTracker = {
  async requestAccess() {
    const services = await Location.hasServicesEnabledAsync();
    if (!services) return 'off';

    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === Location.PermissionStatus.GRANTED ? 'available' : 'denied';
  },

  async watch(onPosition) {
    const subscription = await Location.watchPositionAsync(WATCH_OPTIONS, (position) => {
      onPosition({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        // `accuracy` est en mètres et peut être `null` sur certains
        // appareils : le domaine traite l'absence comme « on ne sait
        // pas », ce qui laisse le point passer.
        accuracyM: position.coords.accuracy ?? undefined,
        timestamp: position.timestamp,
      });
    });

    return () => subscription.remove();
  },
};

/**
 * Ce que l'écran dit quand la position n'est pas disponible.
 *
 * La permission « en cours d'utilisation » suffit tant que
 * l'application est au premier plan, ce qui est la limite actuelle : un
 * téléphone rangé dans une poche, écran éteint, arrête de recevoir des
 * positions, et le trajet se ferme sur ce qui avait été mesuré jusque-
 * là. Mesurer en tâche de fond demande `expo-task-manager` et la
 * permission « toujours », donc un development build — même échéance
 * que la détection Bluetooth. Voir `docs/architecture/trip-tracking.md`.
 */
export function describeLocationAvailability(availability: LocationAvailability): string {
  switch (availability) {
    case 'available':
      return 'Les kilomètres sont mesurés au GPS pendant le trajet.';
    case 'off':
      return 'Localisation désactivée : activez-la pour mesurer les distances.';
    case 'denied':
      return 'Position refusée : les trajets seront enregistrés sans distance.';
  }
}
