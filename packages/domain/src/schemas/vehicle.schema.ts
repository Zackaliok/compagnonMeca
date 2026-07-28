import { z } from 'zod';

import { VEHICLE_TYPES } from '../entities/vehicle-type';

import { isoDateTimeSchema, nonEmptyTextSchema, nonNegativeNumberSchema } from './primitives';

const currentYear = new Date().getFullYear();

/**
 * Fields the user provides via the add/edit vehicle form. Shared by both
 * apps' forms (react-hook-form + @hookform/resolvers/zod) so validation
 * rules and error messages only exist once.
 */
export const vehicleInputSchema = z.object({
  type: z.enum(VEHICLE_TYPES),
  make: nonEmptyTextSchema('La marque', 80),
  model: nonEmptyTextSchema('Le modèle', 80),
  nickname: z.string().trim().max(80).optional(),
  year: z
    .number()
    .int()
    .min(1900, 'Année invalide')
    .max(currentYear + 1, 'Année invalide')
    .optional(),
  registration: z.string().trim().max(20).optional(),
  currentMileage: nonNegativeNumberSchema('Le kilométrage'),
  photoUri: z.string().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export type VehicleInput = z.infer<typeof vehicleInputSchema>;

export const vehicleSchema = vehicleInputSchema.extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
