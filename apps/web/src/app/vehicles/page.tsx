'use client';

import Link from 'next/link';

import { VehicleCard } from '@/components/VehicleCard';
import { useVehicles } from '@/hooks/useVehicles';

export default function VehiclesPage() {
  const { data: vehicles, isLoading, isError } = useVehicles();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Ma flotte</h1>
        <div className="flex items-center gap-4">
          <Link href="/sauvegarde" className="text-sm text-accent hover:underline">
            Réglages
          </Link>
          <Link
            href="/vehicles/new"
            className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
          >
            Ajouter un véhicule
          </Link>
        </div>
      </div>

      {isLoading && <p className="text-foreground-subtle">Chargement…</p>}
      {isError && <p className="text-danger">Impossible de charger vos véhicules.</p>}

      {vehicles && vehicles.length === 0 && (
        <p className="text-foreground-subtle">
          Aucun véhicule pour l&apos;instant. Ajoutez-en un pour commencer à suivre son entretien.
        </p>
      )}

      {vehicles && vehicles.length > 0 && (
        <ul className="flex flex-col gap-3">
          {vehicles.map((vehicle) => (
            <li key={vehicle.id}>
              <VehicleCard vehicle={vehicle} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
