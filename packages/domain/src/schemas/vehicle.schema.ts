import { z } from 'zod';

import {
  DRIVETRAINS,
  ENGINE_CYCLES,
  ENGINE_TYPES,
  FUELS,
  GEARBOXES,
} from '../entities/vehicle-tech';
import { VEHICLE_TYPES } from '../entities/vehicle-type';

import {
  isoDateSchema,
  isoDateTimeSchema,
  nonEmptyTextSchema,
  nonNegativeNumberSchema,
} from './primitives';

const currentYear = new Date().getFullYear();

/**
 * A count the user may leave empty. `z.coerce` is deliberately not used: an
 * emptied number input reports `''`, and coercing that to 0 would record "0
 * cylindre" where the user meant "je ne sais pas". The forms map empty to
 * `undefined` on their side; this only guards the range.
 */
const countSchema = (label: string, max: number) =>
  z
    .number({ invalid_type_error: `${label} doit être un nombre` })
    .int(`${label} doit être un nombre entier`)
    .min(0, `${label} doit être positif ou nul`)
    .max(max, `${label} semble hors de proportion`)
    .optional();

const measureSchema = (label: string, max: number) =>
  z
    .number({ invalid_type_error: `${label} doit être un nombre` })
    .positive(`${label} doit être supérieur à zéro`)
    .max(max, `${label} semble hors de proportion`)
    .optional();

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
   * Informations avancées — the mechanical description of the vehicle.
   *
   * Every one is optional and the forms hide them behind a fold, because a
   * fleet is added in a hurry and none of this is needed to record an
   * entretien. They are flat rather than nested under a `tech` object so a
   * SQLite column, a form field and a CSV row all line up one-to-one, and so
   * a vehicle saved before they existed reads back as simply "not filled in"
   * instead of an empty sub-object.
   *
   * Which ones are worth asking about depends on the vehicle — see
   * `isTechFieldRelevant`. The schema itself never enforces that: a user who
   * types a cylinder count and then switches to 'électrique' should get the
   * number kept, not a validation error on a field the form no longer shows.
   */
  engineType: z.enum(ENGINE_TYPES).optional(),
  drivetrain: z.enum(DRIVETRAINS).optional(),
  fuel: z.enum(FUELS).optional(),
  /** Two-stroke or four-stroke, for the engines where the question arises. */
  engineCycle: z.enum(ENGINE_CYCLES).optional(),
  cylinders: countSchema('Le nombre de cylindres', 16),
  /**
   * kW, like the carte grise (field P.2) and like the register the catalogue
   * is built from. `formatPower` shows the ch alongside, which is what
   * everyone actually says out loud.
   */
  powerKw: measureSchema('La puissance', 2000),
  /** N·m. */
  torqueNm: measureSchema('Le couple', 5000),
  gearbox: z.enum(GEARBOXES).optional(),
  doors: countSchema('Le nombre de portes', 9),
  seats: countSchema('Le nombre de places', 99),
  /** Inches — 17" on most motorcycles, 28" on a road bicycle. */
  wheelDiameterIn: measureSchema('Le diamètre des jantes', 40),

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
