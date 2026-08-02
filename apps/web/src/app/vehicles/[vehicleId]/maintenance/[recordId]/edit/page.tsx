'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { MaintenanceRecordForm } from '@/components/MaintenanceRecordForm';
import { Page } from '@/components/Page';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import { useMaintenanceRecord, useUpdateMaintenanceRecord } from '@/hooks/useMaintenanceRecords';

export default function EditMaintenanceRecordPage() {
  const { vehicleId, recordId } = useParams<{ vehicleId: string; recordId: string }>();
  const router = useRouter();

  const { data: record, isLoading } = useMaintenanceRecord(recordId);
  const updateRecord = useUpdateMaintenanceRecord(recordId, vehicleId);

  if (isLoading) {
    return (
      <Page title="Modifier l'entretien">
        <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>
      </Page>
    );
  }

  if (!record) {
    return (
      <Page title="Modifier l'entretien">
        <p className="font-sans text-sm text-danger">Entretien introuvable.</p>
      </Page>
    );
  }

  return (
    <Page title="Modifier l'entretien" subtitle={record.title}>
      <div className="flex max-w-[820px] flex-col gap-5">
        <Link
          href={`/vehicles/${vehicleId}`}
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour au véhicule
        </Link>

        <Card className="p-6">
          <MaintenanceRecordForm
            vehicleId={vehicleId}
            defaultValues={record}
            submitLabel="Enregistrer"
            onSubmit={async (input) => {
              await updateRecord.mutateAsync(input);
              router.push(`/vehicles/${vehicleId}`);
            }}
          />
        </Card>
      </div>
    </Page>
  );
}
