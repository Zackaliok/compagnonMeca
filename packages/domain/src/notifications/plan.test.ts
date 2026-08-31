import { describe, expect, it } from 'vitest';

import { makeRecord, makeReminder, makeVehicle } from '../maintenance/test-fixtures';

import { notificationDigest, notificationKey, type AppNotification } from './notification';
import { MAX_SCHEDULED_NOTIFICATIONS, planNotifications, reconcileNotifications } from './plan';
import { DEFAULT_NOTIFICATION_PREFERENCES, setChannelEnabled } from './preferences';
import { buildNotificationContext } from './source';
import { makeInspection } from './test-fixtures';

function local(iso: string): Date {
  const [year, month, day, hour, minute] = iso.split(/[- :]/).map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0, 0, 0);
}

const on = { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true };
const now = local('2026-06-01 10:00');

function context(overrides: Parameters<typeof buildNotificationContext>[0]) {
  return buildNotificationContext({ preferences: on, now, ...overrides });
}

describe('planNotifications', () => {
  it('plans nothing at all while the master switch is off', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle()],
        records: [],
        reminders: [makeReminder({ dueDate: '2026-06-20' })],
        preferences: DEFAULT_NOTIFICATION_PREFERENCES,
      }),
    });

    expect(plan).toEqual([]);
  });

  it('turns a pending entretien into one notification, ahead of its date', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle()],
        records: [],
        reminders: [makeReminder({ id: 'r1', title: 'Vidange moteur', dueDate: '2026-06-20' })],
      }),
    });

    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({
      key: 'maintenance:r1',
      channel: 'maintenance',
      title: 'Vidange moteur',
      route: '/vehicles/vehicle-1',
    });
    // leadDays 3, timeOfDay 08:30.
    expect(new Date(plan[0]!.deliverAt)).toEqual(local('2026-06-17 08:30'));
    expect(plan[0]!.body).toContain('Suzuki SV650S');
  });

  it('describes the delay as it will read on the day it fires, not today', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle()],
        records: [],
        reminders: [makeReminder({ dueDate: '2026-06-20' })],
      }),
    });

    // Fired on the 17th for a date on the 20th: three days, not nineteen.
    expect(plan[0]!.body).toContain('dans 3 jours');
  });

  it('ignores an entretien already recorded, and one the user dismissed', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle()],
        records: [makeRecord({ date: '2026-05-01' })],
        reminders: [
          makeReminder({ id: 'r1', status: 'dismissed', dueDate: '2026-06-20' }),
          makeReminder({ id: 'r2', status: 'done', dueDate: '2026-06-21' }),
        ],
      }),
    });

    expect(plan).toEqual([]);
  });

  it('drops a reminder whose vehicle is gone', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [],
        records: [],
        reminders: [makeReminder({ dueDate: '2026-06-20' })],
      }),
    });

    expect(plan).toEqual([]);
  });

  it('nudges weekly about a milestone that has been sliding, saying so', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle()],
        records: [],
        reminders: [makeReminder({ dueDate: '2026-06-05', postponedCount: 3, kind: 'milestone' })],
      }),
    });

    expect(plan[0]!.body).toContain('rappelé 3 fois');
  });

  it('silences a channel the user switched off, and keeps the other', () => {
    const built = context({
      vehicles: [makeVehicle({ type: 'car' })],
      records: [],
      reminders: [makeReminder({ dueDate: '2026-06-20' })],
      inspections: [makeInspection({ validUntil: '2026-08-01' })],
      preferences: setChannelEnabled(on, 'maintenance', false),
    });

    const plan = planNotifications({ context: built });

    expect(plan.map((notification) => notification.channel)).toEqual(['inspection']);
  });

  it('warns about a contrôle technique well ahead, whatever the entretien lead time', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle({ type: 'car' })],
        records: [],
        reminders: [],
        inspections: [makeInspection({ validUntil: '2026-08-01' })],
        preferences: { ...on, leadDays: 3 },
      }),
    });

    expect(plan).toHaveLength(1);
    expect(plan[0]!.key).toBe('inspection:vehicle-1');
    // 30 days ahead, not 3: a centre has to be called.
    expect(new Date(plan[0]!.deliverAt)).toEqual(local('2026-07-02 08:30'));
    expect(plan[0]!.route).toBe('/vehicles/vehicle-1/controle-technique');
  });

  it('says nothing about a contrôle technique for a vehicle that has none', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle({ type: 'bicycle' }), makeVehicle({ id: 'v2', type: 'car' })],
        records: [],
        reminders: [],
        inspections: [],
      }),
    });

    expect(plan).toEqual([]);
  });

  it('treats an unrepaired contre-visite as the deadline that matters', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle({ type: 'car' })],
        records: [],
        reminders: [],
        inspections: [
          makeInspection({
            date: '2026-05-20',
            result: 'major-failure',
            validUntil: undefined,
            counterVisitBefore: '2026-07-20',
            defects: [
              {
                id: 'defect-1',
                category: 'braking',
                severity: 'major',
                label: 'Plaquettes usées',
                repaired: false,
              },
            ],
          }),
        ],
      }),
    });

    expect(plan[0]!.title).toBe('Contre-visite à passer');
    expect(plan[0]!.body).toContain('1 défaillance à réparer');
  });

  it('sorts soonest first and caps the queue at what the OS will hold', () => {
    const reminders = Array.from({ length: 80 }, (_, index) =>
      makeReminder({
        id: `r${index}`,
        // Latest first on the way in, so the sort has something to do.
        dueDate: `2026-${String(7 + Math.floor((79 - index) / 28)).padStart(2, '0')}-${String(((79 - index) % 28) + 1).padStart(2, '0')}`,
      }),
    );

    const plan = planNotifications({
      context: context({ vehicles: [makeVehicle()], records: [], reminders }),
    });

    expect(plan).toHaveLength(MAX_SCHEDULED_NOTIFICATIONS);
    const instants = plan.map((notification) => Date.parse(notification.deliverAt));
    expect(instants).toEqual([...instants].sort((a, b) => a - b));
  });

  it('never plans an instant in the past', () => {
    const plan = planNotifications({
      context: context({
        vehicles: [makeVehicle()],
        records: [],
        reminders: [makeReminder({ dueDate: '2020-01-01', kind: 'scheduled' })],
      }),
    });

    expect(plan).toHaveLength(1);
    expect(Date.parse(plan[0]!.deliverAt)).toBeGreaterThan(now.getTime());
  });

  it('is deterministic: the same fleet twice gives byte-identical plans', () => {
    const build = () =>
      planNotifications({
        context: context({
          vehicles: [makeVehicle({ type: 'car' })],
          records: [makeRecord()],
          reminders: [makeReminder({ dueDate: '2026-06-20' })],
          inspections: [makeInspection({ validUntil: '2026-08-01' })],
        }),
      });

    expect(build()).toEqual(build());
  });
});

