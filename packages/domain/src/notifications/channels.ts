/**
 * The categories a notification can belong to.
 *
 * A channel is what the user switches on and off, and — on Android —
 * what the system itself lets them tune (sound, importance, silencing)
 * from the OS settings. It is deliberately coarse: one line per *kind of
 * thing the app has to say*, not one per source, so that adding a second
 * way of computing entretien reminders doesn't hand the user a second
 * switch for what he reads as the same subject.
 *
 * Adding a channel is one entry here plus one in the record below. A
 * channel id ends up stored in the user's preferences and, on Android, in
 * the OS itself — renaming one silently resets whatever the user had
 * chosen for it, so ids are permanent and only labels are free.
 */
export const NOTIFICATION_CHANNELS = ['maintenance', 'inspection'] as const;

export type NotificationChannelId = (typeof NOTIFICATION_CHANNELS)[number];

export interface NotificationChannelDefinition {
  id: NotificationChannelId;
  /** As the user reads it in the settings screen and in the OS. */
  label: string;
  description: string;
  /**
   * How loudly the OS should present it. `high` earns a heads-up banner
   * and a sound; `default` lands in the tray without interrupting.
   * Expressed in the abstract because Android channels, iOS interruption
   * levels and the web Notification API spell it three different ways.
   */
  importance: 'default' | 'high';
  /** Whether the channel is on the first time notifications are enabled. */
  defaultEnabled: boolean;
}

export const NOTIFICATION_CHANNEL_DEFINITIONS: Record<
  NotificationChannelId,
  NotificationChannelDefinition
> = {
  maintenance: {
    id: 'maintenance',
    label: "Rappels d'entretien",
    description: 'Les entretiens planifiés et les jalons suggérés, quand leur date approche.',
    importance: 'default',
    defaultEnabled: true,
  },
  inspection: {
    id: 'inspection',
    label: 'Contrôle technique',
    description: "La fin de validité d'un contrôle, et la date limite d'une contre-visite.",
    importance: 'high',
    defaultEnabled: true,
  },
};

export const NOTIFICATION_CHANNEL_LIST: readonly NotificationChannelDefinition[] =
  NOTIFICATION_CHANNELS.map((id) => NOTIFICATION_CHANNEL_DEFINITIONS[id]);

export function isNotificationChannelId(value: unknown): value is NotificationChannelId {
  return typeof value === 'string' && (NOTIFICATION_CHANNELS as readonly string[]).includes(value);
}
