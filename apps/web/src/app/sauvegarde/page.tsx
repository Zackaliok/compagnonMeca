'use client';

import { BACKUP_MIME_TYPES, backupFileName, type RestoreSummary } from '@compagnon-meca/domain';
import Link from 'next/link';
import { useRef, useState } from 'react';

import { useExportBackupJson, useExportCsv, useImportBackupJson } from '@/hooks/useBackup';
import { describeImportError } from '@/lib/backup-error-messages';
import { downloadTextFile } from '@/lib/download-file';

export default function BackupPage() {
  const exportJson = useExportBackupJson();
  const exportCsv = useExportCsv();
  const importJson = useImportBackupJson();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restored, setRestored] = useState<RestoreSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  async function handleExportJson() {
    const contents = await exportJson.mutateAsync();
    downloadTextFile(contents, backupFileName('json'), BACKUP_MIME_TYPES.json);
  }

  async function handleExportCsv() {
    const contents = await exportCsv.mutateAsync();
    downloadTextFile(contents, backupFileName('csv'), BACKUP_MIME_TYPES.csv);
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
      <div className="flex flex-col gap-1">
        <Link href="/vehicles" className="text-sm text-primary-600 hover:underline">
          ← Ma flotte
        </Link>
        <h1 className="text-2xl font-semibold">Sauvegarde et export</h1>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sauvegarder</h2>
        <p className="text-neutral-600">
          Le fichier de sauvegarde contient tous vos véhicules, leur historique d&apos;entretien et
          leurs photos. Conservez-le en lieu sûr : c&apos;est votre seule copie, l&apos;application
          ne stocke rien en ligne.
        </p>
        <button
          type="button"
          onClick={handleExportJson}
          disabled={exportJson.isPending}
          className="self-start rounded-md bg-primary-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {exportJson.isPending ? 'Préparation…' : 'Télécharger la sauvegarde (JSON)'}
        </button>
        {exportJson.isError && (
          <p className="text-sm text-danger-600">La sauvegarde n&apos;a pas pu être créée.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Exporter pour un tableur</h2>
        <p className="text-neutral-600">
          Un fichier CSV de tout votre historique, à ouvrir dans Excel ou LibreOffice. Pratique pour
          consulter ou imprimer, mais il ne peut pas être réimporté — utilisez la sauvegarde JSON
          pour ça.
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exportCsv.isPending}
          className="self-start rounded-md border border-neutral-300 px-4 py-2 font-medium disabled:opacity-50"
        >
          {exportCsv.isPending ? 'Préparation…' : "Télécharger l'historique (CSV)"}
        </button>
        {exportCsv.isError && (
          <p className="text-sm text-danger-600">L&apos;export n&apos;a pas pu être créé.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Restaurer</h2>
        <p className="text-neutral-600">
          Charger une sauvegarde JSON <strong>remplace intégralement</strong> les données
          actuellement dans l&apos;application. Une confirmation vous sera demandée.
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
          className="self-start rounded-md border border-danger-600 px-4 py-2 font-medium text-danger-600 disabled:opacity-50"
        >
          {importJson.isPending ? 'Restauration…' : 'Choisir un fichier de sauvegarde'}
        </button>

        {restored && (
          <div className="rounded-md border border-success-500 bg-success-500/10 p-3 text-sm">
            <p>
              Sauvegarde restaurée : {restored.vehicles} véhicule
              {restored.vehicles > 1 ? 's' : ''} et {restored.maintenanceRecords} entretien
              {restored.maintenanceRecords > 1 ? 's' : ''}.
            </p>
            {restored.photosSkipped > 0 && (
              <p className="mt-1 text-neutral-600">
                {restored.photosSkipped} photo{restored.photosSkipped > 1 ? 's' : ''} n&apos;
                {restored.photosSkipped > 1 ? 'ont' : 'a'} pas pu être restaurée
                {restored.photosSkipped > 1 ? 's' : ''}.
              </p>
            )}
          </div>
        )}
        {importError && <p className="text-sm text-danger-600">{importError}</p>}
      </section>
    </main>
  );
}
