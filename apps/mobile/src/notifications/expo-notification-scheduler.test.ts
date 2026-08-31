import { runNotificationSchedulerContractTests } from '@compagnon-meca/domain/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The adapter, run against the domain's own contract suite in plain Node.
 *
 * Same idea as `drizzle-repositories.test.ts`, which swaps expo-sqlite for
 * better-sqlite3: the native module is replaced by an in-memory stand-in
 * that behaves the way `expo-notifications` documents (an identifier
 * identifies a request, scheduling the same one twice replaces it), so
 * what is under test is the adapter's own logic — the domain key used as
 * the OS identifier, the digest carried in the payload, foreign
 * notifications left alone, and iOS's "not yet asked" mapped to
 * `undetermined` rather than to a refusal.
 */

interface FakeRequest {
  identifier: string;
  content: { title?: string | null; body?: string | null; data?: Record<string, unknown> };
  trigger: unknown;
}

const queue = new Map<string, FakeRequest>();
const channels = new Map<string, unknown>();
let permission = { granted: true, canAskAgain: true, ios: undefined as unknown };
let platform = 'ios';

vi.mock('react-native', () => ({
  Platform: {
    get OS() {
      return platform;
    },
  },
}));

vi.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { DEFAULT: 5, HIGH: 6 },
  IosAuthorizationStatus: { PROVISIONAL: 4 },
  getPermissionsAsync: () => Promise.resolve(permission),
  requestPermissionsAsync: () => Promise.resolve(permission),
  setNotificationChannelAsync: (id: string, config: unknown) => {
    channels.set(id, config);
    return Promise.resolve(null);
  },
  getAllScheduledNotificationsAsync: () => Promise.resolve([...queue.values()]),
  scheduleNotificationAsync: (request: FakeRequest) => {
    queue.set(request.identifier, request);
    return Promise.resolve(request.identifier);
  },
  cancelScheduledNotificationAsync: (identifier: string) => {
    queue.delete(identifier);
    return Promise.resolve();
  },
  cancelAllScheduledNotificationsAsync: () => {
    queue.clear();
    return Promise.resolve();
  },
}));

const { ExpoNotificationScheduler } = await import('./expo-notification-scheduler');

beforeEach(() => {
  queue.clear();
  channels.clear();
  permission = { granted: true, canAskAgain: true, ios: undefined };
  platform = 'ios';
});

runNotificationSchedulerContractTests(() => new ExpoNotificationScheduler(), {
  describe,
  it,
  expect,
});

describe('ExpoNotificationScheduler', () => {
  it('schedules under the domain key, so the OS queue is addressable across restarts', async () => {
    const scheduler = new ExpoNotificationScheduler();
    await scheduler.schedule({
      key: 'maintenance:r1',
      channel: 'maintenance',
      title: 'Vidange',
      body: 'SV650S',
      deliverAt: '2026-06-17T06:30:00.000Z',
      route: '/vehicles/v1',
    });

    const request = queue.get('maintenance:r1');
    expect(request?.content.title).toBe('Vidange');
    expect(request?.content.data?.route).toBe('/vehicles/v1');
    expect(request?.trigger).toMatchObject({
      type: 'date',
      date: new Date('2026-06-17T06:30:00.000Z'),
    });
  });

  it('leaves a notification it did not schedule out of the plan', async () => {
    queue.set('someone-elses', {
      identifier: 'someone-elses',
      content: { title: 'Autre chose', data: {} },
      trigger: null,
    });

    expect(await new ExpoNotificationScheduler().listScheduled()).toEqual([]);
  });

  it('names the Android channel on the trigger, and only on Android', async () => {
    const notification = {
      key: 'inspection:v1',
      channel: 'inspection' as const,
      title: 'Contrôle technique',
      body: '208',
      deliverAt: '2026-07-02T06:30:00.000Z',
    };

    await new ExpoNotificationScheduler().schedule(notification);
    expect(queue.get('inspection:v1')?.trigger).not.toHaveProperty('channelId');

    platform = 'android';
    await new ExpoNotificationScheduler().schedule(notification);
    expect(queue.get('inspection:v1')?.trigger).toMatchObject({ channelId: 'inspection' });
  });

  it('declares the Android channels once, with their importance', async () => {
    platform = 'android';
    const scheduler = new ExpoNotificationScheduler();

    await scheduler.configureChannels([
      {
        id: 'inspection',
        label: 'Contrôle technique',
        description: 'test',
        importance: 'high',
        defaultEnabled: true,
      },
    ]);

    expect(channels.get('inspection')).toMatchObject({ name: 'Contrôle technique', importance: 6 });
  });

  it('does not touch channels on iOS, which has none', async () => {
    await new ExpoNotificationScheduler().configureChannels([
      {
        id: 'maintenance',
        label: "Rappels d'entretien",
        description: 'test',
        importance: 'default',
        defaultEnabled: true,
      },
    ]);

    expect(channels.size).toBe(0);
  });

  it('reads "not asked yet" as undetermined, not as a refusal', async () => {
    permission = { granted: false, canAskAgain: true, ios: undefined };
    expect(await new ExpoNotificationScheduler().getPermission()).toBe('undetermined');

    permission = { granted: false, canAskAgain: false, ios: undefined };
    expect(await new ExpoNotificationScheduler().getPermission()).toBe('denied');

    permission = { granted: false, canAskAgain: false, ios: { status: 4 } };
    expect(await new ExpoNotificationScheduler().getPermission()).toBe('granted');
  });

  it('reports the web target as unsupported, and does nothing there', async () => {
    platform = 'web';
    const scheduler = new ExpoNotificationScheduler();

    expect(scheduler.isSupported()).toBe(false);
    expect(await scheduler.getPermission()).toBe('unsupported');

    await scheduler.schedule({
      key: 'maintenance:r1',
      channel: 'maintenance',
      title: 'Vidange',
      body: 'SV650S',
      deliverAt: '2026-06-17T06:30:00.000Z',
    });
    expect(queue.size).toBe(0);
  });
});
