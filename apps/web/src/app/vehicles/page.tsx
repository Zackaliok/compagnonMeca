'use client';

import Link from 'next/link';

import { AppNav } from '@/components/AppNav';
import { HealthBadge } from '@/components/HealthBadge';
import { VehicleCard } from '@/components/VehicleCard';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useVehicles } from '@/hooks/useVehicles';

export default function VehiclesPage() {
  const { data: vehicles, isLoading, isError } = useVehicles();
  const { briefing } = useFleetBriefing();

  const healthByVehicle = new Map(
    (briefing?.vehicles ?? []).map((entry) => [entry.vehicle.id, entry.health]),
  );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Ma flotte</h1>
        <AppNav />
      </div>

      <Link
        href="/vehicles/new"
        className="self-start rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
      >
        Ajouter un véhicule
      </Link>

      {isLoading && <p className="text-foreground-subtle">Chargement…</p>}
      {isError && <p className="text-danger">Impossible de charger vos véhicules.</p>}

      {vehicles && vehicles.length === 0 && (
        <p className="text-foreground-subtle">
          Aucun véhicule pour l&apos;instant. Ajoutez-en un pour commencer à suivre son entretien.
        </p>
      )}

      {vehicles && vehicles.length > 0 && (
        <ul className="flex flex-col gap-3">
          {vehicles.map((vehicle) => {
            const health = healthByVehicle.get(vehicle.id);
            return (
              <li key={vehicle.id} className="flex flex-col gap-1">
                <VehicleCard vehicle={vehicle} />
                {health && (
                  <div className="flex flex-wrap items-center gap-2 pl-1">
                    <HealthBadge status={health.status} score={health.score} />
                    {health.next && (
                      <span className="text-sm text-foreground-subtle">
                        Prochain : {health.next.title}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
