import type { Attachment, TechnicalInspection } from '@compagnon-meca/domain';
import {
  defectCategoryLabels,
  defectSeverityLabels,
  formatCost,
  formatIsoDate,
  formatMileage,
  getInspectionReport,
  groupDefectsByCategory,
  inspectionKindLabels,
  inspectionResultCodes,
  inspectionResultLabels,
  sortDefectsBySeverity,
  sortInspectionsByDateDesc,
} from '@compagnon-meca/domain';
import { Link } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';

import { defectSeverityStyles, inspectionStatusStyles } from '../lib/inspection-presentation';
import { openInspectionReport } from '../lib/open-pdf';

import { Chip } from './ui/Chip';

/**
 * L'historique des contrôles d'un véhicule : une carte par visite, chacune
 * listant ses défaillances regroupées par fonction.
 *
 * Les défaillances sont montrées en entier plutôt que comptées : un
 * compteur « 3 défaillances » renverrait au procès-verbal papier, ce que
 * l'application est censée éviter.
 */
export function TechnicalInspectionList({
  vehicleId,
  inspections,
  onDelete,
}: {
  vehicleId: string;
  inspections: TechnicalInspection[];
  onDelete: (id: string) => void;
}) {
  if (inspections.length === 0) {
    return (
      <Text className="text-foreground-subtle">
        Aucun contrôle technique enregistré pour ce véhicule.
      </Text>
    );
  }

  return (
    <View className="gap-3">
      {sortInspectionsByDateDesc(inspections).map((inspection) => (
        <TechnicalInspectionCard
          key={inspection.id}
          vehicleId={vehicleId}
          inspection={inspection}
          onDelete={onDelete}
        />
      ))}
    </View>
  );
}

function TechnicalInspectionCard({
  vehicleId,
  inspection,
  onDelete,
}: {
  vehicleId: string;
  inspection: TechnicalInspection;
  onDelete: (id: string) => void;
}) {
  const groups = groupDefectsByCategory(inspection.defects);
  const resultStyle =
    inspection.result === 'pass'
      ? inspectionStatusStyles.valid
      : inspection.result === 'major-failure'
        ? inspectionStatusStyles['counter-visit-due']
        : inspectionStatusStyles['counter-visit-overdue'];

  return (
    <View className="gap-3 rounded-xl border border-line bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1.5">
          <Text className="font-display text-[15px] font-bold text-foreground">
            {inspectionKindLabels[inspection.kind]}
          </Text>
          <Text className="font-mono text-[11px] text-foreground-subtle">
            {[
              formatIsoDate(inspection.date),
              formatMileage(inspection.mileage),
              inspection.centerName,
              inspection.cost != null ? formatCost(inspection.cost) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <Chip
          label={`${inspectionResultCodes[inspection.result]} · ${inspectionResultLabels[inspection.result]}`}
          fill={resultStyle.fill}
          text={resultStyle.text}
        />
      </View>

      {(inspection.validUntil || inspection.counterVisitBefore || inspection.reportNumber) && (
        <View className="gap-1">
          {inspection.validUntil && (
            <Text className="font-mono text-[11px] text-foreground-muted">
              Valable jusqu’au {formatIsoDate(inspection.validUntil)}
            </Text>
          )}
          {inspection.counterVisitBefore && (
            <Text className="font-mono text-[11px] text-foreground-muted">
              Contre-visite avant le {formatIsoDate(inspection.counterVisitBefore)}
            </Text>
          )}
          {inspection.reportNumber && (
            <Text className="font-mono text-[11px] text-foreground-subtle">
              N° de PV {inspection.reportNumber}
            </Text>
          )}
        </View>
      )}

      {groups.length > 0 && (
        <View className="gap-2.5 border-t border-line pt-3">
          {groups.map((group) => (
            <View key={group.category} className="gap-1.5">
              <Text className="text-[13px] font-semibold text-foreground">
                {defectCategoryLabels[group.category]}
              </Text>
              {sortDefectsBySeverity(group.defects).map((defect) => (
                <View key={defect.id} className="flex-row items-start gap-2">
                  <Chip
                    label={defectSeverityLabels[defect.severity]}
                    fill={defectSeverityStyles[defect.severity].fill}
                    text={defectSeverityStyles[defect.severity].text}
                  />
                  <Text
                    className={`flex-1 text-[13px] leading-5 ${
                      defect.repaired
                        ? 'text-foreground-subtle line-through'
                        : 'text-foreground-muted'
                    }`}
                  >
                    {defect.code ? `${defect.code} ` : ''}
                    {defect.label}
                    {defect.notes ? ` — ${defect.notes}` : ''}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      )}

      {inspection.notes && (
        <Text className="border-t border-line pt-3 text-[13px] leading-5 text-foreground-muted">
          {inspection.notes}
        </Text>
      )}

      <View className="flex-row items-center justify-between gap-3 border-t border-line pt-3">
        <ReportButton report={getInspectionReport(inspection)} />
        <View className="flex-row gap-4">
          <Link href={`/vehicles/${vehicleId}/controle-technique/${inspection.id}/edit`} asChild>
            <Pressable hitSlop={6}>
              <Text className="text-[12px] font-semibold text-accent">Modifier</Text>
            </Pressable>
          </Link>
          <Pressable hitSlop={6} onPress={() => onDelete(inspection.id)}>
            <Text className="text-[12px] font-semibold text-danger">Supprimer</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ReportButton({ report }: { report: Attachment | undefined }) {
  if (!report) return <Text className="text-[12px] text-foreground-faint">Pas de PV joint</Text>;
  const { uri, fileName } = report;

  async function handlePress() {
    try {
      await openInspectionReport(uri, fileName);
    } catch (cause) {
      Alert.alert(
        'Procès-verbal',
        cause instanceof Error ? cause.message : "Le procès-verbal n'a pas pu être ouvert.",
      );
    }
  }

  return (
    <Pressable onPress={handlePress} hitSlop={6}>
      <Text className="text-[12px] text-accent">📄 Procès-verbal</Text>
    </Pressable>
  );
}
