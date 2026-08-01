'use client';

import type { CalendarEntry, Vehicle } from '@compagnon-meca/domain';
import { formatCost } from '@compagnon-meca/domain';
import Link from 'next/link';

import {
  useCompleteReminder,
  useDeleteReminder,
  useDismissReminder,
} from '@/hooks/useMaintenanceReminders';
import { describeEntryTiming, entryKindLabels, statusStyles } from '@/lib/maintenance-presentation';

/**
 * One line of the calendrier: a past entretien, or one still to do with
 * what can be done about it.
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
    <li className="flex flex-col gap-3 rounded-lg border border-line p-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col items-start gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style.badge}`}>
            {style.label}
          </span>
          <span className="font-medium">{entry.title}</span>
        </div>

        <p className="text-sm text-foreground-subtle">{describeEntryTiming(entry)}</p>

        <p className="text-xs text-foreground-faint">
          {entryKindLabels[entry.kind]}
          {showVehicle && vehicle
            ? ` · ${vehicle.nickname || `${vehicle.make} ${vehicle.model}`}`
            : ''}
          {entry.record?.cost != null ? ` · ${formatCost(entry.record.cost)}` : ''}
        </p>

        {entry.reminder?.description && (
          <p className="text-sm text-foreground-muted">{entry.reminder.description}</p>
        )}
        {entry.record?.description && (
          <p className="text-sm text-foreground-muted">{entry.record.description}</p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-3 text-sm">
        {entry.kind === 'record' && (
          <Link
            href={`/vehicles/${entry.vehicleId}/maintenance/${entry.id}/edit`}
            className="text-accent hover:underline"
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
              className="text-accent hover:underline disabled:opacity-50"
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
              className="text-accent hover:underline"
            >
              Enregistrer…
            </Link>
            {entry.kind === 'milestone' ? (
              <button
                type="button"
                onClick={handleDismiss}
                disabled={busy}
                className="text-foreground-subtle hover:underline disabled:opacity-50"
              >
                Ignorer
              </button>
            ) : (
              <button
                type="button"
                onClick={() => remove.mutate(entry.id)}
                disabled={busy}
                className="text-danger hover:underline disabled:opacity-50"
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
