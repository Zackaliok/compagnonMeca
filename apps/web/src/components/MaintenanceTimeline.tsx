'use client';

import type { CalendarEntry, Vehicle } from '@compagnon-meca/domain';
import { formatMonth, groupByMonth } from '@compagnon-meca/domain';

import { SectionLabel } from '@/components/ui/Surface';
import { UpcomingEntryRow } from '@/components/UpcomingEntryRow';

/**
 * The échéances beside the calendar, month by month.
 *
 * The grouping is what keeps a long list readable: "septembre" over three
 * rows says more than three dates would. Months with nothing in them are
 * simply absent — unlike the chart on the tableau de bord, a gap here
 * carries no information.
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
    return <p className="font-sans text-[13px] text-foreground-subtle">{emptyMessage}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {groupByMonth(entries).map((month) => (
        <section key={month.key} className="flex flex-col gap-2.5">
          <SectionLabel className="px-1">{formatMonth(month.key)}</SectionLabel>
          {month.entries.map((entry) => (
            <UpcomingEntryRow
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              vehicle={vehiclesById.get(entry.vehicleId)}
              showVehicle={showVehicle}
              size="lg"
            />
          ))}
        </section>
      ))}
    </div>
  );
}
