import { z } from 'zod';

import {
  isNotificationChannelId,
  NOTIFICATION_CHANNEL_DEFINITIONS,
  NOTIFICATION_CHANNEL_LIST,
  type NotificationChannelId,
} from './channels';

/**
 * What the user chose about notifications, on this device.
 *
 * Deliberately *not* an entity with a repository: like the theme, this is
 * a device fact rather than fleet data. Permission is granted per install,
 * "8h30" means something different on a phone than on a laptop left at
 * the office, and a JSON backup restored onto a new device has no
 * business turning notifications on there. It therefore lives in each
 * app's key/value storage and stays out of `create-backup.ts`.
 *
 * The schema lives here rather than in `schemas/` for the same reason —
 * that directory is the shape of what gets stored, exported and restored.
 */
export const notificationPreferencesSchema = z.object({
  /**
   * The master switch. Off until the user turns it on, because the OS
   * permission prompt is a one-shot: asking on first launch, before the
   * app has anything to say, is how an app gets denied permanently.
   */
  enabled: z.boolean().default(false),
  /**
   * Per-channel switches, kept as an open record rather than a closed
   * object: a preferences blob written by a newer version of the app
   * (with a channel this one has never heard of) has to survive being
   * read here, and an older blob missing a channel has to fall back to
   * that channel's default rather than to "off".
   */
  channels: z.record(z.string(), z.boolean()).default({}),
  /**
   * Local wall-clock time notifications are delivered at, `HH:MM`.
   *
   * A due date is a day, not an instant; something has to turn one into
   * the other, and letting the OS fire at midnight would be the one
   * choice guaranteed to be wrong.
   */
  timeOfDay: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure invalide (format attendu: HH:MM)')
    .default('08:30'),
  /** How many days ahead of a deadline the first notification goes out. */
  leadDays: z.number().int().min(0).max(90).default(3),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences =
  notificationPreferencesSchema.parse({});

/** The time-of-day choices the settings screens offer. */
export const NOTIFICATION_TIME_CHOICES = ['07:00', '08:30', '12:00', '18:00', '20:00'] as const;

/** The lead-time choices, in days, with the label each screen shows. */
export const NOTIFICATION_LEAD_CHOICES: readonly { days: number; label: string }[] = [
  { days: 0, label: 'le jour même' },
  { days: 3, label: '3 jours avant' },
  { days: 7, label: 'une semaine avant' },
  { days: 30, label: 'un mois avant' },
];

/**
 * Reads back whatever was stored, never throwing.
 *
 * A settings blob that fails to parse must not take the app down, and it
 * must not silently turn notifications on either: the fallback is the
 * defaults, which have the master switch off.
 */
export function parseNotificationPreferences(raw: unknown): NotificationPreferences {
  const parsed = notificationPreferencesSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_NOTIFICATION_PREFERENCES;
}

/** Same, from the string form each app keeps in its key/value store. */
export function parseNotificationPreferencesJson(raw: string | null): NotificationPreferences {
  if (!raw) return DEFAULT_NOTIFICATION_PREFERENCES;
  try {
    return parseNotificationPreferences(JSON.parse(raw));
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

/**
 * Whether this channel should produce notifications right now — the
 * master switch first, then the channel's own, then its default.
 */
export function isChannelEnabled(
  preferences: NotificationPreferences,
  channel: NotificationChannelId,
): boolean {
  if (!preferences.enabled) return false;
  return preferences.channels[channel] ?? NOTIFICATION_CHANNEL_DEFINITIONS[channel].defaultEnabled;
}

/** Flips one channel, leaving the rest of the preferences untouched. */
export function setChannelEnabled(
  preferences: NotificationPreferences,
  channel: NotificationChannelId,
  enabled: boolean,
): NotificationPreferences {
  return { ...preferences, channels: { ...preferences.channels, [channel]: enabled } };
}

/** The channels currently on, for the settings screens and the sync. */
export function enabledChannels(preferences: NotificationPreferences): NotificationChannelId[] {
  return NOTIFICATION_CHANNEL_LIST.filter((channel) =>
    isChannelEnabled(preferences, channel.id),
  ).map((channel) => channel.id);
}

/**
 * `Rappels d'entretien et contrôle technique` — what the settings row
 * says under the master switch, so the user knows what he just turned on
 * without opening the details.
 */
export function summarizeNotificationPreferences(preferences: NotificationPreferences): string {
  if (!preferences.enabled) return 'Désactivées';

  const on = enabledChannels(preferences).map((id) =>
    NOTIFICATION_CHANNEL_DEFINITIONS[id].label.toLocaleLowerCase('fr-FR'),
  );
  if (on.length === 0) return 'Aucune catégorie activée';

  const last = on[on.length - 1] ?? '';
  const list = on.length === 1 ? last : `${on.slice(0, -1).join(', ')} et ${last}`;
  const sentence = `${list.charAt(0).toLocaleUpperCase('fr-FR')}${list.slice(1)}`;
  return `${sentence}, à ${preferences.timeOfDay.replace(':', 'h')}`;
}

/** Drops channel ids this version doesn't know, before writing back. */
export function pruneUnknownChannels(
  preferences: NotificationPreferences,
): NotificationPreferences {
  const channels = Object.fromEntries(
    Object.entries(preferences.channels).filter(([id]) => isNotificationChannelId(id)),
  );
  return { ...preferences, channels };
}
