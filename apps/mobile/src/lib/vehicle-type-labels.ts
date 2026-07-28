import type { VehicleType } from '@compagnon-meca/domain';

/** French labels for the domain's stable technical vehicle type keys. */
export const vehicleTypeLabels: Record<VehicleType, string> = {
  car: 'Voiture',
  motorcycle: 'Moto',
  bicycle: 'Vélo',
  other: 'Autre',
};
