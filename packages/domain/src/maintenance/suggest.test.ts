import { describe, expect, it } from 'vitest';

import { suggestMaintenance } from './suggest';
import { rulesForVehicleType } from './suggestion-rules';
import { makeRecord, makeVehicle } from './test-fixtures';

const today = '2026-08-01';

function suggestionFor(key: string, options: Parameters<typeof suggestMaintenance>[0]) {
  const found = suggestMaintenance(options).find((suggestion) => suggestion.ruleKey === key);
  if (!found) throw new Error(`no suggestion for ${key}`);
  return found;
}

describe('suggestMaintenance', () => {
  it('projects one occurrence of every rule of the vehicle type', () => {
    const vehicle = makeVehicle({ type: 'car' });
    const suggestions = suggestMaintenance({ vehicle, records: [], today });

    expect(suggestions.map((suggestion) => suggestion.ruleKey).sort()).toEqual(
      rulesForVehicleType('car')
        .map((rule) => rule.key)
        .sort(),
    );
  });

  it('returns them soonest first', () => {
    const dates = suggestMaintenance({ vehicle: makeVehicle(), records: [], today }).map(
      (suggestion) => suggestion.dueDate,
    );

    expect(dates).toEqual([...dates].sort());
  });

  it('anchors on the last record of that kind', () => {
    const vehicle = makeVehicle({ currentMileage: 32000, updatedAt: '2026-08-01T09:00:00.000Z' });
    const records = [
      makeRecord({ id: 'old', date: '2024-06-01', mileageAtService: 20000, title: 'Vidange' }),
      makeRecord({ id: 'recent', date: '2026-02-15', mileageAtService: 30000, title: 'Vidange' }),
    ];

    const suggestion = suggestionFor('oil-change', { vehicle, records, today });

    expect(suggestion.anchorRecordId).toBe('recent');
    // 30 000 km at the last vidange + 6 000 km of interval.
    expect(suggestion.dueMileage).toBe(36000);
    expect(suggestion.reason).toContain('15 février 2026');
  });

  it('takes whichever of the two terms falls first', () => {
    // Barely ridden: 12 months will come round long before 6 000 km.
    const vehicle = makeVehicle({ currentMileage: 30100, updatedAt: '2026-08-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2026-02-15', mileageAtService: 30000, title: 'Vidange' })];

    expect(suggestionFor('oil-change', { vehicle, records, today }).dueDate).toBe('2027-02-15');
  });

  it('puts an entretien long overdue in the past rather than hiding it', () => {
    const vehicle = makeVehicle({ currentMileage: 60000, updatedAt: '2026-08-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2021-03-01', mileageAtService: 20000, title: 'Vidange' })];

    const suggestion = suggestionFor('oil-change', { vehicle, records, today });

    expect(suggestion.dueDate < today).toBe(true);
  });

  it('falls back to the day the vehicle was added when nothing was ever recorded', () => {
    const vehicle = makeVehicle({ type: 'car', createdAt: '2026-03-10T09:00:00.000Z' });

    const suggestion = suggestionFor('technical-inspection', { vehicle, records: [], today });

    // Contrôle technique: 24 months, no km term.
    expect(suggestion.dueDate).toBe('2028-03-10');
    expect(suggestion.anchorRecordId).toBe(undefined);
    expect(suggestion.reason).toContain('jamais enregistré');
  });

  it('ignores records belonging to another rule', () => {
    const vehicle = makeVehicle({ type: 'car' });
    const records = [makeRecord({ title: 'Filtre à air', date: '2026-05-01' })];

    expect(suggestionFor('oil-change', { vehicle, records, today }).anchorRecordId).toBe(undefined);
    expect(suggestionFor('air-filter', { vehicle, records, today }).anchorRecordId).toBe(
      'record-1',
    );
  });
});
