'use client';

import {
  formatCost,
  formatDayDistance,
  monthlyActivity,
  monthlySpending,
  plural,
  summarizeBriefing,
  vehicleDisplayName,
} from '@compagnon-meca/domain';
import Link from 'next/link';
import { useMemo } from 'react';

import { Page } from '@/components/Page';
import { Icon } from '@/components/ui/Icon';
import { ScoreDial } from '@/components/ui/ScoreDial';
import { Card, StatTile, StatusDot, StatusPill } from '@/components/ui/Surface';
import { UpcomingEntryRow } from '@/components/UpcomingEntryRow';
import { VehicleCard } from '@/components/VehicleCard';
import { useFleetBriefing } from '@/hooks/useFleetBriefing';
import { useAllMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useToday } from '@/hooks/useToday';
import { useVehicles } from '@/hooks/useVehicles';
import { describeEntryRemaining, statusStyles } from '@/lib/maintenance-presentation';
import { buttonStyles } from '@/lib/ui';

const longDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const shortMonth = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' });

/** How tall the tallest bar of the dépenses chart stands, in pixels. */
const CHART_HEIGHT = 108;

export default function DashboardPage() {
  const { briefing, isLoading } = useFleetBriefing();
  const { data: vehicles } = useVehicles();
  const { data: records } = useAllMaintenanceRecords();
  const today = useToday();

  const activity = useMemo(
    () => monthlyActivity({ vehicles: vehicles ?? [], records: records ?? [], today }),
    [vehicles, records, today],
  );
  const spending = useMemo(
    () => monthlySpending({ records: records ?? [], today }),
    [records, today],
  );

  const vehiclesById = useMemo(
    () => new Map((vehicles ?? []).map((vehicle) => [vehicle.id, vehicle])),
    [vehicles],
  );

  // Everything still waiting, across the fleet, most urgent first — the
  // per-vehicle lists are already in that order, but interleaved they are
  // not.
  const pending = useMemo(
    () =>
      (briefing?.vehicles ?? [])
        .flatMap((entry) => entry.health.pending)
        .sort((a, b) => a.daysFromToday - b.daysFromToday),
    [briefing],
  );

  const next = pending[0];
  const nextVehicle = next ? vehiclesById.get(next.vehicleId) : undefined;
  const planned = pending.length - (briefing?.totalOverdue ?? 0) - (briefing?.totalDueSoon ?? 0);
  const yearTotal = (records ?? [])
    .filter((record) => record.date.startsWith(today.slice(0, 4)))
    .reduce((total, record) => total + (record.cost ?? 0), 0);

  return (
    <Page
      title="Tableau de bord"
      subtitle={`${capitalize(longDate.format(new Date(`${today}T00:00:00Z`)))}${
        briefing ? ` · ${summarizeBriefing(briefing).toLowerCase()}` : ''
      }`}
    >
      {isLoading && <p className="font-mono text-xs text-foreground-subtle">Chargement…</p>}

      {briefing && briefing.fleet.vehicles === 0 && <EmptyGarage />}

      {briefing && briefing.fleet.vehicles > 0 && (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
          <div className="flex min-w-0 flex-col gap-5">
            <Card className="flex flex-col items-start gap-6 p-6 lg:flex-row lg:items-center">
              <ScoreDial
                score={briefing.fleet.score}
                status={briefing.fleet.status}
                size={132}
                thickness={11}
                showTotal
              />

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <h2 className="font-display text-xl font-bold leading-tight tracking-tight">
                  Santé de la flotte
                </h2>
                <p className="max-w-[420px] text-pretty font-sans text-[13.5px] leading-relaxed text-foreground-subtle">
                  {briefing.fleet.vehicles} véhicule{plural(briefing.fleet.vehicles)} suivi
                  {plural(briefing.fleet.vehicles)}.{' '}
                  {next && nextVehicle
                    ? `Prochaine échéance : ${next.title} sur ${vehicleDisplayName(nextVehicle)} — ${describeEntryRemaining(next, nextVehicle.currentMileage)}.`
                    : 'Rien n’attend de votre part pour le moment.'}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {briefing.totalOverdue > 0 && (
                    <StatusPill status="urgent">{briefing.totalOverdue} en retard</StatusPill>
                  )}
                  {briefing.totalDueSoon > 0 && (
                    <StatusPill status="attention">{briefing.totalDueSoon} à surveiller</StatusPill>
                  )}
                  {planned > 0 && (
                    <StatusPill status="good">
                      {planned} planifiée{plural(planned)}
                    </StatusPill>
                  )}
                </div>
              </div>

              <div className="hidden w-px self-stretch bg-line lg:block" />

              <div className="flex w-full gap-6 lg:w-[148px] lg:flex-none lg:flex-col lg:gap-4">
                <StatTile
                  value={activity.serviceCount}
                  label={`entretien${plural(activity.serviceCount)} ce mois`}
                />
                <StatTile value={formatCost(activity.spent)} label="dépensés ce mois" />
                <StatTile
                  value={activity.estimatedKm.toLocaleString('fr-FR')}
                  label="km/mois estimés"
                />
              </div>
            </Card>

            {next && nextVehicle && (
              <Link
                href={`/vehicles/${next.vehicleId}`}
                className="flex items-center gap-4 rounded-xl bg-accent-soft p-5"
              >
                <span className="grid h-11 w-11 flex-none place-items-center rounded-lg bg-accent text-on-accent">
                  <Icon name="agenda" size={20} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="truncate font-display text-base font-bold leading-tight text-foreground">
                    {next.title}
                  </span>
                  <span className="truncate font-mono text-[11.5px] leading-none text-accent">
                    {vehicleDisplayName(nextVehicle)} ·{' '}
                    {describeEntryRemaining(next, nextVehicle.currentMileage)}
                    {next.reminder?.dueMileage != null ? ' — au premier atteint' : ''}
                  </span>
                </span>
                <span className="hidden font-sans text-xs font-semibold text-accent sm:inline">
                  Voir le véhicule
                </span>
                <Icon name="chevron" size={14} className="flex-none text-accent" />
              </Link>
            )}

            <Card className="flex flex-col gap-5 p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[15px] font-bold leading-none">
                  Dépenses par mois
                </h2>
                <span className="font-mono text-[11px] leading-none text-foreground-subtle">
                  {today.slice(0, 4)} · {formatCost(yearTotal)} cumulés
                </span>
              </div>
              <SpendingChart months={spending} />
            </Card>

            <Card className="flex flex-col gap-3.5 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold leading-none">
                  Prochaines échéances
                </h2>
                <Link href="/calendrier" className={buttonStyles.link}>
                  Tout voir
                </Link>
              </div>

              {pending.length === 0 ? (
                <p className="font-sans text-[13px] text-foreground-subtle">
                  Rien à prévoir dans les prochaines semaines.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {pending.slice(0, 4).map((entry) => (
                    <UpcomingEntryRow
                      key={`${entry.kind}-${entry.id}`}
                      entry={entry}
                      vehicle={vehiclesById.get(entry.vehicleId)}
                      showVehicle
                    />
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            {briefing.vehicles.map((entry) => (
              <VehicleCard
                key={entry.vehicle.id}
                vehicle={entry.vehicle}
                health={entry.health}
                size="md"
              />
            ))}

            <Card className="flex flex-col gap-3.5 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold leading-none">
                  Derniers rappels
                </h2>
                <Link href="/rappels" className={buttonStyles.link}>
                  Tout voir
                </Link>
              </div>

              {briefing.totalOverdue + briefing.totalDueSoon === 0 ? (
                <p className="font-sans text-[13px] text-foreground-subtle">
                  Aucun rappel en attente.
                </p>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {briefing.vehicles
                    .flatMap((entry) => [...entry.overdue, ...entry.dueSoon])
                    .sort((a, b) => a.daysFromToday - b.daysFromToday)
                    .slice(0, 3)
                    .map((entry) => (
                      <Link
                        key={`${entry.kind}-${entry.id}`}
                        href="/rappels"
                        className="flex items-start gap-3"
                      >
                        <span
                          aria-hidden
                          className={`mt-1 h-3 w-3 flex-none rounded-full ${statusStyles[entry.status].fill}`}
                        />
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="truncate font-sans text-[13px] font-semibold text-foreground">
                            {entry.title}
                          </span>
                          <span className="truncate font-mono text-[10.5px] leading-tight text-foreground-subtle">
                            {vehiclesById.get(entry.vehicleId)
                              ? vehicleDisplayName(vehiclesById.get(entry.vehicleId)!)
                              : ''}{' '}
                            · {statusStyles[entry.status].label.toLowerCase()}
                          </span>
                        </span>
                        <span className="flex-none font-mono text-[10px] leading-none text-foreground-subtle">
                          {formatDayDistance(entry.daysFromToday)}
                        </span>
                      </Link>
                    ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </Page>
  );
}

/** The six-month run of bars. Empty months keep their slot — see `monthlySpending`. */
function SpendingChart({ months }: { months: { key: string; spent: number }[] }) {
  const max = Math.max(...months.map((month) => month.spent), 1);

  return (
    <div className="flex h-[158px] items-end gap-3.5">
      {months.map((month) => (
        <div
          key={month.key}
          className="flex h-full flex-1 flex-col items-center justify-end gap-2.5"
        >
          <span className="font-mono text-[11px] font-semibold leading-none text-foreground-subtle">
            {month.spent > 0 ? formatCost(month.spent) : '—'}
          </span>
          <div
            className={`w-full rounded-t-lg ${month.spent >= max * 0.6 ? 'bg-accent' : 'bg-accent-soft'}`}
            style={{ height: Math.max(4, Math.round((month.spent / max) * CHART_HEIGHT)) }}
          />
          <span className="font-mono text-[10px] leading-none text-foreground-subtle">
            {shortMonth.format(new Date(`${month.key}-01T00:00:00Z`)).replace('.', '')}
          </span>
        </div>
      ))}
    </div>
  );
}

function EmptyGarage() {
  return (
    <Card className="flex flex-col items-start gap-4 p-8">
      <StatusDot status="neutral" />
      <h2 className="font-display text-lg font-bold tracking-tight">Le garage est vide</h2>
      <p className="max-w-prose font-sans text-[13.5px] leading-relaxed text-foreground-subtle">
        Ajoutez un véhicule : l&apos;application en déduira les entretiens à prévoir à partir de son
        type et de son kilométrage, et vous les rappellera ici.
      </p>
      <Link href="/vehicles/new" className={buttonStyles.primary}>
        <Icon name="plus" size={14} />
        Ajouter un véhicule
      </Link>
    </Card>
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
