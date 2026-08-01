'use client';

import { formatIsoDate, formatMileage, plural, summarizeBriefing } from '@compagnon-meca/domain';
import Link from 'next/link';

import { AppNav } from '@/components/AppNav';
import { HealthBadge, HealthBar } from '@/components/HealthBadge';
import { MaintenanceEntryCard } from '@/components/MaintenanceEntryCard';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export default function DashboardPage() {
  const { briefing, isLoading } = useFleetBriefing();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Tableau de bord</h1>
        <AppNav />
      </div>

      {isLoading && <p className="text-foreground-subtle">Chargement…</p>}

      {briefing && briefing.fleet.vehicles === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-line p-6">
          <p className="text-foreground-muted">
            Aucun véhicule pour l&apos;instant. Ajoutez-en un : l&apos;application en déduira les
            entretiens à prévoir et vous les rappellera.
          </p>
          <Link
            href="/vehicles/new"
            className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
          >
            Ajouter un véhicule
          </Link>
        </div>
      )}

      {briefing && briefing.fleet.vehicles > 0 && (
        <>
          <section className="flex flex-col gap-3 rounded-lg border border-line p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  {briefing.fleet.vehicles} véhicule{plural(briefing.fleet.vehicles)} suivi
                  {plural(briefing.fleet.vehicles)}
                </h2>
                <p className="text-foreground-muted">{summarizeBriefing(briefing)}</p>
              </div>
              <HealthBadge status={briefing.fleet.status} score={briefing.fleet.score} />
            </div>
            <HealthBar status={briefing.fleet.status} score={briefing.fleet.score} />
          </section>

          <div className="flex flex-col gap-4">
            {briefing.vehicles.map((entry) => (
              <section
                key={entry.vehicle.id}
                className="flex flex-col gap-3 rounded-lg border border-line p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/vehicles/${entry.vehicle.id}`}
                      className="text-lg font-semibold hover:underline"
                    >
                      {entry.name}
                    </Link>
                    <p className="text-sm text-foreground-subtle">
                      {vehicleTypeLabels[entry.vehicle.type]} ·{' '}
                      {formatMileage(entry.vehicle.currentMileage)}
                      {entry.health.lastServiceDate
                        ? ` · dernier entretien le ${formatIsoDate(entry.health.lastServiceDate)}`
                        : ' · aucun entretien enregistré'}
                    </p>
                  </div>
                  <HealthBadge status={entry.health.status} score={entry.health.score} />
                </div>

                {entry.clear ? (
                  <p className="text-foreground-subtle">
                    Rien à prévoir dans les prochaines semaines.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {[...entry.overdue, ...entry.dueSoon].map((item) => (
                      <MaintenanceEntryCard
                        key={`${item.kind}-${item.id}`}
                        entry={item}
                        vehicle={entry.vehicle}
                      />
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap gap-4 text-sm">
                  <Link
                    href={`/calendrier?vehicule=${entry.vehicle.id}`}
                    className="text-accent hover:underline"
                  >
                    Voir son calendrier
                  </Link>
                  <Link
                    href={`/vehicles/${entry.vehicle.id}/entretiens/planifier`}
                    className="text-accent hover:underline"
                  >
                    Planifier un entretien
                  </Link>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
