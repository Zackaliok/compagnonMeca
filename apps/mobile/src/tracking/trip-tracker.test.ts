import type { DiscoveredBluetoothDevice, GeoPoint } from '@compagnon-meca/domain';
import {
  InMemoryBluetoothDeviceLinkRepository,
  InMemoryTripRepository,
  InMemoryVehicleRepository,
} from '@compagnon-meca/domain/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import type { BluetoothConnectionEvent, BluetoothMonitor } from './bluetooth-monitor';
import type { LocationAvailability, LocationTracker } from './location-tracker';
import { TripTracker } from './trip-tracker';

/**
 * Le service de trajets bout en bout, avec un faux Bluetooth et un faux
 * GPS : c'est le seul endroit où l'enchaînement complet — connexion,
 * mesure, déconnexion, attribution, compteur — se vérifie, et il n'a
 * besoin ni d'un téléphone ni d'une voiture.
 */

class FakeBluetooth implements BluetoothMonitor {
  private listeners: ((event: BluetoothConnectionEvent) => void)[] = [];
  connected: DiscoveredBluetoothDevice[] = [];

  async getAvailability() {
    return 'available' as const;
  }
  async requestAccess() {
    return 'available' as const;
  }
  async listConnectedDevices() {
    return this.connected;
  }
  async listKnownDevices() {
    return this.connected;
  }
  subscribe(listener: (event: BluetoothConnectionEvent) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((candidate) => candidate !== listener);
    };
  }

  emit(event: BluetoothConnectionEvent) {
    for (const listener of this.listeners) listener(event);
  }
}

class FakeLocation implements LocationTracker {
  availability: LocationAvailability = 'available';
  private onPosition: ((point: GeoPoint) => void) | null = null;

  async requestAccess() {
    return this.availability;
  }
  async watch(onPosition: (point: GeoPoint) => void) {
    this.onPosition = onPosition;
    return () => {
      this.onPosition = null;
    };
  }

  get watching() {
    return this.onPosition !== null;
  }

  /** Un déplacement plein nord, en une minute par pas — ~1,11 km chacun. */
  drive(steps: number) {
    for (let index = 0; index <= steps; index += 1) {
      this.onPosition?.({
        latitude: 45.75 + index * 0.01,
        longitude: 4.85,
        accuracyM: 8,
        timestamp: Date.now() + index * 60_000,
      });
    }
  }
}

const intercom: DiscoveredBluetoothDevice = { address: 'AA:BB:CC:DD:EE:FF', name: 'PACKTALK' };

function setup() {
  const tripRepository = new InMemoryTripRepository();
  const bluetoothDeviceLinkRepository = new InMemoryBluetoothDeviceLinkRepository();
  const vehicleRepository = new InMemoryVehicleRepository();
  const bluetooth = new FakeBluetooth();
  const location = new FakeLocation();

  const tracker = new TripTracker({
    tripRepository,
    bluetoothDeviceLinkRepository,
    vehicleRepository,
    bluetooth,
    location,
  });

  return {
    tracker,
    tripRepository,
    bluetoothDeviceLinkRepository,
    vehicleRepository,
    bluetooth,
    location,
  };
}

const sampleVehicle = {
  type: 'motorcycle' as const,
  make: 'Suzuki',
  model: 'SV650S',
  currentMileage: 32000,
  disabledRuleKeys: [],
};