describe('reconcileNotifications', () => {
  const wanted: AppNotification = {
    key: notificationKey('maintenance', 'r1'),
    channel: 'maintenance',
    title: 'Vidange moteur',
    body: 'Suzuki SV650S · à faire dans 3 jours, le 20 juin 2026',
    deliverAt: '2026-06-17T06:30:00.000Z',
  };

  it('schedules what is not pending yet', () => {
    const diff = reconcileNotifications([wanted], []);

    expect(diff.toSchedule).toEqual([wanted]);
    expect(diff.toCancel).toEqual([]);
    expect(diff.unchanged).toEqual([]);
  });

  it('does nothing when the queue already matches — the second run is free', () => {
    const diff = reconcileNotifications(
      [wanted],
      [{ key: wanted.key, digest: notificationDigest(wanted) }],
    );

    expect(diff.toSchedule).toEqual([]);
    expect(diff.toCancel).toEqual([]);
    expect(diff.unchanged).toEqual([wanted]);
  });

  it('replaces a pending notification whose wording or date changed', () => {
    const moved = { ...wanted, deliverAt: '2026-06-18T06:30:00.000Z' };
    const diff = reconcileNotifications(
      [moved],
      [{ key: wanted.key, digest: notificationDigest(wanted) }],
    );

    expect(diff.toSchedule).toEqual([moved]);
    expect(diff.toCancel).toEqual([wanted.key]);
  });

  it('cancels what the plan no longer wants', () => {
    const diff = reconcileNotifications([], [{ key: 'maintenance:r1', digest: 'whatever' }]);

    expect(diff.toCancel).toEqual(['maintenance:r1']);
    expect(diff.toSchedule).toEqual([]);
  });
});

describe('notificationKey', () => {
  it('cannot be shifted by a subject id that contains the separator', () => {
    expect(notificationKey('maintenance', 'a:b')).toBe('maintenance:a_b');
    expect(notificationKey('maintenance', 'a:b')).not.toBe(
      notificationKey('maintenance', 'a', 'b'),
    );
  });
});
