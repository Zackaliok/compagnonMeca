const mileageFormatter = new Intl.NumberFormat('fr-FR');
const costFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

export function formatMileage(km: number): string {
  return `${mileageFormatter.format(km)} km`;
}

export function formatCost(amount: number): string {
  return costFormatter.format(amount);
}
