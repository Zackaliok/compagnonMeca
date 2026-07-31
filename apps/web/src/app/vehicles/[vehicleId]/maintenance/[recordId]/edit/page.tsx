'use client';

import { useParams, useRouter } from 'next/navigation';

import { MaintenanceRecordForm } from '@/components/MaintenanceRecordForm';
import { useMaintenanceRecord, useUpdateMaintenanceRecord } from '@/hooks/useMaintenanceRecords';

export default function EditMaintenanceRecordPage() {
  const { vehicleId, recordId } = useParams<{ vehicleId: string; recordId: string }>();
  const router = useRouter();

  const { data: record, isLoading } = useMaintenanceRecord(recordId);
  const updateRecord = useUpdateMaintenanceRecord(recordId, vehicleId);

  if (isLoading) return <p className="p-6 text-foreground-subtle">Chargement…</p>;
  if (!record) return <p className="p-6 text-danger">Entretien introuvable.</p>;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Modifier l&apos;entretien</h1>
      <MaintenanceRecordForm
        vehicleId={vehicleId}
        defaultValues={record}
        submitLabel="Enregistrer"
        onSubmit={async (input) => {
          await updateRecord.mutateAsync(input);
          router.push(`/vehicles/${vehicleId}`);
        }}
      />
    </main>
  );
}
