'use client';

import { useParams, useRouter } from 'next/navigation';

import { VehicleForm } from '@/components/VehicleForm';
import { useUpdateVehicle, useVehicle } from '@/hooks/useVehicles';

export default function EditVehiclePage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const updateVehicle = useUpdateVehicle(vehicleId);

  if (isLoading) return <p className="p-6 text-foreground-subtle">Chargement…</p>;
  if (!vehicle) return <p className="p-6 text-danger">Véhicule introuvable.</p>;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Modifier le véhicule</h1>
      <VehicleForm
        defaultValues={vehicle}
        submitLabel="Enregistrer"
        onSubmit={async (input) => {
          await updateVehicle.mutateAsync(input);
          router.push(`/vehicles/${vehicleId}`);
        }}
      />
    </main>
  );
}
