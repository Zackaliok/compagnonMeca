import type { VehicleType } from '../entities/vehicle-type';

/**
 * Les véhicules pour lesquels l'application tient un contrôle technique.
 *
 * Un vélo n'en passe pas, et `other` couvre des remorques, des tondeuses
 * ou un tracteur dont les règles n'ont rien de commun — leur inventer une
 * périodicité serait une information fausse plutôt qu'absente. Le reste de
 * l'application ne propose donc le contrôle technique qu'ici.
 */
export const INSPECTABLE_VEHICLE_TYPES = ['car', 'motorcycle'] as const;

export type InspectableVehicleType = (typeof INSPECTABLE_VEHICLE_TYPES)[number];

export function supportsTechnicalInspection(type: VehicleType): type is InspectableVehicleType {
  return (INSPECTABLE_VEHICLE_TYPES as readonly VehicleType[]).includes(type);
}
