import type { DefectSeverity, InspectionDefect } from '@compagnon-meca/domain';
import {
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  defectCategoryLabels,
  defectSeverityLabels,
  generateId,
} from '@compagnon-meca/domain';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

import { ChipButton } from './ui/Chip';
import { SectionLabel } from './ui/Surface';

/**
 * La liste des défaillances relevées, telle qu'on recopie un procès-verbal.
 *
 * Une ligne par défaillance, ajoutée à la demande. Le libellé reste du
 * texte libre — la nomenclature officielle compte plusieurs centaines
 * d'entrées — mais la fonction et la gravité se choisissent parmi des
 * pastilles : ce sont elles qui décident de ce que l'application affiche
 * ensuite, et sur un téléphone une pastille se tape mieux qu'une liste
 * déroulante.
 */
export function InspectionDefectsField({
  defects,
  onChange,
  issues = {},
}: {
  defects: InspectionDefect[];
  onChange: (defects: InspectionDefect[]) => void;
  /** Validation messages by row index. */
  issues?: Record<number, string>;
}) {
  const colors = useThemeColors();

  function addDefect() {
    onChange([
      ...defects,
      { id: generateId(), category: 'other', severity: 'major', label: '', repaired: false },
    ]);
  }

  function updateDefect(id: string, patch: Partial<InspectionDefect>) {
    onChange(defects.map((defect) => (defect.id === id ? { ...defect, ...patch } : defect)));
  }

  const inputClassName =
    'rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-foreground';

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <SectionLabel>Défaillances relevées</SectionLabel>
        <Text className="font-mono text-[11px] text-foreground-subtle">
          {defects.length === 0 ? 'Aucune' : `${defects.length}`}
        </Text>
      </View>

      {defects.length === 0 && (
        <Text className="text-sm leading-5 text-foreground-subtle">
          Ajoutez une ligne par point noté sur le procès-verbal, y compris les défaillances mineures
          : ce sont elles qui deviennent majeures au contrôle suivant.
        </Text>
      )}

      {defects.map((defect, index) => (
        <View key={defect.id} className="gap-3 rounded-xl border border-line bg-surface p-3.5">
          <View className="flex-row items-center justify-between">
            <Text className="font-mono text-[10px] uppercase tracking-[1px] text-foreground-subtle">
              Défaillance {index + 1}
            </Text>
            <Pressable
              onPress={() => onChange(defects.filter((entry) => entry.id !== defect.id))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Retirer la défaillance ${index + 1}`}
            >
              <Text className="text-[11px] font-semibold text-danger">Retirer</Text>
            </Pressable>
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground-muted">Fonction contrôlée</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {DEFECT_CATEGORIES.map((category) => (
                  <ChipButton
                    key={category}
                    label={defectCategoryLabels[category]}
                    selected={defect.category === category}
                    onPress={() => updateDefect(defect.id, { category })}
                  />
                ))}
              </View>
            </ScrollView>
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground-muted">Gravité</Text>
            <View className="flex-row gap-2">
              {DEFECT_SEVERITIES.map((severity: DefectSeverity) => (
                <ChipButton
                  key={severity}
                  label={defectSeverityLabels[severity]}
                  selected={defect.severity === severity}
                  onPress={() => updateDefect(defect.id, { severity })}
                />
              ))}
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground-muted">
              Libellé, tel qu’il est écrit sur le PV
            </Text>
            <TextInput
              value={defect.label}
              onChangeText={(label) => updateDefect(defect.id, { label })}
              placeholder="Frein de service : efficacité insuffisante"
              placeholderTextColor={colors['foreground-faint']}
              multiline
              className={inputClassName}
            />
          </View>

          <View className="flex-row gap-2.5">
            <View className="w-[110px] gap-1.5">
              <Text className="text-sm font-medium text-foreground-muted">Code</Text>
              <TextInput
                value={defect.code ?? ''}
                onChangeText={(code) => updateDefect(defect.id, { code: code || undefined })}
                placeholder="1.2.1.a.1"
                placeholderTextColor={colors['foreground-faint']}
                className={inputClassName}
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text className="text-sm font-medium text-foreground-muted">Notes</Text>
              <TextInput
                value={defect.notes ?? ''}
                onChangeText={(notes) => updateDefect(defect.id, { notes: notes || undefined })}
                placeholder="Plaquettes à changer"
                placeholderTextColor={colors['foreground-faint']}
                className={inputClassName}
              />
            </View>
          </View>

          <Pressable
            onPress={() => updateDefect(defect.id, { repaired: !defect.repaired })}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: defect.repaired }}
            className="flex-row items-center gap-2.5 py-1"
          >
            <View
              className={`h-5 w-5 items-center justify-center rounded border ${
                defect.repaired ? 'border-transparent bg-accent' : 'border-line-strong bg-surface'
              }`}
            >
              {defect.repaired && (
                <Text className="text-[11px] font-bold text-on-accent">&#10003;</Text>
              )}
            </View>
            <Text className="text-sm text-foreground-muted">Réparée depuis</Text>
          </Pressable>

          {issues[index] && <Text className="text-sm text-danger">{issues[index]}</Text>}
        </View>
      ))}

      <Pressable
        onPress={addDefect}
        className="items-center rounded-xl border-[1.5px] border-dashed border-line py-3.5"
      >
        <Text className="text-sm font-semibold text-foreground-subtle">
          Ajouter une défaillance
        </Text>
      </Pressable>
    </View>
  );
}
