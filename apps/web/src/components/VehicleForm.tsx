'use client';

import type { Vehicle, VehicleInput } from '@compagnon-meca/domain';
import { VEHICLE_TYPES, vehicleInputSchema } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { useRepositories } from '@/data/repository-context';
import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export interface VehicleFormProps {
  defaultValues?: Vehicle;
  onSubmit: (input: VehicleInput) => Promise<void>;
  submitLabel: string;
}

export function VehicleForm({ defaultValues, onSubmit, submitLabel }: VehicleFormProps) {
  const { attachmentStorage } = useRepositories();
  const existingPhotoUrl = useAttachmentUrl(defaultValues?.photoUri);
  const [newPhotoPreview, setNewPhotoPreview] = useState<string | undefined>(undefined);
  const photoPreview = newPhotoPreview ?? existingPhotoUrl;
  const [photoError, setPhotoError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<VehicleInput>({
    resolver: zodResolver(vehicleInputSchema),
    defaultValues: defaultValues ?? { type: 'car', currentMileage: 0 },
  });

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const attachment = await attachmentStorage.save(file, 'photo');
      setValue('photoUri', attachment.uri, { shouldDirty: true });
      setNewPhotoPreview(URL.createObjectURL(file));
    } catch {
      setPhotoError("Impossible d'enregistrer la photo. Réessayez.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4 max-w-lg"
      aria-label="Formulaire véhicule"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="type" className="text-sm font-medium">
          Type
        </label>
        <select
          id="type"
          {...register('type')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        >
          {VEHICLE_TYPES.map((type) => (
            <option key={type} value={type}>
              {vehicleTypeLabels[type]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="make" className="text-sm font-medium">
          Marque
        </label>
        <input
          id="make"
          {...register('make')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.make && <p className="text-sm text-danger">{errors.make.message}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="model" className="text-sm font-medium">
          Modèle
        </label>
        <input
          id="model"
          {...register('model')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.model && <p className="text-sm text-danger">{errors.model.message}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="nickname" className="text-sm font-medium">
          Surnom (optionnel)
        </label>
        <input
          id="nickname"
          {...register('nickname')}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
      </div>

      <div className="flex gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="year" className="text-sm font-medium">
            Année (optionnel)
          </label>
          <input
            id="year"
            type="number"
            {...register('year', {
              setValueAs: (value) => (value === '' ? undefined : Number(value)),
            })}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
          {errors.year && <p className="text-sm text-danger">{errors.year.message}</p>}
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="registration" className="text-sm font-medium">
            Immatriculation (optionnel)
          </label>
          <input
            id="registration"
            {...register('registration')}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="currentMileage" className="text-sm font-medium">
          Kilométrage actuel
        </label>
        <input
          id="currentMileage"
          type="number"
          {...register('currentMileage', { valueAsNumber: true })}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.currentMileage && (
          <p className="text-sm text-danger">{errors.currentMileage.message}</p>
        )}
      </div>

      <div className="flex gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="engine" className="text-sm font-medium">
            Motorisation (optionnel)
          </label>
          <input
            id="engine"
            placeholder="645 cm³ · V-twin"
            {...register('engine')}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="oilGrade" className="text-sm font-medium">
            Huile (optionnel)
          </label>
          <input
            id="oilGrade"
            placeholder="10W40"
            {...register('oilGrade')}
            className="rounded-md border border-line-strong bg-surface px-3 py-2"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="insuranceUntil" className="text-sm font-medium">
          Assurance valable jusqu&apos;au (optionnel)
        </label>
        <input
          id="insuranceUntil"
          type="date"
          // An emptied date input reports '', which fails the AAAA-MM-JJ
          // schema; absent is what "no date" actually means here.
          {...register('insuranceUntil', {
            setValueAs: (value) => (value === '' ? undefined : value),
          })}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
        {errors.insuranceUntil && (
          <p className="text-sm text-danger">{errors.insuranceUntil.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="photo" className="text-sm font-medium">
          Photo (optionnel)
        </label>
        <input id="photo" type="file" accept="image/*" onChange={handlePhotoChange} />
        {photoError && <p className="text-sm text-danger">{photoError}</p>}
        {photoPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoPreview}
            alt="Aperçu du véhicule"
            className="mt-2 h-32 w-32 rounded-md object-cover"
          />
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className="text-sm font-medium">
          Notes (optionnel)
        </label>
        <textarea
          id="notes"
          {...register('notes')}
          rows={3}
          className="rounded-md border border-line-strong bg-surface px-3 py-2"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 rounded-md bg-accent px-4 py-2 font-medium text-on-accent disabled:opacity-50"
      >
        {submitLabel}
      </button>
    </form>
  );
}
