import { z } from 'zod';

import { deviceAddressSchema } from './bluetooth-device-link.schema';
import { isoDateTimeSchema, nonNegativeNumberSchema } from './primitives';

/**
 * Où en est un trajet.
 *
 * - `active` : la connexion Bluetooth tient, les kilomètres s'accumulent.
 * - `pending` : le trajet est fini mais on ne sait pas de quel véhicule
 *   il s'agit — l'appareil désigne plusieurs véhicules. C'est le seul
 *   état qui pose une question à l'utilisateur.
 * - `attributed` : un véhicule est désigné, et la distance est comptée
 *   pour lui.
 * - `discarded` : ce n'était pas un trajet (trop court, mauvais
 *   appareil, passager). Écarté et non supprimé, pour que l'application
 *   ne repose pas la question et que l'utilisateur puisse revenir dessus.
 */
export const TRIP_STATUSES = ['active', 'pending', 'attributed', 'discarded'] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];

/**
 * Ce qui a déclenché le trajet. `bluetooth` est le cas normal ;
 * `manual` existe pour le téléphone qui ne sait pas écouter le
 * Bluetooth (voir `docs/architecture/trip-tracking.md`) et pour rattraper
 * un trajet démarré trop tard.
 */
export const TRIP_SOURCES = ['bluetooth', 'manual'] as const;
export type TripSource = (typeof TRIP_SOURCES)[number];

export const tripInputSchema = z.object({
  /**
   * L'appareil qui a ouvert le trajet. Gardé même une fois le trajet
   * attribué : c'est ce qui permet de dire « vos 12 derniers trajets en
   * intercom » et de retrouver l'appareil fautif quand l'attribution
   * s'est trompée.
   */
  deviceAddress: deviceAddressSchema,
  /** Le nom de l'appareil au moment du trajet, pour que l'historique reste lisible. */
  deviceName: z.string().trim().max(80).optional(),

  /**
   * Le véhicule à qui reviennent ces kilomètres. `null` tant que la
   * question n'est pas tranchée — un trajet `pending` en est là.
   */
  vehicleId: z.string().nullable().default(null),
  /**
   * Les véhicules que l'appareil désignait à la fin du trajet. Recopié
   * plutôt que relu depuis l'appareil : ce que l'application demande
   * doit rester ce qu'elle demandait, même si l'utilisateur ajoute un
   * troisième véhicule à l'intercom entre-temps.
   */
  candidateVehicleIds: z.array(z.string()).default([]),

  startedAt: isoDateTimeSchema,
  /** Absent tant que le trajet court. */
  endedAt: isoDateTimeSchema.optional(),
  /**
   * Ce que le GPS a mesuré, en kilomètres, points aberrants écartés
   * (voir `tracking/distance.ts`). Fractionnaire : c'est une mesure, pas
   * un relevé de compteur.
   */
  distanceKm: nonNegativeNumberSchema('La distance'),

  status: z.enum(TRIP_STATUSES).default('active'),
  source: z.enum(TRIP_SOURCES).default('bluetooth'),

  /**
   * Le compteur du véhicule après que ce trajet y a été ajouté.
   *
   * Sert deux fois : c'est le garde-fou contre le double comptage (un
   * trajet dont c'est rempli ne sera jamais rejoué, quoi qu'il arrive
   * ensuite à son statut), et c'est ce qui permet de dire à
   * l'utilisateur « le compteur est passé à 32 480 km » plutôt que de
   * lui faire deviner.
   */
  appliedMileage: nonNegativeNumberSchema('Le kilométrage').optional(),
  attributedAt: isoDateTimeSchema.optional(),
  /** Ce que l'utilisateur a noté sur le trajet, s'il a noté quelque chose. */
  notes: z.string().trim().max(500).optional(),
});

export type TripInput = z.infer<typeof tripInputSchema>;

export const tripSchema = tripInputSchema.extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
