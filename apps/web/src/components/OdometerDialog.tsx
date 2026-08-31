'use client';

import type { MaintenanceRecord, Vehicle } from '@compagnon-meca/domain';
import {
  checkMileageReading,
  daysBetween,
  formatDayDistance,
  formatMileage,
  lastKnownMileage,
  mileageSteps,
  suggestMileageToday,
  vehicleDisplayName,
  withMileage,
} from '@compagnon-meca/domain';
import { useEffect, useRef, useState } from 'react';

import { Field } from '@/components/ui/Field';
import { useToday } from '@/hooks/useToday';
import { useUpdateVehicle } from '@/hooks/useVehicles';
import { buttonStyles, fieldStyles } from '@/lib/ui';

/**
 * Relever le compteur, sans repasser par le formulaire du véhicule.
 *
 * Le kilométrage est le seul champ de la fiche qui change tout seul entre
 * deux entretiens, et c'est celui dont dépendent toutes les échéances au
 * km — le mettre à jour ne doit pas coûter huit champs et un scroll. Un
 * `<dialog>` natif comme le briefing : focus piégé, Échap, backdrop.
 */
export function OdometerDialog({
  vehicle,
  records,
  onClose,
}: {
  vehicle: Vehicle;
  records: readonly MaintenanceRecord[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const today = useToday();
  const updateVehicle = useUpdateVehicle(vehicle.id);

  const last = lastKnownMileage(vehicle, records);
  const suggestion = suggestMileageToday(vehicle, records, today);

  // Pré-rempli avec ce qui est connu, et sélectionné à l'ouverture : le cas
  // courant est de retaper le chiffre entier lu sur le tableau de bord.
  const [text, setText] = useState(() => String(vehicle.currentMileage));
  const [failed, setFailed] = useState(false);

  const km = text.trim() === '' ? undefined : Math.round(Number(text));
  const issue = checkMileageReading(Number.isNaN(km) ? undefined : km, last, today);
  const blocked = issue?.level === 'error';

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function bump(step: number) {
    const from = km == null || Number.isNaN(km) ? last.km : km;
    setText(String(from + step));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (blocked || km == null) return;
    setFailed(false);
    try {
      await updateVehicle.mutateAsync(withMileage(vehicle, km));
      onClose();
    } catch {
      setFailed(true);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="odometer-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-foreground backdrop:bg-sand-950/60"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="odometer-title" className="font-display text-lg font-bold tracking-tight">
            Relever le compteur
          </h2>
          <p className="font-mono text-[11px] leading-none text-foreground-subtle">
            {vehicleDisplayName(vehicle)}
          </p>
        </div>

        <Field id="odometer" label="Kilométrage relevé" suffix="km">
          <input
            id="odometer"
            type="number"
            inputMode="numeric"
            step={1}
            min={0}
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            onFocus={(event) => event.target.select()}
            className={`${fieldStyles.input} h-14 pr-10 text-[19px] font-semibold`}
          />
        </Field>

        <div className="flex flex-wrap gap-2">
          {mileageSteps(vehicle.type).map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => bump(step)}
              className="rounded-md border border-line bg-surface-muted px-3 py-2 font-mono text-[11.5px] font-semibold leading-none text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              +{step}
            </button>
          ))}
          {suggestion && (
            <button
              type="button"
              onClick={() => setText(String(suggestion.km))}
              className="rounded-md border border-accent px-3 py-2 font-mono text-[11.5px] font-semibold leading-none text-accent transition-opacity hover:opacity-80"
            >
              ≈ {formatMileage(suggestion.km)}
            </button>
          )}
        </div>

        <p className="font-sans text-xs leading-relaxed text-foreground-subtle">
          Dernier relevé : {formatMileage(last.km)}
          {last.source === 'entretien' && ' (sur un entretien)'} ·{' '}
          {formatDayDistance(daysBetween(today, last.date))}.
          {suggestion &&
            ` D'après vos relevés, il devrait afficher environ ${formatMileage(suggestion.km)}.`}
        </p>

        {issue && (
          <p
            className={`font-sans text-xs leading-relaxed ${
              issue.level === 'error' ? 'text-danger' : 'text-foreground-muted'
            }`}
          >
            {issue.message}
            {blocked && last.source === 'entretien' && ' Corrigez-le depuis le journal si besoin.'}
            {blocked && last.source === 'fiche' && ' Corrigez-la depuis Modifier si besoin.'}
          </p>
        )}

        {failed && <p className={fieldStyles.error}>Impossible d&apos;enregistrer. Réessayez.</p>}

        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className={buttonStyles.secondary}>
            Annuler
          </button>
          <button
            type="submit"
            disabled={blocked || updateVehicle.isPending}
            className={buttonStyles.primary}
          >
            Enregistrer
          </button>
        </div>
      </form>
    </dialog>
  );
}
