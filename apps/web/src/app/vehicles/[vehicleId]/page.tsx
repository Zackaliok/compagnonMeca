'use client';

import {
  buildSpecSheet,
  engineTypeLabels,
  formatCost,
  formatIsoDate,
  formatMileage,
  formatTripDistance,
  inspectionStatusSeverity,
  linksForVehicle,
  plural,
  totalsByVehicle,
  supportsTechnicalInspection,
  vehicleDisplayName,
  type HealthStatus,
  type InspectionStatus,
  type SpecSheetRow,
  type Vehicle,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { ExportVehicleCsvButton } from '@/components/ExportVehicleCsvButton';
import { MaintenanceList } from '@/components/MaintenanceList';
import { OdometerDialog } from '@/components/OdometerDialog';
import { Page } from '@/components/Page';
import { Icon } from '@/components/ui/Icon';
import { ScoreDial } from '@/components/ui/ScoreDial';
import { Card, StatusDot } from '@/components/ui/Surface';
import { VehicleSilhouette } from '@/components/ui/VehicleSilhouette';
import { UpcomingEntryRow } from '@/components/UpcomingEntryRow';
import { describeVehicle } from '@/components/VehicleCard';
import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';
import { useVehicleHealth } from '@/hooks/useFleetBriefing';
import { useDeleteMaintenanceRecord, useMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useInspectionStanding } from '@/hooks/useTechnicalInspections';
import { useToday } from '@/hooks/useToday';
import { useBluetoothDeviceLinks, useTrips } from '@/hooks/useTrips';
import { useDeleteVehicle, useVehicle } from '@/hooks/useVehicles';
import { describeInspectionDeadline, inspectionStatusStyles } from '@/lib/inspection-presentation';
import {
  describeEntryRemaining,
  describeEntryTarget,
  entryProgress,
} from '@/lib/maintenance-presentation';
import { buttonStyles } from '@/lib/ui';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export default function VehicleDetailPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const router = useRouter();
  const today = useToday();
  const [odometerOpen, setOdometerOpen] = useState(false);

  const { data: vehicle, isLoading } = useVehicle(vehicleId);
  const { data: records } = useMaintenanceRecords(vehicleId);
  const health = useVehicleHealth(vehicleId);
  const inspectionStanding = useInspectionStanding(vehicleId);
  const { data: trips } = useTrips();
  const { data: deviceLinks } = useBluetoothDeviceLinks();
  const tripTotals = totalsByVehicle(trips ?? []).get(vehicleId);
  const vehicleLinks = linksForVehicle(deviceLinks ?? [], vehicleId);
  const deleteVehicle = useDeleteVehicle();
  const deleteRecord = useDeleteMaintenanceRecord(vehicleId);
  const photoUrl = useAttachmentUrl(vehicle?.photoUri);

  async function handleDeleteVehicle() {
    if (!vehicle || !confirm('Supprimer ce véhicule et tout son historique ?')) return;
    await deleteVehicle.mutateAsync(vehicle.id);
    router.push('/vehicles');
  }

  function handleDeleteRecord(id: string) {
    if (!confirm('Supprimer cet entretien ?')) return;
    deleteRecord.mutate(id);
  }

  if (isLoading) {
    return (
      <Page title="Véhicule">
        <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>
      </Page>
    );
  }

  if (!vehicle) {
    return (
      <Page title="Véhicule">
        <p className="font-sans text-sm text-danger">Véhicule introuvable.</p>
      </Page>
    );
  }

  const next = health?.next;
  const specSheet = buildSpecSheet(vehicle);

  return (
    <Page
      title={vehicleDisplayName(vehicle)}
      subtitle={`${vehicleTypeLabels[vehicle.type]} · ${formatMileage(vehicle.currentMileage)}`}
      action={
        <Link href={`/vehicles/${vehicle.id}/maintenance/new`} className={buttonStyles.primary}>
          <Icon name="plus" size={14} />
          <span className="hidden sm:inline">Nouvel entretien</span>
        </Link>
      }
    >
      <div className="flex flex-col gap-5">
        <Link
          href="/vehicles"
          className="flex w-fit items-center gap-2 font-sans text-xs font-semibold text-foreground-subtle hover:text-foreground"
        >
          <Icon name="back" size={14} />
          Retour au garage
        </Link>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex min-w-0 flex-col gap-5">
            <Card className="flex flex-col gap-6 p-6">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div className="flex min-w-0 flex-col gap-2">
                  <h2 className="font-display text-3xl font-bold leading-none tracking-tight">
                    {vehicleDisplayName(vehicle)}
                  </h2>
                  <p className="font-mono text-xs leading-none text-foreground-subtle">
                    {describeVehicle(vehicle)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Link
                    href={`/vehicles/${vehicle.id}/edit`}
                    aria-label="Modifier le véhicule"
                    title="Modifier"
                    className="grid h-10 w-10 place-items-center rounded-md bg-surface-muted text-foreground transition-colors hover:text-accent"
                  >
                    <Icon name="edit" size={16} />
                  </Link>
                  <button
                    type="button"
                    onClick={handleDeleteVehicle}
                    aria-label="Supprimer le véhicule"
                    title="Supprimer"
                    className="grid h-10 w-10 place-items-center rounded-md bg-surface-muted text-foreground transition-colors hover:text-danger"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                  {health && (
                    <ScoreDial
                      score={health.score}
                      status={health.status}
                      size={66}
                      thickness={7}
                    />
                  )}
                </div>
              </div>

              <div className="grid h-[230px] place-items-center overflow-hidden rounded-xl bg-surface-muted">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <VehicleSilhouette type={vehicle.type} width={380} />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <SpecTile
                  label="Compteur"
                  value={formatMileage(vehicle.currentMileage)}
                  onClick={() => setOdometerOpen(true)}
                  actionLabel="Relever le compteur"
                />
                <SpecTile
                  label="Moteur"
                  value={
                    vehicle.engine ||
                    (vehicle.engineType && engineTypeLabels[vehicle.engineType]) ||
                    vehicleTypeLabels[vehicle.type]
                  }
                />
                <SpecTile label="Huile" value={vehicle.oilGrade || '—'} />
                <SpecTile
                  label={vehicle.registration ? 'Immatriculation' : 'Année'}
                  value={vehicle.registration || vehicle.year?.toString() || '—'}
                />
              </div>

              {vehicle.notes && (
                <p className="font-sans text-[13.5px] leading-relaxed text-foreground-muted">
                  {vehicle.notes}
                </p>
              )}
            </Card>

            <Card className="flex flex-col gap-5 p-6">
              <h2 className="font-display text-[15px] font-bold leading-none">Fiche technique</h2>

              <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-5">
                  <SpecSheetColumn title="Ce véhicule" rows={specSheet.identity} />

                  {specSheet.mechanical.length > 0 ? (
                    <SpecSheetColumn title="Mécanique" rows={specSheet.mechanical} />
                  ) : (
                    <Link
                      href={`/vehicles/${vehicle.id}/edit`}
                      className="font-sans text-xs font-semibold text-accent hover:underline"
                    >
                      Ajouter les informations avancées (moteur, transmission, jantes…)
                    </Link>
                  )}
                </div>

                <div className="flex min-w-0 flex-col gap-2">
                  <SpecSheetColumn
                    title="Le modèle"
                    rows={specSheet.manufacturer}
                    empty="Le registre européen n'a rien de constant à dire sur ce modèle : chez la plupart des voitures, un même nom couvre trop de motorisations pour qu'une valeur soit vraie."
                  />
                  {specSheet.manufacturer.length > 0 && (
                    <p className="font-mono text-[10px] leading-[15px] text-foreground-faint">
                      Source : registre néerlandais d&apos;immatriculation (RDW, open data). Valeurs
                      communes à tous les exemplaires du modèle, pas relevées sur le vôtre.
                    </p>
                  )}
                </div>
              </div>
            </Card>

            <Card className="flex flex-col gap-4 p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold leading-none">Journal</h2>
                <div className="flex items-center gap-4">
                  <ExportVehicleCsvButton
                    vehicleId={vehicle.id}
                    label="Exporter le carnet (CSV)"
                    className={buttonStyles.link}
                  />
                  <Link
                    href={`/vehicles/${vehicle.id}/maintenance/new`}
                    className={buttonStyles.link}
                  >
                    Ajouter un entretien
                  </Link>
                </div>
              </div>

              <MaintenanceList
                vehicleId={vehicle.id}
                records={records ?? []}
                onDelete={handleDeleteRecord}
              />
            </Card>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            {next && (
              <div className="flex flex-col gap-3.5 rounded-2xl bg-accent-soft p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-display text-base font-bold leading-tight text-foreground">
                    {next.title}
                  </span>
                  <span className="flex-none font-mono text-xs font-semibold leading-none text-accent">
                    {describeEntryRemaining(next, vehicle.currentMileage)}
                  </span>
                </div>

                <div className="h-[7px] overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.round(entryProgress(next) * 100)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] leading-none text-foreground-subtle">
                    {health?.lastServiceDate
                      ? `Dernier — ${formatIsoDate(health.lastServiceDate)}`
                      : 'Aucun entretien enregistré'}
                  </span>
                  <span className="font-mono text-[11px] leading-none text-foreground-subtle">
                    {describeEntryTarget(next)}
                  </span>
                </div>

                <Link
                  href={`/vehicles/${vehicle.id}/maintenance/new?${new URLSearchParams({
                    intervention: next.title,
                    ...(next.reminder ? { rappel: next.reminder.id } : {}),
                  })}`}
                  className={`${buttonStyles.primary} mt-1 h-11 w-full`}
                >
                  Enregistrer cet entretien
                </Link>
              </div>
            )}

            <Card className="flex flex-col overflow-hidden">
              <Fact label="Dernier entretien">
                {health?.lastServiceDate ? formatIsoDate(health.lastServiceDate) : '—'}
              </Fact>
              <Fact label="Entretiens enregistrés">{health?.recordCount ?? 0}</Fact>
              <Fact label="Dépenses cumulées">{formatCost(health?.totalCost ?? 0)}</Fact>
              <Fact label="Assurance" tone={insuranceTone(vehicle, today)}>
                {vehicle.insuranceUntil
                  ? `Jusqu'au ${formatIsoDate(vehicle.insuranceUntil)}`
                  : 'Non renseignée'}
              </Fact>
              <Fact label="Type" last>
                {vehicleTypeLabels[vehicle.type]}
              </Fact>
            </Card>

            <Card className="flex flex-col gap-3.5 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold leading-none">Trajets mesurés</h2>
                <Link href="/trajets" className={buttonStyles.link}>
                  Tout voir
                </Link>
              </div>

              <p className="font-display text-sm font-bold leading-none text-foreground">
                {tripTotals
                  ? `${formatTripDistance(tripTotals.km)} sur ${tripTotals.count} trajet${plural(
                      tripTotals.count,
                    )}`
                  : 'Aucun trajet mesuré'}
              </p>

              <p className="font-mono text-[11px] leading-relaxed text-foreground-subtle">
                {vehicleLinks.length === 0
                  ? "Aucun appareil Bluetooth n'est lié à ce véhicule."
                  : vehicleLinks.map((link) => link.name ?? link.address).join(' · ')}
              </p>

              <Link href="/appareils" className={`${buttonStyles.secondary} mt-1 h-11 w-full`}>
                Lier un appareil
              </Link>
            </Card>

            {supportsTechnicalInspection(vehicle.type) && (
              <Card className="flex flex-col gap-3.5 p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-[15px] font-bold leading-none">
                    Contrôle technique
                  </h2>
                  <Link
                    href={`/vehicles/${vehicle.id}/controle-technique`}
                    className={buttonStyles.link}
                  >
                    Tout voir
                  </Link>
                </div>

                <div className="flex items-center gap-2.5">
                  <StatusDot status={inspectionTone(inspectionStanding?.status)} />
                  <span
                    className={`font-display text-sm font-bold leading-none ${
                      inspectionStatusStyles[inspectionStanding?.status ?? 'none'].text
                    }`}
                  >
                    {inspectionStatusStyles[inspectionStanding?.status ?? 'none'].label}
                  </span>
                </div>

                {inspectionStanding && (
                  <p className="font-mono text-[11px] leading-relaxed text-foreground-subtle">
                    {describeInspectionDeadline(inspectionStanding)}
                  </p>
                )}

                {inspectionStanding && inspectionStanding.outstandingDefects > 0 && (
                  <p className="font-sans text-[13px] leading-relaxed text-foreground-muted">
                    {inspectionStanding.outstandingDefects === 1
                      ? '1 défaillance à réparer'
                      : `${inspectionStanding.outstandingDefects} défaillances à réparer`}{' '}
                    avant la contre-visite.
                  </p>
                )}

                <Link
                  href={`/vehicles/${vehicle.id}/controle-technique/new`}
                  className={`${buttonStyles.secondary} mt-1 h-11 w-full`}
                >
                  Enregistrer un contrôle
                </Link>
              </Card>
            )}

            <Card className="flex flex-col gap-3.5 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold leading-none">
                  Échéances de ce véhicule
                </h2>
                <Link
                  href={`/vehicles/${vehicle.id}/entretiens/planifier`}
                  className={buttonStyles.link}
                >
                  Planifier
                </Link>
              </div>

              {health && health.pending.length === 0 && (
                <p className="font-sans text-[13px] text-foreground-subtle">
                  Rien de prévu. L&apos;application proposera des jalons dès qu&apos;un entretien
                  approchera.
                </p>
              )}

              <div className="flex flex-col gap-2.5">
                {health?.pending.slice(0, 6).map((entry) => (
                  <UpcomingEntryRow
                    key={`${entry.kind}-${entry.id}`}
                    entry={entry}
                    vehicle={vehicle}
                  />
                ))}
              </div>

              {health && health.pending.length > 6 && (
                <Link href={`/calendrier?vehicule=${vehicle.id}`} className={buttonStyles.link}>
                  Voir les {health.pending.length} échéances de l&apos;agenda
                </Link>
              )}
            </Card>
          </div>
        </div>
      </div>

      {odometerOpen && (
        <OdometerDialog
          vehicle={vehicle}
          records={records ?? []}
          onClose={() => setOdometerOpen(false)}
        />
      )}
    </Page>
  );
}

/**
 * One half of the fiche technique. The two halves are labelled rather than
 * merged: "ce véhicule" is what the user typed and can fix from the form,
 * "le modèle" is what the register says about every example of it.
 */
function SpecSheetColumn({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: SpecSheetRow[];
  empty?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <h3 className="font-mono text-[9px] uppercase leading-none tracking-[0.1em] text-foreground-subtle">
        {title}
      </h3>

      {rows.length === 0 && empty ? (
        <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">{empty}</p>
      ) : (
        <dl className="flex flex-col">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-b-0"
            >
              <dt className="font-sans text-[13px] text-foreground-subtle">{row.label}</dt>
              <dd className="text-right font-sans text-[13px] font-semibold text-foreground">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/**
 * One of the four figures under the portrait. The compteur one is a
 * button: it is the single field of the fiche that changes on its own
 * between two entretiens, so it gets edited where it is read.
 */
function SpecTile({
  label,
  value,
  onClick,
  actionLabel,
}: {
  label: string;
  value: string;
  onClick?: () => void;
  actionLabel?: string;
}) {
  const inside = (
    <>
      <span className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase leading-none tracking-[0.1em] text-foreground-subtle">
        {label}
        {onClick && <Icon name="edit" size={11} />}
      </span>
      <span className="truncate font-display text-[15px] font-bold leading-none text-foreground">
        {value}
      </span>
    </>
  );

  const shape = 'flex flex-col gap-2 rounded-lg bg-surface-muted px-4 py-3.5';

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      title={actionLabel}
      aria-label={actionLabel}
      className={`${shape} text-left transition-colors hover:bg-accent-soft`}
    >
      {inside}
    </button>
  ) : (
    <div className={shape}>{inside}</div>
  );
}

function Fact({
  label,
  children,
  tone,
  last = false,
}: {
  label: string;
  children: ReactNode;
  tone?: 'danger';
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 px-5 py-4 ${last ? '' : 'border-b border-line'}`}
    >
      <span className="font-sans text-[13px] text-foreground-subtle">{label}</span>
      <span
        className={`text-right font-sans text-[13px] font-semibold ${tone === 'danger' ? 'text-danger' : 'text-foreground'}`}
      >
        {children}
      </span>
    </div>
  );
}

/** An expired insurance is the one fact on this list worth turning red. */
function insuranceTone(vehicle: Vehicle, today: string): 'danger' | undefined {
  return vehicle.insuranceUntil && vehicle.insuranceUntil < today ? 'danger' : undefined;
}

/** The inspection standing, in the colours the rest of the fiche already uses. */
function inspectionTone(status: InspectionStatus | undefined): HealthStatus | 'neutral' {
  return status ? inspectionStatusSeverity(status) : 'neutral';
}
