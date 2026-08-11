import { describe, expect, it } from 'vitest';

import type { InspectionDefect } from '../schemas/technical-inspection.schema';

import {
  countDefectsBySeverity,
  groupDefectsByCategory,
  outstandingDefects,
  sortDefectsBySeverity,
} from './defects';

function defect(overrides: Partial<InspectionDefect> = {}): InspectionDefect {
  return {
    id: 'defect-1',
    category: 'braking',
    severity: 'major',
    label: 'Disque avant rayé',
    repaired: false,
    ...overrides,
  };
}

describe('countDefectsBySeverity', () => {
  it('counts each gravité, zeros included', () => {
    expect(countDefectsBySeverity([defect(), defect({ id: 'b', severity: 'minor' })])).toEqual({
      minor: 1,
      major: 1,
      critical: 0,
    });
  });
});

describe('outstandingDefects', () => {
  it('keeps only the majeures and critiques still to repair', () => {
    const remaining = outstandingDefects([
      defect({ id: 'a', severity: 'critical' }),
      defect({ id: 'b', repaired: true }),
      defect({ id: 'c', severity: 'minor' }),
    ]);

    expect(remaining.map((entry) => entry.id)).toEqual(['a']);
  });
});

describe('groupDefectsByCategory', () => {
  it('groups in the order of the procès-verbal and drops the empty functions', () => {
    const groups = groupDefectsByCategory([
      defect({ id: 'a', category: 'lighting' }),
      defect({ id: 'b', category: 'identification' }),
      defect({ id: 'c', category: 'lighting' }),
    ]);

    expect(groups.map((group) => group.category)).toEqual(['identification', 'lighting']);
    expect(groups[1]?.defects.map((entry) => entry.id)).toEqual(['a', 'c']);
  });
});

describe('sortDefectsBySeverity', () => {
  it('puts the worst first', () => {
    const sorted = sortDefectsBySeverity([
      defect({ id: 'minor', severity: 'minor' }),
      defect({ id: 'major' }),
      defect({ id: 'critical', severity: 'critical' }),
    ]);

    expect(sorted.map((entry) => entry.id)).toEqual(['critical', 'major', 'minor']);
  });
});
