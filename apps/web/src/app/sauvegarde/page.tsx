'use client';

import {
  BACKUP_MIME_TYPES,
  backupFileName,
  vehicleDisplayName,
  type RestoreSummary,
} from '@compagnon-meca/domain';
import { useRef, useState } from 'react';

import { AppNav } from '@/components/AppNav';
import { ExportVehicleCsvButton } from '@/components/ExportVehicleCsvButton';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { useExportBackupJson, useImportBackupJson } from '@/hooks/useBackup';
import { useVehicles } from '@/hooks/useVehicles';
import { describeImportError } from '@/lib/backup-error-messages';
import { downloadTextFile } from '@/lib/download-file';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export default function BackupPage() {
  const exportJson = useExportBackupJson();
  const importJson = useImportBackupJson();
  const { data: vehicles } = useVehicles();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restored, setRestored] = useState<RestoreSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  function handleExportJson() {
    exportJson.mutate(undefined, {
      onSuccess: (contents) => downloadTextFile(contents, backupFileName(), BACKUP_MIME_TYPES.json),
    });
  }

  async function handleFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset immediately so picking the same file twice still fires onChange.
    event.target.value = '';
    if (!file) return;

    setRestored(null);
    setImportError(null);
    if (
      !confirm(
        'Restaurer cette sauvegarde ?\n\nToutes les données actuellement dans l’application seront remplacées par le contenu du fichier.',
      )
    ) {
      return;
    }

    try {
      setRestored(await importJson.mutateAsync(await file.text()));
    } catch (error) {
      setImportError(describeImportError(error));
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Réglages</h1>
        <AppNav />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Apparence</h2>
        <p className="text-foreground-muted">
          L&apos;application suit le thème de votre appareil. Choisissez Clair ou Sombre pour le
          forcer sur ce navigateur.
        </p>
        <ThemeSwitcher />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sauvegarder</h2>
        <p className="text-foreground-muted">
          Le fichier de sauvegarde contient tous vos véhicules, leur historique d&apos;entretien,
          leurs entretiens à venir et leurs photos. Conservez-le en lieu sûr : c&apos;est votre
          seule copie, l&apos;application ne stocke rien en ligne.
        </p>
        <button
          type="button"
          onClick={handleExportJson}
          disabled={exportJson.isPending}
          className="self-start rounded-md bg-accent px-4 py-2 font-medium text-on-accent disabled:opacity-50"
        >
          {exportJson.isPending ? 'Préparation…' : 'Télécharger la sauvegarde (JSON)'}
        </button>
        {exportJson.isError && (
          <p className="text-sm text-danger">La sauvegarde n&apos;a pas pu être créée.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Le carnet d&apos;entretien d&apos;un véhicule</h2>
        <p className="text-foreground-muted">
          Un fichier CSV <strong>par véhicule</strong> : sa fiche et tout son historique, à ouvrir
          dans Excel ou LibreOffice, à imprimer ou à envoyer à un acheteur ou au garage qui va
          travailler dessus. Chaque fichier ne parle que du véhicule choisi. Il ne peut pas être
          réimporté — c&apos;est la sauvegarde JSON qui sert à ça.
        </p>

        {vehicles?.length === 0 && (
          <p className="text-foreground-subtle">Aucun véhicule à exporter pour l&apos;instant.</p>
        )}

        <ul className="flex flex-col gap-2">
          {vehicles?.map((vehicle) => (
            <li
              key={vehicle.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3"
            >
              <div>
                <p className="font-medium">{vehicleDisplayName(vehicle)}</p>
                <p className="text-sm text-foreground-subtle">
                  {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
                  {vehicle.registration ? ` · ${vehicle.registration}` : ''}
                </p>
              </div>
              <ExportVehicleCsvButton
                vehicleId={vehicle.id}
                label="Télécharger le carnet (CSV)"
                className="rounded-md border border-line-strong px-4 py-2 font-medium disabled:opacity-50"
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Restaurer</h2>
        <p className="text-foreground-muted">
          Charger une sauvegarde JSON <strong>remplace intégralement</strong> les données
          actuellement dans l&apos;application. Une confirmation vous sera demandée. Les factures
          PDF ne sont pas dans le fichier de sauvegarde : une restauration les efface.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileSelected}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={importJson.isPending}
          className="self-start rounded-md border border-danger px-4 py-2 font-medium text-danger disabled:opacity-50"
        >
          {importJson.isPending ? 'Restauration…' : 'Choisir un fichier de sauvegarde'}
        </button>

        {restored && (
          <div className="rounded-md border border-success bg-success-soft p-3 text-sm">
            <p>
              Sauvegarde restaurée : {restored.vehicles} véhicule
              {restored.vehicles > 1 ? 's' : ''}, {restored.maintenanceRecords} entretien
              {restored.maintenanceRecords > 1 ? 's' : ''} et {restored.maintenanceReminders}{' '}
              entretien{restored.maintenanceReminders > 1 ? 's' : ''} à venir.
            </p>
            {restored.photosSkipped > 0 && (
              <p className="mt-1 text-foreground-muted">
                {restored.photosSkipped} photo{restored.photosSkipped > 1 ? 's' : ''} n&apos;
                {restored.photosSkipped > 1 ? 'ont' : 'a'} pas pu être restaurée
                {restored.photosSkipped > 1 ? 's' : ''}.
              </p>
            )}
          </div>
        )}
        {importError && <p className="text-sm text-danger">{importError}</p>}
      </section>
    </main>
  );
}
