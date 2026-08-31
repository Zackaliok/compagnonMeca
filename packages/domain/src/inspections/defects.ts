import {
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  type DefectCategory,
  type DefectSeverity,
  type InspectionDefect,
} from '../schemas/technical-inspection.schema';

export type DefectCounts = Record<DefectSeverity, number>;

/** Combien de défaillances de chaque gravité, pour un résumé en une ligne. */
export function countDefectsBySeverity(defects: readonly InspectionDefect[]): DefectCounts {
  const counts = Object.fromEntries(
    DEFECT_SEVERITIES.map((severity) => [severity, 0]),
  ) as DefectCounts;

  for (const defect of defects) counts[defect.severity] += 1;
  return counts;
}

/**
 * Ce qu'il reste à réparer : les défaillances majeures et critiques non
 * cochées. Les mineures n'obligent à rien — les compter là-dedans ferait
 * passer pour urgent un pare-brise légèrement piqué.
 */
export function outstandingDefects(defects: readonly InspectionDefect[]): InspectionDefect[] {
  return defects.filter((defect) => defect.severity !== 'minor' && !defect.repaired);
}

export interface DefectGroup {
  category: DefectCategory;
  defects: InspectionDefect[];
}

/**
 * Les défaillances regroupées par fonction, dans l'ordre du procès-verbal
 * et sans les catégories vides — c'est ainsi qu'on relit un PV, fonction
 * par fonction, plutôt qu'en une liste à plat.
 */
export function groupDefectsByCategory(defects: readonly InspectionDefect[]): DefectGroup[] {
  return DEFECT_CATEGORIES.map((category) => ({
    category,
    defects: defects.filter((defect) => defect.category === category),
  })).filter((group) => group.defects.length > 0);
}

/** L'ordre dans lequel une liste de défaillances se lit : le pire d'abord. */
export function sortDefectsBySeverity(defects: readonly InspectionDefect[]): InspectionDefect[] {
  const rank: Record<DefectSeverity, number> = { critical: 0, major: 1, minor: 2 };
  return [...defects].sort((a, b) => rank[a.severity] - rank[b.severity]);
}
