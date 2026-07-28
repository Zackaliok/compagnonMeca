import { z } from 'zod';

import { attachmentSchema } from './attachment.schema';
import {
  isoDateSchema,
  isoDateTimeSchema,
  nonEmptyTextSchema,
  nonNegativeNumberSchema,
} from './primitives';

/**
 * Fields the user provides via the add/edit maintenance record form.
 * `vehicleId` is included because the repository needs it, even though the
 * UI form itself never renders a vehicle picker (it's implied by the page
 * the user is already on).
 */
export const maintenanceRecordInputSchema = z.object({
  vehicleId: z.string(),
  date: isoDateSchema,
  mileageAtService: nonNegativeNumberSchema('Le kilométrage'),
  // Free text, not a closed enum: real-world interventions ("vidange",
  // "plaquettes avant", "changement de chaîne"...) are too varied for v1
  // to enumerate meaningfully.
  title: nonEmptyTextSchema("Le titre de l'intervention", 120),
  description: z.string().trim().max(2000).optional(),
  cost: nonNegativeNumberSchema('Le coût').optional(),
  attachments: z.array(attachmentSchema).default([]),
});

export type MaintenanceRecordInput = z.infer<typeof maintenanceRecordInputSchema>;

export const maintenanceRecordSchema = maintenanceRecordInputSchema.extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
