import { plural, summarizeBriefing, type FleetBriefing } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { describeEntryTiming, statusStyles } from '../lib/maintenance-presentation';

import { HealthBadge } from './HealthBadge';

/** What there is to do, per vehicle, shown when the app opens. */
export function MaintenanceBriefingModal({
  briefing,
  onClose,
}: {
  briefing: FleetBriefing;
  onClose: () => void;
}) {
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      // Android's hardware back button has to close it like any dialog.
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-neutral-950/60 p-4">
        <View className="max-h-[80%] overflow-hidden rounded-lg border border-line bg-surface">
          <View className="gap-2 border-b border-line p-4">
            <View className="flex-row items-start justify-between gap-3">
              <Text className="flex-1 text-xl font-semibold text-foreground">
                À faire sur votre flotte
              </Text>
              <HealthBadge status={briefing.fleet.status} score={briefing.fleet.score} />
            </View>
            <Text className="text-foreground-muted">{summarizeBriefing(briefing)}</Text>
          </View>

          <ScrollView className="p-4" contentContainerClassName="gap-4">
            {briefing.vehicles.map((entry) => (
              <View key={entry.vehicle.id} className="gap-2">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <Text className="font-medium text-foreground">{entry.name}</Text>
                  <HealthBadge status={entry.health.status} />
                </View>

                {entry.clear ? (
                  <Text className="text-sm text-foreground-subtle">
                    Rien à prévoir dans les prochaines semaines.
                  </Text>
                ) : (
                  [...entry.overdue, ...entry.dueSoon].map((item) => (
                    <View key={`${item.kind}-${item.id}`} className="flex-row items-start gap-2">
                      <View
                        className={`rounded-full px-2 py-0.5 ${statusStyles[item.status].fill}`}
                      >
                        <Text className={`text-xs font-medium ${statusStyles[item.status].text}`}>
                          {statusStyles[item.status].label}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-foreground">{item.title}</Text>
                        <Text className="text-sm text-foreground-subtle">
                          {describeEntryTiming(item)}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            ))}
          </ScrollView>

          <View className="gap-3 border-t border-line p-4">
            <Text className="text-sm text-foreground-subtle">
              {briefing.totalOverdue > 0
                ? `${briefing.totalOverdue} rappel${plural(briefing.totalOverdue)} en attente de validation.`
                : 'Rien en retard.'}
            </Text>
            <View className="flex-row justify-end gap-3">
              <Pressable
                onPress={onClose}
                className="rounded-md border border-line-strong px-4 py-2"
              >
                <Text className="font-medium text-foreground">Plus tard</Text>
              </Pressable>
              <Link href="/calendrier" asChild>
                <Pressable onPress={onClose} className="rounded-md bg-accent px-4 py-2">
                  <Text className="font-medium text-on-accent">Voir le calendrier</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
