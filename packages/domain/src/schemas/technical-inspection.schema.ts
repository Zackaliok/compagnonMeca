import { z } from 'zod';

import { attachmentSchema } from './attachment.schema';
import {
  isoDateSchema,
  isoDateTimeSchema,
  nonEmptyTextSchema,
  nonNegativeNumberSchema,
} from './primitives';

/**
 * Le contrôle technique, tel qu'il est passé.
 *
 * Keys are technical and stable — they are what lands in IndexedDB and
 * SQLite — but the French labels live here next to them, as they do for the
 * informations avancées (see `vehicle-tech.ts`): ten catégories, three
 * gravités and three résultats duplicated across web and mobile would be
 * that many chances for the two apps to word a défaillance differently.
 *
 * - `periodic`: la visite périodique, celle qui remet le compteur à zéro.
 * - `counter-visit`: la contre-visite, qui ne juge que ce qui avait été
 *   refusé et n'ouvre pas une nouvelle période de validité par elle-même.
 * - `voluntary`: une visite volontaire — avant vente, avant un long
 *   voyage — qui n'a aucune valeur réglementaire.
 */
export const INSPECTION_KINDS = ['periodic', 'counter-visit', 'voluntary'] as const;
export type InspectionKind = (typeof INSPECTION_KINDS)[number];

export const inspectionKindLabels: Record<InspectionKind, string> = {
  periodic: 'Visite périodique',
  'counter-visit': 'Contre-visite',
  voluntary: 'Visite volontaire',
};

/**
 * Les trois verdicts possibles, dans les termes du procès-verbal français :
 * A (favorable), S (défavorable pour défaillance majeure, contre-visite
 * sous deux mois) et R (défavorable pour défaillance critique — la
 * circulation s'arrête le soir même).
 */
export const INSPECTION_RESULTS = ['pass', 'major-failure', 'critical-failure'] as const;
export type InspectionResult = (typeof INSPECTION_RESULTS)[number];

export const inspectionResultLabels: Record<InspectionResult, string> = {
  pass: 'Favorable',
  'major-failure': 'Défavorable — défaillances majeures',
  'critical-failure': 'Défavorable — défaillances critiques',
};

/** La lettre imprimée sur le procès-verbal, pour s'y retrouver. */
export const inspectionResultCodes: Record<InspectionResult, string> = {
  pass: 'A',
  'major-failure': 'S',
  'critical-failure': 'R',
};

/**
 * La gravité d'une défaillance, telle que le contrôleur la classe.
 *
 * `minor` est le point noté sans conséquence sur le verdict : il n'oblige à
 * rien mais c'est précisément ce qu'on veut retrouver dans deux ans, quand
 * il sera devenu majeur.
 */
export const DEFECT_SEVERITIES = ['minor', 'major', 'critical'] as const;
export type DefectSeverity = (typeof DEFECT_SEVERITIES)[number];

export const defectSeverityLabels: Record<DefectSeverity, string> = {
  minor: 'Mineure',
  major: 'Majeure',
  critical: 'Critique',
};

/**
 * Les fonctions contrôlées, dans l'ordre du procès-verbal. Volontairement
 * les mêmes pour une auto et une moto : les deux nomenclatures se
 * recouvrent presque entièrement, et un propriétaire qui recopie son PV
 * cherche « Freinage », pas le numéro de chapitre exact de son type de
 * véhicule.
 */
export const DEFECT_CATEGORIES = [
  'identification',
  'braking',
  'steering',
  'visibility',
  'lighting',
  'axles-wheels-tyres',
  'chassis',
  'equipment',
  'nuisances',
  'other',
] as const;
export type DefectCategory = (typeof DEFECT_CATEGORIES)[number];

export const defectCategoryLabels: Record<DefectCategory, string> = {
  identification: 'Identification du véhicule',
  braking: 'Freinage',
  steering: 'Direction',
  visibility: 'Visibilité',
  lighting: 'Éclairage et signalisation',
  'axles-wheels-tyres': 'Liaisons au sol (essieux, roues, pneus, suspension)',
  chassis: 'Structure et carrosserie',
  equipment: 'Équipements',
  nuisances: 'Nuisances (pollution, bruit)',
  other: 'Autres',
};

