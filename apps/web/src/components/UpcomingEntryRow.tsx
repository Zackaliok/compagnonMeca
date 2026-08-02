'use client';

import { formatDayDistance, type CalendarEntry, type Vehicle } from '@compagnon-meca/domain';
import Link from 'next/link';

import { Icon } from '@/components/ui/Icon';
import { useCompleteReminder } from '@/hooks/useMaintenanceReminders';
import {
  describeEntryRemaining,
  describeEntryTarget,
  statusStyles,
} from '@/lib/maintenance-presentation';

/**
 * One échéance in a list, the way the maquette draws it: a tick box, what
 * it is, and how far off it is.
 *
 * The tick box is the fast path — it writes the entretien into the
 * history dated today, at the véhicule's current compteur, which is what
 * "c'est fait" means for something done last Saturday that nobody is
 * going to fill a form for. The full form stays one click away on the
 * fiche véhicule, for when the coût and the facture matter.
 */
export function UpcomingEntryRow({
  entry,
  vehicle,
  showVehicle = false,
  size = 'sm',
}: {
  entry: CalendarEntry;
  vehicle?: Vehicle;
  showVehicle?: boolean;
  /** `lg` is the standalone list on the agenda; `sm` sits inside a card. */
  size?: 'sm' | 'lg';
}) {
  const complete = useCompleteReminder();

  function handleComplete() {
    if (!entry.reminder || !vehicle || complete.isPending) return;
    if (
      !confirm(
        `Marquer « ${entry.title} » comme fait ?\n\nL'entretien sera ajouté à l'historique du véhicule, daté d'aujourd'hui et au kilométrage de la fiche.`,
      )
    ) {
      return;
    }
    complete.mutate({ reminder: entry.reminder, vehicle });
  }

  const remaining = vehicle
    ? describeEntryRemaining(entry, vehicle.currentMileage)
    : formatDayDistance(entry.daysFromToday);

  return (
    <div
      className={`flex items-center gap-3.5 ${
        size === 'lg'
          ? 'rounded-lg border border-line bg-surface p-4'
          : 'rounded-lg bg-surface-muted px-4 py-3.5'
      } ${complete.isPending ? 'opacity-50' : ''}`}
    >
      <button
        type="button"
        onClick={handleComplete}
        disabled={!vehicle || complete.isPending}
        aria-label={`Marquer « ${entry.title} » comme fait`}
        className="grid h-6 w-6 flex-none place-items-center rounded-sm border-2 border-line text-transparent transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
      >
        <Icon name="check" size={12} />
      </button>

      <Link
        href={`/vehicles/${entry.vehicleId}`}
        className="flex min-w-0 flex-1 flex-col gap-1 text-foreground"
      >
        <span className="truncate font-sans text-[13.5px] font-semibold leading-tight">
          {entry.title}
        </span>
        <span className="truncate font-mono text-[11px] leading-none text-foreground-subtle">
          {showVehicle && vehicle
            ? `${vehicle.nickname || `${vehicle.make} ${vehicle.model}`} · `
            : ''}
          {describeEntryTarget(entry)}
        </span>
      </Link>

      <span
        className={`flex-none rounded-sm bg-surface-muted px-2.5 py-1.5 font-mono text-[11px] font-semibold leading-none ${statusStyles[entry.status].text} ${size === 'sm' ? 'bg-surface' : ''}`}
      >
        {remaining}
      </span>
    </div>
  );
}
