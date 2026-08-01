'use client';

import { vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

import { MaintenanceTimeline } from '@/components/MaintenanceTimeline';
import { useFleetCalendar } from '@/hooks/useFleetBriefing';
import { useVehicles } from '@/hooks/useVehicles';

export function CalendarView() {
  const searchParams = useSearchParams();
  const selectedId = searchParams.get('vehicule') ?? undefined;

  const { data: vehicles } = useVehicles();
  const { entries, isLoading } = useFleetCalendar(selectedId);

  const vehiclesById = useMemo(
    () => new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  // The two halves read in opposite directions: what is coming starts
  // with the most urgent, what is done starts with the most recent.
  const todo = entries.filter((entry) => entry.kind !== 'record');
  const history = entries.filter((entry) => entry.kind === 'record').reverse();

  const selected = selectedId ? vehiclesById.get(selectedId) : undefined;

  return (
    <>
      {vehicles && vehicles.length > 1 && (
        <nav aria-label="Filtrer par véhicule" className="flex flex-wrap gap-2">
          <FilterChip href="/calendrier" active={!selectedId} label="Tous les véhicules" />
          {vehicles.map((vehicle) => (
            <FilterChip
              key={vehicle.id}
              href={`/calendrier?vehicule=${vehicle.id}`}
              active={selectedId === vehicle.id}
              label={vehicleDisplayName(vehicle)}
            />
          ))}
        </nav>
      )}

      {isLoading && <p className="text-foreground-subtle">Chargement…</p>}

      {selected && (
        <Link
          href={`/vehicles/${selected.id}/entretiens/planifier`}
          className="self-start rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
        >
          Planifier un entretien
        </Link>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">
          À effectuer{todo.length > 0 ? ` (${todo.length})` : ''}
        </h2>
        <p className="text-sm text-foreground-subtle">
          Les entretiens que vous avez planifiés à une date précise, et les jalons suggérés
          automatiquement — ces derniers glissent d&apos;une semaine à chaque rappel tant
          qu&apos;ils ne sont pas validés.
        </p>
        <MaintenanceTimeline
          entries={todo}
          vehiclesById={vehiclesById}
          showVehicle={!selectedId}
          emptyMessage="Rien à effectuer pour le moment."
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">
          Entretiens passés{history.length > 0 ? ` (${history.length})` : ''}
        </h2>
        <MaintenanceTimeline
          entries={history}
          vehiclesById={vehiclesById}
          showVehicle={!selectedId}
          emptyMessage="Aucun entretien enregistré pour l'instant."
        />
      </section>

      {vehicles && vehicles.length === 0 && (
        <p className="text-foreground-subtle">
          Ajoutez un véhicule pour voir apparaître son calendrier d&apos;entretien.
        </p>
      )}
    </>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={`rounded-full px-3 py-1 text-sm font-medium ${
        active ? 'bg-accent text-on-accent' : 'border border-line-strong text-foreground-muted'
      }`}
    >
      {label}
    </Link>
  );
}
