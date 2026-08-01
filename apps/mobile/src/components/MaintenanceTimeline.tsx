import type { CalendarEntry, Vehicle } from '@compagnon-meca/domain';
import { formatMonth, groupByMonth } from '@compagnon-meca/domain';
import { Text, View } from 'react-native';

import { MaintenanceEntryCard } from './MaintenanceEntryCard';

/**
 * A run of calendar entries, month by month. Used twice on the
 * calendrier — once forwards for what's to come, once backwards for what
 * has been done — which is why the caller sorts, not this.
 */
export function MaintenanceTimeline({
  entries,
  vehiclesById,
  showVehicle = false,
  emptyMessage,
}: {
  entries: readonly CalendarEntry[];
  vehiclesById: Map<string, Vehicle>;
  showVehicle?: boolean;
  emptyMessage: string;
}) {
  if (entries.length === 0) {
    return <Text className="text-foreground-subtle">{emptyMessage}</Text>;
  }

  return (
    <View className="gap-5">
      {groupByMonth(entries).map((month) => (
        <View key={month.key} className="gap-2">
          <Text className="text-sm font-semibold uppercase text-foreground-subtle">
            {formatMonth(month.key)}
          </Text>
          {month.entries.map((entry) => (
            <MaintenanceEntryCard
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              vehicle={vehiclesById.get(entry.vehicleId)}
              showVehicle={showVehicle}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
