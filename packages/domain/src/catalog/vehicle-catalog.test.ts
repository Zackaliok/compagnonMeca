import { describe, expect, it } from 'vitest';

import { VEHICLE_BRANDS } from './brands.data';
import { VEHICLE_MODELS } from './models.data';
import { findBrand, listBrandLabels, listBrands, listModels, toBrandSlug } from './vehicle-catalog';
import { CATALOG_KINDS, type CatalogKind } from './vehicle-catalog.types';

describe('brand data', () => {
  it('has no duplicate slugs', () => {
    const slugs = VEHICLE_BRANDS.map((brand) => brand.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('gives every brand a label and at least one kind', () => {
    for (const brand of VEHICLE_BRANDS) {
      expect(brand.label.trim(), brand.slug).not.toBe('');
      expect(brand.kinds.length, brand.slug).toBeGreaterThan(0);
    }
  });

  // The slug is what `toBrandSlug` has to produce from the label, otherwise
  // typing a brand's own name would fail to find it.
  it('keeps each slug consistent with its label', () => {
    for (const brand of VEHICLE_BRANDS) {
      expect(toBrandSlug(brand.label), brand.label).toBe(brand.slug);
    }
  });
});

describe('model data', () => {
  it('only keys models by a known brand slug', () => {
    for (const slug of Object.keys(VEHICLE_MODELS)) {
      expect(
        VEHICLE_BRANDS.some((brand) => brand.slug === slug),
        slug,
      ).toBe(true);
    }
  });

  it('only lists models for a kind the brand actually builds', () => {
    for (const [slug, byKind] of Object.entries(VEHICLE_MODELS)) {
      const brand = VEHICLE_BRANDS.find((candidate) => candidate.slug === slug);
      for (const kind of Object.keys(byKind) as CatalogKind[]) {
        expect(brand?.kinds.includes(kind), `${slug}/${kind}`).toBe(true);
      }
    }
  });

  it('has no duplicate or empty model names', () => {
    for (const [slug, byKind] of Object.entries(VEHICLE_MODELS)) {
      for (const kind of CATALOG_KINDS) {
        const models = byKind[kind];
        if (!models) continue;
        expect(new Set(models).size, `${slug}/${kind}`).toBe(models.length);
        expect(
          models.every((model) => model.trim() !== ''),
          `${slug}/${kind}`,
        ).toBe(true);
      }
    }
  });
});

describe('toBrandSlug', () => {
  it('folds case, surrounding space and punctuation', () => {
    expect(toBrandSlug('  SUZUKI ')).toBe('suzuki');
    expect(toBrandSlug('Moto Guzzi')).toBe('moto-guzzi');
    expect(toBrandSlug('moto-guzzi')).toBe('moto-guzzi');
    expect(toBrandSlug('Harley-Davidson')).toBe('harley-davidson');
    expect(toBrandSlug('Lynk & Co')).toBe('lynk-co');
  });

  // The accent is dropped, not turned into a separator — 'citro-n' would
  // match nothing.
  it('strips accents rather than splitting on them', () => {
    expect(toBrandSlug('Citroën')).toBe('citroen');
    expect(toBrandSlug('CITROEN')).toBe('citroen');
    expect(toBrandSlug('Škoda')).toBe('skoda');
    expect(toBrandSlug('Zündapp')).toBe('zundapp');
  });
});

describe('findBrand', () => {
  it('recognises a brand however it was typed', () => {
    expect(findBrand('suzuki')?.label).toBe('Suzuki');
    expect(findBrand('SUZUKI ')?.label).toBe('Suzuki');
    expect(findBrand('moto guzzi')?.label).toBe('Moto Guzzi');
    expect(findBrand('citroen')?.label).toBe('Citroën');
  });

  it('returns undefined for anything else', () => {
    expect(findBrand('Marque inventée')).toBeUndefined();
    expect(findBrand('')).toBeUndefined();
    expect(findBrand(undefined)).toBeUndefined();
  });
});

describe('listBrands', () => {
  it('only returns brands that build the requested kind', () => {
    const motorcycleLabels = listBrandLabels('motorcycle');
    expect(motorcycleLabels).toContain('Suzuki');
    expect(motorcycleLabels).toContain('Ducati');
    expect(motorcycleLabels).not.toContain('Renault');

    const carLabels = listBrandLabels('car');
    expect(carLabels).toContain('Renault');
    expect(carLabels).not.toContain('Ducati');
  });

  it('lists a dual-kind brand under both', () => {
    expect(listBrandLabels('car')).toContain('Honda');
    expect(listBrandLabels('motorcycle')).toContain('Honda');
  });

  it('sorts with French collation', () => {
    const labels = listBrandLabels('car');
    expect([...labels].sort((a, b) => a.localeCompare(b, 'fr'))).toEqual(labels);
  });

  it('does not let a caller mutate the shared data', () => {
    const first = listBrands('car');
    first.slice().reverse();
    expect(listBrands('car')[0]).toEqual(first[0]);
  });
});

describe('listModels', () => {
  it('suggests the models of the brand that was typed', () => {
    expect(listModels('Suzuki', 'motorcycle')).toContain('SV650S');
    expect(listModels('Renault', 'car')).toContain('Clio');
    expect(listModels('Citroën', 'car')).toContain('C3');
  });

  // What an edit screen hits: the vehicle was saved before the catalogue
  // existed, so `make` is whatever the user typed back then.
  it('works from a free-text make', () => {
    expect(listModels('  suzuki', 'motorcycle')).toContain('SV650S');
  });

  it('keeps a dual-kind brand’s lists apart', () => {
    expect(listModels('Honda', 'car')).toContain('Civic');
    expect(listModels('Honda', 'car')).not.toContain('CB500F');
    expect(listModels('Honda', 'motorcycle')).toContain('CB500F');
    expect(listModels('Honda', 'motorcycle')).not.toContain('Civic');
  });

  it('returns an empty list rather than undefined when it knows nothing', () => {
    expect(listModels('Marque inventée', 'car')).toEqual([]);
    expect(listModels(undefined, 'car')).toEqual([]);
    // A known brand with no curated list yet: still an array.
    expect(listModels('Ariel', 'motorcycle')).toEqual([]);
  });

  it('offers the most likely model first', () => {
    expect(listModels('Renault', 'car')[0]).toBe('Clio');
    expect(listModels('Volkswagen', 'car')[0]).toBe('Polo');
  });
});
