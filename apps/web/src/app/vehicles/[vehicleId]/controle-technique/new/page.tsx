'use client';

import {
  sortInspectionsByDateDesc,
  supportsTechnicalInspection,
  vehicleDisplayName,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { Page } from '@/components/Page';
import { TechnicalInspectionForm } from '@/components/TechnicalInspectionForm';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import {
  useCreateTechnicalInspection,
  useTechnicalInspections,
} from '@/hooks/useTechnicalInspections';
import { useVehicle } from '@/hooks/useVehicles';

export default function NewTechnicalInspectionPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: inspections } = useTechnicalInspections(vehicleId);
  const createInspection = useCreateTechnicalInspection(vehicleId);

  if (isLoading) {
    return (
      <Page title="Enregistrer un contrôle technique">
        <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>
      </Page>
    );
  }

  if (!vehicle || !supportsTechnicalInspection(vehicle.type)) {
    return (
      <Page title="Enregistrer un contrôle technique">
        <p className="font-sans text-sm text-danger">
          {vehicle
            ? 'Le contrôle technique ne concerne que les voitures et les motos.'
            : 'Véhicule introuvable.'}
        </p>
      </Page>
    );
  }

  const lastPeriodic = sortInspectionsByDateDesc(inspections ?? []).find(
    (inspection) => inspection.kind === 'periodic',
  );

  return (
    <Page
      title="Enregistrer un contrôle technique"
      subtitle={`${vehicleDisplayName(vehicle)} · recopiez le procès-verbal, défaillances comprises`}
      action={<span />}
    >
      <div className="flex max-w-[900px] flex-col gap-5">
        <Link
          href={`/vehicles/${vehicle.id}/controle-technique`}
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour aux contrôles techniques
        </Link>

        <Card className="p-6">
          <TechnicalInspectionForm
            vehicleId={vehicle.id}
            vehicleType={vehicle.type}
            currentMileage={vehicle.currentMileage}
            lastPeriodicDate={lastPeriodic?.date}
            submitLabel="Enregistrer le contrôle"
            onSubmit={async (input) => {
              await createInspection.mutateAsync(input);
              router.push(`/vehicles/${vehicle.id}/controle-technique`);
            }}
          />
        </Card>
      </div>
    </Page>
  );
}
