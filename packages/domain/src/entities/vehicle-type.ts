/**
 * Stable technical keys — never shown to users directly. UI layers map
 * these to localized labels (e.g. French) rather than storing labels here.
 */
export const VEHICLE_TYPES = ['car', 'motorcycle', 'bicycle', 'other'] as const;

export type VehicleType = (typeof VEHICLE_TYPES)[number];
