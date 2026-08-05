import { describe, expect, it } from 'vitest';

import {
  DRIVETRAINS,
  ENGINE_CYCLES,
  ENGINE_TYPES,
  FUELS,
  GEARBOXES,
  VEHICLE_TECH_FIELDS,
  drivetrainLabels,
  engineCycleLabels,
  engineTypeLabels,
  fuelLabels,
  gearboxLabels,
  isTechFieldRelevant,
  techFieldsFor,
} from './vehicle-tech';

describe('advanced field labels', () => {
  // A key with no label would render as an empty cell on the fiche, which is
  // the one failure mode nobody notices until a user reports a blank line.
  it.each([
    ['engineType', ENGINE_TYPES, engineTypeLabels],
    ['drivetrain', DRIVETRAINS, drivetrainLabels],
    ['fuel', FUELS, fuelLabels],
    ['gearbox', GEARBOXES, gearboxLabels],
    ['engineCycle', ENGINE_CYCLES, engineCycleLabels],
  ])('labels every %s key', (_name, keys, labels: Record<string, string>) => {
    for (const key of keys) expect(labels[key]?.trim()).toBeTruthy();
    expect(Object.keys(labels).sort()).toEqual([...keys].sort());
  });
});

describe('isTechFieldRelevant', () => {
  it('asks about doors on a car and nothing else', () => {
    expect(isTechFieldRelevant('doors', 'car')).toBe(true);
    expect(isTechFieldRelevant('doors', 'motorcycle')).toBe(false);
    expect(isTechFieldRelevant('doors', 'bicycle')).toBe(false);
  });

  it('drops fuel, cylinders and the stroke count once the motor is electric', () => {
    for (const field of ['fuel', 'cylinders', 'engineCycle'] as const) {
      expect(isTechFieldRelevant(field, 'car', 'combustion')).toBe(true);
      expect(isTechFieldRelevant(field, 'car', 'hybrid')).toBe(true);
      expect(isTechFieldRelevant(field, 'car', 'electric')).toBe(false);
    }
    // Power and torque survive it — an electric motor has both.
    expect(isTechFieldRelevant('powerKw', 'car', 'electric')).toBe(true);
    expect(isTechFieldRelevant('torqueNm', 'car', 'electric')).toBe(true);
  });

  it('asks nothing motor-shaped of a bicycle the user called musculaire', () => {
    const fields = techFieldsFor('bicycle', 'muscular');
    expect(fields).not.toContain('fuel');
    expect(fields).not.toContain('gearbox');
    expect(fields).not.toContain('powerKw');
    // What's left is what a bicycle actually has.
    expect(fields).toContain('wheelDiameterIn');
    expect(fields).toContain('seats');
  });

  it('hides nothing while the engine type is still blank', () => {
    // The form opens empty, and an unanswered first question is no reason to
    // withhold the rest.
    expect(techFieldsFor('car')).toEqual([...VEHICLE_TECH_FIELDS]);
  });

  it('keeps the fiche order rather than the order the rules ran in', () => {
    const fields = techFieldsFor('car', 'combustion');
    expect(fields.indexOf('engineType')).toBeLessThan(fields.indexOf('cylinders'));
    expect(fields.indexOf('powerKw')).toBeLessThan(fields.indexOf('torqueNm'));
  });
});
