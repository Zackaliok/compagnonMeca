import {
  applyTripToOdometer,
  attributeTrip,
  closeTrip,
  normalizeDeviceAddress,
  recordPosition,
  roundKm,
  shouldTrackDevice,
  startTripSession,
  tripFromSession,
  tripInputSchema,
  tripsAwaitingOdometer,
} from '@compagnon-meca/domain';
import type {
  BluetoothDeviceLink,
  BluetoothDeviceLinkRepository,
  DiscoveredBluetoothDevice,
  GeoPoint,
  Trip,
  TripRepository,
  TripSession,
  VehicleRepository,
} from '@compagnon-meca/domain';

import type { BluetoothConnectionEvent, BluetoothMonitor } from './bluetooth-monitor';
import type { LocationTracker } from './location-tracker';

/**
 * Le chef d'orchestre du comptage automatique.
 *
 * Il ne calcule rien lui-même — tout le raisonnement est dans
 * `@compagnon-meca/domain/tracking`, où il se teste sans téléphone. Ce
 * qu'il fait, et que le domaine ne peut pas faire, c'est tenir ensemble
 * trois choses qui n'ont pas le même rythme : les événements Bluetooth,
 * le flux de positions, et une base de données qui doit survivre à
 * l'application tuée en pleine route.
 *
 * D'où trois règles qui expliquent presque tout le fichier :
 *
 * 1. **Le trajet est écrit en base dès la connexion**, avant d'avoir
 *    parcouru un mètre. Un téléphone qui tue l'application ne prévient
 *    personne ; un trajet `active` retrouvé au lancement suivant est ce
 *    qui permet de ne pas perdre la sortie.
 * 2. **La distance est réécrite en cours de route**, régulièrement mais
 *    pas à chaque position : assez souvent pour qu'une interruption ne
 *    coûte qu'une poignée de kilomètres, assez rarement pour ne pas
 *    écrire en base toutes les cinq secondes pendant deux heures.
 * 3. **Porter les kilomètres au compteur est rejouable.** C'est
 *    `appliedMileage`, côté domaine, qui empêche le double comptage —
 *    pas l'espoir que l'application n'ait pas été fermée entre deux
 *    écritures.
 */

export interface TripTrackerDeps {
  tripRepository: TripRepository;
  bluetoothDeviceLinkRepository: BluetoothDeviceLinkRepository;
  vehicleRepository: VehicleRepository;
  bluetooth: BluetoothMonitor;
  location: LocationTracker;
  /** Appelé à chaque fois que quelque chose a changé en base, pour rafraîchir les écrans. */
  onChange?: () => void;
}

/** Ce que l'interface affiche du trajet en cours. */
export interface ActiveTripState {
  tripId: string;
  deviceAddress: string;
  deviceName?: string;
  startedAt: string;
  distanceKm: number;
  /** Faux tant qu'aucune position n'a encore été reçue. */
  measuring: boolean;
}

/** Au-delà, la distance en cours est réécrite en base. */
const PERSIST_EVERY_MS = 20_000;

export class TripTracker {
  private session: TripSession | null = null;
  private activeTripId: string | null = null;
  private stopWatching: (() => void) | null = null;
  private unsubscribe: (() => void) | null = null;
  private lastPersistedAt = 0;
  private state: ActiveTripState | null = null;

  constructor(private readonly deps: TripTrackerDeps) {}

  getActiveTrip(): ActiveTripState | null {
    return this.state;
  }

  /**
   * Au lancement : refermer ce qui traîne, porter au compteur ce qui a
   * été attribué sans l'être, puis écouter.
   */
  async start(): Promise<void> {
    await this.recoverOrphanTrips();
    await this.applyAttributedTrips();

    this.unsubscribe?.();
    this.unsubscribe = this.deps.bluetooth.subscribe((event) => {
      // Les événements arrivent d'une couche native : une erreur ici ne
      // doit jamais remonter dans une pile qu'on ne contrôle pas.
      void this.handleEvent(event).catch((error: unknown) => {
        console.error('Trip tracking failed', error);
      });
    });

    // Ce que la connexion a manqué : l'application démarre peut-être
    // alors que l'autoradio est déjà connecté depuis dix minutes.
    for (const device of await this.deps.bluetooth.listConnectedDevices()) {
      await this.handleEvent({ type: 'connected', device });
    }
  }

