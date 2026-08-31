'use client';

import type { Attachment, AttachmentKind } from '@compagnon-meca/domain';
import { PDF_MIME_TYPE, isPdfFile } from '@compagnon-meca/domain';
import { useRef, useState } from 'react';

import { Icon, type IconName } from '@/components/ui/Icon';
import { useRepositories } from '@/data/repository-context';
import { buttonStyles, fieldStyles } from '@/lib/ui';

/**
 * The wording around the button. French genders make "le document" and
 * "la facture" impossible to phrase generically, so each caller brings its
 * own sentences rather than the component assembling them.
 */
export interface PdfAttachmentStrings {
  label: string;
  empty: string;
  attached: string;
  attach: string;
  replace: string;
  invalid: string;
  failed: string;
  fallbackFileName: string;
  hint: string;
}

export const INVOICE_STRINGS: PdfAttachmentStrings = {
  label: 'Facture PDF (optionnel)',
  empty: 'Aucune facture jointe.',
  attached: 'Facture jointe :',
  attach: 'Joindre une facture',
  replace: 'Remplacer la facture',
  invalid: 'La facture doit être un fichier PDF.',
  failed: "Impossible d'enregistrer la facture. Réessayez.",
  fallbackFileName: 'facture.pdf',
  hint: "La facture reste sur cet appareil : elle n'est pas incluse dans la sauvegarde JSON ni dans le carnet CSV.",
};

export const INSPECTION_REPORT_STRINGS: PdfAttachmentStrings = {
  label: 'Procès-verbal du contrôle (PDF, optionnel)',
  empty: 'Aucun procès-verbal joint.',
  attached: 'Procès-verbal joint :',
  attach: 'Joindre le procès-verbal',
  replace: 'Remplacer le procès-verbal',
  invalid: 'Le procès-verbal doit être un fichier PDF.',
  failed: "Impossible d'enregistrer le procès-verbal. Réessayez.",
  fallbackFileName: 'controle-technique.pdf',
  hint: "Le procès-verbal reste sur cet appareil : il n'est pas inclus dans la sauvegarde JSON ni dans le carnet CSV. Les défaillances saisies ci-dessus, elles, y sont.",
};

export interface PdfAttachmentFieldProps {
  kind: AttachmentKind;
  strings: PdfAttachmentStrings;
  icon?: IconName;
  attachment: Attachment | undefined;
  onChange: (attachment: Attachment | undefined) => void;
}

/**
 * Picks the single PDF an entity carries — a facture on an entretien, un
 * procès-verbal on a contrôle technique.
 *
 * The file is written to storage as soon as it's picked — the form only
 * ever carries the resulting reference, exactly like the vehicle photo.
 * The bytes it replaces are dropped when the entity is saved, not here:
 * abandoning the form must leave the stored document openable.
 */
export function PdfAttachmentField({
  kind,
  strings,
  icon = 'invoice',
  attachment,
  onChange,
}: PdfAttachmentFieldProps) {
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
      setError(strings.invalid);
      return;
    }

    setSaving(true);
    try {
      const saved = await attachmentStorage.save(file, kind);
      onChange({ ...saved, fileName: file.name });
    } catch {
      setError(strings.failed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <span className={fieldStyles.label}>{strings.label}</span>
      <input
        ref={inputRef}
        type="file"
        accept={`${PDF_MIME_TYPE},.pdf`}
        onChange={handleFileSelected}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-muted p-4">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-md bg-surface text-accent">
          <Icon name={icon} size={16} />
        </span>

        <p className="min-w-0 flex-1 truncate font-sans text-[13px] text-foreground-muted">
          {attachment ? (
            <>
              {strings.attached}{' '}
              <span className="font-semibold text-foreground">
                {attachment.fileName ?? strings.fallbackFileName}
              </span>
            </>
          ) : (
            strings.empty
          )}
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={saving}
          className={buttonStyles.secondary}
        >
          {saving ? 'Enregistrement…' : attachment ? strings.replace : strings.attach}
        </button>
        {attachment && (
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
      <p className="font-sans text-xs leading-relaxed text-foreground-subtle">{strings.hint}</p>
    </div>
  );
}
