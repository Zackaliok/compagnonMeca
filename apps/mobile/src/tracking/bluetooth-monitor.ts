import type { DiscoveredBluetoothDevice } from '@compagnon-meca/domain';

/**
 * Écouter le Bluetooth du téléphone — le déclencheur de tout le
 * comptage automatique.
 *
 * C'est un port, et pas un appel direct à une bibliothèque, pour une
 * raison très concrète : **Expo Go ne sait pas faire de Bluetooth**.
 * Aucune API de l'SDK 54 n'expose les appareils connectés en Bluetooth
 * classique (A2DP/HFP — l'autoradio, l'intercom), et les bibliothèques
 * qui le font (`react-native-bluetooth-classic`, `react-native-ble-plx`)
 * embarquent du code natif, donc exigent un development build.
 *
 * L'application est encore épinglée à Expo Go (voir `AGENTS.md`), et le
 * dev build est déjà prévu — phase 2 de `docs/deployment.md`, pour
 * Crashlytics. Plutôt que de faire dépendre cette fonctionnalité de ce
 * calendrier, tout ce qui est en amont et en aval du Bluetooth est
 * écrit, testé et utilisable dès maintenant : le trajet se déclenche à
 * la main depuis l'écran Trajets, et se déclenchera tout seul le jour
 * où un moniteur natif est enregistré ici, sans qu'une ligne du reste
 * ne bouge.
 *
 * Voir `docs/architecture/trip-tracking.md` pour le moniteur natif à
 * brancher, et l'ADR 0015 pour le raisonnement.
 */

export type BluetoothConnectionEvent =
  | { type: 'connected'; device: DiscoveredBluetoothDevice }
  | { type: 'disconnected'; device: DiscoveredBluetoothDevice };

/**
 * Pourquoi l'écoute ne marche pas, quand elle ne marche pas — chaque
 * cas appelle une phrase différente à l'écran, et « ça ne marche pas »
 * n'en est pas une.
 */
export type BluetoothAvailability =
  /** Le build ne contient pas de module Bluetooth (Expo Go). */
  | 'unsupported'
  /** L'utilisateur a refusé la permission. */
  | 'denied'
  /** Le Bluetooth du téléphone est éteint. */
  | 'off'
  | 'available';

export interface BluetoothMonitor {
  /** Sans effet de bord : l'écran l'affiche avant même de demander quoi que ce soit. */
  getAvailability(): Promise<BluetoothAvailability>;
  /**
   * Demande la permission si besoin. Rendu séparé de `subscribe` pour
   * que l'application ne fasse jamais apparaître une demande de
   * permission système sans que l'utilisateur ait touché un bouton.
   */
  requestAccess(): Promise<BluetoothAvailability>;
  /** Les appareils connectés à l'instant — ce qui manque après un redémarrage. */
  listConnectedDevices(): Promise<DiscoveredBluetoothDevice[]>;
  /** Les appareils appairés, connectés ou non : de quoi remplir l'écran « Appareils ». */
  listKnownDevices(): Promise<DiscoveredBluetoothDevice[]>;
  /** Rend la fonction de désabonnement. */
  subscribe(listener: (event: BluetoothConnectionEvent) => void): () => void;
}

/**
 * Ce que le port rend quand le build ne sait pas écouter : rien, et il
 * le dit.
 *
 * Pas de `throw` : un moniteur absent n'est pas une panne, c'est une
 * capacité manquante, et tout ce qui est autour doit continuer de
 * fonctionner — l'historique, l'attribution, les compteurs.
 */
export const unavailableBluetoothMonitor: BluetoothMonitor = {
  getAvailability: async () => 'unsupported',
  requestAccess: async () => 'unsupported',
  listConnectedDevices: async () => [],
  listKnownDevices: async () => [],
  subscribe: () => () => {},
};

let registered: BluetoothMonitor | null = null;

/**
 * Branche un moniteur natif. Appelée une fois au démarrage par le build
 * qui en embarque un ; jamais par le reste de l'application.
 *
 * C'est volontairement un registre mutable plutôt qu'un `import`
 * conditionnel : Metro résout les imports statiquement, et un
 * `require()` calculé casserait le bundle chez tout le monde, y compris
 * chez ceux qui n'ont pas de module natif.
 */
export function registerBluetoothMonitor(monitor: BluetoothMonitor): void {
  registered = monitor;
}

export function getBluetoothMonitor(): BluetoothMonitor {
  return registered ?? unavailableBluetoothMonitor;
}

/** Ce que l'écran dit à l'utilisateur, selon ce que le téléphone sait faire. */
export function describeBluetoothAvailability(availability: BluetoothAvailability): string {
  switch (availability) {
    case 'available':
      return 'Les trajets démarrent tout seuls à la connexion.';
    case 'off':
      return 'Bluetooth éteint : activez-le pour que les trajets démarrent tout seuls.';
    case 'denied':
      return "Permission refusée : l'application ne peut pas voir les appareils connectés.";
    case 'unsupported':
      return 'Cette version ne sait pas écouter le Bluetooth. Démarrez le trajet à la main ; la détection arrivera avec le build de développement.';
  }
}
