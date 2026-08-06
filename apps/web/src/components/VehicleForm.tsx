'use client';

import type { Vehicle, VehicleInput } from '@compagnon-meca/domain';
import {
  VEHICLE_TECH_FIELDS,
  VEHICLE_TYPES,
  listBrandLabels,
  listModels,
  vehicleInputSchema,
} from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { VehicleSilhouette } from '@/components/ui/VehicleSilhouette';
import { VehicleTechFields } from '@/components/VehicleTechFields';
import { useRepositories } from '@/data/repository-context';
import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';
import { buttonStyles, fieldStyles } from '@/lib/ui';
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

  // Folded away by default, but open from the start when the vehicle already
  // carries any of it — hiding what someone took the trouble to fill in is
  // how an edit form loses data by accident.
  const [showTech, setShowTech] = useState(() =>
    VEHICLE_TECH_FIELDS.some((field) => defaultValues?.[field] != null),
  );

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    formState: { errors, isSubmitting },
  } = useForm<VehicleInput>({
    resolver: zodResolver(vehicleInputSchema),
    defaultValues: defaultValues ?? { type: 'car', currentMileage: 0 },
  });

  // The silhouette under the photo picker follows the type as it changes,
  // so the user sees what the app will draw before saving anything.
  // useWatch rather than the form's watch(): the latter can't be
  // memoized, which opts the whole component out of the React Compiler.
  const type = useWatch({ control, name: 'type' }) ?? 'car';
  const make = useWatch({ control, name: 'make' });

  // Only cars and motorcycles have a catalogue; a bicycle or an "autre" gets
  // no <datalist> at all, which leaves both fields exactly as they were
  // before it existed. The suggestions never constrain: the inputs stay
  // plain text inputs, so a Ural side-car still goes in fine.
  const catalogKind = type === 'car' || type === 'motorcycle' ? type : undefined;
  const brandSuggestions = catalogKind ? listBrandLabels(catalogKind) : [];
  const modelSuggestions = catalogKind ? listModels(make, catalogKind) : [];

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
      className="flex flex-col gap-5"
      aria-label="Formulaire véhicule"
    >
      <Field id="type" label="Type">
        <select id="type" {...register('type')} className={`${fieldStyles.input} font-sans`}>
          {VEHICLE_TYPES.map((option) => (
            <option key={option} value={option}>
              {vehicleTypeLabels[option]}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="make" label="Marque" error={errors.make?.message}>
          <input
            id="make"
            list={brandSuggestions.length > 0 ? 'make-suggestions' : undefined}
            {...register('make')}
            className={`${fieldStyles.input} font-sans`}
          />
          {brandSuggestions.length > 0 && (
            <datalist id="make-suggestions">
              {brandSuggestions.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>
          )}
        </Field>

        <Field id="model" label="Modèle" error={errors.model?.message}>
          <input
            id="model"
            list={modelSuggestions.length > 0 ? 'model-suggestions' : undefined}
            {...register('model')}
            className={`${fieldStyles.input} font-sans`}
          />
          {modelSuggestions.length > 0 && (
            <datalist id="model-suggestions">
              {modelSuggestions.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>
          )}
        </Field>
      </div>

      <Field id="nickname" label="Surnom (optionnel)">
        <input
          id="nickname"
          {...register('nickname')}
          className={`${fieldStyles.input} font-sans`}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="year" label="Année (optionnel)" error={errors.year?.message}>
          <input
            id="year"
            type="number"
            {...register('year', {
              setValueAs: (value) => (value === '' ? undefined : Number(value)),
            })}
            className={fieldStyles.input}
          />
        </Field>

        <Field id="registration" label="Immatriculation (optionnel)">
          <input id="registration" {...register('registration')} className={fieldStyles.input} />
        </Field>

        <Field
          id="currentMileage"
          label="Kilométrage actuel"
          error={errors.currentMileage?.message}
          suffix="km"
        >
          <input
            id="currentMileage"
            type="number"
            {...register('currentMileage', { valueAsNumber: true })}
            className={fieldStyles.input}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="engine" label="Motorisation (optionnel)">
          <input
            id="engine"
            placeholder="645 cm³ · V-twin"
            {...register('engine')}
            className={`${fieldStyles.input} font-sans`}
          />
        </Field>

        <Field id="oilGrade" label="Huile (optionnel)">
          <input
            id="oilGrade"
            placeholder="10W40"
            {...register('oilGrade')}
            className={fieldStyles.input}
          />
        </Field>

        <Field
          id="insuranceUntil"
          label="Assurance jusqu'au (optionnel)"
          error={errors.insuranceUntil?.message}
        >
          <input
            id="insuranceUntil"
            type="date"
            // An emptied date input reports '', which fails the AAAA-MM-JJ
            // schema; absent is what "no date" actually means here.
            {...register('insuranceUntil', {
              setValueAs: (value) => (value === '' ? undefined : value),
            })}
            className={fieldStyles.input}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-4 rounded-lg border border-line p-4">
        <button
          type="button"
          onClick={() => setShowTech(!showTech)}
          aria-expanded={showTech}
          aria-controls="tech-fields"
          className="flex items-center justify-between gap-4 text-left"
        >
          <span className="flex flex-col gap-1.5">
            <span className={fieldStyles.label}>Informations avancées (optionnel)</span>
            <span className="font-sans text-xs leading-relaxed text-foreground-subtle">
              Moteur, transmission, carburant, jantes — rien n&apos;est obligatoire.
            </span>
          </span>
          <span className="font-sans text-xs font-semibold text-accent">
            {showTech ? 'Masquer' : 'Afficher'}
          </span>
        </button>

        {showTech && (
          <div id="tech-fields">
            <VehicleTechFields
              register={register}
              control={control}
              setValue={setValue}
              getValues={getValues}
              errors={errors}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        <span className={fieldStyles.label}>Photo (optionnel)</span>
        <div className="flex flex-wrap items-center gap-4 rounded-lg bg-surface-muted p-4">
          <div className="grid h-[104px] w-[150px] flex-none place-items-center overflow-hidden rounded-md bg-surface">
            {photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreview}
                alt="Aperçu du véhicule"
                className="h-full w-full object-cover"
              />
            ) : (
              <VehicleSilhouette type={type} width={130} />
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <label htmlFor="photo" className={`${buttonStyles.secondary} cursor-pointer`}>
              <Icon name="upload" size={14} />
              {photoPreview ? 'Remplacer la photo' : 'Choisir une photo'}
            </label>
            <input
              id="photo"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="sr-only"
            />
            <p className="font-sans text-xs leading-relaxed text-foreground-subtle">
              Sans photo, l&apos;application dessine la silhouette du type choisi.
            </p>
            {photoError && <p className={fieldStyles.error}>{photoError}</p>}
          </div>
        </div>
      </div>

      <Field id="notes" label="Notes (optionnel)">
        <textarea id="notes" rows={3} {...register('notes')} className={fieldStyles.textarea} />
      </Field>

      <button
        type="submit"
        disabled={isSubmitting}
        className={`${buttonStyles.primary} h-12 self-start px-7`}
      >
        {submitLabel}
      </button>
    </form>
  );
}
