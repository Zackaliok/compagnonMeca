import type { Vehicle } from '../entities/vehicle';
import { formatMileage } from '../logic/format';

import { VEHICLE_SPECS } from './specs.data';
import { findBrand, toBrandSlug } from './vehicle-catalog';
import type { CatalogKind, ModelSpecs } from './vehicle-catalog.types';

/**
 * Brands whose slug in `brands.data.ts` isn't what the register calls them,
 * so the spec lookup would miss. Kept tiny on purpose — every entry is a
 * place where our naming and the register's disagree, not a general escape
 * hatch.
 */
const BRAND_ALIASES: Readonly<Record<string, string>> = {
  // The register files scooters and motorcycles alike under plain 'PEUGEOT'.
  'peugeot-motocycles': 'peugeot',
};

/**
 * Model keys a curated name could be filed under in the register.
 *
 * The curated names are commercial ('V-Strom 650 (DL650)'), the register's are
 * homologation designations ('DL650'), and the parenthesis in the catalogue is
 * exactly where that second name was written down. So: the whole string, the
 * part before the parenthesis, and the part inside it.
 */
function candidateKeys(model: string): string[] {
  const keys = [toBrandSlug(model)];
  const parenthesised = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(model);
  if (parenthesised) {
    keys.push(toBrandSlug(parenthesised[1] ?? ''), toBrandSlug(parenthesised[2] ?? ''));
  }
  // 'GSX-R750' and 'GSXR750' are the same bike written two ways, and the
  // register is not consistent about the dash.
  return [...new Set(keys.flatMap((key) => [key, key.replaceAll('-', '')]))].filter(Boolean);
}

/**
 * Manufacturer specs for a vehicle, or `undefined` when the register has
 * nothing it agrees on — which is the normal outcome for most cars, since a
 * model name there doesn't determine an engine.
 */
export function findSpecs(
  make: string | undefined | null,
  model: string | undefined | null,
  kind: CatalogKind,
): ModelSpecs | undefined {
  if (!model) return undefined;
  const brand = findBrand(make);
  if (!brand) return undefined;

  const index = brandIndex(kind, BRAND_ALIASES[brand.slug] ?? brand.slug);
  if (!index) return undefined;

  for (const key of candidateKeys(model)) {
    const hit = index.get(key);
    if (hit) return hit;
  }
  return undefined;
}

/**
 * Per-brand lookup holding each model under both its own key and its
 * dash-free form, built once. Squashing only the query wouldn't be enough:
 * the register writes 'GSX-R750' and a user may well type 'GSXR750', so both
 * sides have to meet in the middle.
 */
const indexCache = new Map<string, Map<string, ModelSpecs> | undefined>();

function brandIndex(kind: CatalogKind, brandSlug: string) {
  const cacheKey = `${kind}/${brandSlug}`;
  if (!indexCache.has(cacheKey)) {
    const byBrand = VEHICLE_SPECS[kind]?.[brandSlug];
    indexCache.set(
      cacheKey,
      byBrand &&
        new Map(
          Object.entries(byBrand).flatMap(([key, specs]) => [
            [key, specs] as const,
            [key.replaceAll('-', ''), specs] as const,
          ]),
        ),
    );
  }
  return indexCache.get(cacheKey);
}

/** One line of the fiche. */
export interface SpecSheetRow {
  label: string;
  value: string;
}

export interface SpecSheet {
  /** What the user wrote down about this particular vehicle. */
  identity: SpecSheetRow[];
  /**
   * What the register says about the model, identical for every example of
   * it. Empty when the model doesn't pin its own mechanics down.
   */
  manufacturer: SpecSheetRow[];
}

const numberFormatter = new Intl.NumberFormat('fr-FR');

/** kW is what the register stores; ch is what the carte grise and the rider say. */
export function formatPower(kw: number): string {
  return `${numberFormatter.format(kw)} kW (${Math.round(kw * 1.35962)} ch)`;
}

function push(rows: SpecSheetRow[], label: string, value: string | undefined | null) {
  if (value) rows.push({ label, value });
}

/**
 * The two halves of a fiche technique: the vehicle as recorded, and the model
 * as the register describes it.
 *
 * They are kept apart rather than merged because they answer to different
 * things. A wrong `engine` is the user's to fix in the form; a wrong
 * displacement is the catalogue's, and no amount of editing this vehicle will
 * change it.
 */
export function buildSpecSheet(vehicle: Vehicle): SpecSheet {
  const identity: SpecSheetRow[] = [];
  push(identity, 'Marque', vehicle.make);
  push(identity, 'Modèle', vehicle.model);
  push(identity, 'Année', vehicle.year?.toString());
  push(identity, 'Immatriculation', vehicle.registration);
  push(identity, 'Motorisation', vehicle.engine);
  push(identity, 'Huile', vehicle.oilGrade);
  push(identity, 'Compteur', formatMileage(vehicle.currentMileage));

  const manufacturer: SpecSheetRow[] = [];
  const kind = vehicle.type === 'car' || vehicle.type === 'motorcycle' ? vehicle.type : undefined;
  const specs = kind ? findSpecs(vehicle.make, vehicle.model, kind) : undefined;

  if (specs) {
    push(
      manufacturer,
      'Cylindrée',
      specs.displacementCc ? `${numberFormatter.format(specs.displacementCc)} cm³` : undefined,
    );
    push(manufacturer, 'Cylindres', specs.cylinders?.toString());
    push(manufacturer, 'Puissance', specs.powerKw ? formatPower(specs.powerKw) : undefined);
    push(
      manufacturer,
      'Masse à vide',
      specs.kerbWeightKg ? `${numberFormatter.format(specs.kerbWeightKg)} kg` : undefined,
    );
    push(
      manufacturer,
      'Empattement',
      specs.wheelbaseCm ? `${numberFormatter.format(specs.wheelbaseCm)} cm` : undefined,
    );
    push(manufacturer, 'Places', specs.seats?.toString());
    push(manufacturer, 'Portes', specs.doors?.toString());
    push(manufacturer, 'Catégorie européenne', specs.euCategory);
  }

  return { identity, manufacturer };
}
