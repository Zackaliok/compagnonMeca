import {
  formatDayDistance,
  formatIsoDate,
  type DefectSeverity,
  type InspectionStanding,
  type InspectionStatus,
} from '@compagnon-meca/domain';

/**
 * Comment chaque état réglementaire se dit et se dessine. Une seule table,
 * comme pour les entretiens, pour que la fiche véhicule, la liste et le
 * badge ne finissent pas par nommer la même situation de trois façons.
 * Miroir de apps/web/src/lib/inspection-presentation.ts.
 */
export const inspectionStatusStyles: Record<
  InspectionStatus,
  { label: string; fill: string; text: string }
> = {
  none: {
    label: 'Aucun contrôle enregistré',
    fill: 'bg-surface-raised',
    text: 'text-foreground-subtle',
  },
  valid: { label: 'En règle', fill: 'bg-success-soft', text: 'text-success' },
  'due-soon': { label: 'À repasser bientôt', fill: 'bg-warning-soft', text: 'text-warning' },
  expired: { label: 'Contrôle expiré', fill: 'bg-danger-soft', text: 'text-danger' },
  'counter-visit-due': {
    label: 'Contre-visite à passer',
    fill: 'bg-warning-soft',
    text: 'text-warning',
  },
  'counter-visit-overdue': {
    label: 'Contre-visite en retard',
    fill: 'bg-danger-soft',
    text: 'text-danger',
  },
};

export const defectSeverityStyles: Record<DefectSeverity, { fill: string; text: string }> = {
  minor: { fill: 'bg-surface-raised', text: 'text-foreground-subtle' },
  major: { fill: 'bg-warning-soft', text: 'text-warning' },
  critical: { fill: 'bg-danger-soft', text: 'text-danger' },
};

/**
 * La ligne sous le statut : la date qui compte et à quelle distance elle
 * est. Sans échéance connue, on le dit plutôt que d'inventer une date.
 */
export function describeInspectionDeadline(standing: InspectionStanding): string {
  if (standing.status === 'none') return "Ce véhicule n'a encore aucun contrôle enregistré.";
  if (!standing.deadline) {
    return standing.latest
      ? `Contrôle du ${formatIsoDate(standing.latest.date)} — échéance non renseignée`
      : '';
  }

  const distance = formatDayDistance(standing.daysRemaining ?? 0);
  return standing.status === 'counter-visit-due' || standing.status === 'counter-visit-overdue'
    ? `Contre-visite avant le ${formatIsoDate(standing.deadline)} (${distance})`
    : `Valable jusqu'au ${formatIsoDate(standing.deadline)} (${distance})`;
}
