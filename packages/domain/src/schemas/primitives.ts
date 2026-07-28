import { z } from 'zod';

/**
 * Calendar date, no time component (e.g. "2026-07-28") — used for dates the
 * user picks (service date), as opposed to timestamps the system records
 * (createdAt/updatedAt). Kept as plain text so it stores identically in
 * IndexedDB (web) and SQLite (mobile) without timezone-conversion bugs.
 */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide (format attendu: AAAA-MM-JJ)');

/** System-recorded timestamp (createdAt/updatedAt), full ISO 8601. */
export const isoDateTimeSchema = z.string().datetime();

export const nonEmptyTextSchema = (label: string, maxLength = 200) =>
  z.string().trim().min(1, `${label} est requis`).max(maxLength);

export const nonNegativeNumberSchema = (label: string) =>
  z
    .number({ invalid_type_error: `${label} doit être un nombre` })
    .nonnegative(`${label} doit être positif ou nul`);
