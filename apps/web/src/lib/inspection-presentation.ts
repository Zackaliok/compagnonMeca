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
 * Miroir de apps/mobile/src/lib/inspection-presentation.ts.
 */
export const inspectionStatusStyles: Record<
  InspectionStatus,
  { label: string; badge: string; dot: string; text: string }
> = {
  none: {
    label: 'Aucun contrôle enregistré',
    badge: 'bg-surface-muted text-foreground-muted',
    dot: 'bg-foreground-faint',
    text: 'text-foreground-muted',
  },
  valid: {
    label: 'En règle',
    badge: 'bg-success-soft text-success',
    dot: 'bg-success',
    text: 'text-success',
  },
  'due-soon': {
    label: 'À repasser bientôt',
    badge: 'bg-warning-soft text-warning',
    dot: 'bg-warning',
    text: 'text-warning',
  },
  expired: {
    label: 'Contrôle expiré',
    badge: 'bg-danger-soft text-danger',
    dot: 'bg-danger',
    text: 'text-danger',
  },
  'counter-visit-due': {
    label: 'Contre-visite à passer',
    badge: 'bg-warning-soft text-warning',
    dot: 'bg-warning',
    text: 'text-warning',
  },
  'counter-visit-overdue': {
    label: 'Contre-visite en retard',
    badge: 'bg-danger-soft text-danger',
    dot: 'bg-danger',
    text: 'text-danger',
  },
};

export const defectSeverityStyles: Record<DefectSeverity, { badge: string; text: string }> = {
  minor: { badge: 'bg-surface-muted text-foreground-muted', text: 'text-foreground-muted' },
  major: { badge: 'bg-warning-soft text-warning', text: 'text-warning' },
  critical: { badge: 'bg-danger-soft text-danger', text: 'text-danger' },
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
