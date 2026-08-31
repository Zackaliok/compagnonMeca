import type {
  BluetoothDeviceLink,
  DiscoveredBluetoothDevice,
  NewBluetoothDeviceLinkInput,
  UpdateBluetoothDeviceLinkInput,
} from '../entities/bluetooth-device-link';
import type { Vehicle } from '../entities/vehicle';
import { vehicleDisplayName } from '../logic/format';
import {
  bluetoothDeviceLinkInputSchema,
  normalizeDeviceAddress,
} from '../schemas/bluetooth-device-link.schema';

import { resolveCandidates } from './attribution';

/**
 * Ce que l'écran « Appareils » affiche : un appareil, connu ou non,
 * connecté ou non, et les véhicules qu'il désigne.
 *
 * Les deux moitiés viennent de sources différentes — les liaisons de la
 * base, les appareils du système — et c'est ici qu'elles se recollent,
 * une fois, plutôt que dans chacun des deux écrans.
 */
export interface DeviceListEntry {
  address: string;
  /** Le nom donné par l'utilisateur s'il en a donné un, sinon celui du système. */
  name?: string;
  link: BluetoothDeviceLink | null;
  connected: boolean;
  vehicles: Vehicle[];
}

export interface MergeDevicesInput {
  links: readonly BluetoothDeviceLink[];
  /** Ce que le téléphone connaît, appairé ou connecté. Vide sur un support sans Bluetooth. */
  discovered?: readonly DiscoveredBluetoothDevice[];
  /** Les adresses actuellement connectées. */
  connectedAddresses?: readonly string[];
  vehicles: readonly Vehicle[];
}

/**
 * Les appareils connus et les appareils vus, en une seule liste.
 *
 * L'ordre est celui de l'utilité : ce qui est connecté maintenant,
 * puis ce qui est lié à un véhicule, puis le reste. Un appareil appairé
 * mais jamais lié apparaît quand même — c'est là que l'utilisateur va
 * le chercher pour le lier la première fois.
 */
export function mergeDevices({
  links,
  discovered = [],
  connectedAddresses = [],
  vehicles,
}: MergeDevicesInput): DeviceListEntry[] {
  const connected = new Set(connectedAddresses.map(normalizeDeviceAddress));
  const entries = new Map<string, DeviceListEntry>();

  for (const link of links) {
    const address = normalizeDeviceAddress(link.address);
    entries.set(address, {
      address,
      name: link.name,
      link,
      connected: connected.has(address),
      vehicles: resolveCandidates(link.vehicleIds, vehicles),
    });
  }

  for (const device of discovered) {
    const address = normalizeDeviceAddress(device.address);
    const existing = entries.get(address);
    if (existing) {
      // Le nom que l'utilisateur a écrit gagne sur celui que l'appareil
      // s'annonce : c'est justement parce que « MY CAR » ne veut rien
      // dire qu'il l'a réécrit.
      entries.set(address, { ...existing, name: existing.name ?? device.name });
      continue;
    }
    entries.set(address, {
      address,
      name: device.name,
      link: null,
      connected: connected.has(address),
      vehicles: [],
    });
  }

  return [...entries.values()].sort(byUsefulness);
}

function byUsefulness(a: DeviceListEntry, b: DeviceListEntry): number {
  if (a.connected !== b.connected) return a.connected ? -1 : 1;
  const aLinked = a.vehicles.length > 0;
  const bLinked = b.vehicles.length > 0;
  if (aLinked !== bLinked) return aLinked ? -1 : 1;
  return (a.name ?? a.address).localeCompare(b.name ?? b.address, 'fr');
}

/** Ce qu'il faut écrire pour lier un appareil jamais vu à un véhicule. */
export function newDeviceLink(
  device: DiscoveredBluetoothDevice,
  vehicleIds: readonly string[] = [],
): NewBluetoothDeviceLinkInput {
  return {
    address: normalizeDeviceAddress(device.address),
    name: device.name,
    vehicleIds: [...vehicleIds],
    autoTrack: true,
  };
}

/**
 * Coche ou décoche un véhicule sur une liaison. L'ordre d'ajout est
 * conservé : c'est celui dans lequel l'écran proposera les choix, et
 * l'utilisateur reconnaît une liste qui ne bouge pas.
 */
export function toggleLinkedVehicle(
  link: BluetoothDeviceLink,
  vehicleId: string,
): UpdateBluetoothDeviceLinkInput {
  const vehicleIds = link.vehicleIds.includes(vehicleId)
    ? link.vehicleIds.filter((id) => id !== vehicleId)
    : [...link.vehicleIds, vehicleId];
  return { ...toInput(link), vehicleIds };
}

/**
 * La liaison débarrassée d'un véhicule supprimé, ou `null` si elle n'en
 * désignait que celui-là — un appareil sans véhicule ne sert plus à
 * rien, et le garder reviendrait à laisser l'utilisateur retrouver un
 * jour « l'autoradio de la voiture qu'il a vendue » dans sa liste.
 */
export function withoutVehicle(
  link: BluetoothDeviceLink,
  vehicleId: string,
): UpdateBluetoothDeviceLinkInput | null {
  if (!link.vehicleIds.includes(vehicleId)) return toInput(link);
  const vehicleIds = link.vehicleIds.filter((id) => id !== vehicleId);
  return vehicleIds.length === 0 ? null : { ...toInput(link), vehicleIds };
}

export function linksForVehicle(
  links: readonly BluetoothDeviceLink[],
  vehicleId: string,
): BluetoothDeviceLink[] {
  return links.filter((link) => link.vehicleIds.includes(vehicleId));
}

export function findLinkByAddress(
  links: readonly BluetoothDeviceLink[],
  address: string,
): BluetoothDeviceLink | null {
  const wanted = normalizeDeviceAddress(address);
  return links.find((link) => normalizeDeviceAddress(link.address) === wanted) ?? null;
}

/**
 * Comment se lit un appareil dans une liste : son nom, et ce qu'il
 * désigne. « Cardo PACKTALK · SV650S ou MT-07 ».
 */
export function describeDeviceLink(
  link: BluetoothDeviceLink | null,
  vehicles: readonly Vehicle[],
): string {
  if (!link) return 'Appareil non lié';
  const linked = resolveCandidates(link.vehicleIds, vehicles);
  if (linked.length === 0) return 'Aucun véhicule lié';
  if (linked.length === 1) return vehicleDisplayName(linked[0]!);
  const names = linked.map(vehicleDisplayName);
  return `${names.slice(0, -1).join(', ')} ou ${names[names.length - 1]}`;
}

/**
 * Est-ce qu'une connexion à cet appareil doit ouvrir un trajet ?
 *
 * Un appareil inconnu ne déclenche rien : mesurer les trajets de
 * quelqu'un parce qu'il a branché des écouteurs serait une surprise
 * désagréable, et le domaine préfère ne rien compter à compter à tort.
 */
export function shouldTrackDevice(link: BluetoothDeviceLink | null): link is BluetoothDeviceLink {
  return link != null && link.autoTrack && link.vehicleIds.length > 0;
}

/** Les champs éditables d'une liaison — voir `attribution.ts` pour le pourquoi du schéma. */
function toInput(link: BluetoothDeviceLink): UpdateBluetoothDeviceLinkInput {
  return bluetoothDeviceLinkInputSchema.parse(link);
}
