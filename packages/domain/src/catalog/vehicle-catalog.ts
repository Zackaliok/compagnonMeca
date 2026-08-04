import { VEHICLE_BRANDS } from './brands.data';
import { VEHICLE_MODELS } from './models.data';
import type { CatalogKind, VehicleBrand } from './vehicle-catalog.types';

const EMPTY: readonly string[] = Object.freeze([]);

/**
 * Folds whatever the user typed onto a brand's stable key: trims, lowercases,
 * strips accents and turns every run of punctuation into a single dash.
 * "  CITROËN ", "Citroen" and "citroën" all land on 'citroen', and
 * "Moto Guzzi" / "moto-guzzi" both land on 'moto-guzzi'.
 */
export function toBrandSlug(text: string): string {
  return (
    text
      .toLowerCase()
      // NFD splits an accented letter into letter + combining mark, and \p{M}
      // drops the mark on the next line. Letting the punctuation rule below
      // eat it instead would turn 'citroën' into 'citro-n'.
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );
}

const brandsBySlug = new Map(VEHICLE_BRANDS.map((brand) => [brand.slug, brand]));

/**
 * The brand behind a free-text `make`, or `undefined` if it isn't one we
 * know. This is what lets an edit screen offer model suggestions for a
 * vehicle saved long before the catalogue existed, whose `make` reads
 * "SUZUKI" or "suzuki".
 */
export function findBrand(text: string | undefined | null): VehicleBrand | undefined {
  if (!text) return undefined;
  return brandsBySlug.get(toBrandSlug(text));
}

/** Brands that build this kind, sorted the way a French reader expects. */
export function listBrands(kind: CatalogKind): readonly VehicleBrand[] {
  return VEHICLE_BRANDS.filter((brand) => brand.kinds.includes(kind)).sort((a, b) =>
    a.label.localeCompare(b.label, 'fr'),
  );
}

/** Brand labels only — what a suggestion list actually needs. */
export function listBrandLabels(kind: CatalogKind): readonly string[] {
  return listBrands(kind).map((brand) => brand.label);
}

/**
 * Suggested models for a brand, in the curated popularity order rather than
 * alphabetically: the first thing offered for Renault should be the Clio.
 *
 * `brand` takes either a slug or whatever is in the form's `make` field.
 * An unknown brand, or a known brand with no list yet, gives an empty array
 * — never `undefined`, so callers don't have to guard twice.
 */
export function listModels(brand: string | undefined | null, kind: CatalogKind): readonly string[] {
  const found = findBrand(brand);
  if (!found) return EMPTY;
  return VEHICLE_MODELS[found.slug]?.[kind] ?? EMPTY;
}
