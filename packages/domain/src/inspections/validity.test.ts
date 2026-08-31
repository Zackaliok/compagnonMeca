import { describe, expect, it } from 'vitest';

import type { TechnicalInspection } from '../entities/technical-inspection';
import type { InspectionDefect } from '../schemas/technical-inspection.schema';

import { inspectionStanding, suggestCounterVisitBefore, suggestValidUntil } from './validity';

function inspection(overrides: Partial<TechnicalInspection> = {}): TechnicalInspection {
  return {
    id: 'inspection-1',
    vehicleId: 'vehicle-1',
    date: '2026-03-12',
    kind: 'periodic',
    result: 'pass',
    mileage: 62480,
    defects: [],
    attachments: [],
    createdAt: '2026-03-12T10:00:00.000Z',
    updatedAt: '2026-03-12T10:00:00.000Z',
    ...overrides,
  };
}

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

describe('suggestValidUntil', () => {
  it('gives a car two years and a motorcycle three', () => {
    const common = { kind: 'periodic', result: 'pass', date: '2026-03-12' } as const;

    expect(suggestValidUntil({ ...common, vehicleType: 'car' })).toBe('2028-03-12');
    expect(suggestValidUntil({ ...common, vehicleType: 'motorcycle' })).toBe('2029-03-12');
  });

  it('gives nothing when the vehicle did not pass', () => {
    expect(
      suggestValidUntil({
        vehicleType: 'car',
        kind: 'periodic',
        result: 'major-failure',
        date: '2026-03-12',
      }),
    ).toBeUndefined();
  });

  it('gives nothing for a voluntary visit, which puts nobody in order', () => {
    expect(
      suggestValidUntil({
        vehicleType: 'car',
        kind: 'voluntary',
        result: 'pass',
        date: '2026-03-12',
      }),
    ).toBeUndefined();
  });

  it('counts a passed contre-visite from the périodique it validates', () => {
    // Repassing in May doesn't buy two years from May: the period runs
    // from the March visit that sent the vehicle back.
    expect(
      suggestValidUntil({
        vehicleType: 'car',
        kind: 'counter-visit',
        result: 'pass',
        date: '2026-05-04',
        periodicDate: '2026-03-12',
      }),
    ).toBe('2028-03-12');
  });

  it('falls back to its own date when the périodique is unknown', () => {
    expect(
      suggestValidUntil({
        vehicleType: 'car',
        kind: 'counter-visit',
        result: 'pass',
        date: '2026-05-04',
      }),
    ).toBe('2028-05-04');
  });
});

describe('suggestCounterVisitBefore', () => {
  it('is two months after an unfavourable result', () => {
    expect(suggestCounterVisitBefore('major-failure', '2026-03-12')).toBe('2026-05-12');
    expect(suggestCounterVisitBefore('critical-failure', '2026-12-31')).toBe('2027-02-28');
  });

  it('is nothing at all after a favourable one', () => {
    expect(suggestCounterVisitBefore('pass', '2026-03-12')).toBeUndefined();
  });
});

describe('inspectionStanding', () => {
  it('reports a vehicle with no inspection at all', () => {
    expect(inspectionStanding([], '2026-06-01')).toEqual({ status: 'none', outstandingDefects: 0 });
  });

  it('is valid while the échéance is far off', () => {
    const standing = inspectionStanding([inspection({ validUntil: '2028-03-12' })], '2026-06-01');

    expect(standing.status).toBe('valid');
    expect(standing.daysRemaining).toBeGreaterThan(600);
  });

  it('warns as the échéance approaches', () => {
    expect(
      inspectionStanding([inspection({ validUntil: '2026-07-15' })], '2026-06-01').status,
    ).toBe('due-soon');
  });

  it('reports an expired contrôle', () => {
    const standing = inspectionStanding([inspection({ validUntil: '2026-05-01' })], '2026-06-01');

    expect(standing.status).toBe('expired');
    expect(standing.daysRemaining).toBe(-31);
  });

  it('stays valid, without a date, when the PV carried no échéance', () => {
    const standing = inspectionStanding([inspection()], '2026-06-01');

    expect(standing.status).toBe('valid');
    expect(standing.deadline).toBeUndefined();
  });

  it('asks for a contre-visite after an unfavourable result', () => {
    const standing = inspectionStanding(
      [inspection({ result: 'major-failure', counterVisitBefore: '2026-05-12' })],
      '2026-04-20',
    );

    expect(standing.status).toBe('counter-visit-due');
    expect(standing.deadline).toBe('2026-05-12');
  });

  it('reports a contre-visite whose deadline has passed', () => {
    expect(
      inspectionStanding(
        [inspection({ result: 'critical-failure', counterVisitBefore: '2026-05-12' })],
        '2026-06-01',
      ).status,
    ).toBe('counter-visit-overdue');
  });

  it('lets the contre-visite lift the refusal it answers', () => {
    const standing = inspectionStanding(
      [
        inspection({ id: 'periodic', result: 'major-failure', counterVisitBefore: '2026-05-12' }),
        inspection({
          id: 'counter-visit',
          date: '2026-04-28',
          kind: 'counter-visit',
          validUntil: '2028-03-12',
        }),
      ],
      '2026-06-01',
    );

    expect(standing.status).toBe('valid');
    expect(standing.latest?.id).toBe('counter-visit');
  });

  it('ignores a visite volontaire, which changes nothing to the situation', () => {
    const standing = inspectionStanding(
      [
        inspection({ id: 'periodic', validUntil: '2026-05-01' }),
        inspection({ id: 'before-sale', date: '2026-05-20', kind: 'voluntary' }),
      ],
      '2026-06-01',
    );

    expect(standing.status).toBe('expired');
    expect(standing.latest?.id).toBe('periodic');
  });

  it('counts what is left to repair, mineures excluded', () => {
    const standing = inspectionStanding(
      [
        inspection({
          result: 'major-failure',
          counterVisitBefore: '2026-05-12',
          defects: [
            defect({ id: 'a', severity: 'critical' }),
            defect({ id: 'b', severity: 'major', repaired: true }),
            defect({ id: 'c', severity: 'major' }),
            defect({ id: 'd', severity: 'minor' }),
          ],
        }),
      ],
      '2026-04-20',
    );

    expect(standing.outstandingDefects).toBe(2);
  });
});
