import type {
  BluetoothDeviceLink,
  NewBluetoothDeviceLinkInput,
  UpdateBluetoothDeviceLinkInput,
} from '../entities/bluetooth-device-link';
import { generateId } from '../logic/id';
import type { BluetoothDeviceLinkRepository } from '../repositories/bluetooth-device-link-repository';
import { normalizeDeviceAddress } from '../schemas/bluetooth-device-link.schema';
import { withoutVehicle } from '../tracking/device-links';

export class InMemoryBluetoothDeviceLinkRepository implements BluetoothDeviceLinkRepository {
  private readonly links = new Map<string, BluetoothDeviceLink>();

  async list(): Promise<BluetoothDeviceLink[]> {
    return [...this.links.values()];
  }

  async getById(id: string): Promise<BluetoothDeviceLink | null> {
    return this.links.get(id) ?? null;
  }

  async getByAddress(address: string): Promise<BluetoothDeviceLink | null> {
    const wanted = normalizeDeviceAddress(address);
    return [...this.links.values()].find((link) => link.address === wanted) ?? null;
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
    this.links.set(link.id, link);
    return link;
  }

  async update(id: string, input: UpdateBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink> {
    const existing = this.links.get(id);
    if (!existing) throw new Error(`BluetoothDeviceLink not found: ${id}`);
    const updated: BluetoothDeviceLink = {
      ...existing,
      ...input,
      address: normalizeDeviceAddress(input.address),
      updatedAt: new Date().toISOString(),
    };
    this.links.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.links.delete(id);
  }

  async deleteVehicleReferences(vehicleId: string): Promise<void> {
    for (const link of [...this.links.values()]) {
      const next = withoutVehicle(link, vehicleId);
      if (next === null) {
        this.links.delete(link.id);
      } else if (next.vehicleIds.length !== link.vehicleIds.length) {
        await this.update(link.id, next);
      }
    }
  }

  async replaceAll(links: readonly BluetoothDeviceLink[]): Promise<void> {
    this.links.clear();
    for (const link of links) this.links.set(link.id, link);
  }
}
