import { z } from 'zod';

import {
  isoDateSchema,
  isoDateTimeSchema,
  nonEmptyTextSchema,
  nonNegativeNumberSchema,
} from './primitives';

/**
 * The two ways an entretien can be waiting to be done — they behave
 * differently enough that the difference is part of the data, not a UI
 * detail:
 *
 * - `scheduled`: the user picked the date. It's a commitment, so it stays
 *   put and simply reads as en retard once it passes.
 * - `milestone`: the app projected it from the maintenance intervals of
 *   the vehicle type (see `suggestion-rules.ts`). The date is an estimate,
 *   so while it stays unvalidated it slides to the following week, once a
 *   week, and each slide is a reminder (see `roll-over.ts`).
 */
export const REMINDER_KINDS = ['scheduled', 'milestone'] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

/**
 * `done` is set when the entretien is actually recorded; `dismissed` is
 * the user saying "not for this vehicle" — kept rather than deleted, so
 * the suggestion engine doesn't cheerfully recreate it the next morning.
 */
export const REMINDER_STATUSES = ['pending', 'done', 'dismissed'] as const;
export type ReminderStatus = (typeof REMINDER_STATUSES)[number];

export const maintenanceReminderInputSchema = z.object({
  vehicleId: z.string(),
  kind: z.enum(REMINDER_KINDS),
  status: z.enum(REMINDER_STATUSES).default('pending'),
  title: nonEmptyTextSchema("Le titre de l'entretien", 120),
  description: z.string().trim().max(2000).optional(),
  /**
   * Exact for `scheduled`, approximate for `milestone` — and for a
   * milestone it moves, so it is never the date the user was originally
   * told (`postponedCount` says how far it has drifted).
   */
  dueDate: isoDateSchema,
  /** Odometer reading the entretien is really keyed to, when there is one. */
  dueMileage: nonNegativeNumberSchema('Le kilométrage').optional(),

  /**
   * Which rule of the catalogue produced this milestone. Absent on
   * user-planned entretiens, which answer to nobody.
   */
  ruleKey: z.string().optional(),
  /**
   * The maintenance record the projection was computed from, or absent
   * when this type of entretien has never been recorded for the vehicle.
   * Reconciliation compares it against the current history: a different
   * anchor means the entretien has since been done, and the milestone has
   * served its purpose.
   */
  anchorRecordId: z.string().optional(),
  /** Weeks this milestone has slid for lack of being validated. */
  postponedCount: z.number().int().nonnegative().default(0),
  lastRemindedAt: isoDateTimeSchema.optional(),

  completedAt: isoDateTimeSchema.optional(),
  /** The record that validated it, when it was validated by logging one. */
  completedRecordId: z.string().optional(),
});

export type MaintenanceReminderInput = z.infer<typeof maintenanceReminderInputSchema>;

export const maintenanceReminderSchema = maintenanceReminderInputSchema.extend({
  id: z.string(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

/**
 * What the "planifier un entretien" form collects. The rest of the input
 * (kind, status, counters) is app bookkeeping the user never sees, so it
 * stays out of the form's validation and out of its error messages.
 */
export const plannedMaintenanceFormSchema = z.object({
  title: nonEmptyTextSchema("Le titre de l'entretien", 120),
  dueDate: isoDateSchema,
  dueMileage: nonNegativeNumberSchema('Le kilométrage').optional(),
  description: z.string().trim().max(2000).optional(),
});

export type PlannedMaintenanceFormValues = z.infer<typeof plannedMaintenanceFormSchema>;
