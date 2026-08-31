import { z } from 'zod';

import { isoDateTimeSchema } from './primitives';

/**
 * L'identifiant que le téléphone donne à un appareil Bluetooth.
 *
 * Sur Android c'est une adresse MAC (`AA:BB:CC:DD:EE:FF`), sur iOS un
 * UUID propre à l'appareil — deux formes, la même promesse : c'est
 * stable pour un téléphone donné, et c'est le seul point d'accroche que
 * l'application ait sur « l'autoradio de la Clio ».
 *
 * Le nom, lui, ne peut pas servir d'identité : deux intercoms du même
 * modèle s'annoncent pareil, et un autoradio se renomme.
 */
export const deviceAddressSchema = z
  .string()
  .trim()
  .min(1, "L'identifiant de l'appareil est requis")
  .max(120);

/**
 * Ce qui relie un appareil Bluetooth à un ou plusieurs véhicules.
 *
 * Une voiture s'identifie toute seule : son autoradio n'est monté que
 * dans elle. Un intercom de moto, non — il passe d'une moto à l'autre,
 * et il suit son propriétaire, pas la machine. D'où une liste de
 * véhicules plutôt qu'un seul : quand elle n'en contient qu'un, le
 * trajet lui revient sans rien demander ; quand elle en contient
 * plusieurs, l'application demande lequel, à la fin du trajet.
 */
export const bluetoothDeviceLinkInputSchema = z.object({
  address: deviceAddressSchema,
  /**
   * Tel que l'appareil s'annonce (« Cardo PACKTALK », « Clio »),
   * réécrivable : c'est le seul mot que l'utilisateur reconnaîtra dans
   * une liste, et certains autoradios s'annoncent « MY CAR ».
   */
  name: z.string().trim().max(80).optional(),
  /**
   * Les véhicules candidats. Vide = appareil connu mais volontairement
   * ignoré (un casque de bureau qu'on ne veut plus voir proposé).
   */
  vehicleIds: z.array(z.string()).default([]),
  /**
   * Est-ce que s'y connecter démarre un trajet ? Un appareil peut être
   * rattaché à un véhicule sans pour autant mesurer quoi que ce soit —
   * une enceinte de garage, un OBD branché en permanence.
   */
  autoTrack: z.boolean().default(true),
  /** Dernière connexion vue, pour trier la liste par ce qui sert vraiment. */
  lastSeenAt: isoDateTimeSchema.optional(),
});

export type BluetoothDeviceLinkInput = z.infer<typeof bluetoothDeviceLinkInputSchema>;

export const bluetoothDeviceLinkSchema = bluetoothDeviceLinkInputSchema.extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

/**
 * Deux téléphones, deux systèmes, trois façons d'écrire la même adresse
 * MAC. Tout ce qui entre est normalisé une fois ici, pour que
 * `getByAddress` ne rate pas un appareil sur une histoire de minuscules.
 *
 * Volontairement conservateur : on met en majuscules et on enlève les
 * espaces, mais on ne touche ni aux `:` ni aux `-`, parce qu'un UUID
 * iOS n'est pas une adresse MAC et que le rendre méconnaissable
 * empêcherait de le recoller au bon appareil.
 */
export function normalizeDeviceAddress(address: string): string {
  return address.trim().replace(/\s+/g, '').toUpperCase();
}
