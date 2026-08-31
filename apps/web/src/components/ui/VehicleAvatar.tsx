'use client';

import type { Vehicle } from '@compagnon-meca/domain';

import { VehicleGlyph } from '@/components/ui/VehicleSilhouette';
import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';

/**
 * The square a véhicule wears in a list: its own photo when the fiche has
 * one, the type glyph until then. Same footprint either way, so a fleet
 * where only half the véhicules are photographed still lines up.
 */
export function VehicleAvatar({
  vehicle,
  className = '',
}: {
  vehicle: Vehicle;
  className?: string;
}) {
  const photoUrl = useAttachmentUrl(vehicle.photoUri);

  if (!photoUrl) return <VehicleGlyph type={vehicle.type} className={className} />;

  return (
    <span
      aria-hidden
      className={`grid h-[30px] w-[30px] flex-none place-items-center overflow-hidden rounded-md bg-surface-muted ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoUrl} alt="" className="h-full w-full object-cover" />
    </span>
  );
}
