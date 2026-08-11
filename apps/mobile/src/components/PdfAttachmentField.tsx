import type { Attachment, AttachmentKind } from '@compagnon-meca/domain';
import { PDF_MIME_TYPE, isPdfFile } from '@compagnon-meca/domain';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useRepositories } from '../data/repository-context';

/**
 * The wording around the button. French genders make "le document" and
 * "la facture" impossible to phrase generically, so each caller brings its
 * own sentences rather than the component assembling them.
 * Mirrors apps/web/src/components/PdfAttachmentField.tsx.
 */
export interface PdfAttachmentStrings {
  label: string;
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
  attached: 'Facture jointe :',
  attach: 'Joindre une facture',
  replace: 'Remplacer la facture',
  invalid: 'La facture doit être un fichier PDF.',
  failed: "Impossible d'enregistrer la facture. Réessayez.",
  fallbackFileName: 'facture.pdf',
  hint: 'La facture reste sur cet appareil : elle n’est pas incluse dans la sauvegarde JSON ni dans le carnet CSV.',
};

export const INSPECTION_REPORT_STRINGS: PdfAttachmentStrings = {
  label: 'Procès-verbal du contrôle (PDF, optionnel)',
  attached: 'Procès-verbal joint :',
  attach: 'Joindre le procès-verbal',
  replace: 'Remplacer le procès-verbal',
  invalid: 'Le procès-verbal doit être un fichier PDF.',
  failed: "Impossible d'enregistrer le procès-verbal. Réessayez.",
  fallbackFileName: 'controle-technique.pdf',
  hint: 'Le procès-verbal reste sur cet appareil : il n’est pas inclus dans la sauvegarde JSON ni dans le carnet CSV. Les défaillances saisies ci-dessus, elles, y sont.',
};

export interface PdfAttachmentFieldProps {
  kind: AttachmentKind;
  strings: PdfAttachmentStrings;
  attachment: Attachment | undefined;
  onChange: (attachment: Attachment | undefined) => void;
}

/**
 * Picks the single PDF an entity carries — a facture on an entretien, un
 * procès-verbal on a contrôle technique.
 *
 * The file is copied into storage as soon as it's picked — the form only
 * ever carries the resulting reference, exactly like the vehicle photo.
 * The bytes it replaces are dropped when the entity is saved, not here:
 * abandoning the form must leave the stored document openable.
 */
export function PdfAttachmentField({
  kind,
  strings,
  attachment,
  onChange,
}: PdfAttachmentFieldProps) {
  const { attachmentStorage } = useRepositories();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handlePick() {
    setError(null);
    const picked = await DocumentPicker.getDocumentAsync({
      type: PDF_MIME_TYPE,
      copyToCacheDirectory: true,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return;

    if (!isPdfFile({ mimeType: asset.mimeType, name: asset.name })) {
      setError(strings.invalid);
      return;
    }

    setSaving(true);
    try {
      const saved = await attachmentStorage.save({ uri: asset.uri }, kind);
      onChange({ ...saved, fileName: asset.name });
    } catch {
      setError(strings.failed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-foreground-muted">{strings.label}</Text>

      {attachment && (
        <Text className="text-foreground-muted">
          {strings.attached} {attachment.fileName ?? strings.fallbackFileName}
        </Text>
      )}

      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={handlePick}
          disabled={saving}
          className="self-start rounded-md border border-line-strong px-3 py-2 disabled:opacity-50"
        >
          <Text className="text-foreground-muted">
            {saving ? 'Enregistrement…' : attachment ? strings.replace : strings.attach}
          </Text>
        </Pressable>
        {attachment && (
          <Pressable onPress={() => onChange(undefined)} className="px-1 py-2">
            <Text className="text-danger">Retirer</Text>
          </Pressable>
        )}
      </View>

      {error && <Text className="text-sm text-danger">{error}</Text>}
      <Text className="text-sm text-foreground-subtle">{strings.hint}</Text>
    </View>
  );
}
