import { generateId, normalizeDeviceAddress, withoutVehicle } from '@compagnon-meca/domain';
import type {
  BluetoothDeviceLink,
  BluetoothDeviceLinkRepository,
  NewBluetoothDeviceLinkInput,
  UpdateBluetoothDeviceLinkInput,
} from '@compagnon-meca/domain';
import { eq } from 'drizzle-orm';

import { chunked } from './chunked';
import { bluetoothDeviceLinks } from './schema';
import type { SqliteDatabase } from './sqlite-database';

type BluetoothDeviceLinkRow = typeof bluetoothDeviceLinks.$inferSelect;

function rowToLink(row: BluetoothDeviceLinkRow): BluetoothDeviceLink {
  return {
    id: row.id,
    address: row.address,
    name: row.name ?? undefined,
    vehicleIds: row.vehicleIds,
    autoTrack: row.autoTrack,
    lastSeenAt: row.lastSeenAt ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function inputToRow(
  id: string,
  input: NewBluetoothDeviceLinkInput | UpdateBluetoothDeviceLinkInput,
  createdAt: string,
  updatedAt: string,
): BluetoothDeviceLinkRow {
  return {
    id,
    address: normalizeDeviceAddress(input.address),
    name: input.name ?? null,
    vehicleIds: [...input.vehicleIds],
    autoTrack: input.autoTrack,
    lastSeenAt: input.lastSeenAt ?? null,
    createdAt,
    updatedAt,
  };
}

export class DrizzleBluetoothDeviceLinkRepository implements BluetoothDeviceLinkRepository {
  constructor(private readonly db: SqliteDatabase) {}

  async list(): Promise<BluetoothDeviceLink[]> {
    const rows = await this.db.select().from(bluetoothDeviceLinks);
    return rows.map(rowToLink);
  }

  async getById(id: string): Promise<BluetoothDeviceLink | null> {
    const [row] = await this.db
      .select()
      .from(bluetoothDeviceLinks)
      .where(eq(bluetoothDeviceLinks.id, id));
    return row ? rowToLink(row) : null;
  }

  async getByAddress(address: string): Promise<BluetoothDeviceLink | null> {
    const [row] = await this.db
      .select()
      .from(bluetoothDeviceLinks)
      .where(eq(bluetoothDeviceLinks.address, normalizeDeviceAddress(address)));
    return row ? rowToLink(row) : null;
  }

  async create(input: NewBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink> {
    const now = new Date().toISOString();
    const row = inputToRow(generateId(), input, now, now);
    await this.db.insert(bluetoothDeviceLinks).values(row);
    return rowToLink(row);
  }

  async update(id: string, input: UpdateBluetoothDeviceLinkInput): Promise<BluetoothDeviceLink> {
    const existing = await this.getById(id);
    if (!existing) throw new Error(`BluetoothDeviceLink not found: ${id}`);
    const row = inputToRow(id, input, existing.createdAt, new Date().toISOString());
    await this.db.update(bluetoothDeviceLinks).set(row).where(eq(bluetoothDeviceLinks.id, id));
    return rowToLink(row);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(bluetoothDeviceLinks).where(eq(bluetoothDeviceLinks.id, id));
  }

  async deleteVehicleReferences(vehicleId: string): Promise<void> {
    // Les ids de véhicules vivent dans une colonne JSON : c'est en
    // mémoire que le filtrage se fait, ce qui coûte une lecture de la
    // table entière — quelques lignes, une seule fois, à la suppression
    // d'un véhicule.
    for (const link of await this.list()) {
      const next = withoutVehicle(link, vehicleId);
      if (next === null) {
        await this.delete(link.id);
      } else if (next.vehicleIds.length !== link.vehicleIds.length) {
        await this.update(link.id, next);
      }
    }
  }

  async replaceAll(links: readonly BluetoothDeviceLink[]): Promise<void> {
    await this.db.delete(bluetoothDeviceLinks);
    for (const chunk of chunked(links)) {
      await this.db
        .insert(bluetoothDeviceLinks)
        .values(chunk.map((link) => inputToRow(link.id, link, link.createdAt, link.updatedAt)));
    }
  }
}
