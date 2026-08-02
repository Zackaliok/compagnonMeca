'use client';

import { plural, vehicleDisplayName } from '@compagnon-meca/domain';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

import { MaintenanceTimeline } from '@/components/MaintenanceTimeline';
import { MonthCalendar } from '@/components/MonthCalendar';
import { VehicleActionButton } from '@/components/NewMaintenanceButton';
import { Card, FilterPill, SectionLabel } from '@/components/ui/Surface';
import { useFleetCalendar } from '@/hooks/useFleetBriefing';
import { useToday } from '@/hooks/useToday';
import { useVehicles } from '@/hooks/useVehicles';

export function CalendarView() {
  const searchParams = useSearchParams();
  const selectedId = searchParams.get('vehicule') ?? undefined;
  const today = useToday();

  const { data: vehicles } = useVehicles();
  const { entries, isLoading } = useFleetCalendar(selectedId);

  const vehiclesById = useMemo(
    () => new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  // The calendar shows the whole timeline, past entretiens included; the
  // panel beside it only carries what is still owed, since that is what
  // there is anything to do about.
  const todo = entries.filter((entry) => entry.kind !== 'record');

  return (
    <div className="flex flex-col gap-5">
      {vehicles && vehicles.length > 1 && (
        <nav aria-label="Filtrer par véhicule" className="flex flex-wrap gap-2.5">
          <FilterPill href="/calendrier" active={!selectedId}>
            Tous les véhicules
          </FilterPill>
          {vehicles.map((vehicle) => (
            <FilterPill
              key={vehicle.id}
              href={`/calendrier?vehicule=${vehicle.id}`}
              active={selectedId === vehicle.id}
            >
              {vehicleDisplayName(vehicle)}
            </FilterPill>
          ))}
        </nav>
      )}

      {isLoading && <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}

      {vehicles && vehicles.length === 0 ? (
        <p className="font-sans text-[13.5px] text-foreground-subtle">
          Ajoutez un véhicule pour voir apparaître son calendrier d&apos;entretien.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Card className="p-6">
            <MonthCalendar entries={entries} today={today} />
          </Card>

          <div className="flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <SectionLabel>Prochaines échéances</SectionLabel>
              <span className="font-mono text-[11px] leading-none text-foreground-subtle">
                {todo.length} active{plural(todo.length)}
              </span>
            </div>

            <MaintenanceTimeline
              entries={todo}
              vehiclesById={vehiclesById}
              showVehicle={!selectedId}
              emptyMessage="Rien à effectuer pour le moment."
            />

            <VehicleActionButton
              hrefFor={(vehicleId) => `/vehicles/${vehicleId}/entretiens/planifier`}
              label="Programmer une échéance"
              question="Sur quel véhicule ?"
              className="mt-1 flex h-[52px] items-center justify-center gap-2.5 rounded-lg border-[1.5px] border-dashed border-line font-sans text-[13px] font-semibold text-foreground-subtle transition-colors hover:border-accent hover:text-accent"
            />
          </div>
        </div>
      )}
    </div>
  );
}
