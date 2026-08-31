import type { Trip, UpdateTripInput } from '../entities/trip';
import type { Vehicle } from '../entities/vehicle';
import { withMileage } from '../mileage/odometer';
import { tripInputSchema } from '../schemas/trip.schema';
import type { VehicleInput } from '../schemas/vehicle.schema';

/**
 * Porter les kilomètres d'un trajet au compteur du véhicule.
 *
 * C'est le seul endroit de l'application où le kilométrage bouge sans
 * que personne ne l'ait tapé, alors il obéit aux mêmes règles que le
 * relevé manuel : il passe par `withMileage`, donc par le schéma du
 * véhicule, et il ne fait jamais descendre le compteur.
 *
 * Le compteur reste un entier. Une mesure GPS est fractionnaire, mais
 * un compteur de véhicule ne l'est pas, et afficher « 32 480,4 km »
 * donnerait à une estimation l'apparence d'un relevé. L'arrondi est
 * symétrique : un trajet de 12,4 km en ajoute 12, un de 12,6 en ajoute
 * 13, et sur la durée les deux se compensent. Les trajets d'un demi-
 * kilomètre, eux, ne remontent jamais jusqu'ici — ils sont écartés à la
 * fermeture (`MIN_TRIP_KM`).
 */
export interface OdometerApplication {
  /** La fiche à enregistrer, compteur mis à jour. */
  vehicleInput: VehicleInput;
  /** Le trajet à enregistrer, marqué comme porté au compteur. */
  tripInput: UpdateTripInput;
  mileageBefore: number;
  mileageAfter: number;
  /** Ce que le compteur a réellement pris, une fois arrondi. */
  addedKm: number;
}

/**
 * `null` quand il n'y a rien à faire, et c'est le cas important : un
 * trajet dont `appliedMileage` est déjà rempli a déjà été compté.
 *
 * Ce garde-fou est ce qui rend l'opération rejouable. Une application
 * qui plante entre l'écriture de la fiche et celle du trajet relancera
 * l'opération au prochain lancement ; c'est `appliedMileage` qui
 * empêche alors le double comptage, pas la chance.
 */
export function applyTripToOdometer(
  trip: Trip,
  vehicle: Vehicle,
  now: Date = new Date(),
): OdometerApplication | null {
  if (trip.appliedMileage != null) return null;
  if (trip.status !== 'attributed' || trip.vehicleId !== vehicle.id) return null;

  const mileageBefore = vehicle.currentMileage;
  const mileageAfter = Math.round(mileageBefore + trip.distanceKm);
  if (mileageAfter <= mileageBefore) return null;

  return {
    vehicleInput: withMileage(vehicle, mileageAfter),
    tripInput: {
      ...tripInputSchema.parse(trip),
      appliedMileage: mileageAfter,
      attributedAt: trip.attributedAt ?? now.toISOString(),
    },
    mileageBefore,
    mileageAfter,
    addedKm: mileageAfter - mileageBefore,
  };
}

/**
 * Les trajets qui attendent encore d'être portés à un compteur.
 *
 * Attribués mais pas appliqués : c'est l'état dans lequel se retrouve
 * un trajet quand l'application a été fermée au mauvais moment, ou
 * quand le téléphone a rendu la main avant la fin de l'écriture. Les
 * deux applications repassent dessus au lancement.
 */
export function tripsAwaitingOdometer(trips: readonly Trip[]): Trip[] {
  return trips.filter(
    (trip) => trip.status === 'attributed' && trip.vehicleId != null && trip.appliedMileage == null,
  );
}
