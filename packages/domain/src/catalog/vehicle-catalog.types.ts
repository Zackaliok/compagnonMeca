import type { VehicleType } from '../entities/vehicle-type';

/**
 * The two vehicle types the catalogue covers. Bicycles and "autre" keep the
 * plain free-text fields: there is no meaningful closed list of bicycle
 * makes, and "autre" is by definition whatever didn't fit.
 */
export const CATALOG_KINDS = ['car', 'motorcycle'] as const;

export type CatalogKind = Extract<VehicleType, (typeof CATALOG_KINDS)[number]>;

export interface VehicleBrand {
  /**
   * Stable key, never shown: 'moto-guzzi'. It's what `models.data.ts` is
   * keyed by, and what `toBrandSlug` produces from whatever the user typed —
   * so it survives "SUZUKI", "suzuki " and "Citroen" all meaning the same
   * brand.
   */
  slug: string;
  /** What the user sees, and what lands in `Vehicle.make`: 'Moto Guzzi'. */
  label: string;
  /**
   * A brand can build both — Honda, BMW, Peugeot and Suzuki all do. Keeping
   * it a list is what stops a Civic showing up under a motorcycle.
   */
  kinds: readonly CatalogKind[];
}

/** Model names per brand slug, then per kind. See `models.data.ts`. */
export type VehicleModelsByBrand = Readonly<
  Record<string, Partial<Record<CatalogKind, readonly string[]>>>
>;

/**
 * What the register agrees on for a model, in the register's own units.
 *
 * Every field is optional and for one reason: it's only here when a single
 * value covered the overwhelming majority of that model's fleet. A V-twin
 * always has two cylinders so `cylinders` is there; a Golf's displacement
 * ranges from 999 to 1984 cm³ so `displacementCc` is not, for any Golf.
 * Absent means "the model name doesn't determine it", never "unknown".
 */
export interface ModelSpecs {
  /** cm³ */
  displacementCc?: number;
  cylinders?: number;
  /**
   * kW — French spec sheets show ch alongside, see `formatPower`.
   * Motorcycles only: it's derived from the register's power-to-weight ratio,
   * which is a two-wheeler regulatory field. See `build-vehicle-specs.mjs`.
   */
  powerKw?: number;
  /** kg, à vide */
  kerbWeightKg?: number;
  /** cm */
  wheelbaseCm?: number;
  seats?: number;
  doors?: number;
  /** European vehicle category: 'L3e' for a big motorcycle, 'M1' for a car. */
  euCategory?: string;
}

/** Specs by kind, then brand slug, then normalised model key. `specs.data.ts`. */
export type VehicleSpecsData = Readonly<
  Record<CatalogKind, Readonly<Record<string, Readonly<Record<string, ModelSpecs>>>>>
>;
