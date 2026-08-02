import { beforeEach, describe, expect, it } from 'vitest';

import { InMemoryMaintenanceRecordRepository } from '../testing/in-memory-maintenance-record-repository';
import { InMemoryMaintenanceReminderRepository } from '../testing/in-memory-maintenance-reminder-repository';
import { InMemoryVehicleRepository } from '../testing/in-memory-vehicle-repository';

import { runMaintenancePlanning, type PlanningSources } from './planner';

const today = '2026-08-01';

function makeSources(): PlanningSources {
  return {
    vehicleRepository: new InMemoryVehicleRepository(),
    maintenanceRecordRepository: new InMemoryMaintenanceRecordRepository(),
    maintenanceReminderRepository: new InMemoryMaintenanceReminderRepository(),
  };
}

describe('runMaintenancePlanning', () => {
  let sources: PlanningSources;

  beforeEach(() => {
    sources = makeSources();
  });

  it('does nothing at all for an empty garage', async () => {
    const result = await runMaintenancePlanning(sources, { today });

    expect(result).toEqual({ created: 0, updated: 0, deleted: 0, rolledOver: [] });
  });

  it('materializes the milestones of a newly added vehicle', async () => {
    await sources.vehicleRepository.create({
      type: 'motorcycle',
      make: 'Suzuki',
      model: 'SV650S',
      currentMileage: 32000,
      disabledRuleKeys: [],
    });

    const result = await runMaintenancePlanning(sources, { today });

    expect(result.created).toBeGreaterThan(0);
    const stored = await sources.maintenanceReminderRepository.listAll();
    expect(stored).toHaveLength(result.created);
    expect(stored.every((reminder) => reminder.kind === 'milestone')).toBe(true);
  });

  it('is idempotent — a second run right after changes nothing', async () => {
    await sources.vehicleRepository.create({
      type: 'car',
      make: 'Renault',
      model: 'Clio',
      currentMileage: 90000,
      disabledRuleKeys: [],
    });
    await runMaintenancePlanning(sources, { today });
    const before = await sources.maintenanceReminderRepository.listAll();

    const second = await runMaintenancePlanning(sources, { today });

    expect(second).toMatchObject({ created: 0, updated: 0, deleted: 0, rolledOver: [] });
    expect(await sources.maintenanceReminderRepository.listAll()).toEqual(before);
  });

  it('does not fire a reminder for a milestone discovered the same day', async () => {
    // Bought used, with a vidange four years old: en retard, but the app
    // has only just found out — it has asked once, not two hundred times.
    const vehicle = await sources.vehicleRepository.create({
      type: 'motorcycle',
      make: 'Suzuki',
      model: 'SV650S',
      currentMileage: 60000,
      disabledRuleKeys: [],
    });
    await sources.maintenanceRecordRepository.create({
      vehicleId: vehicle.id,
      date: '2022-03-01',
      mileageAtService: 40000,
      title: 'Vidange',
      attachments: [],
    });

    const result = await runMaintenancePlanning(sources, { today });

    expect(result.rolledOver).toEqual([]);
    const vidange = (await sources.maintenanceReminderRepository.listAll()).find(
      (reminder) => reminder.ruleKey === 'oil-change',
    );
    expect(vidange?.dueDate && vidange.dueDate < today).toBe(true);
    expect(vidange?.postponedCount).toBe(0);
  });

  it('slides a milestone a week on and counts the reminder', async () => {
    const vehicle = await sources.vehicleRepository.create({
      type: 'car',
      make: 'Renault',
      model: 'Clio',
      currentMileage: 90000,
      disabledRuleKeys: [],
    });
    // Seeded rather than created, so it carries a createdAt from before
    // its due date — a milestone the app has been showing for a while.
    const stale = {
      id: 'stale',
      vehicleId: vehicle.id,
      kind: 'milestone' as const,
      status: 'pending' as const,
      title: 'Contrôle technique',
      description: 'Tous les 2 ans',
      dueDate: '2026-07-20',
      ruleKey: 'technical-inspection',
      postponedCount: 0,
      createdAt: '2026-01-05T09:00:00.000Z',
      updatedAt: '2026-01-05T09:00:00.000Z',
    };
    await sources.maintenanceReminderRepository.replaceAll([stale]);

    const result = await runMaintenancePlanning(sources, {
      today,
      now: new Date('2026-08-01T07:00:00.000Z'),
    });

    expect(result.rolledOver.map((rolled) => rolled.reminder.id)).toContain(stale.id);
    // Twelve days past its date: two weekly reminders were owed, and it
    // lands on the first of those weekly slots still ahead of today.
    expect(await sources.maintenanceReminderRepository.getById(stale.id)).toMatchObject({
      dueDate: '2026-08-03',
      postponedCount: 2,
      lastRemindedAt: '2026-08-01T07:00:00.000Z',
    });
  });

  it('replaces a milestone once the entretien behind it is recorded', async () => {
    const vehicle = await sources.vehicleRepository.create({
      type: 'motorcycle',
      make: 'Suzuki',
      model: 'SV650S',
      currentMileage: 32000,
      disabledRuleKeys: [],
    });
    await runMaintenancePlanning(sources, { today });
    const before = (await sources.maintenanceReminderRepository.listAll()).find(
      (reminder) => reminder.ruleKey === 'oil-change',
    );

    await sources.maintenanceRecordRepository.create({
      vehicleId: vehicle.id,
      date: today,
      mileageAtService: 32000,
      title: 'Vidange + filtre à huile',
      attachments: [],
    });
    await runMaintenancePlanning(sources, { today });

    const after = (await sources.maintenanceReminderRepository.listAll()).find(
      (reminder) => reminder.ruleKey === 'oil-change',
    );
    expect(after?.id).not.toBe(before?.id);
    expect(after?.dueDate && after.dueDate > today).toBe(true);
    expect(after?.postponedCount).toBe(0);
  });

  it('leaves a user-planned entretien exactly where the user put it', async () => {
    const vehicle = await sources.vehicleRepository.create({
      type: 'car',
      make: 'Renault',
      model: 'Clio',
      currentMileage: 90000,
      disabledRuleKeys: [],
    });
    const planned = await sources.maintenanceReminderRepository.create({
      vehicleId: vehicle.id,
      kind: 'scheduled',
      status: 'pending',
      title: 'Passage au garage',
      dueDate: '2026-06-01',
      postponedCount: 0,
    });

    await runMaintenancePlanning(sources, { today });

    expect(await sources.maintenanceReminderRepository.getById(planned.id)).toMatchObject({
      dueDate: '2026-06-01',
      postponedCount: 0,
    });
  });
});
