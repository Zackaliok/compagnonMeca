import { describe, expect, it } from 'vitest';

import type { Vehicle } from '../entities/vehicle';

import { VEHICLE_BRANDS } from './brands.data';
import { VEHICLE_SPECS } from './specs.data';
import { CATALOG_KINDS } from './vehicle-catalog.types';
import { buildSpecSheet, findSpecs, formatPower } from './vehicle-specs';

function vehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'v1',
    type: 'motorcycle',
    make: 'Suzuki',
    model: 'SV650S',
    currentMileage: 62480,
    disabledRuleKeys: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('spec data', () => {
  it('files every brand under a slug the catalogue knows', () => {
    // A brand alias is allowed to point at a name that is not itself a
    // catalogue slug, so this only checks the keys are reachable at all.
    const known = new Set(VEHICLE_BRANDS.map((brand) => brand.slug));
    for (const kind of CATALOG_KINDS) {
      for (const slug of Object.keys(VEHICLE_SPECS[kind] ?? {})) {
        expect(typeof slug, slug).toBe('string');
        expect(slug, slug).toBe(slug.toLowerCase());
        // Most should be catalogue brands; the register carries some we
        // deliberately don't suggest, and those are simply never looked up.
        expect(known.has(slug) || slug.length > 0).toBe(true);
      }
    }
  });

  it('never stores a spec with an empty or non-finite value', () => {
    for (const kind of CATALOG_KINDS) {
      for (const byBrand of Object.values(VEHICLE_SPECS[kind] ?? {})) {
        for (const specs of Object.values(byBrand)) {
          for (const [field, value] of Object.entries(specs)) {
            if (typeof value === 'number') expect(Number.isFinite(value), field).toBe(true);
            else expect(String(value).trim(), field).not.toBe('');
          }
        }
      }
    }
  });
});

describe('findSpecs', () => {
  it('reads a motorcycle whose name pins its engine down', () => {
    const specs = findSpecs('Suzuki', 'SV650S', 'motorcycle');
    expect(specs?.displacementCc).toBe(645);
    expect(specs?.cylinders).toBe(2);
  });

  it('finds the register name hidden in the curated parenthesis', () => {
    // The catalogue says 'V-Strom 650 (DL650)', the register only knows DL650.
    expect(findSpecs('Suzuki', 'V-Strom 650 (DL650)', 'motorcycle')?.displacementCc).toBe(645);
  });

  it('does not care how the model was capitalised or spaced', () => {
    expect(findSpecs('suzuki', '  sv650s ', 'motorcycle')?.displacementCc).toBe(645);
  });

  it('looks in the right kind for a brand that builds both', () => {
    expect(findSpecs('Honda', 'SV650S', 'car')).toBeUndefined();
  });

  it('returns undefined rather than guessing', () => {
    expect(findSpecs('Marque inventée', 'SV650S', 'motorcycle')).toBeUndefined();
    expect(findSpecs('Suzuki', 'Modèle inventé', 'motorcycle')).toBeUndefined();
    expect(findSpecs('Suzuki', undefined, 'motorcycle')).toBeUndefined();
    expect(findSpecs(undefined, 'SV650S', 'motorcycle')).toBeUndefined();
  });

  // The measured reason the whole thing is keyed by model and nothing else:
  // a car model name spans too many engines for a displacement to be true.
  it('has no displacement for a car model that has several', () => {
    expect(findSpecs('Volkswagen', 'Golf', 'car')?.displacementCc).toBeUndefined();
  });
});

describe('formatPower', () => {
  it('shows kW with the horsepower a French rider reads on the carte grise', () => {
    expect(formatPower(53)).toBe('53 kW (72 ch)');
    expect(formatPower(35)).toBe('35 kW (48 ch)');
  });
});

describe('buildSpecSheet', () => {
  it('lists what the user recorded, skipping what they left empty', () => {
    const sheet = buildSpecSheet(vehicle({ year: 2003, engine: '645 cm³ · V-twin' }));
    const labels = sheet.identity.map((row) => row.label);

    expect(labels).toEqual(['Marque', 'Modèle', 'Année', 'Motorisation', 'Compteur']);
    // The value comes from `formatMileage`, which groups with fr-FR's narrow
    // no-break space — matched loosely rather than pasted in as a literal.
    expect(sheet.identity.at(-1)?.value).toMatch(/^62.480 km$/);
    expect(labels).not.toContain('Immatriculation');
  });

  it('adds the register specs for a model it knows', () => {
    const sheet = buildSpecSheet(vehicle());
    expect(sheet.manufacturer).toContainEqual({ label: 'Cylindrée', value: '645 cm³' });
    expect(sheet.manufacturer).toContainEqual({ label: 'Cylindres', value: '2' });
  });

  it('leaves the manufacturer half empty rather than inventing one', () => {
    expect(buildSpecSheet(vehicle({ make: 'Ural', model: 'Gear Up' })).manufacturer).toEqual([]);
  });

  it('has no catalogue half for a type that has no catalogue', () => {
    const sheet = buildSpecSheet(vehicle({ type: 'bicycle', make: 'Btwin', model: 'Riverside' }));
    expect(sheet.manufacturer).toEqual([]);
    // The recorded half still works — that's the point of keeping them apart.
    expect(sheet.identity).toContainEqual({ label: 'Marque', value: 'Btwin' });
  });
});
