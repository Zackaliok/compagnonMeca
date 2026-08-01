import { z } from 'zod';

import { VEHICLE_TYPES } from '../entities/vehicle-type';

import {
  isoDateSchema,
  isoDateTimeSchema,
  nonEmptyTextSchema,
  nonNegativeNumberSchema,
} from './primitives';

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

  /**
   * Free text, like `title` on a maintenance record and for the same
   * reason: "645 cm³ · V-twin", "2.0 HDi", "moyeu Nexus 8v" are all
   * legitimate answers and no closed shape covers a fleet that mixes
   * motorcycles, cars and bicycles.
   */
  engine: z.string().trim().max(60).optional(),
  /** "10W40". Kept apart from `engine` because it's the one spec that changes. */
  oilGrade: z.string().trim().max(20).optional(),
  insuranceUntil: isoDateSchema.optional(),

  /**
   * Suggestion rules the user switched off for this vehicle, by
   * `MaintenanceRule.key`. A bicycle with a belt drive has no chain to
   * grease, and being told about it weekly forever is how a reminder
   * loses its meaning.
   *
   * Distinct from dismissing a jalon: dismissing refuses one occurrence
   * and lets the next one through once the entretien is recorded, this
   * refuses the rule outright until the user says otherwise.
   */
  disabledRuleKeys: z.array(z.string()).default([]),
});

export type VehicleInput = z.infer<typeof vehicleInputSchema>;

export const vehicleSchema = vehicleInputSchema.extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
