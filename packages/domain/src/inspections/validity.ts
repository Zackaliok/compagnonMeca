import type { TechnicalInspection } from '../entities/technical-inspection';
import { addMonths, compareIsoDates, daysBetween, type IsoDate } from '../logic/date';
import type { InspectionKind, InspectionResult } from '../schemas/technical-inspection.schema';

import type { InspectableVehicleType } from './eligibility';

/**
 * Combien de temps une visite périodique favorable vaut, en mois.
 *
 * Ce sont les périodicités françaises des véhicules de tourisme et des
 * deux-roues motorisés, et elles ne servent qu'à *proposer* une date : le
 * formulaire la laisse modifiable, parce qu'une voiture de collection, un
 * utilitaire ou un véhicule immatriculé ailleurs suivent d'autres règles
 * et que le procès-verbal, lui, porte la vraie échéance.
 */
export const INSPECTION_VALIDITY_MONTHS: Record<InspectableVehicleType, number> = {
  car: 24,
  motorcycle: 36,
};

/** Le délai pour repasser après un résultat défavorable. */
export const COUNTER_VISIT_MONTHS = 2;

/** À partir de combien de jours l'échéance mérite d'être signalée. */
export const INSPECTION_DUE_SOON_DAYS = 60;

export interface SuggestValidUntilInput {
  vehicleType: InspectableVehicleType;
  kind: InspectionKind;
  result: InspectionResult;
  date: IsoDate;
  /**
   * La date de la visite périodique que cette contre-visite vient
   * valider, quand on la connaît. Une contre-visite n'ouvre pas une
   * nouvelle période : elle rend au véhicule celle que la périodique avait
   * ouverte, comptée depuis cette périodique-là.
   */
  periodicDate?: IsoDate;
}

/**
 * L'échéance à proposer dans le formulaire, ou rien quand le contrôle n'en
 * ouvre aucune : un résultat défavorable ne met pas le véhicule en règle,
 * et une visite volontaire n'a aucune valeur réglementaire.
 */
export function suggestValidUntil({
  vehicleType,
  kind,
  result,
  date,
  periodicDate,
}: SuggestValidUntilInput): IsoDate | undefined {
  if (result !== 'pass' || kind === 'voluntary') return undefined;

  const months = INSPECTION_VALIDITY_MONTHS[vehicleType];
  return addMonths(kind === 'counter-visit' ? (periodicDate ?? date) : date, months);
}

/** La date limite de contre-visite, après un résultat défavorable. */
export function suggestCounterVisitBefore(
  result: InspectionResult,
  date: IsoDate,
): IsoDate | undefined {
  return result === 'pass' ? undefined : addMonths(date, COUNTER_VISIT_MONTHS);
}

/**
 * L'état réglementaire d'un véhicule, du plus rassurant au moins.
 *
 * `counter-visit-due` prime sur une échéance encore lointaine : tant que la
 * contre-visite n'est pas passée, une validité restante ne veut rien dire.
 */
export type InspectionStatus =
  'none' | 'valid' | 'due-soon' | 'expired' | 'counter-visit-due' | 'counter-visit-overdue';

export interface InspectionStanding {
  status: InspectionStatus;
  /** Le contrôle le plus récent, celui dont découle le statut. */
  latest?: TechnicalInspection;
  /** L'échéance qui compte : validité, ou date limite de contre-visite. */
  deadline?: IsoDate;
  /** Jours restants jusqu'à `deadline`; négatif une fois dépassée. */
  daysRemaining?: number;
  /** Les défaillances majeures ou critiques encore à réparer. */
  outstandingDefects: number;
}

/** Le plus récent d'abord — deux PV du même jour, le dernier saisi gagne. */
export function sortInspectionsByDateDesc(
  inspections: readonly TechnicalInspection[],
): TechnicalInspection[] {
  return [...inspections].sort(
    (a, b) => compareIsoDates(b.date, a.date) || compareIsoDates(b.createdAt, a.createdAt),
  );
}

/**
 * Où en est un véhicule, d'après son historique de contrôles.
 *
 * Seul le contrôle le plus récent décide : c'est lui qui a remplacé les
 * précédents, y compris quand il s'agit d'une contre-visite qui ne juge
 * qu'une partie du véhicule. Les visites volontaires sont écartées du
 * calcul — elles se rangent dans l'historique sans jamais mettre (ni
 * remettre) le véhicule en règle.
 */
export function inspectionStanding(
  inspections: readonly TechnicalInspection[],
  today: IsoDate,
  dueSoonWithinDays = INSPECTION_DUE_SOON_DAYS,
): InspectionStanding {
  const latest = sortInspectionsByDateDesc(inspections).find(
    (inspection) => inspection.kind !== 'voluntary',
  );

  if (!latest) return { status: 'none', outstandingDefects: 0 };

  const outstandingDefects = latest.defects.filter(
    (defect) => defect.severity !== 'minor' && !defect.repaired,
  ).length;

  if (latest.result !== 'pass') {
    const deadline = latest.counterVisitBefore;
    const daysRemaining = deadline ? daysBetween(today, deadline) : undefined;
    return {
      status:
        daysRemaining != null && daysRemaining < 0 ? 'counter-visit-overdue' : 'counter-visit-due',
      latest,
      deadline,
      daysRemaining,
      outstandingDefects,
    };
  }

  const deadline = latest.validUntil;
  // Un PV favorable sans échéance saisie : le véhicule est en règle, on ne
  // sait juste pas dire jusqu'à quand. Mieux vaut le dire ainsi que de
  // déduire une date que le procès-verbal ne porte pas.
  if (!deadline) return { status: 'valid', latest, outstandingDefects };

  const daysRemaining = daysBetween(today, deadline);
  const status: InspectionStatus =
    daysRemaining < 0 ? 'expired' : daysRemaining <= dueSoonWithinDays ? 'due-soon' : 'valid';

  return { status, latest, deadline, daysRemaining, outstandingDefects };
}

/**
 * Comment traduire ce statut dans les couleurs que le reste de
 * l'application utilise déjà pour la santé d'un véhicule.
 */
export function inspectionStatusSeverity(
  status: InspectionStatus,
): 'good' | 'attention' | 'urgent' | 'neutral' {
  switch (status) {
    case 'valid':
      return 'good';
    case 'due-soon':
    case 'counter-visit-due':
      return 'attention';
    case 'expired':
    case 'counter-visit-overdue':
      return 'urgent';
    case 'none':
      return 'neutral';
  }
}
