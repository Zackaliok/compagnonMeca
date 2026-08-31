import type { z } from 'zod';

import type {
  BluetoothDeviceLinkInput,
  bluetoothDeviceLinkSchema,
} from '../schemas/bluetooth-device-link.schema';

export type { BluetoothDeviceLinkInput } from '../schemas/bluetooth-device-link.schema';

/**
 * Un appareil Bluetooth connu de l'application, et les véhicules qu'il
 * peut désigner. Voir le schéma pour pourquoi c'est une liste.
 */
export type BluetoothDeviceLink = z.infer<typeof bluetoothDeviceLinkSchema>;

export type NewBluetoothDeviceLinkInput = BluetoothDeviceLinkInput;
/** Édition par remplacement complet, comme les autres entités. */
export type UpdateBluetoothDeviceLinkInput = BluetoothDeviceLinkInput;

/**
 * Un appareil vu par le téléphone, avant qu'on sache s'il est connu.
 *
 * C'est le seul vocabulaire que la couche Bluetooth de chaque
 * application ait à parler : le domaine ne sait pas ce qu'est un profil
 * A2DP, et n'a pas à l'apprendre.
 */
export interface DiscoveredBluetoothDevice {
  address: string;
  name?: string;
}
