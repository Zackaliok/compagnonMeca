import { describe, expect, it } from 'vitest';

import { VEHICLE_TYPES } from '../entities/vehicle-type';

import {
  describeInterval,
  findRule,
  matchesRule,
  normalizeTitle,
  rulesForVehicleType,
} from './suggestion-rules';

describe('the rule catalogue', () => {
  it('covers every vehicle type', () => {
    for (const type of VEHICLE_TYPES) {
      expect(rulesForVehicleType(type).length).toBeGreaterThan(0);
    }
  });

  it('uses keys that are unique within a vehicle type', () => {
    for (const type of VEHICLE_TYPES) {
      const keys = rulesForVehicleType(type).map((rule) => rule.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('gives every rule at least one interval to project from', () => {
    for (const type of VEHICLE_TYPES) {
      for (const rule of rulesForVehicleType(type)) {
        expect(rule.intervalKm ?? rule.intervalMonths).toBeDefined();
      }
    }
  });

  it('finds a rule by key, and nothing for an unknown one', () => {
    expect(findRule('motorcycle', 'oil-change')?.intervalKm).toBe(6000);
    expect(findRule('motorcycle', 'timing-belt')).toBe(undefined);
  });
});

describe('normalizeTitle', () => {
  it('strips accents, case and punctuation', () => {
    expect(normalizeTitle('Filtre à Air (neuf)')).toBe(' filtre a air neuf ');
  });
});

describe('matchesRule', () => {
  const rule = (type: Parameters<typeof findRule>[0], key: string) => {
    const found = findRule(type, key);
    if (!found) throw new Error(`missing rule ${key}`);
    return found;
  };

  it.each([
    ['Vidange', 'oil-change', true],
    ['vidange + filtre à huile', 'oil-change', true],
    ['Filtre à air', 'oil-change', false],
    ['Plaquettes avant', 'brake-pads', true],
    ['Plaquette arrière', 'brake-pads', true],
  ])('matches "%s" against %s: %s', (title, key, expected) => {
    expect(matchesRule(rule('motorcycle', key), title)).toBe(expected);
  });

  it('does not let a brake fluid bleed count as a pad change', () => {
    expect(matchesRule(rule('motorcycle', 'brake-pads'), 'Purge du liquide de frein')).toBe(false);
    expect(matchesRule(rule('motorcycle', 'brake-fluid'), 'Purge du liquide de frein')).toBe(true);
  });

  it('does not let an air filter count as an oil filter', () => {
    expect(matchesRule(rule('car', 'oil-change'), "Filtre à air et filtre d'habitacle")).toBe(
      false,
    );
  });
});

describe('describeInterval', () => {
  // The thousands separator fr-FR uses is U+202F, a narrow no-break
  // space — the same one `formatMileage` already produces elsewhere.
  it('says both terms when there are two', () => {
    expect(
      describeInterval({
        key: 'x',
        label: 'x',
        intervalKm: 6000,
        intervalMonths: 12,
        keywords: [],
      }),
    ).toBe('Tous les 6 000 km ou 1 an');
  });

  it('says only the one there is', () => {
    expect(describeInterval({ key: 'x', label: 'x', intervalMonths: 24, keywords: [] })).toBe(
      'Tous les 2 ans',
    );
    expect(describeInterval({ key: 'x', label: 'x', intervalKm: 1000, keywords: [] })).toBe(
      'Tous les 1 000 km',
    );
  });

  it('keeps a non-round number of months in months', () => {
    expect(describeInterval({ key: 'x', label: 'x', intervalMonths: 2, keywords: [] })).toBe(
      'Tous les 2 mois',
    );
  });
});
