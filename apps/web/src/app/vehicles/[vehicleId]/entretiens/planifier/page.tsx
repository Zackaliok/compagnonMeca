'use client';

import { vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { Page } from '@/components/Page';
import { PlannedMaintenanceForm } from '@/components/PlannedMaintenanceForm';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import { usePlanMaintenance } from '@/hooks/useMaintenanceReminders';
import { useVehicle } from '@/hooks/useVehicles';

export default function PlanMaintenancePage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();
  const { data: vehicle } = useVehicle(vehicleId);
  const planMaintenance = usePlanMaintenance(vehicleId);

  return (
    <Page
      title="Planifier un entretien"
      subtitle={vehicle ? vehicleDisplayName(vehicle) : 'à une date que vous choisissez'}
    >
      <div className="flex max-w-[820px] flex-col gap-5">
        <Link
          href={`/vehicles/${vehicleId}`}
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour au véhicule
        </Link>

        <Card className="p-6">
          <PlannedMaintenanceForm
            submitLabel="Ajouter à l'agenda"
            onSubmit={async (values) => {
              await planMaintenance.mutateAsync(values);
              router.push(`/calendrier?vehicule=${vehicleId}`);
            }}
          />
        </Card>

        {planMaintenance.isError && (
          <p className="font-sans text-[13px] text-danger">
            L&apos;entretien n&apos;a pas pu être enregistré.
          </p>
        )}
      </div>
    </Page>
  );
}
