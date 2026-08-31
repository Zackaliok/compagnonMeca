import { generateId, normalizeDeviceAddress, withoutVehicle } from '@compagnon-meca/domain';
import type {
  BluetoothDeviceLink,
  BluetoothDeviceLinkRepository,
  NewBluetoothDeviceLinkInput,
  UpdateBluetoothDeviceLinkInput,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

export class DexieBluetoothDeviceLinkRepository implements BluetoothDeviceLinkRepository {
  constructor(private readonly db: CompagnonMecaDb) {}

  async list(): Promise<BluetoothDeviceLink[]> {
    return this.db.bluetoothDeviceLinks.toArray();
  }

  async getById(id: string): Promise<BluetoothDeviceLink | null> {
    return (await this.db.bluetoothDeviceLinks.get(id)) ?? null;
  }

  async getByAddress(address: string): Promise<BluetoothDeviceLink | null> {
    // Normalisée à l'écriture comme à la lecture : l'index est exact, et
    // c'est le domaine qui décide de ce qu'« la même adresse » veut dire.
    const found = await this.db.bluetoothDeviceLinks
      .where('address')
      .equals(normalizeDeviceAddress(address))
      .first();
    return found ?? null;
  }

  async create(input: NewBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink> {
    const now = new Date().toISOString();
    const link: BluetoothDeviceLink = {
      ...input,
      address: normalizeDeviceAddress(input.address),
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.bluetoothDeviceLinks.add(link);
    return link;
  }

  async update(id: string, input: UpdateBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink> {
    const existing = await this.db.bluetoothDeviceLinks.get(id);
    if (!existing) throw new Error(`BluetoothDeviceLink not found: ${id}`);
    const updated: BluetoothDeviceLink = {
      ...existing,
      ...input,
      address: normalizeDeviceAddress(input.address),
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    await this.db.bluetoothDeviceLinks.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.bluetoothDeviceLinks.delete(id);
  }

  async deleteVehicleReferences(vehicleId: string): Promise<void> {
    await this.db.transaction('rw', this.db.bluetoothDeviceLinks, async () => {
      for (const link of await this.db.bluetoothDeviceLinks.toArray()) {
        const next = withoutVehicle(link, vehicleId);
        if (next === null) {
          await this.db.bluetoothDeviceLinks.delete(link.id);
        } else if (next.vehicleIds.length !== link.vehicleIds.length) {
          await this.db.bluetoothDeviceLinks.put({
            ...link,
            ...next,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    });
  }

  async replaceAll(links: readonly BluetoothDeviceLink[]): Promise<void> {
    await this.db.transaction('rw', this.db.bluetoothDeviceLinks, async () => {
      await this.db.bluetoothDeviceLinks.clear();
      await this.db.bluetoothDeviceLinks.bulkAdd(links as BluetoothDeviceLink[]);
    });
  }
}
