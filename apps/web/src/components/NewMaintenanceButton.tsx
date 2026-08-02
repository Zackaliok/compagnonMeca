'use client';

import { formatMileage, vehicleDisplayName } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import { VehicleGlyph } from '@/components/ui/VehicleSilhouette';
import { useVehicles } from '@/hooks/useVehicles';
import { buttonStyles } from '@/lib/ui';

/**
 * An action that belongs to a véhicule, started from a screen that isn't
 * one — the header's "Nouvel entretien", the agenda's "Programmer une
 * échéance".
 *
 * It asks which véhicule only when the answer isn't already obvious, and
 * on an empty garage it becomes the thing that has to happen first
 * instead of leading to a form with nothing to fill in.
 */
export function VehicleActionButton({
  hrefFor,
  label,
  question,
  className = buttonStyles.primary,
  hideLabelOnMobile = false,
}: {
  hrefFor: (vehicleId: string) => string;
  label: string;
  /** What the picker asks when there is more than one véhicule. */
  question: string;
  className?: string;
  hideLabelOnMobile?: boolean;
}) {
  const { data: vehicles } = useVehicles();
  const [picking, setPicking] = useState(false);

  if (!vehicles) return null;

  const text = <span className={hideLabelOnMobile ? 'hidden sm:inline' : undefined}>{label}</span>;

  if (vehicles.length === 0) {
    return (
      <Link href="/vehicles/new" className={className}>
        <Icon name="plus" size={14} />
        <span className={hideLabelOnMobile ? 'hidden sm:inline' : undefined}>
          Ajouter un véhicule
        </span>
      </Link>
    );
  }

  if (vehicles.length === 1) {
    return (
      <Link href={hrefFor(vehicles[0]!.id)} className={className}>
        <Icon name="plus" size={14} />
        {text}
      </Link>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setPicking(true)} className={className}>
        <Icon name="plus" size={14} />
        {text}
      </button>
      {picking && (
        <VehiclePicker
          title={label}
          question={question}
          hrefFor={hrefFor}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}

/** The header's filled button, on every screen that doesn't own its action. */
export function NewMaintenanceButton() {
  return (
    <VehicleActionButton
      hrefFor={(vehicleId) => `/vehicles/${vehicleId}/maintenance/new`}
      label="Nouvel entretien"
      question="Sur quel véhicule ?"
      hideLabelOnMobile
    />
  );
}

function VehiclePicker({
  title,
  question,
  hrefFor,
  onClose,
}: {
  title: string;
  question: string;
  hrefFor: (vehicleId: string) => string;
  onClose: () => void;
}) {
  const { data: vehicles } = useVehicles();
  const router = useRouter();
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
      aria-labelledby="picker-title"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-foreground backdrop:bg-sand-950/60"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 id="picker-title" className="font-display text-lg font-bold tracking-tight">
              {title}
            </h2>
            <p className="font-mono text-[11px] text-foreground-subtle">{question}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid h-9 w-9 flex-none place-items-center rounded-md bg-surface-muted text-foreground"
          >
            <Icon name="close" size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {vehicles?.map((vehicle) => (
            <button
              key={vehicle.id}
              type="button"
              onClick={() => {
                onClose();
                router.push(hrefFor(vehicle.id));
              }}
              className="flex items-center gap-3 rounded-lg border border-line p-3 text-left transition-colors hover:border-accent"
            >
              <VehicleGlyph type={vehicle.type} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-sans text-[13.5px] font-semibold">
                  {vehicleDisplayName(vehicle)}
                </span>
                <span className="font-mono text-[10.5px] leading-none text-foreground-subtle">
                  {formatMileage(vehicle.currentMileage)}
                </span>
              </span>
              <Icon name="chevron" size={14} className="text-foreground-subtle" />
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
