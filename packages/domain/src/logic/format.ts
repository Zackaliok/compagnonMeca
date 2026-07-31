import type { Vehicle } from '../entities/vehicle';

const mileageFormatter = new Intl.NumberFormat('fr-FR');
const costFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

export function formatMileage(km: number): string {
  return `${mileageFormatter.format(km)} km`;
}

export function formatCost(amount: number): string {
  return costFormatter.format(amount);
}

/** How a vehicle is named to the user: its nickname, or make + model. */
export function vehicleDisplayName(vehicle: Pick<Vehicle, 'nickname' | 'make' | 'model'>): string {
  return vehicle.nickname || `${vehicle.make} ${vehicle.model}`;
}
