import type { VehicleType } from '@compagnon-meca/domain';

/** French labels for the domain's stable technical vehicle type keys. */
export const vehicleTypeLabels: Record<VehicleType, string> = {
  car: 'Voiture',
  motorcycle: 'Moto',
  bicycle: 'Vélo',
  other: 'Autre',
};

/** The same labels for the garage's filter pills, which name a group. */
export const vehicleTypePluralLabels: Record<VehicleType, string> = {
  car: 'Voitures',
  motorcycle: 'Motos',
  bicycle: 'Vélos',
  other: 'Autres',
};
