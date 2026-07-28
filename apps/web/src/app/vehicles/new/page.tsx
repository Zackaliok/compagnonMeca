'use client';

import { useRouter } from 'next/navigation';

import { VehicleForm } from '@/components/VehicleForm';
import { useCreateVehicle } from '@/hooks/useVehicles';

export default function NewVehiclePage() {
  const router = useRouter();
  const createVehicle = useCreateVehicle();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Ajouter un véhicule</h1>
      <VehicleForm
        submitLabel="Ajouter"
        onSubmit={async (input) => {
          const vehicle = await createVehicle.mutateAsync(input);
          router.push(`/vehicles/${vehicle.id}`);
        }}
      />
    </main>
  );
}