describe('TripTracker', () => {
  let context: ReturnType<typeof setup>;

  beforeEach(() => {
    context = setup();
  });

  it('opens a trip as soon as a linked device connects', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();

    // Écrit en base avant d'avoir roulé : c'est ce qui sauve la sortie
    // si le téléphone tue l'application en route.
    const active = await context.tripRepository.listActive();
    expect(active).toHaveLength(1);
    expect(context.tracker.getActiveTrip()?.deviceName).toBe('PACKTALK');
    expect(context.location.watching).toBe(true);
  });

  it('ignores a device it has never been told about', async () => {
    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: { address: '11:22:33:44:55:66' } });
    await flush();

    expect(await context.tripRepository.listAll()).toEqual([]);
    expect(context.location.watching).toBe(false);
  });

  it('ignores a linked device whose tracking the user switched off', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: false,
    });

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();

    expect(await context.tripRepository.listAll()).toEqual([]);
  });

  it('carries the measured kilometres to the counter when the device names one vehicle', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();
    context.location.drive(9);
    await flush();
    context.bluetooth.emit({ type: 'disconnected', device: intercom });
    await flush();

    const [trip] = await context.tripRepository.listAll();
    expect(trip?.status).toBe('attributed');
    expect(trip?.vehicleId).toBe(vehicle.id);
    expect(trip?.distanceKm).toBeGreaterThan(9);
    expect(trip?.appliedMileage).toBe(32010);
    expect((await context.vehicleRepository.getById(vehicle.id))?.currentMileage).toBe(32010);
  });

  it('asks nothing and counts nothing for a trip too short to be one', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();
    // Connexion faite en sortant la moto du garage, puis coupée.
    context.bluetooth.emit({ type: 'disconnected', device: intercom });
    await flush();

    const [trip] = await context.tripRepository.listAll();
    expect(trip?.status).toBe('discarded');
    expect((await context.vehicleRepository.getById(vehicle.id))?.currentMileage).toBe(32000);
  });

  it('leaves the question open when the device names two vehicles', async () => {
    const first = await context.vehicleRepository.create(sampleVehicle);
    const second = await context.vehicleRepository.create({ ...sampleVehicle, model: 'MT-07' });
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [first.id, second.id],
      autoTrack: true,
    });

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();
    context.location.drive(9);
    await flush();
    context.bluetooth.emit({ type: 'disconnected', device: intercom });
    await flush();

    const [trip] = await context.tripRepository.listPending();
    expect(trip?.vehicleId).toBe(null);
    expect(trip?.candidateVehicleIds).toEqual([first.id, second.id]);
    // Aucun compteur ne bouge tant que la question n'a pas de réponse.
    expect((await context.vehicleRepository.getById(first.id))?.currentMileage).toBe(32000);
    expect((await context.vehicleRepository.getById(second.id))?.currentMileage).toBe(32000);
  });

  it('does not open a second trip while one is running', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    for (const address of [intercom.address, '11:22:33:44:55:66']) {
      await context.bluetoothDeviceLinkRepository.create({
        address,
        vehicleIds: [vehicle.id],
        autoTrack: true,
      });
    }

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();
    context.bluetooth.emit({ type: 'connected', device: { address: '11:22:33:44:55:66' } });
    await flush();

    expect(await context.tripRepository.listActive()).toHaveLength(1);
  });

  it('picks up a device already connected when the app starts', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });
    context.bluetooth.connected = [intercom];

    await context.tracker.start();
    await flush();

    expect(await context.tripRepository.listActive()).toHaveLength(1);
  });

  it('closes a trip left open by an app killed mid-drive', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });
    // Ce que la session précédente avait eu le temps d'écrire.
    await context.tripRepository.create({
      deviceAddress: intercom.address,
      vehicleId: null,
      candidateVehicleIds: [vehicle.id],
      startedAt: '2026-04-12T08:00:00.000Z',
      distanceKm: 24,
      status: 'active',
      source: 'bluetooth',
    });

    await context.tracker.start();

    const [trip] = await context.tripRepository.listAll();
    expect(trip?.status).toBe('attributed');
    expect(trip?.distanceKm).toBe(24);
    expect((await context.vehicleRepository.getById(vehicle.id))?.currentMileage).toBe(32024);
  });

  it('finishes carrying over a trip attributed but never counted', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.tripRepository.create({
      deviceAddress: intercom.address,
      vehicleId: vehicle.id,
      candidateVehicleIds: [vehicle.id],
      startedAt: '2026-04-12T08:00:00.000Z',
      endedAt: '2026-04-12T08:40:00.000Z',
      distanceKm: 12.4,
      status: 'attributed',
      source: 'bluetooth',
    });

    await context.tracker.start();

    expect((await context.vehicleRepository.getById(vehicle.id))?.currentMileage).toBe(32012);
  });

  it('never counts the same trip twice, however often it starts', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.tripRepository.create({
      deviceAddress: intercom.address,
      vehicleId: vehicle.id,
      candidateVehicleIds: [vehicle.id],
      startedAt: '2026-04-12T08:00:00.000Z',
      endedAt: '2026-04-12T08:40:00.000Z',
      distanceKm: 12.4,
      status: 'attributed',
      source: 'bluetooth',
    });

    await context.tracker.start();
    await context.tracker.start();
    await context.tracker.start();

    expect((await context.vehicleRepository.getById(vehicle.id))?.currentMileage).toBe(32012);
  });

  it('records the trip even when the phone refuses the location', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });
    context.location.availability = 'denied';

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();
    context.bluetooth.emit({ type: 'disconnected', device: intercom });
    await flush();

    // Zéro kilomètre : le trajet est écarté plutôt que compté à tort,
    // et le compteur ne bouge pas.
    const [trip] = await context.tripRepository.listAll();
    expect(trip?.status).toBe('discarded');
    expect(context.location.watching).toBe(false);
  });

  it('starts a trip by hand when the build cannot listen to Bluetooth', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });

    await context.tracker.startManualTrip(intercom);
    context.location.drive(9);
    await flush();
    await context.tracker.endTrip();

    const [trip] = await context.tripRepository.listAll();
    expect(trip?.source).toBe('manual');
    expect(trip?.status).toBe('attributed');
    expect((await context.vehicleRepository.getById(vehicle.id))?.currentMileage).toBe(32010);
  });

  it('refuses to start a trip by hand on a device linked to nothing', async () => {
    await expect(context.tracker.startManualTrip(intercom)).rejects.toThrow(/lié/);
  });

  it('remembers when a device was last used', async () => {
    const vehicle = await context.vehicleRepository.create(sampleVehicle);
    const link = await context.bluetoothDeviceLinkRepository.create({
      address: intercom.address,
      vehicleIds: [vehicle.id],
      autoTrack: true,
    });

    await context.tracker.start();
    context.bluetooth.emit({ type: 'connected', device: intercom });
    await flush();

    expect((await context.bluetoothDeviceLinkRepository.getById(link.id))?.lastSeenAt).toBeTruthy();
  });
});

/** Laisse les promesses déclenchées par un événement se résoudre. */
async function flush(): Promise<void> {
  for (let index = 0; index < 8; index += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}
