import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { useRepositories } from '../data/repository-context';

/**
 * The vehicle photo picker, shared by the onboarding flow and the edit
 * form. Saving goes through `AttachmentStorage`, so what lands in the
 * form is the storage's own uri and never the picker's temporary one.
 */
export function PhotoField({
  photoUri,
  onChange,
}: {
  photoUri?: string;
  onChange: (uri: string) => void;
}) {
  const { attachmentStorage } = useRepositories();
  const [error, setError] = useState<string | null>(null);

  async function pick() {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Autorisation refusée pour accéder à vos photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;

    try {
      const attachment = await attachmentStorage.save({ uri: asset.uri }, 'photo');
      onChange(attachment.uri);
    } catch {
      setError("Impossible d'enregistrer la photo. Réessayez.");
    }
  }

  return (
    <View className="gap-2">
      <Text className="font-mono text-[10px] font-semibold uppercase tracking-[1.1px] text-foreground-subtle">
        Photo (optionnel)
      </Text>

      <Pressable
        onPress={pick}
        accessibilityRole="button"
        accessibilityLabel={photoUri ? 'Changer la photo' : 'Choisir une photo'}
        className="h-28 items-center justify-center overflow-hidden rounded-xl border-[1.5px] border-dashed border-line"
      >
        {photoUri ? (
          <Image source={{ uri: photoUri }} className="h-full w-full" resizeMode="cover" />
        ) : (
          <View className="items-center gap-2">
            <View className="h-7 w-7 items-center justify-center rounded-md border-2 border-foreground-subtle">
              <Text className="text-sm leading-none text-foreground-subtle">+</Text>
            </View>
            <Text className="font-mono text-[11px] text-foreground-subtle">photo du véhicule</Text>
          </View>
        )}
      </Pressable>

      {photoUri && (
        <Pressable onPress={pick} hitSlop={6}>
          <Text className="text-xs font-semibold text-accent">Changer la photo</Text>
        </Pressable>
      )}
      {error && <Text className="text-[13px] text-danger">{error}</Text>}
    </View>
  );
}
