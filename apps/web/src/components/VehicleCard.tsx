'use client';

import type { Vehicle } from '@compagnon-meca/domain';
import { formatMileage } from '@compagnon-meca/domain';
import Link from 'next/link';

import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const photoUrl = useAttachmentUrl(vehicle.photoUri);

  return (
    <Link
      href={`/vehicles/${vehicle.id}`}
      className="flex items-center gap-4 rounded-lg border border-line p-4 hover:border-accent"
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="h-16 w-16 rounded-md object-cover" />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-md bg-surface-muted text-foreground-faint">
          {vehicleTypeLabels[vehicle.type][0]}
        </div>
      )}
      <div className="flex flex-col">
        <span className="font-semibold">
          {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
        </span>
        <span className="text-sm text-foreground-subtle">
          {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
        </span>
        <span className="text-sm text-foreground-subtle">
          {formatMileage(vehicle.currentMileage)}
        </span>
      </div>
    </Link>
  );
}
