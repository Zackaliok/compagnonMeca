import type {
  BluetoothDeviceLink,
  NewBluetoothDeviceLinkInput,
  UpdateBluetoothDeviceLinkInput,
} from '../entities/bluetooth-device-link';

/**
 * Les liaisons appareil Bluetooth ↔ véhicules.
 *
 * `getByAddress` est la seule lecture qui compte à chaud : elle est
 * faite à chaque connexion Bluetooth, éventuellement pendant que le
 * téléphone démarre l'application en tâche de fond, et elle doit
 * répondre sans lire toute la table. D'où une adresse indexée des deux
 * côtés (Dexie et SQLite) et une méthode dédiée plutôt qu'un filtre sur
 * `list()`.
 */
export interface BluetoothDeviceLinkRepository {
  list(): Promise<BluetoothDeviceLink[]>;
  getById(id: string): Promise<BluetoothDeviceLink | null>;
  /** L'adresse est normalisée par l'implémentation (`normalizeDeviceAddress`). */
  getByAddress(address: string): Promise<BluetoothDeviceLink | null>;
  create(input: NewBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink>;
  update(id: string, input: UpdateBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink>;
  delete(id: string): Promise<void>;
  /**
   * Appelée à la suppression d'un véhicule : les liaisons qui le
   * désignaient le perdent, et celles qui ne désignaient que lui
   * disparaissent (voir `withoutVehicle`).
   */
  deleteVehicleReferences(vehicleId: string): Promise<void>;
  /** Vide la collection et réécrit ces liaisons telles quelles. Restauration uniquement. */
  replaceAll(links: readonly BluetoothDeviceLink[]): Promise<void>;
}
