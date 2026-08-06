/**
 * The closed lists behind the vehicle's "informations avancées" — the
 * optional mechanical description a user can fill in beyond marque/modèle.
 *
 * Unlike `VEHICLE_TYPES`, whose labels each app owns, the French labels sit
 * here next to the keys. Two reasons: `buildSpecSheet` renders these rows in
 * the domain already (it writes 'Cylindrée' and 'Puissance' itself), and five
 * label maps duplicated across web and mobile is five chances for the two
 * apps to disagree about what 'premix' means.
 *
 * The keys themselves stay technical and stable — they are what gets written
 * to IndexedDB and SQLite, and renaming one would orphan every vehicle that
 * carries it.
 */

import type { VehicleType } from './vehicle-type';

/** What moves the vehicle. Drives which of the other fields make sense. */
export const ENGINE_TYPES = [
  'combustion',
  'hybrid',
  'plugin-hybrid',
  'electric',
  'muscular',
  'other',
] as const;
export type EngineType = (typeof ENGINE_TYPES)[number];

export const engineTypeLabels: Record<EngineType, string> = {
  combustion: 'Thermique',
  hybrid: 'Hybride',
  'plugin-hybrid': 'Hybride rechargeable',
  electric: 'Électrique',
  muscular: 'Musculaire',
  other: 'Autre',
};

/** Which wheels get the power. */
export const DRIVETRAINS = ['front', 'rear', 'all', 'four-wheel-drive', 'other'] as const;
export type Drivetrain = (typeof DRIVETRAINS)[number];

export const drivetrainLabels: Record<Drivetrain, string> = {
  front: 'Traction (avant)',
  rear: 'Propulsion (arrière)',
  all: 'Intégrale (4 roues motrices)',
  'four-wheel-drive': '4x4 (tout-terrain)',
  other: 'Autre',
};

/**
 * What goes in the tank. `premix` is the two-stroke's petrol-and-oil mix —
 * it belongs here rather than under `oilGrade`, because what the owner buys
 * at the pump is the mix, not the oil.
 */
export const FUELS = [
  'petrol',
  'diesel',
  'e85',
  'lpg',
  'cng',
  'premix',
  'electric',
  'hydrogen',
  'other',
] as const;
export type Fuel = (typeof FUELS)[number];

export const fuelLabels: Record<Fuel, string> = {
  petrol: 'Essence',
  diesel: 'Gazole (diesel)',
  e85: 'Superéthanol E85',
  lpg: 'GPL',
  cng: 'GNV',
  premix: 'Mélange 2 temps',
  electric: 'Électricité',
  hydrogen: 'Hydrogène',
  other: 'Autre',
};

export const GEARBOXES = [
  'manual',
  'automatic',
  'sequential',
  'dual-clutch',
  'cvt',
  'direct',
] as const;
export type Gearbox = (typeof GEARBOXES)[number];

export const gearboxLabels: Record<Gearbox, string> = {
  manual: 'Manuelle',
  automatic: 'Automatique',
  sequential: 'Séquentielle',
  'dual-clutch': 'Double embrayage (DCT)',
  cvt: 'Variateur (CVT)',
  direct: 'Prise directe (sans boîte)',
};

/** Two-stroke or four-stroke — only ever asked of an engine that burns something. */
export const ENGINE_CYCLES = ['two-stroke', 'four-stroke'] as const;
export type EngineCycle = (typeof ENGINE_CYCLES)[number];

export const engineCycleLabels: Record<EngineCycle, string> = {
  'two-stroke': '2 temps',
  'four-stroke': '4 temps',
};

/** Every advanced field, by the name it carries on `VehicleInput`. */
export const VEHICLE_TECH_FIELDS = [
  'engineType',
  'drivetrain',
  'fuel',
  'engineCycle',
  'cylinders',
  'powerKw',
  'torqueNm',
  'gearbox',
  'doors',
  'seats',
  'wheelDiameterIn',
] as const;

export type VehicleTechField = (typeof VEHICLE_TECH_FIELDS)[number];

/** Engines that burn a fuel — the only ones with cylinders and a stroke count. */
const BURNS_FUEL: readonly EngineType[] = ['combustion', 'hybrid', 'plugin-hybrid'];
/** Anything that isn't pedalled: it has power, torque and, usually, a gearbox. */
const MOTORISED: readonly EngineType[] = [
  'combustion',
  'hybrid',
  'plugin-hybrid',
  'electric',
  'other',
];

/**
 * Whether a field is worth asking about for this vehicle.
 *
 * Two questions decide it, and both come from what the user already told us:
 * the vehicle's *type* (a motorcycle has no doors) and its *engine type* (an
 * electric motor has no cylinders and burns no fuel). An unset `engineType`
 * hides nothing — the form starts empty, and a blank first field is no reason
 * to withhold the rest.
 *
 * This lives in the domain rather than in each form so the two apps ask the
 * same questions, and so the rules can be tested without rendering anything.
 */
export function isTechFieldRelevant(
  field: VehicleTechField,
  type: VehicleType,
  engineType?: EngineType,
): boolean {
  const burnsFuel = engineType === undefined || BURNS_FUEL.includes(engineType);
  const motorised = engineType === undefined || MOTORISED.includes(engineType);

  switch (field) {
    case 'engineType':
    case 'seats':
      return true;
    // Wheels are the one thing a bicycle, a motorcycle and a car have in
    // common; 'autre' covers trailers and mowers, which have them too, so the
    // question is asked and left unanswered rather than assumed away.
    case 'wheelDiameterIn':
      return true;
    case 'doors':
      return type === 'car';
    case 'drivetrain':
      return type !== 'bicycle';
    case 'fuel':
    case 'engineCycle':
    case 'cylinders':
      return burnsFuel;
    case 'powerKw':
    case 'torqueNm':
      return motorised;
    case 'gearbox':
      return type !== 'bicycle' && motorised;
  }
}

/** The advanced fields to show, in the order a fiche technique reads. */
export function techFieldsFor(type: VehicleType, engineType?: EngineType): VehicleTechField[] {
  return VEHICLE_TECH_FIELDS.filter((field) => isTechFieldRelevant(field, type, engineType));
}