  async stop(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = null;
    await this.persistDistance(true);
    this.stopWatching?.();
    this.stopWatching = null;
  }

  private async handleEvent(event: BluetoothConnectionEvent): Promise<void> {
    if (event.type === 'connected') {
      const link = await this.linkFor(event.device);
      if (!shouldTrackDevice(link)) return;
      await this.beginTrip(event.device, link);
      return;
    }

    if (this.session && sameDevice(this.session.deviceAddress, event.device.address)) {
      await this.endTrip();
    }
  }

  /**
   * Démarre un trajet à la main — le chemin utilisé tant que le build
   * ne sait pas écouter le Bluetooth, et pour rattraper une sortie
   * commencée avant d'avoir lié l'appareil.
   */
  async startManualTrip(device: DiscoveredBluetoothDevice): Promise<void> {
    const link = await this.linkFor(device);
    if (!link) throw new Error("Cet appareil n'est lié à aucun véhicule.");
    await this.beginTrip(device, link, 'manual');
  }

  /** Ferme le trajet en cours, quelle que soit la façon dont il a commencé. */
  async endTrip(): Promise<void> {
    const tripId = this.activeTripId;
    const session = this.session;
    if (!tripId || !session) return;

    this.stopWatching?.();
    this.stopWatching = null;
    this.session = null;
    this.activeTripId = null;
    this.state = null;

    const trip = await this.deps.tripRepository.getById(tripId);
    if (!trip) return;

    const link = await this.deps.bluetoothDeviceLinkRepository.getByAddress(trip.deviceAddress);
    const vehicles = await this.deps.vehicleRepository.list();
    const closed = await this.deps.tripRepository.update(
      tripId,
      closeTrip(trip, { link, vehicles, distanceKm: session.distanceKm }),
    );

    await this.applyTrip(closed);
    this.deps.onChange?.();
  }

  private async beginTrip(
    device: DiscoveredBluetoothDevice,
    link: BluetoothDeviceLink,
    source: Trip['source'] = 'bluetooth',
  ): Promise<void> {
    // Un seul trajet à la fois : deux appareils liés connectés en même
    // temps (l'intercom et l'autoradio de la voiture qui suit) mesureraient
    // deux fois le même déplacement, et l'utilisateur se retrouverait à
    // arbitrer un trajet fantôme.
    if (this.session) return;

    const session = startTripSession({ deviceAddress: device.address, deviceName: device.name });
    const trip = await this.deps.tripRepository.create({
      ...tripFromSession(session, link.vehicleIds),
      source,
    });

    this.session = session;
    this.activeTripId = trip.id;
    this.lastPersistedAt = Date.now();
    this.state = {
      tripId: trip.id,
      deviceAddress: session.deviceAddress,
      deviceName: session.deviceName,
      startedAt: session.startedAt,
      distanceKm: 0,
      measuring: false,
    };

    // La liaison se souvient de sa dernière connexion : c'est ce qui
    // trie l'écran « Appareils » par ce qui sert vraiment.
    await this.deps.bluetoothDeviceLinkRepository.update(link.id, {
      address: link.address,
      name: link.name,
      vehicleIds: link.vehicleIds,
      autoTrack: link.autoTrack,
      lastSeenAt: new Date().toISOString(),
    });

    const availability = await this.deps.location.requestAccess();
    if (availability === 'available') {
      this.stopWatching = await this.deps.location.watch((point) => {
        void this.handlePosition(point);
      });
    }

    this.deps.onChange?.();
  }

  private async handlePosition(point: GeoPoint): Promise<void> {
    if (!this.session) return;
    this.session = recordPosition(this.session, point);
    this.state = this.state && {
      ...this.state,
      distanceKm: roundKm(this.session.distanceKm),
      measuring: true,
    };
    await this.persistDistance(false);
  }

