'use client';

import { useParams, useRouter } from 'next/navigation';

import { MaintenanceRecordForm } from '@/components/MaintenanceRecordForm';
import { useCreateMaintenanceRecord } from '@/hooks/useMaintenanceRecords';

export default function NewMaintenanceRecordPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();
  const createRecord = useCreateMaintenanceRecord(vehicleId);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Ajouter un entretien</h1>
      <MaintenanceRecordForm
        vehicleId={vehicleId}
        submitLabel="Ajouter"
        onSubmit={async (input) => {
          await createRecord.mutateAsync(input);
          router.push(`/vehicles/${vehicleId}`);
        }}
      />
    </main>
  );
}
