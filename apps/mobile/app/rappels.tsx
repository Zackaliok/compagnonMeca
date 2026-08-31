import { formatDayDistance, vehicleDisplayName } from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { useFleetBriefing } from '../src/hooks/useFleetBriefing';
import { useToday } from '../src/hooks/useToday';
import { describeEntryTiming, statusStyles } from '../src/lib/maintenance-presentation';
import { useThemeColors } from '../src/theme/useThemeColors';

/**
 * Everything the app would have notified about, in one place.
 *
 * This is the list, not the inbox: a notification (ADR 0014) is a copy of
 * a line here, sent to the phone at the right moment, and dismissing it
 * changes nothing. So "unread" can't mean what it means in a mail app —
 * it means *late or coming up*, and a rappel leaves this list when the
 * entretien behind it is recorded, which is the only thing that ends it.
 */
export default function RappelsScreen() {
  const { briefing, isLoading } = useFleetBriefing();
  const today = useToday();
  const colors = useThemeColors();

  const rappels = useMemo(() => {
    if (!briefing) return [];
    return briefing.vehicles
      .flatMap((entry) =>
        [...entry.overdue, ...entry.dueSoon].map((item) => ({ item, vehicle: entry.vehicle })),
      )
      .sort((a, b) => a.item.daysFromToday - b.item.daysFromToday);
  }, [briefing]);

  const late = rappels.filter(({ item }) => item.status === 'overdue').length;

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-5 pb-8 pt-1">
      <ScreenHeader title="Rappels" />

      <View className="flex-row items-center justify-between">
        <Text className="font-mono text-[11px] font-semibold uppercase tracking-[1.1px] text-foreground-subtle">
          {rappels.length} en attente
        </Text>
        {late > 0 && <Text className="text-xs font-semibold text-danger">{late} en retard</Text>}
      </View>

      {isLoading && <ActivityIndicator color={colors['foreground-subtle']} />}

      {!isLoading && rappels.length === 0 && (
        <View className="gap-2 rounded-2xl border border-line bg-surface p-5">
          <Text className="font-display text-[15px] font-bold text-foreground">Rien ne presse</Text>
          <Text className="text-[13px] leading-[19px] text-foreground-subtle">
            Aucun entretien en retard ni prévu dans les trente prochains jours. Les jalons
            réapparaîtront ici d&apos;eux-mêmes.
          </Text>
        </View>
      )}

      <View className="gap-2.5">
        {rappels.map(({ item, vehicle }) => {
          const style = statusStyles[item.status];
          return (
            <Link key={`${item.kind}-${item.id}`} href={`/vehicles/${vehicle.id}`} asChild>
              <Pressable
                className={`flex-row items-center gap-3 rounded-xl border bg-surface px-4 py-3.5 ${
                  item.status === 'overdue' ? 'border-accent' : 'border-line'
                }`}
              >
                <View className="h-11 w-11 items-center justify-center rounded-md bg-surface-raised">
                  <View className={`h-3 w-3 rounded-full ${style.fill.replace('-soft', '')}`} />
                </View>

                <View className="flex-1 gap-1">
                  <Text
                    className={`text-sm leading-[18px] text-foreground ${
                      item.status === 'overdue' ? 'font-bold' : 'font-semibold'
                    }`}
                  >
                    {item.title}
                  </Text>
                  <Text className="font-mono text-[11px] leading-[15px] text-foreground-subtle">
                    {vehicleDisplayName(vehicle)} · {describeEntryTiming(item)}
                  </Text>
                </View>

                <View className="items-end gap-2">
                  <Text className="font-mono text-[10px] text-foreground-subtle">
                    {formatDayDistance(item.daysFromToday)}
                  </Text>
                  {item.status === 'overdue' && <View className="h-2 w-2 rounded-full bg-accent" />}
                </View>
              </Pressable>
            </Link>
          );
        })}
      </View>

      <Text className="mt-1 text-center font-mono text-[10px] leading-[15px] text-foreground-faint">
        Un jalon non validé glisse d&apos;une semaine et revient ici, une fois par semaine. Pour en
        être averti hors de l&apos;application, activez les notifications depuis Profil.
        Aujourd&apos;hui, le {today}.
      </Text>
    </ScrollView>
  );
}
