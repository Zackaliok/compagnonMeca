'use client';

import { supportsTechnicalInspection, vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { Page } from '@/components/Page';
import { TechnicalInspectionList } from '@/components/TechnicalInspectionList';
import { Icon } from '@/components/ui/Icon';
import { Card, StatusDot } from '@/components/ui/Surface';
import {
  useDeleteTechnicalInspection,
  useInspectionStanding,
  useTechnicalInspections,
} from '@/hooks/useTechnicalInspections';
import { useVehicle } from '@/hooks/useVehicles';
import { describeInspectionDeadline, inspectionStatusStyles } from '@/lib/inspection-presentation';
import { buttonStyles } from '@/lib/ui';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export default function VehicleInspectionsPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: inspections } = useTechnicalInspections(vehicleId);
  const standing = useInspectionStanding(vehicleId);
  const deleteInspection = useDeleteTechnicalInspection(vehicleId);

  function handleDelete(id: string) {
    if (!confirm('Supprimer ce contrôle technique et les défaillances qui vont avec ?')) return;
    deleteInspection.mutate(id);
  }

  if (isLoading) {
    return (
      <Page title="Contrôle technique">
        <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>
      </Page>
    );
  }

  if (!vehicle) {
    return (
      <Page title="Contrôle technique">
        <p className="font-sans text-sm text-danger">Véhicule introuvable.</p>
      </Page>
    );
  }

  // Un vélo ou une remorque n'en passe pas : plutôt que de masquer un
  // écran atteignable par son adresse, on dit pourquoi il est vide.
  if (!supportsTechnicalInspection(vehicle.type)) {
    return (
      <Page title="Contrôle technique" subtitle={vehicleDisplayName(vehicle)}>
        <Card className="flex max-w-[820px] flex-col gap-4 p-6">
          <p className="font-sans text-[13.5px] leading-relaxed text-foreground-muted">
            Le contrôle technique ne concerne que les voitures et les motos. Ce véhicule est
            enregistré comme « {vehicleTypeLabels[vehicle.type].toLowerCase()} ».
          </p>
          <Link href={`/vehicles/${vehicle.id}`} className={buttonStyles.secondary}>
            Revenir à la fiche
          </Link>
        </Card>
      </Page>
    );
  }

  const status = standing?.status ?? 'none';
  const styles = inspectionStatusStyles[status];

  return (
    <Page
      title="Contrôle technique"
      subtitle={`${vehicleDisplayName(vehicle)} · ${vehicleTypeLabels[vehicle.type]}`}
      action={
        <Link
          href={`/vehicles/${vehicle.id}/controle-technique/new`}
          className={buttonStyles.primary}
        >
          <Icon name="plus" size={14} />
          <span className="hidden sm:inline">Enregistrer un contrôle</span>
        </Link>
      }
    >
      <div className="flex max-w-[900px] flex-col gap-5">
        <Link
          href={`/vehicles/${vehicle.id}`}
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour au véhicule
        </Link>

        <Card className="flex flex-col gap-3 p-6">
          <div className="flex flex-wrap items-center gap-3">
            <StatusDot
              status={
                status === 'valid'
                  ? 'good'
                  : status === 'due-soon' || status === 'counter-visit-due'
                    ? 'attention'
                    : status === 'none'
                      ? 'neutral'
                      : 'urgent'
              }
            />
            <h2 className={`font-display text-lg font-bold leading-none ${styles.text}`}>
              {styles.label}
            </h2>
          </div>

          {standing && (
            <p className="font-mono text-[11.5px] leading-relaxed text-foreground-subtle">
              {describeInspectionDeadline(standing)}
            </p>
          )}

          {standing && standing.outstandingDefects > 0 && (
            <p className="font-sans text-[13px] leading-relaxed text-foreground-muted">
              {standing.outstandingDefects === 1
                ? '1 défaillance reste à réparer avant la contre-visite.'
                : `${standing.outstandingDefects} défaillances restent à réparer avant la contre-visite.`}{' '}
              Cochez-les au fur et à mesure sur le contrôle concerné.
            </p>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-[15px] font-bold leading-none">Historique</h2>
            <Link
              href={`/vehicles/${vehicle.id}/controle-technique/new`}
              className={buttonStyles.link}
            >
              Enregistrer un contrôle
            </Link>
          </div>

          <TechnicalInspectionList
            vehicleId={vehicle.id}
            inspections={inspections ?? []}
            onDelete={handleDelete}
          />
        </Card>
      </div>
    </Page>
  );
}
