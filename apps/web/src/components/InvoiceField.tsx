'use client';

import type { Attachment } from '@compagnon-meca/domain';
import { INVOICE_MIME_TYPE, isPdfFile } from '@compagnon-meca/domain';
import { useRef, useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import { useRepositories } from '@/data/repository-context';
import { buttonStyles, fieldStyles } from '@/lib/ui';

export interface InvoiceFieldProps {
  invoice: Attachment | undefined;
  onChange: (invoice: Attachment | undefined) => void;
}

/**
 * Picks the single PDF invoice attached to a maintenance record.
 *
 * The file is written to storage as soon as it's picked — the form only
 * ever carries the resulting reference, exactly like the vehicle photo.
 * The bytes it replaces are dropped when the record is saved, not here:
 * abandoning the form must leave the stored invoice openable.
 */
export function InvoiceField({ invoice, onChange }: InvoiceFieldProps) {
  const { attachmentStorage } = useRepositories();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset immediately so picking the same file twice still fires onChange.
    event.target.value = '';
    if (!file) return;

    setError(null);
    if (!isPdfFile({ mimeType: file.type, name: file.name })) {
      setError('La facture doit être un fichier PDF.');
      return;
    }

    setSaving(true);
    try {
      const attachment = await attachmentStorage.save(file, 'invoice');
      onChange({ ...attachment, fileName: file.name });
    } catch {
      setError("Impossible d'enregistrer la facture. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <span className={fieldStyles.label}>Facture PDF (optionnel)</span>
      <input
        ref={inputRef}
        type="file"
        accept={`${INVOICE_MIME_TYPE},.pdf`}
        onChange={handleFileSelected}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-muted p-4">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-md bg-surface text-accent">
          <Icon name="invoice" size={16} />
        </span>

        <p className="min-w-0 flex-1 truncate font-sans text-[13px] text-foreground-muted">
          {invoice ? (
            <>
              Facture jointe :{' '}
              <span className="font-semibold text-foreground">
                {invoice.fileName ?? 'facture.pdf'}
              </span>
            </>
          ) : (
            'Aucune facture jointe.'
          )}
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={saving}
          className={buttonStyles.secondary}
        >
          {saving ? 'Enregistrement…' : invoice ? 'Remplacer la facture' : 'Joindre une facture'}
        </button>
        {invoice && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="font-sans text-xs font-semibold text-danger hover:underline"
          >
            Retirer
          </button>
        )}
      </div>

      {error && <p className={fieldStyles.error}>{error}</p>}
      <p className="font-sans text-xs leading-relaxed text-foreground-subtle">
        La facture reste sur cet appareil : elle n&apos;est pas incluse dans la sauvegarde JSON ni
        dans le carnet CSV.
      </p>
    </div>
  );
}
