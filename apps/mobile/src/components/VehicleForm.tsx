import type { Vehicle, VehicleInput } from '@compagnon-meca/domain';
import { VEHICLE_TYPES, vehicleInputSchema } from '@compagnon-meca/domain';
import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { useRepositories } from '../data/repository-context';
import { vehicleTypeLabels } from '../lib/vehicle-type-labels';

import { FormTextField } from './FormTextField';

export interface VehicleFormProps {
  defaultValues?: Vehicle;
  onSubmit: (input: VehicleInput) => Promise<void>;
  submitLabel: string;
}

export function VehicleForm({ defaultValues, onSubmit, submitLabel }: VehicleFormProps) {
  const { attachmentStorage } = useRepositories();
  const [photoError, setPhotoError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<VehicleInput>({
    resolver: zodResolver(vehicleInputSchema),
    defaultValues: defaultValues ?? { type: 'car' },
  });

  const photoUri = watch('photoUri');

  async function handlePickPhoto() {
    setPhotoError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setPhotoError('Autorisation refusée pour accéder à vos photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    try {
      const attachment = await attachmentStorage.save({ uri: asset.uri }, 'photo');
      setValue('photoUri', attachment.uri, { shouldDirty: true });
    } catch {
      setPhotoError("Impossible d'enregistrer la photo. Réessayez.");
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        className="flex-1 bg-background p-4"
        contentContainerClassName="gap-4 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-1">
          <Text className="text-sm font-medium text-foreground-muted">Type</Text>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <View className="flex-row flex-wrap gap-2">
                {VEHICLE_TYPES.map((type) => {
                  const selected = field.value === type;
                  return (
                    <Pressable
                      key={type}
                      onPress={() => field.onChange(type)}
                      className={`rounded-full border px-3 py-2 ${selected ? 'border-accent bg-accent-soft' : 'border-line-strong'}`}
                    >
                      <Text className={selected ? 'text-accent-strong' : 'text-foreground-muted'}>
                        {vehicleTypeLabels[type]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          />
        </View>

        <FormTextField control={control} name="make" label="Marque" error={errors.make?.message} />
        <FormTextField
          control={control}
          name="model"
          label="Modèle"
          error={errors.model?.message}
        />
        <FormTextField control={control} name="nickname" label="Surnom (optionnel)" />

        <View className="flex-row gap-4">
          <View className="flex-1">
            <FormTextField
              control={control}
              name="year"
              label="Année (optionnel)"
              error={errors.year?.message}
              numeric
              placeholder="2020"
            />
          </View>
          <View className="flex-1">
            <FormTextField
              control={control}
              name="registration"
              label="Immatriculation (optionnel)"
            />
          </View>
        </View>

        <FormTextField
          control={control}
          name="currentMileage"
          label="Kilométrage actuel"
          error={errors.currentMileage?.message}
          numeric
          placeholder="0"
        />

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground-muted">Photo (optionnel)</Text>
          {photoUri && <Image source={{ uri: photoUri }} className="h-32 w-32 rounded-md" />}
          <Pressable
            onPress={handlePickPhoto}
            className="self-start rounded-md border border-line-strong px-3 py-2"
          >
            <Text className="text-foreground-muted">
              {photoUri ? 'Changer la photo' : 'Choisir une photo'}
            </Text>
          </Pressable>
          {photoError && <Text className="text-sm text-danger">{photoError}</Text>}
        </View>

        <FormTextField
          control={control}
          name="notes"
          label="Notes (optionnel)"
          multiline
          numberOfLines={3}
        />

        <Pressable
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          className="mt-2 items-center rounded-md bg-accent px-4 py-3 disabled:opacity-50"
        >
          <Text className="font-medium text-on-accent">{submitLabel}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
