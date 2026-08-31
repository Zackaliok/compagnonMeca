'use client';

import {
  NOTIFICATION_CHANNEL_LIST,
  NOTIFICATION_LEAD_CHOICES,
  NOTIFICATION_TIME_CHOICES,
  isChannelEnabled,
} from '@compagnon-meca/domain';
import { useState } from 'react';

import { Card } from '@/components/ui/Surface';
import { buttonStyles } from '@/lib/ui';
import { useNotifications } from '@/notifications/notification-context';

/**
 * The notification card on the Réglages screen.
 *
 * Off until an explicit click, because the browser's permission prompt is
 * one-shot per origin: an app that fires it on first load, before the
 * user has a single véhicule, gets a refusal it can never ask about
 * again.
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
  const [refused, setRefused] = useState(false);

  if (isLoading) return null;

  if (!isSupported) {
    return (
      <Card className="flex flex-col gap-2 p-6">
        <h2 className="font-display text-[15px] font-bold leading-none">Notifications</h2>
        <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
          Ce navigateur ne sait pas afficher de notifications. Les rappels restent dans
          l&apos;application : l&apos;écran Rappels, et le résumé au lancement.
        </p>
      </Card>
    );
  }

  async function handleEnable() {
    setRefused(false);
    const answer = await enable();
    if (answer !== 'granted') setRefused(true);
  }

  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-[15px] font-bold leading-none">Notifications</h2>
          <p className="max-w-[52ch] font-sans text-[13px] leading-relaxed text-foreground-subtle">
            Un rappel du navigateur quand une échéance approche. Tout est calculé et programmé sur
            cette machine : rien ne part sur un serveur.
          </p>
        </div>
        {preferences.enabled ? (
          <button type="button" onClick={() => void disable()} className={buttonStyles.secondary}>
            Désactiver
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleEnable()}
            className={buttonStyles.primary}
          >
            Activer
          </button>
        )}
      </div>

      {refused && permission !== 'granted' && (
        <p className="font-sans text-[13px] leading-relaxed text-danger">
          Le navigateur a refusé. L&apos;autorisation se redonne depuis l&apos;icône à gauche de
          l&apos;adresse du site.
        </p>
      )}

      {preferences.enabled && permission !== 'granted' && (
        <p className="font-sans text-[13px] leading-relaxed text-danger">
          Les notifications sont activées ici mais refusées par le navigateur : rien ne sera affiché
          tant que l&apos;autorisation n&apos;est pas redonnée.
        </p>
      )}

      {preferences.enabled && (
        <>
          <div className="flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line">
            {NOTIFICATION_CHANNEL_LIST.map((channel) => (
              <label
                key={channel.id}
                className="flex cursor-pointer items-start gap-3 bg-surface-muted p-4"
              >
                <input
                  type="checkbox"
                  checked={isChannelEnabled(preferences, channel.id)}
                  onChange={(event) => void setChannel(channel.id, event.target.checked)}
                  className="mt-0.5 h-4 w-4 flex-none accent-accent"
                />
                <span className="flex flex-col gap-1">
                  <span className="font-sans text-[13px] font-semibold text-foreground">
                    {channel.label}
                  </span>
                  <span className="font-sans text-[12.5px] leading-relaxed text-foreground-subtle">
                    {channel.description}
                  </span>
                </span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-6">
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
          </div>

          <p className="font-sans text-[12.5px] leading-relaxed text-foreground-subtle">
            Un entretien qui reste à faire revient une fois par semaine, jamais plus. Le contrôle
            technique est annoncé un mois à l&apos;avance quoi qu&apos;il arrive — le temps de
            prendre rendez-vous. Un navigateur ne peut afficher un rappel que s&apos;il tourne :
            celui qui est tombé pendant que la machine était éteinte est rattrapé à
            l&apos;ouverture, dans les douze heures.
          </p>
        </>
      )}
    </Card>
  );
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
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-mono text-[9.5px] font-semibold uppercase leading-none tracking-[0.12em] text-foreground-subtle">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === selected;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(option.value)}
              className={`rounded-md border px-3 py-2 font-sans text-[13px] font-semibold transition-colors ${
                active
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-surface text-foreground-muted hover:border-line-strong'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
