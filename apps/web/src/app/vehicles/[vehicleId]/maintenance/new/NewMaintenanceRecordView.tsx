'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';

import { MaintenanceRecordForm } from '@/components/MaintenanceRecordForm';
import { useCreateMaintenanceRecord } from '@/hooks/useMaintenanceRecords';
import { useMarkReminderDone } from '@/hooks/useMaintenanceReminders';

export function NewMaintenanceRecordView() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const createRecord = useCreateMaintenanceRecord(vehicleId);
  const markDone = useMarkReminderDone();

  // Set when the form was opened from a rappel: the intervention is
  // prefilled, and saving is what validates that rappel.
  const reminderId = searchParams.get('rappel');
  const intervention = searchParams.get('intervention') ?? undefined;

  return (
    <MaintenanceRecordForm
      vehicleId={vehicleId}
      initialTitle={intervention}
      submitLabel="Ajouter"
      onSubmit={async (input) => {
        const record = await createRecord.mutateAsync(input);
        if (reminderId) await markDone.mutateAsync({ id: reminderId, recordId: record.id });
        router.push(`/vehicles/${vehicleId}`);
      }}
    />
  );
}
