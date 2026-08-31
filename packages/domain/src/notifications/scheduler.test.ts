import { describe, expect, it } from 'vitest';

import { makeReminder, makeVehicle } from '../maintenance/test-fixtures';
import { InMemoryNotificationScheduler } from '../testing/in-memory-notification-scheduler';
import { runNotificationSchedulerContractTests } from '../testing/notification-scheduler-contract';

import { NOTIFICATION_CHANNELS } from './channels';
import { DEFAULT_NOTIFICATION_PREFERENCES } from './preferences';
import { runNotificationSync, type NotificationDataSources } from './run';
import { syncNotifications } from './scheduler';
import { buildNotificationContext } from './source';

function local(iso: string): Date {
  const [year, month, day, hour, minute] = iso.split(/[- :]/).map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0, 0, 0);
}

const now = local('2026-06-01 10:00');
const on = { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true };

function fleet(preferences = on) {
  return buildNotificationContext({
    vehicles: [makeVehicle()],
    records: [],
    reminders: [
      makeReminder({ id: 'r1', title: 'Vidange moteur', dueDate: '2026-06-20' }),
      makeReminder({ id: 'r2', title: 'Chaîne', dueDate: '2026-07-04' }),
    ],
    preferences,
    now,
  });
}

runNotificationSchedulerContractTests(() => new InMemoryNotificationScheduler(), {
  describe,
  it,
  expect,
});

describe('syncNotifications', () => {
  it('schedules the plan and reports what it did', async () => {
    const scheduler = new InMemoryNotificationScheduler();

    const result = await syncNotifications({ scheduler, context: fleet() });

    expect(result.status).toBe('synced');
    expect(result.scheduled).toBe(2);
    expect(result.cancelled).toBe(0);
    expect(scheduler.pending().map((notification) => notification.key)).toEqual([
      'maintenance:r1',
      'maintenance:r2',
    ]);
  });

  it('declares the channels before scheduling anything', async () => {
    const scheduler = new InMemoryNotificationScheduler();

    await syncNotifications({ scheduler, context: fleet() });

    expect(scheduler.configuredChannels.map((channel) => channel.id)).toEqual([
      ...NOTIFICATION_CHANNELS,
    ]);
  });

  it('is idempotent — a second run touches nothing', async () => {
    const scheduler = new InMemoryNotificationScheduler();
    await syncNotifications({ scheduler, context: fleet() });

    const second = await syncNotifications({ scheduler, context: fleet() });

    expect(second).toMatchObject({ scheduled: 0, cancelled: 0, unchanged: 2 });
  });

  it('empties the queue when the user switches notifications off', async () => {
    const scheduler = new InMemoryNotificationScheduler();
    await syncNotifications({ scheduler, context: fleet() });

    const result = await syncNotifications({
      scheduler,
      context: fleet(DEFAULT_NOTIFICATION_PREFERENCES),
    });

    expect(result.status).toBe('disabled');
    expect(result.cancelled).toBe(2);
    expect(scheduler.pending()).toEqual([]);
  });

  it('empties the queue when permission was revoked from the OS settings', async () => {
    const scheduler = new InMemoryNotificationScheduler();
    await syncNotifications({ scheduler, context: fleet() });

    scheduler.setPermission('denied');
    const result = await syncNotifications({ scheduler, context: fleet() });

    expect(result.status).toBe('permission-missing');
    expect(scheduler.pending()).toEqual([]);
  });

  it('does nothing, and says so, where the platform cannot notify at all', async () => {
    const scheduler = new InMemoryNotificationScheduler({ supported: false });

    const result = await syncNotifications({ scheduler, context: fleet() });

    expect(result.status).toBe('unsupported');
    expect(result.scheduled).toBe(0);
  });

  it('drops a notification for an entretien that has just been recorded', async () => {
    const scheduler = new InMemoryNotificationScheduler();
    await syncNotifications({ scheduler, context: fleet() });

    const withoutR1 = buildNotificationContext({
      vehicles: [makeVehicle()],
      records: [],
      reminders: [makeReminder({ id: 'r2', title: 'Chaîne', dueDate: '2026-07-04' })],
      preferences: on,
      now,
    });
    const result = await syncNotifications({ scheduler, context: withoutR1 });

    expect(result.cancelled).toBe(1);
    expect(scheduler.pending().map((notification) => notification.key)).toEqual(['maintenance:r2']);
  });

  it('replaces, rather than duplicates, a reminder whose date moved', async () => {
    const scheduler = new InMemoryNotificationScheduler();
    await syncNotifications({ scheduler, context: fleet() });

    const moved = buildNotificationContext({
      vehicles: [makeVehicle()],
      records: [],
      reminders: [
        makeReminder({ id: 'r1', title: 'Vidange moteur', dueDate: '2026-06-27' }),
        makeReminder({ id: 'r2', title: 'Chaîne', dueDate: '2026-07-04' }),
      ],
      preferences: on,
      now,
    });
    const result = await syncNotifications({ scheduler, context: moved });

    expect(result).toMatchObject({ scheduled: 1, cancelled: 1, unchanged: 1 });
    expect(scheduler.pending()).toHaveLength(2);
  });
});

describe('runNotificationSync', () => {
  const repositories = {
    vehicleRepository: {
      list: () => Promise.resolve([makeVehicle()]),
    },
    maintenanceRecordRepository: { listAll: () => Promise.resolve([]) },
    maintenanceReminderRepository: {
      listAll: () => Promise.resolve([makeReminder({ id: 'r1', dueDate: '2026-06-20' })]),
    },
  } as unknown as NotificationDataSources;

  it('reads the fleet and schedules from it', async () => {
    const scheduler = new InMemoryNotificationScheduler();

    const result = await runNotificationSync({
      scheduler,
      repositories,
      preferences: on,
      now,
    });

    expect(result.status).toBe('synced');
    expect(scheduler.pending().map((notification) => notification.key)).toEqual(['maintenance:r1']);
  });

  it('does not read anything when notifications are off', async () => {
    let reads = 0;
    const counting = {
      vehicleRepository: {
        list: () => {
          reads += 1;
          return Promise.resolve([]);
        },
      },
      maintenanceRecordRepository: { listAll: () => Promise.resolve([]) },
      maintenanceReminderRepository: { listAll: () => Promise.resolve([]) },
    } as unknown as NotificationDataSources;

    const result = await runNotificationSync({
      scheduler: new InMemoryNotificationScheduler(),
      repositories: counting,
      preferences: DEFAULT_NOTIFICATION_PREFERENCES,
      now,
    });

    expect(result.status).toBe('disabled');
    expect(reads).toBe(0);
  });

  it('works without a contrôle technique repository at all', async () => {
    const scheduler = new InMemoryNotificationScheduler();

    const result = await runNotificationSync({
      scheduler,
      repositories,
      preferences: on,
      now,
    });

    expect(result.status).toBe('synced');
  });
});
