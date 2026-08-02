import { describe, expect, it } from 'vitest';

import { planMilestones } from './reconcile';
import { suggestMaintenance } from './suggest';
import { makeRecord, makeReminder, makeVehicle } from './test-fixtures';

const today = '2026-08-01';

/** The milestone the engine would create for `ruleKey`, as if already stored. */
function storedMilestoneFor(
  ruleKey: string,
  options: Parameters<typeof suggestMaintenance>[0],
  overrides: Parameters<typeof makeReminder>[0] = {},
) {
  const suggestion = suggestMaintenance(options).find((item) => item.ruleKey === ruleKey);
  if (!suggestion) throw new Error(`no suggestion for ${ruleKey}`);
  return makeReminder({
    id: `stored-${ruleKey}`,
    ruleKey,
    title: suggestion.title,
    description: suggestion.reason,
    dueDate: suggestion.dueDate,
    dueMileage: suggestion.dueMileage,
    anchorRecordId: suggestion.anchorRecordId,
    ...overrides,
  });
}

describe('planMilestones', () => {
  it('creates the milestones due within the horizon, and only those', () => {
    const vehicle = makeVehicle({ type: 'car' });
    const plan = planMilestones({ vehicle, records: [], reminders: [], today });

    expect(plan.toCreate.length).toBeGreaterThan(0);
    for (const created of plan.toCreate) {
      expect(created.kind).toBe('milestone');
      expect(created.status).toBe('pending');
      expect(created.dueDate <= '2027-08-01').toBe(true);
    }
    // A courroie de distribution ten years out is true and useless.
    expect(plan.toCreate.map((created) => created.ruleKey)).not.toContain('timing-belt');
  });

  it('always materializes an overdue milestone, however far past it is', () => {
    const vehicle = makeVehicle({ currentMileage: 60000, updatedAt: '2026-08-01T09:00:00.000Z' });
    const records = [makeRecord({ date: '2019-01-01', mileageAtService: 10000, title: 'Vidange' })];

    const plan = planMilestones({ vehicle, records, reminders: [], today });
    const created = plan.toCreate.find((item) => item.ruleKey === 'oil-change');

    expect(created?.dueDate && created.dueDate < today).toBe(true);
  });

  it('leaves a pending milestone alone while its anchor holds', () => {
    const vehicle = makeVehicle();
    const records = [makeRecord({ title: 'Vidange', date: '2026-02-15' })];
    const options = { vehicle, records, today };
    // Slid twice by the weekly roll-over: none of that may be recomputed away.
    const stored = storedMilestoneFor('oil-change', options, {
      dueDate: '2026-09-15',
      postponedCount: 2,
    });

    const plan = planMilestones({ ...options, reminders: [stored] });

    expect(plan.toDelete).not.toContain(stored.id);
    expect(plan.toCreate.map((item) => item.ruleKey)).not.toContain('oil-change');
    expect(plan.toUpdate).toEqual([]);
  });

  it('replaces a milestone once the entretien it asked for is recorded', () => {
    const vehicle = makeVehicle();
    const before = { vehicle, records: [], today };
    const stored = storedMilestoneFor('oil-change', before);

    const records = [makeRecord({ id: 'fresh', title: 'Vidange', date: '2026-07-20' })];
    const plan = planMilestones({ vehicle, records, reminders: [stored], today });

    expect(plan.toDelete).toContain(stored.id);
    const replacement = plan.toCreate.find((item) => item.ruleKey === 'oil-change');
    expect(replacement?.anchorRecordId).toBe('fresh');
    // Re-anchored on the new record: 30 000 km at the vidange + 6 000 of
    // interval, which at this vehicle's pace lands before the 12-month term.
    expect(replacement?.dueMileage).toBe(36000);
    expect(replacement?.dueDate).toBe('2026-09-01');
  });

  it('drops a validated milestone and projects the next one', () => {
    const vehicle = makeVehicle();
    const records = [makeRecord({ title: 'Vidange', date: '2026-02-15' })];
    const options = { vehicle, records, today };
    const stored = storedMilestoneFor('oil-change', options, { status: 'done' });

    const plan = planMilestones({ ...options, reminders: [stored] });

    expect(plan.toDelete).toContain(stored.id);
  });

  it('does not recreate a dismissed milestone', () => {
    const vehicle = makeVehicle();
    const options = { vehicle, records: [], today };
    const stored = storedMilestoneFor('oil-change', options, { status: 'dismissed' });

    const plan = planMilestones({ ...options, reminders: [stored] });

    expect(plan.toDelete).not.toContain(stored.id);
    expect(plan.toCreate.map((item) => item.ruleKey)).not.toContain('oil-change');
  });

  it('brings a dismissed milestone back once that entretien is actually done', () => {
    const vehicle = makeVehicle();
    const options = { vehicle, records: [], today };
    const stored = storedMilestoneFor('oil-change', options, { status: 'dismissed' });

    const records = [makeRecord({ id: 'fresh', title: 'Vidange', date: '2026-07-20' })];
    const plan = planMilestones({ vehicle, records, reminders: [stored], today });

    expect(plan.toDelete).toContain(stored.id);
    expect(plan.toCreate.map((item) => item.ruleKey)).toContain('oil-change');
  });

  it('refreshes the wording of a milestone when the catalogue changes', () => {
    const vehicle = makeVehicle();
    const options = { vehicle, records: [], today };
    const stored = storedMilestoneFor('oil-change', options, { title: 'Ancien libellé' });

    const plan = planMilestones({ ...options, reminders: [stored] });

    expect(plan.toUpdate).toHaveLength(1);
    expect(plan.toUpdate[0]?.input.title).toBe('Vidange + filtre à huile');
    // Its date is the roll-over's business, not the catalogue's.
    expect(plan.toUpdate[0]?.input.dueDate).toBe(stored.dueDate);
  });

  it('deletes milestones a change of vehicle type left behind', () => {
    const vehicle = makeVehicle({ type: 'bicycle' });
    const stored = makeReminder({ id: 'orphan', ruleKey: 'valve-clearance' });

    const plan = planMilestones({ vehicle, records: [], reminders: [stored], today });

    expect(plan.toDelete).toContain('orphan');
  });

  it('deletes a duplicate milestone for the same rule', () => {
    const vehicle = makeVehicle();
    const options = { vehicle, records: [], today };
    const first = storedMilestoneFor('oil-change', options, { id: 'first' });
    const duplicate = storedMilestoneFor('oil-change', options, { id: 'duplicate' });

    const plan = planMilestones({ ...options, reminders: [first, duplicate] });

    expect(plan.toDelete).toEqual(['duplicate']);
  });

  it('projects nothing from a rule the user switched off', () => {
    const vehicle = makeVehicle({ disabledRuleKeys: ['oil-change'] });

    const plan = planMilestones({ vehicle, records: [], reminders: [], today });

    expect(plan.toCreate.map((item) => item.ruleKey)).not.toContain('oil-change');
    expect(plan.toCreate.length).toBeGreaterThan(0);
  });

  it('clears out milestones a rule left behind when it is switched off', () => {
    const vehicle = makeVehicle();
    const stored = storedMilestoneFor('oil-change', { vehicle, records: [], today });

    const plan = planMilestones({
      vehicle: makeVehicle({ disabledRuleKeys: ['oil-change'] }),
      records: [],
      reminders: [stored],
      today,
    });

    expect(plan.toDelete).toContain(stored.id);
    expect(plan.toCreate.map((item) => item.ruleKey)).not.toContain('oil-change');
  });

  it('never touches user-planned entretiens', () => {
    const vehicle = makeVehicle();
    const planned = makeReminder({ id: 'planned', kind: 'scheduled', ruleKey: undefined });

    const plan = planMilestones({ vehicle, records: [], reminders: [planned], today });

    expect(plan.toDelete).not.toContain('planned');
    expect(plan.toUpdate.map((item) => item.id)).not.toContain('planned');
  });

  it('ignores reminders belonging to another vehicle', () => {
    const vehicle = makeVehicle();
    const other = makeReminder({ id: 'other', vehicleId: 'vehicle-2', ruleKey: 'oil-change' });

    const plan = planMilestones({ vehicle, records: [], reminders: [other], today });

    expect(plan.toDelete).not.toContain('other');
  });
});
