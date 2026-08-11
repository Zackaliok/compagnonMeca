'use client';

import {
  formatIsoDate,
  inspectionKindLabels,
  sortInspectionsByDateDesc,
  supportsTechnicalInspection,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { Page } from '@/components/Page';
import { TechnicalInspectionForm } from '@/components/TechnicalInspectionForm';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import {
  useTechnicalInspection,
  useTechnicalInspections,
  useUpdateTechnicalInspection,
} from '@/hooks/useTechnicalInspections';
import { useVehicle } from '@/hooks/useVehicles';

export default function EditTechnicalInspectionPage() {
  const { vehicleId, inspectionId } = useParams<{ vehicleId: string; inspectionId: string }>();
  const router = useRouter();

  const { data: vehicle } = useVehicle(vehicleId);
  const { data: inspection, isLoading } = useTechnicalInspection(inspectionId);
  const { data: inspections } = useTechnicalInspections(vehicleId);
  const updateInspection = useUpdateTechnicalInspection(inspectionId, vehicleId);

  if (isLoading) {
    return (
      <Page title="Modifier le contrôle technique">
        <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>
      </Page>
    );
  }

  if (!inspection || !vehicle || !supportsTechnicalInspection(vehicle.type)) {
    return (
      <Page title="Modifier le contrôle technique">
        <p className="font-sans text-sm text-danger">Contrôle technique introuvable.</p>
      </Page>
    );
  }

  // La périodique de référence pour la validité d'une contre-visite —
  // celle qu'on est en train de modifier ne peut pas être sa propre
  // référence.
  const lastPeriodic = sortInspectionsByDateDesc(inspections ?? []).find(
    (entry) => entry.kind === 'periodic' && entry.id !== inspection.id,
  );

  return (
    <Page
      title="Modifier le contrôle technique"
      subtitle={`${inspectionKindLabels[inspection.kind]} du ${formatIsoDate(inspection.date)}`}
      action={<span />}
    >
      <div className="flex max-w-[900px] flex-col gap-5">
        <Link
          href={`/vehicles/${vehicleId}/controle-technique`}
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour aux contrôles techniques
        </Link>

        <Card className="p-6">
          <TechnicalInspectionForm
            vehicleId={vehicleId}
            vehicleType={vehicle.type}
            currentMileage={vehicle.currentMileage}
            lastPeriodicDate={lastPeriodic?.date}
            defaultValues={inspection}
            submitLabel="Enregistrer"
            onSubmit={async (input) => {
              await updateInspection.mutateAsync(input);
              router.push(`/vehicles/${vehicleId}/controle-technique`);
            }}
          />
        </Card>
      </div>
    </Page>
  );
}