  private async persistDistance(force: boolean): Promise<void> {
    const tripId = this.activeTripId;
    const session = this.session;
    if (!tripId || !session) return;
    if (!force && Date.now() - this.lastPersistedAt < PERSIST_EVERY_MS) return;

    this.lastPersistedAt = Date.now();
    const trip = await this.deps.tripRepository.getById(tripId);
    if (!trip) return;
    await this.deps.tripRepository.update(tripId, {
      ...toTripInput(trip),
      distanceKm: roundKm(session.distanceKm),
    });
  }

  /**
   * Les trajets restés ouverts d'une session précédente.
   *
   * Refermés avec ce qui avait été écrit, sans chercher à reconstituer
   * la fin : le téléphone était éteint, personne ne sait ce qui s'est
   * passé après. Mieux vaut vingt kilomètres sûrs que trente inventés.
   */
  private async recoverOrphanTrips(): Promise<void> {
    const vehicles = await this.deps.vehicleRepository.list();
    for (const trip of await this.deps.tripRepository.listActive()) {
      const link = await this.deps.bluetoothDeviceLinkRepository.getByAddress(trip.deviceAddress);
      const closed = await this.deps.tripRepository.update(
        trip.id,
        closeTrip(trip, { link, vehicles }),
      );
      await this.applyTrip(closed);
    }
  }

  /** Rattrape les trajets attribués dont les kilomètres n'ont pas atteint le compteur. */
  private async applyAttributedTrips(): Promise<void> {
    for (const trip of tripsAwaitingOdometer(await this.deps.tripRepository.listAll())) {
      await this.applyTrip(trip);
    }
  }

  private async applyTrip(trip: Trip): Promise<void> {
    if (!trip.vehicleId) return;
    const vehicle = await this.deps.vehicleRepository.getById(trip.vehicleId);
    if (!vehicle) return;

    const application = applyTripToOdometer(trip, vehicle);
    if (!application) return;

    // La fiche d'abord, le trajet ensuite : dans cet ordre, une
    // interruption entre les deux laisse un trajet qui sera rejoué au
    // prochain lancement, et `appliedMileage` — encore vide — empêchera
    // alors le double comptage. L'ordre inverse perdrait les kilomètres.
    await this.deps.vehicleRepository.update(vehicle.id, application.vehicleInput);
    await this.deps.tripRepository.update(trip.id, application.tripInput);
    this.deps.onChange?.();
  }

  private async linkFor(device: DiscoveredBluetoothDevice): Promise<BluetoothDeviceLink | null> {
    return this.deps.bluetoothDeviceLinkRepository.getByAddress(device.address);
  }
}

function sameDevice(a: string, b: string): boolean {
  return normalizeDeviceAddress(a) === normalizeDeviceAddress(b);
}

/** Les champs éditables d'un trajet — le repository prend l'ensemble, pas un patch. */
function toTripInput(trip: Trip) {
  return tripInputSchema.parse(trip);
}

/**
 * Attribuer un trajet resté en attente, puis porter ses kilomètres au
 * compteur.
 *
 * Vit ici plutôt que dans un hook parce que l'écran des trajets et la
 * réponse à une notification y arrivent tous les deux, et qu'il ne doit
 * pas y avoir deux façons d'écrire la même chose.
 */
export async function attributeAndApply(
  deps: Pick<TripTrackerDeps, 'tripRepository' | 'vehicleRepository'>,
  trip: Trip,
  vehicleId: string,
): Promise<void> {
  const attributed = await deps.tripRepository.update(trip.id, attributeTrip(trip, vehicleId));

  const vehicle = await deps.vehicleRepository.getById(vehicleId);
  if (!vehicle) return;
  const application = applyTripToOdometer(attributed, vehicle);
  if (!application) return;

  await deps.vehicleRepository.update(vehicle.id, application.vehicleInput);
  await deps.tripRepository.update(attributed.id, application.tripInput);
}
