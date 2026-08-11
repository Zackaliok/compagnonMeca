import type { z } from 'zod';

import type {
  TechnicalInspectionInput,
  technicalInspectionSchema,
} from '../schemas/technical-inspection.schema';

export type { TechnicalInspectionInput } from '../schemas/technical-inspection.schema';
export type TechnicalInspection = z.infer<typeof technicalInspectionSchema>;

export type NewTechnicalInspectionInput = TechnicalInspectionInput;
export type UpdateTechnicalInspectionInput = TechnicalInspectionInput;
