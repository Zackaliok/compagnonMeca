'use client';

import { VEHICLE_TYPES, formatCost, plural, type VehicleType } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Page } from '@/components/Page';
import { Icon } from '@/components/ui/Icon';
import { TogglePill } from '@/components/ui/Surface';
import { VehicleCard } from '@/components/VehicleCard';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useAllMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useToday } from '@/hooks/useToday';
import { useVehicles } from '@/hooks/useVehicles';
import { buttonStyles } from '@/lib/ui';
import { vehicleTypePluralLabels } from '@/lib/vehicle-type-labels';

export default function VehiclesPage() {
  const { data: vehicles, isLoading, isError } = useVehicles();
  const { data: records } = useAllMaintenanceRecords();
  const { briefing } = useFleetBriefing();
  const today = useToday();
  const [type, setType] = useState<VehicleType | 'all'>('all');

  const healthById = useMemo(
    () => new Map((briefing?.vehicles ?? []).map((entry) => [entry.vehicle.id, entry.health])),
    [briefing],
  );

  // Only the types actually in the garage get a filter: a "Vélos" pill
  // over a fleet of two cars filters nothing and asks a question the
  // garage has already answered.
  const presentTypes = VEHICLE_TYPES.filter((candidate) =>
    (vehicles ?? []).some((vehicle) => vehicle.type === candidate),
  );
  const shown = (vehicles ?? []).filter((vehicle) => type === 'all' || vehicle.type === type);

  const yearTotal = (records ?? [])
    .filter((record) => record.date.startsWith(today.slice(0, 4)))
    .reduce((total, record) => total + (record.cost ?? 0), 0);

  return (
    <Page
      title="Garage"
      subtitle={`${vehicles?.length ?? 0} véhicule${plural(vehicles?.length ?? 0)} suivi${plural(vehicles?.length ?? 0)}`}
      action={
        <Link href="/vehicles/new" className={buttonStyles.primary}>
          <Icon name="plus" size={14} />
          <span className="hidden sm:inline">Ajouter un véhicule</span>
        </Link>
      }
    >
      <div className="flex flex-col gap-5">
        {presentTypes.length > 1 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <TogglePill active={type === 'all'} onClick={() => setType('all')}>
              Tous
            </TogglePill>
            {presentTypes.map((candidate) => (
              <TogglePill
                key={candidate}
                active={type === candidate}
                onClick={() => setType(candidate)}
              >
                {vehicleTypePluralLabels[candidate]}
              </TogglePill>
            ))}
            <div className="flex-1" />
            <span className="font-mono text-[11px] leading-none text-foreground-subtle">
              {vehicles?.length} véhicule{plural(vehicles?.length ?? 0)} · {formatCost(yearTotal)}{' '}
              cette année
            </span>
          </div>
        )}

        {isLoading && <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}
        {isError && (
          <p className="font-sans text-sm text-danger">Impossible de charger vos véhicules.</p>
        )}

        {vehicles && vehicles.length === 0 && (
          <p className="font-sans text-[13.5px] text-foreground-subtle">
            Aucun véhicule pour l&apos;instant. Ajoutez-en un pour commencer à suivre son entretien.
          </p>
        )}

        {shown.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-2">
            {shown.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} health={healthById.get(vehicle.id)} />
            ))}
          </div>
        )}

        <Link
          href="/vehicles/new"
          className="flex h-[72px] items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-line text-foreground-subtle transition-colors hover:border-accent hover:text-accent"
        >
          <Icon name="plus" size={14} />
          <span className="font-sans text-[13.5px] font-semibold">Ajouter un véhicule</span>
        </Link>
      </div>
    </Page>
  );
}
