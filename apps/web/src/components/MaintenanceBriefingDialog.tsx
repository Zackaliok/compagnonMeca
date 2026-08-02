'use client';

import { plural, summarizeBriefing, type FleetBriefing } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

import { ScoreDial } from '@/components/ui/ScoreDial';
import { describeEntryTiming, statusStyles } from '@/lib/maintenance-presentation';
import { buttonStyles } from '@/lib/ui';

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
      className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-foreground backdrop:bg-sand-950/60"
    >
      <div className="flex max-h-[80vh] flex-col">
        <header className="flex items-center gap-5 border-b border-line p-6">
          <ScoreDial
            score={briefing.fleet.score}
            status={briefing.fleet.status}
            size={64}
            thickness={7}
          />
          <div className="flex min-w-0 flex-col gap-2">
            <h2 id="briefing-title" className="font-display text-xl font-bold tracking-tight">
              À faire sur votre flotte
            </h2>
            <p className="font-mono text-[11.5px] leading-none text-foreground-subtle">
              {summarizeBriefing(briefing)}
            </p>
          </div>
        </header>

        <div className="flex flex-col gap-5 overflow-y-auto p-6">
          {briefing.vehicles.map((entry) => (
            <section key={entry.vehicle.id} className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link
                  href={`/vehicles/${entry.vehicle.id}`}
                  onClick={onClose}
                  className="font-sans text-sm font-semibold text-foreground hover:text-accent"
                >
                  {entry.name}
                </Link>
                <span className="font-mono text-[10.5px] leading-none text-foreground-subtle">
                  {entry.health.score}/100
                </span>
              </div>

              {entry.clear ? (
                <p className="font-sans text-[13px] text-foreground-subtle">
                  Rien à prévoir dans les prochaines semaines.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {[...entry.overdue, ...entry.dueSoon].map((item) => (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="flex flex-wrap items-center gap-2.5 rounded-md bg-surface-muted px-3.5 py-2.5"
                    >
                      <span
                        className={`rounded-sm px-2 py-1 font-mono text-[10px] font-semibold uppercase leading-none tracking-[0.08em] ${statusStyles[item.status].badge}`}
                      >
                        {statusStyles[item.status].label}
                      </span>
                      <span className="font-sans text-[13px] font-semibold">{item.title}</span>
                      <span className="font-mono text-[10.5px] text-foreground-subtle">
                        {describeEntryTiming(item)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line p-6">
          <p className="mr-auto font-mono text-[11px] text-foreground-subtle">
            {briefing.totalOverdue > 0
              ? `${briefing.totalOverdue} rappel${plural(briefing.totalOverdue)} en attente de validation.`
              : 'Rien en retard.'}
          </p>
          <button type="button" onClick={onClose} className={buttonStyles.secondary}>
            Plus tard
          </button>
          <Link href="/rappels" onClick={onClose} className={buttonStyles.primary}>
            Voir les rappels
          </Link>
        </footer>
      </div>
    </dialog>
  );
}
