import type { Attachment } from '@compagnon-meca/domain';
import { INVOICE_MIME_TYPE, isPdfFile } from '@compagnon-meca/domain';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useRepositories } from '../data/repository-context';

export interface InvoiceFieldProps {
  invoice: Attachment | undefined;
  onChange: (invoice: Attachment | undefined) => void;
}

/**
 * Picks the single PDF invoice attached to a maintenance record.
 *
 * The file is copied into storage as soon as it's picked — the form only
 * ever carries the resulting reference, exactly like the vehicle photo.
 * The bytes it replaces are dropped when the record is saved, not here:
 * abandoning the form must leave the stored invoice openable.
 */
export function InvoiceField({ invoice, onChange }: InvoiceFieldProps) {
  const { attachmentStorage } = useRepositories();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handlePick() {
    setError(null);
    const picked = await DocumentPicker.getDocumentAsync({
      type: INVOICE_MIME_TYPE,
      copyToCacheDirectory: true,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return;

    if (!isPdfFile({ mimeType: asset.mimeType, name: asset.name })) {
      setError('La facture doit être un fichier PDF.');
      return;
    }

    setSaving(true);
    try {
      const attachment = await attachmentStorage.save({ uri: asset.uri }, 'invoice');
      onChange({ ...attachment, fileName: asset.name });
    } catch {
      setError("Impossible d'enregistrer la facture. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-foreground-muted">Facture PDF (optionnel)</Text>

      {invoice && (
        <Text className="text-foreground-muted">
          Facture jointe : {invoice.fileName ?? 'facture.pdf'}
        </Text>
      )}

      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={handlePick}
          disabled={saving}
          className="self-start rounded-md border border-line-strong px-3 py-2 disabled:opacity-50"
        >
          <Text className="text-foreground-muted">
            {saving ? 'Enregistrement…' : invoice ? 'Remplacer la facture' : 'Joindre une facture'}
          </Text>
        </Pressable>
        {invoice && (
          <Pressable onPress={() => onChange(undefined)} className="px-1 py-2">
            <Text className="text-danger">Retirer</Text>
          </Pressable>
        )}
      </View>

      {error && <Text className="text-sm text-danger">{error}</Text>}
      <Text className="text-sm text-foreground-subtle">
        La facture reste sur cet appareil : elle n’est pas incluse dans la sauvegarde JSON ni dans
        le carnet CSV.
      </Text>
    </View>
  );
}
