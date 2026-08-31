import {
  NOTIFICATION_CHANNEL_LIST,
  NOTIFICATION_LEAD_CHOICES,
  NOTIFICATION_TIME_CHOICES,
  isChannelEnabled,
} from '@compagnon-meca/domain';
import { Alert, Linking, Pressable, Text, View } from 'react-native';

import { useNotifications } from '../notifications/notification-context';

import { SectionLabel } from './ui/Surface';
import { Toggle } from './ui/Toggle';

/**
 * The notification block of the Profil screen.
 *
 * Off by default and turned on by an explicit tap, because the OS prompt
 * can only be shown once: an app that spends it on first launch, before
 * the user has a single véhicule, gets refused and has no second chance.
 */
export function NotificationSettings() {
  const {
    preferences,
    permission,
    isSupported,
    isLoading,
    enable,
    disable,
    setChannel,
    setTimeOfDay,
    setLeadDays,
  } = useNotifications();

  if (!isSupported) {
    return (
      <View className="gap-3">
        <SectionLabel>Notifications</SectionLabel>
        <Text className="text-[13px] leading-[19px] text-foreground-subtle">
          Cette version ne peut pas envoyer de notifications. Les rappels restent dans
          l&apos;application, sur l&apos;onglet Rappels et au lancement.
        </Text>
      </View>
    );
  }

  async function handleToggle(next: boolean) {
    if (!next) {
      await disable();
      return;
    }

    const answer = await enable();
    if (answer === 'granted') return;

    Alert.alert(
      'Notifications refusées',
      "L'application n'a pas l'autorisation d'envoyer des notifications. Vous pouvez la lui donner depuis les réglages du téléphone.",
      [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Ouvrir les réglages', onPress: () => void Linking.openSettings() },
      ],
    );
  }

  return (
    <View className="gap-3">
      <SectionLabel>Notifications</SectionLabel>
      <Text className="text-[13px] leading-[19px] text-foreground-subtle">
        Un rappel sur le téléphone quand une échéance approche, même application fermée. Tout est
        calculé et programmé sur l&apos;appareil : rien ne part sur un serveur.
      </Text>

      <View className="flex-row items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3.5">
        <View className="flex-1 gap-1">
          <Text className="text-sm font-semibold text-foreground">Rappels sur le téléphone</Text>
          <Text className="font-mono text-[11px] leading-[15px] text-foreground-subtle">
            {describeState(preferences.enabled, permission, isLoading)}
          </Text>
        </View>
        <Toggle
          value={preferences.enabled}
          onValueChange={(next) => void handleToggle(next)}
          label="Rappels sur le téléphone"
        />
      </View>

      {preferences.enabled && (
        <>
          <View className="gap-px overflow-hidden rounded-xl border border-line bg-line">
            {NOTIFICATION_CHANNEL_LIST.map((channel) => (
              <View
                key={channel.id}
                className="flex-row items-center justify-between gap-4 bg-surface px-4 py-3.5"
              >
                <View className="flex-1 gap-1">
                  <Text className="text-[13px] font-semibold text-foreground">{channel.label}</Text>
                  <Text className="text-[11px] leading-[15px] text-foreground-subtle">
                    {channel.description}
                  </Text>
                </View>
                <Toggle
                  value={isChannelEnabled(preferences, channel.id)}
                  onValueChange={(next) => void setChannel(channel.id, next)}
                  label={channel.label}
                />
              </View>
            ))}
          </View>

          <Choices
            label="À quelle heure"
            options={NOTIFICATION_TIME_CHOICES.map((time) => ({
              value: time,
              label: time.replace(':', 'h'),
            }))}
            selected={preferences.timeOfDay}
            onSelect={(value) => void setTimeOfDay(value)}
          />

          <Choices
            label="Combien de temps avant"
            options={NOTIFICATION_LEAD_CHOICES.map((choice) => ({
              value: String(choice.days),
              label: choice.label,
            }))}
            selected={String(preferences.leadDays)}
            onSelect={(value) => void setLeadDays(Number(value))}
          />

          <Text className="text-[12px] leading-[17px] text-foreground-subtle">
            Un entretien qui reste à faire revient une fois par semaine, jamais plus. Le contrôle
            technique est annoncé un mois à l&apos;avance quoi qu&apos;il arrive — le temps de
            prendre rendez-vous.
          </Text>
        </>
      )}
    </View>
  );
}

function describeState(
  enabled: boolean,
  permission: ReturnType<typeof useNotifications>['permission'],
  isLoading: boolean,
): string {
  if (isLoading) return 'chargement…';
  if (!enabled) return 'désactivés';
  // Enabled here but refused there: the queue is empty and the app would
  // stay silent, so say so rather than let the switch imply otherwise.
  return permission === 'granted' ? 'activés' : 'autorisation refusée par le téléphone';
}

function Choices({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="font-mono text-[11px] text-foreground-subtle">{label}</Text>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === selected;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(option.value)}
              className={`rounded-lg border px-3 py-2 ${
                active ? 'border-accent bg-accent' : 'border-line bg-surface'
              }`}
            >
              <Text
                className={`text-[13px] font-semibold ${
                  active ? 'text-on-accent' : 'text-foreground-muted'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
