import { describe, expect, it } from 'vitest';

import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  enabledChannels,
  isChannelEnabled,
  parseNotificationPreferences,
  parseNotificationPreferencesJson,
  pruneUnknownChannels,
  setChannelEnabled,
  summarizeNotificationPreferences,
} from './preferences';

describe('notification preferences', () => {
  it('starts silent, so the OS prompt is never spent on first launch', () => {
    expect(DEFAULT_NOTIFICATION_PREFERENCES.enabled).toBe(false);
    expect(isChannelEnabled(DEFAULT_NOTIFICATION_PREFERENCES, 'maintenance')).toBe(false);
  });

  it('falls back to a channel default rather than to off', () => {
    const preferences = { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true };
    expect(isChannelEnabled(preferences, 'maintenance')).toBe(true);
    expect(isChannelEnabled(preferences, 'inspection')).toBe(true);
  });

  it('respects an explicit no on one channel', () => {
    const preferences = setChannelEnabled(
      { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true },
      'inspection',
      false,
    );
    expect(enabledChannels(preferences)).toEqual(['maintenance']);
  });

  it('keeps every channel silent while the master switch is off', () => {
    const preferences = setChannelEnabled(DEFAULT_NOTIFICATION_PREFERENCES, 'maintenance', true);
    expect(isChannelEnabled(preferences, 'maintenance')).toBe(false);
    expect(enabledChannels(preferences)).toEqual([]);
  });

  it('survives a blob written by a version that knows a channel this one does not', () => {
    const preferences = parseNotificationPreferences({
      enabled: true,
      channels: { maintenance: false, assurance: true },
    });

    expect(isChannelEnabled(preferences, 'maintenance')).toBe(false);
    expect(isChannelEnabled(preferences, 'inspection')).toBe(true);
    expect(pruneUnknownChannels(preferences).channels).toEqual({ maintenance: false });
  });

  it('falls back to the defaults on anything unreadable, rather than throwing', () => {
    expect(parseNotificationPreferences({ timeOfDay: '25:00' })).toEqual(
      DEFAULT_NOTIFICATION_PREFERENCES,
    );
    expect(parseNotificationPreferencesJson('{ not json')).toEqual(
      DEFAULT_NOTIFICATION_PREFERENCES,
    );
    expect(parseNotificationPreferencesJson(null)).toEqual(DEFAULT_NOTIFICATION_PREFERENCES);
  });

  it('reads back what it stored', () => {
    const stored = JSON.stringify({
      enabled: true,
      channels: { inspection: false },
      timeOfDay: '19:00',
      leadDays: 7,
    });

    expect(parseNotificationPreferencesJson(stored)).toEqual({
      enabled: true,
      channels: { inspection: false },
      timeOfDay: '19:00',
      leadDays: 7,
    });
  });

  it('says in one line what is on', () => {
    expect(summarizeNotificationPreferences(DEFAULT_NOTIFICATION_PREFERENCES)).toBe('Désactivées');

    const all = { ...DEFAULT_NOTIFICATION_PREFERENCES, enabled: true };
    expect(summarizeNotificationPreferences(all)).toBe(
      "Rappels d'entretien et contrôle technique, à 08h30",
    );

    const none = {
      ...all,
      channels: { maintenance: false, inspection: false },
    };
    expect(summarizeNotificationPreferences(none)).toBe('Aucune catégorie activée');
  });
});