/**
 * Une défaillance relevée. `label` est du texte libre : la nomenclature
 * officielle compte plusieurs centaines d'entrées, et recopier celle du PV
 * mot pour mot est plus utile que la choisir dans une liste incomplète.
 *
 * `code` garde le numéro imprimé à côté (`5.2.3.a.1`) quand il y en a un —
 * c'est ce que le centre citera à la contre-visite.
 */
export const inspectionDefectSchema = z.object({
  id: z.string(),
  category: z.enum(DEFECT_CATEGORIES),
  severity: z.enum(DEFECT_SEVERITIES),
  label: nonEmptyTextSchema('Le libellé de la défaillance', 200),
  code: z.string().trim().max(24).optional(),
  notes: z.string().trim().max(1000).optional(),
  /**
   * Réparée depuis. Une défaillance ne disparaît pas du PV une fois le
   * travail fait : la cocher garde la trace de ce qui a été relevé *et* de
   * ce qui reste à faire avant la contre-visite.
   */
  repaired: z.boolean().default(false),
});

export type InspectionDefect = z.infer<typeof inspectionDefectSchema>;

/**
 * Ce que l'utilisateur saisit dans le formulaire de contrôle technique.
 * `vehicleId` en fait partie parce que le repository en a besoin, même si
 * le formulaire n'affiche jamais de sélecteur de véhicule (on est déjà sur
 * sa fiche).
 */
export const technicalInspectionInputSchema = z
  .object({
    vehicleId: z.string(),
    date: isoDateSchema,
    kind: z.enum(INSPECTION_KINDS),
    result: z.enum(INSPECTION_RESULTS),
    mileage: nonNegativeNumberSchema('Le kilométrage'),
    /** Le centre agréé, tel qu'il est écrit sur le PV. */
    centerName: z.string().trim().max(120).optional(),
    /** Le numéro du procès-verbal, pour le retrouver auprès du centre. */
    reportNumber: z.string().trim().max(60).optional(),
    cost: nonNegativeNumberSchema('Le coût').optional(),
    /**
     * Jusqu'à quand le véhicule est en règle. Absent quand le contrôle
     * n'ouvre aucune validité (résultat défavorable), et modifiable :
     * l'application propose une échéance mais c'est le PV qui fait foi.
     */
    validUntil: isoDateSchema.optional(),
    /** La date limite de contre-visite, après un résultat défavorable. */
    counterVisitBefore: isoDateSchema.optional(),
    notes: z.string().trim().max(2000).optional(),
    defects: z.array(inspectionDefectSchema).default([]),
    attachments: z.array(attachmentSchema).default([]),
  })
  .superRefine((inspection, ctx) => {
    // Un PV favorable ne relève, par définition, aucune défaillance
    // majeure ou critique : les deux se contrediraient sur la fiche, et
    // c'est le genre d'incohérence qu'on ne remarque que deux ans plus
    // tard, en cherchant pourquoi le véhicule était « en règle ».
    if (inspection.result !== 'pass') return;

    inspection.defects.forEach((defect, index) => {
      if (defect.severity === 'minor') return;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['defects', index, 'severity'],
        message:
          'Un contrôle favorable ne peut relever que des défaillances mineures. Changez le résultat, ou la gravité.',
      });
    });
  });

export type TechnicalInspectionInput = z.infer<typeof technicalInspectionInputSchema>;

/**
 * `superRefine` renvoie un ZodEffects, sur lequel `.extend()` n'existe
 * pas : la forme stockée est donc dérivée de l'objet nu, et la cohérence
 * résultat/gravités n'est vérifiée qu'à la saisie. C'est le bon endroit —
 * une sauvegarde plus ancienne, ou un PV recopié autrement, doit pouvoir
 * se relire même si l'application est devenue plus stricte depuis.
 */
export const technicalInspectionSchema = technicalInspectionInputSchema.innerType().extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
