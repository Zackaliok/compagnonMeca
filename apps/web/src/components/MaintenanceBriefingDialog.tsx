'use client';

import { plural, summarizeBriefing, type FleetBriefing } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { HealthBadge } from '@/components/HealthBadge';
import { describeEntryTiming, statusStyles } from '@/lib/maintenance-presentation';

/**
 * What there is to do, per vehicle, shown when the app opens.
 *
 * A native `<dialog>` rather than a hand-rolled overlay: it comes with
 * the focus trap, the backdrop, and Escape-to-close that a summary
 * nobody asked to see absolutely must have.
 */
export function MaintenanceBriefingDialog({
  briefing,
  onClose,
}: {
  briefing: FleetBriefing;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="briefing-title"
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-0 text-foreground backdrop:bg-neutral-900/50"
    >
      <div className="flex max-h-[80vh] flex-col">
        <header className="flex flex-col gap-2 border-b border-line p-5">
          <div className="flex items-start justify-between gap-4">
            <h2 id="briefing-title" className="text-xl font-semibold">
              À faire sur votre flotte
            </h2>
            <HealthBadge status={briefing.fleet.status} score={briefing.fleet.score} />
          </div>
          <p className="text-foreground-muted">{summarizeBriefing(briefing)}</p>
        </header>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          {briefing.vehicles.map((entry) => (
            <section key={entry.vehicle.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/vehicles/${entry.vehicle.id}`}
                  onClick={onClose}
                  className="font-medium text-accent hover:underline"
                >
                  {entry.name}
                </Link>
                <HealthBadge status={entry.health.status} />
              </div>

              {entry.clear ? (
                <p className="text-sm text-foreground-subtle">
                  Rien à prévoir dans les prochaines semaines.
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {[...entry.overdue, ...entry.dueSoon].map((item) => (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="flex flex-wrap items-baseline gap-2 text-sm"
                    >
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[item.status].badge}`}
                      >
                        {statusStyles[item.status].label}
                      </span>
                      <span>{item.title}</span>
                      <span className="text-foreground-subtle">{describeEntryTiming(item)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line p-5">
          <p className="mr-auto text-sm text-foreground-subtle">
            {briefing.totalOverdue > 0
              ? `${briefing.totalOverdue} rappel${plural(briefing.totalOverdue)} en attente de validation.`
              : 'Rien en retard.'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line-strong px-4 py-2 font-medium"
          >
            Plus tard
          </button>
          <Link
            href="/calendrier"
            onClick={onClose}
            className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent"
          >
            Voir le calendrier
          </Link>
        </footer>
      </div>
    </dialog>
  );
}
