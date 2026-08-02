'use client';

import type { Vehicle, VehicleHealth } from '@compagnon-meca/domain';
import { formatMileage, vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';

import { ScoreDial } from '@/components/ui/ScoreDial';
import { StatusDot } from '@/components/ui/Surface';
import { VehicleSilhouette } from '@/components/ui/VehicleSilhouette';
import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';
import { describeEntryRemaining, healthStyles } from '@/lib/maintenance-presentation';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

/**
 * A véhicule as a card: its portrait, what it is, and how much it is
 * asking for.
 *
 * `lg` is the garage's own tile, `md` the column on the tableau de bord.
 * They differ in size and in what they have room to say, not in what they
 * are — hence one component: the day the score moves to the other corner,
 * it moves once.
 */
export function VehicleCard({
  vehicle,
  health,
  size = 'lg',
}: {
  vehicle: Vehicle;
  health?: VehicleHealth;
  size?: 'md' | 'lg';
}) {
  const photoUrl = useAttachmentUrl(vehicle.photoUri);
  const large = size === 'lg';
  const next = health?.next;

  return (
    <Link
      href={`/vehicles/${vehicle.id}`}
      className={`flex flex-col rounded-2xl border border-line bg-surface transition-colors hover:border-line-strong ${
        large ? 'gap-[18px] p-5' : 'gap-4 p-[18px]'
      }`}
    >
      {large && (
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="truncate font-display text-xl font-bold leading-tight tracking-tight text-foreground">
              {vehicleDisplayName(vehicle)}
            </span>
            <span className="truncate font-mono text-[11px] leading-none text-foreground-subtle">
              {describeVehicle(vehicle)}
            </span>
          </div>
          {health && (
            <ScoreDial score={health.score} status={health.status} size={56} thickness={6} />
          )}
        </div>
      )}

      <Portrait photoUrl={photoUrl} vehicle={vehicle} height={large ? 170 : 118} />

      {large ? (
        <div className="flex items-center justify-between gap-3">
          <span className="flex-none font-mono text-[11.5px] leading-none text-foreground-subtle">
            {formatMileage(vehicle.currentMileage)}
          </span>
          {next ? (
            <span className="flex min-w-0 items-center gap-2">
              <StatusDot status={next.status === 'overdue' ? 'urgent' : 'attention'} />
              <span className="truncate font-sans text-[12.5px] font-semibold text-foreground">
                {next.title} · {describeEntryRemaining(next, vehicle.currentMileage)}
              </span>
            </span>
          ) : (
            <span className="font-sans text-[12.5px] text-foreground-subtle">Rien de prévu</span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="truncate font-display text-base font-bold leading-none text-foreground">
              {vehicleDisplayName(vehicle)}
            </span>
            <span className="truncate font-mono text-[10.5px] leading-none text-foreground-subtle">
              {describeVehicle(vehicle)}
            </span>
          </div>
          {health && (
            <span className="flex flex-none items-center gap-2 rounded-md bg-surface-muted px-2.5 py-1.5">
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-full ${healthStyles[health.status].dot}`}
              />
              <span className="font-mono text-[11.5px] font-semibold leading-none text-foreground">
                {health.score}
              </span>
            </span>
          )}
        </div>
      )}
    </Link>
  );
}

/** The photo if there is one, the silhouette until there is. */
function Portrait({
  photoUrl,
  vehicle,
  height,
}: {
  photoUrl?: string;
  vehicle: Vehicle;
  height: number;
}) {
  return (
    <div
      className="grid place-items-center overflow-hidden rounded-xl bg-surface-muted"
      style={{ height }}
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <VehicleSilhouette type={vehicle.type} width={height * 1.65} />
      )}
    </div>
  );
}

/** `2003 · 645 cm³ · AB-123-CD`, from whatever the fiche actually holds. */
export function describeVehicle(vehicle: Vehicle): string {
  return [
    vehicle.year?.toString(),
    vehicle.engine || `${vehicle.make} ${vehicle.model}`,
    vehicle.registration || vehicleTypeLabels[vehicle.type],
  ]
    .filter(Boolean)
    .join(' · ');
}
