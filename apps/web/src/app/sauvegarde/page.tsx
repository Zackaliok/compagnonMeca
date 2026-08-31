'use client';

import {
  BACKUP_MIME_TYPES,
  backupFileName,
  formatCost,
  plural,
  vehicleDisplayName,
  type RestoreSummary,
} from '@compagnon-meca/domain';
import { useRef, useState, type ReactNode } from 'react';

import { ExportVehicleCsvButton } from '@/components/ExportVehicleCsvButton';
import { Page } from '@/components/Page';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { Icon } from '@/components/ui/Icon';
import { Card } from '@/components/ui/Surface';
import { VehicleGlyph } from '@/components/ui/VehicleSilhouette';
import { useExportBackupJson, useImportBackupJson } from '@/hooks/useBackup';
import { useAllMaintenanceRecords } from '@/hooks/useMaintenanceRecords';
import { useVehicles } from '@/hooks/useVehicles';
import { describeImportError } from '@/lib/backup-error-messages';
import { downloadTextFile } from '@/lib/download-file';
import { buttonStyles } from '@/lib/ui';
import { vehicleTypeLabels } from '@/lib/vehicle-type-labels';

export default function BackupPage() {
  const exportJson = useExportBackupJson();
  const importJson = useImportBackupJson();
  const { data: vehicles } = useVehicles();
  const { data: records } = useAllMaintenanceRecords();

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

  const totalSpent = (records ?? []).reduce((total, record) => total + (record.cost ?? 0), 0);

  return (
    <Page title="Réglages" subtitle="Apparence, sauvegarde et export">
      <div className="grid max-w-[1060px] grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="flex flex-col overflow-hidden">
            <Row
              title="Thème"
              hint="suit l'appareil, ou forcé sur ce navigateur"
              control={<ThemeSwitcher />}
            />
            <Row
              title="Unités"
              hint="kilomètres et euros"
              control={
                <span className="rounded-md bg-surface-muted px-3 py-2 font-mono text-xs leading-none text-foreground-subtle">
                  km · €
                </span>
              }
            />
            <Row
              title="Sauvegarde complète"
              hint="véhicules, historique, entretiens à venir et photos"
              control={
                <button
                  type="button"
                  onClick={handleExportJson}
                  disabled={exportJson.isPending}
                  className={buttonStyles.primary}
                >
                  <Icon name="download" size={14} />
                  {exportJson.isPending ? 'Préparation…' : 'Télécharger (JSON)'}
                </button>
              }
            />
            <Row
              title="Restaurer une sauvegarde"
              hint="remplace intégralement les données de l'application"
              control={
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importJson.isPending}
                  className={buttonStyles.danger}
                >
                  <Icon name="upload" size={14} />
                  {importJson.isPending ? 'Restauration…' : 'Choisir un fichier'}
                </button>
              }
              last
            />
          </Card>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
          />

          {exportJson.isError && (
            <p className="font-sans text-[13px] text-danger">
              La sauvegarde n&apos;a pas pu être créée.
            </p>
          )}
          {importError && <p className="font-sans text-[13px] text-danger">{importError}</p>}
          {restored && (
            <Card className="flex flex-col gap-1 border-success p-5">
              <p className="font-sans text-[13px] text-foreground">
                Sauvegarde restaurée : {restored.vehicles} véhicule{plural(restored.vehicles)},{' '}
                {restored.maintenanceRecords} entretien{plural(restored.maintenanceRecords)} et{' '}
                {restored.maintenanceReminders} entretien{plural(restored.maintenanceReminders)} à
                venir.
              </p>
              {restored.trips > 0 && (
                <p className="font-sans text-[13px] text-foreground">
                  {restored.trips} trajet{plural(restored.trips)} mesuré{plural(restored.trips)} et{' '}
                  {restored.bluetoothDeviceLinks} appareil
                  {plural(restored.bluetoothDeviceLinks)} lié
                  {plural(restored.bluetoothDeviceLinks)}.
                </p>
              )}
              {restored.photosSkipped > 0 && (
                <p className="font-sans text-[13px] text-foreground-subtle">
                  {restored.photosSkipped} photo{plural(restored.photosSkipped)} n&apos;
                  {restored.photosSkipped > 1 ? 'ont' : 'a'} pas pu être restaurée
                  {plural(restored.photosSkipped)}.
                </p>
              )}
            </Card>
          )}

          <Card className="flex flex-col gap-4 p-6">
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-[15px] font-bold leading-none">
                Le carnet d&apos;entretien d&apos;un véhicule
              </h2>
              <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
                Un fichier CSV <strong className="text-foreground">par véhicule</strong>&nbsp;: sa
                fiche et tout son historique, à ouvrir dans un tableur, à imprimer ou à envoyer à un
                acheteur ou au garage qui va travailler dessus. Il ne peut pas être réimporté —
                c&apos;est la sauvegarde JSON qui sert à ça.
              </p>
            </div>

            {vehicles?.length === 0 && (
              <p className="font-sans text-[13px] text-foreground-subtle">
                Aucun véhicule à exporter pour l&apos;instant.
              </p>
            )}

            <ul className="flex flex-col gap-2.5">
              {vehicles?.map((vehicle) => (
                <li
                  key={vehicle.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-muted p-3.5"
                >
                  <VehicleGlyph type={vehicle.type} className="bg-surface" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate font-sans text-[13.5px] font-semibold text-foreground">
                      {vehicleDisplayName(vehicle)}
                    </span>
                    <span className="truncate font-mono text-[10.5px] leading-none text-foreground-subtle">
                      {vehicleTypeLabels[vehicle.type]} · {vehicle.make} {vehicle.model}
                      {vehicle.registration ? ` · ${vehicle.registration}` : ''}
                    </span>
                  </div>
                  <ExportVehicleCsvButton
                    vehicleId={vehicle.id}
                    label="Télécharger le carnet (CSV)"
                    className={buttonStyles.secondary}
                  />
                </li>
              ))}
            </ul>
          </Card>

          <p className="font-sans text-[13px] leading-relaxed text-foreground-subtle">
            L&apos;application ne stocke rien en ligne : tout vit dans ce navigateur. La sauvegarde
            JSON est donc votre seule copie — gardez-la en lieu sûr. Les factures PDF, elles, ne
            sont ni dans la sauvegarde ni dans le carnet CSV : une restauration les efface.
          </p>
        </div>

        <Card className="flex flex-col gap-4 p-6">
          <div className="flex items-center gap-3.5">
            <span className="grid h-12 w-12 flex-none place-items-center rounded-lg bg-accent-soft font-display text-base font-bold text-accent">
              CM
            </span>
            <div className="flex flex-col gap-1.5">
              <span className="font-display text-[15px] font-bold leading-none">Ma flotte</span>
              <span className="font-mono text-[10.5px] leading-none text-foreground-subtle">
                stockée sur cet appareil
              </span>
            </div>
          </div>

          <div className="h-px bg-line" />

          <Fact label="Véhicules" value={vehicles?.length ?? 0} />
          <Fact label="Entretiens" value={records?.length ?? 0} />
          <Fact label="Dépenses cumulées" value={formatCost(totalSpent)} />

          <span className="mt-1 font-mono text-[10px] leading-none text-foreground-faint">
            compagnonMeca web · données locales (IndexedDB)
          </span>
        </Card>
      </div>
    </Page>
  );
}

function Row({
  title,
  hint,
  control,
  last = false,
}: {
  title: string;
  hint: string;
  control: ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 px-6 py-5 ${
        last ? '' : 'border-b border-line'
      }`}
    >
      <div className="flex flex-col gap-1.5">
        <span className="font-sans text-sm font-semibold text-foreground">{title}</span>
        <span className="font-mono text-[11px] leading-none text-foreground-subtle">{hint}</span>
      </div>
      {control}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="font-sans text-[12.5px] text-foreground-subtle">{label}</span>
      <span className="font-sans text-[12.5px] font-semibold text-foreground">{value}</span>
    </div>
  );
}
