'use client';

import type { CalendarEntry, Vehicle } from '@compagnon-meca/domain';
import { formatMonth, groupByMonth } from '@compagnon-meca/domain';

import { MaintenanceEntryCard } from '@/components/MaintenanceEntryCard';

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
    return <p className="text-foreground-subtle">{emptyMessage}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {groupByMonth(entries).map((month) => (
        <section key={month.key} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground-subtle">
            {formatMonth(month.key)}
          </h3>
          <ul className="flex flex-col gap-2">
            {month.entries.map((entry) => (
              <MaintenanceEntryCard
                key={`${entry.kind}-${entry.id}`}
                entry={entry}
                vehicle={vehiclesById.get(entry.vehicleId)}
                showVehicle={showVehicle}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
