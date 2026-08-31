import type { z } from 'zod';

import type { TripInput, tripSchema } from '../schemas/trip.schema';

export type { TripInput, TripSource, TripStatus } from '../schemas/trip.schema';

/**
 * Un trajet mesuré : ouvert par une connexion Bluetooth, fermé par la
 * déconnexion, et dont les kilomètres finissent sur le compteur d'un
 * véhicule.
 *
 * C'est la première entité de l'application qui n'est pas saisie par
 * quelqu'un — d'où le soin mis à ce qu'elle reste corrigible : rien n'y
 * est effacé, tout y est daté, et `appliedMileage` dit exactement ce
 * qu'elle a fait au compteur.
 */
export type Trip = z.infer<typeof tripSchema>;

export type NewTripInput = TripInput;
/** Édition par remplacement complet, comme les autres entités. */
export type UpdateTripInput = TripInput;
