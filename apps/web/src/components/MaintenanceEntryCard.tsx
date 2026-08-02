'use client';

import type { CalendarEntry, Vehicle } from '@compagnon-meca/domain';
import { formatCost, formatDayDistance } from '@compagnon-meca/domain';
import Link from 'next/link';

import {
  useCompleteReminder,
  useDeleteReminder,
  useDismissReminder,
} from '@/hooks/useMaintenanceReminders';
import { describeEntryTiming, entryKindLabels, statusStyles } from '@/lib/maintenance-presentation';
import { buttonStyles } from '@/lib/ui';

/**
 * One rappel with everything that can be done about it: a past entretien,
 * or one still to do.
 *
 * The two ways of validating are both offered on purpose. "C'est fait"
 * writes a minimal record straight away, because the common case is an
 * entretien done last Saturday that the user is not going to fill a form
 * for; "Enregistrer…" opens that form for when the coût and the facture
 * matter.
 */
export function MaintenanceEntryCard({
  entry,
  vehicle,
  showVehicle = false,
}: {
  entry: CalendarEntry;
  vehicle?: Vehicle;
  showVehicle?: boolean;
}) {
  const complete = useCompleteReminder();
  const dismiss = useDismissReminder();
  const remove = useDeleteReminder();
  const style = statusStyles[entry.status];
  const busy = complete.isPending || dismiss.isPending || remove.isPending;

  function handleComplete() {
    if (!entry.reminder || !vehicle) return;
    if (
      !confirm(
        `Marquer « ${entry.title} » comme fait ?\n\nL'entretien sera ajouté à l'historique du véhicule, daté d'aujourd'hui et au kilométrage de la fiche.`,
      )
    ) {
      return;
    }
    complete.mutate({ reminder: entry.reminder, vehicle });
  }

  function handleDismiss() {
    if (!entry.reminder) return;
    if (!confirm(`Ne plus proposer « ${entry.title} » pour ce véhicule ?`)) return;
    dismiss.mutate(entry.reminder);
  }

  return (
    <li
      className={`flex flex-col gap-4 rounded-lg border bg-surface p-5 lg:flex-row lg:items-center ${
        entry.status === 'overdue' ? 'border-accent' : 'border-line'
      } ${busy ? 'opacity-50' : ''}`}
    >
      <span className="grid h-11 w-11 flex-none place-items-center rounded-md bg-surface-muted">
        <span aria-hidden className={`h-3 w-3 rounded-full ${style.fill}`} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`rounded-sm px-2 py-1 font-mono text-[10px] font-semibold uppercase leading-none tracking-[0.08em] ${style.badge}`}
          >
            {style.label}
          </span>
          <span
            className={`font-sans text-sm leading-tight text-foreground ${
              entry.status === 'overdue' ? 'font-bold' : 'font-semibold'
            }`}
          >
            {entry.title}
          </span>
        </div>

        <p className="font-mono text-[11px] leading-snug text-foreground-subtle">
          {showVehicle && vehicle
            ? `${vehicle.nickname || `${vehicle.make} ${vehicle.model}`} · `
            : ''}
          {describeEntryTiming(entry)}
        </p>

        <p className="font-mono text-[10.5px] leading-none text-foreground-faint">
          {entryKindLabels[entry.kind]}
          {entry.record?.cost != null ? ` · ${formatCost(entry.record.cost)}` : ''}
        </p>

        {entry.reminder?.description && (
          <p className="font-sans text-[13px] text-foreground-muted">
            {entry.reminder.description}
          </p>
        )}
        {entry.record?.description && (
          <p className="font-sans text-[13px] text-foreground-muted">{entry.record.description}</p>
        )}
      </div>

      <div className="flex flex-none flex-wrap items-center gap-4">
        <span className="font-mono text-[10.5px] leading-none text-foreground-subtle">
          {formatDayDistance(entry.daysFromToday)}
        </span>

        {entry.kind === 'record' && (
          <Link
            href={`/vehicles/${entry.vehicleId}/maintenance/${entry.id}/edit`}
            className={buttonStyles.link}
          >
            Modifier
          </Link>
        )}

        {entry.reminder && (
          <>
            <button
              type="button"
              onClick={handleComplete}
              disabled={busy || !vehicle}
              className={buttonStyles.link}
            >
              C&apos;est fait
            </button>
            {/* A string, not a URL object: the App Router's Link only
                formats those in the pages directory. */}
            <Link
              href={`/vehicles/${entry.vehicleId}/maintenance/new?${new URLSearchParams({
                intervention: entry.title,
                rappel: entry.reminder.id,
              })}`}
              className={buttonStyles.link}
            >
              Enregistrer…
            </Link>
            {entry.kind === 'milestone' ? (
              <button
                type="button"
                onClick={handleDismiss}
                disabled={busy}
                className="font-sans text-xs font-semibold text-foreground-subtle hover:underline disabled:opacity-50"
              >
                Ignorer
              </button>
            ) : (
              <button
                type="button"
                onClick={() => remove.mutate(entry.id)}
                disabled={busy}
                className="font-sans text-xs font-semibold text-danger hover:underline disabled:opacity-50"
              >
                Supprimer
              </button>
            )}
          </>
        )}
      </div>
    </li>
  );
}
