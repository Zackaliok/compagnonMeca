import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from '../data/schema';

import { BOOTSTRAP_SQL } from './bootstrap-sql';

const sqlite = openDatabaseSync('compagnon-meca.db');

export const db = drizzle(sqlite, { schema });

/**
 * Creates the tables directly, idempotently, on every app start, rather
 * than running drizzle-kit's generated migration files (which would need
 * a Metro transformer for raw .sql imports — see
 * apps/mobile/src/data/migrations/migrations.js).
 *
 * This still holds with two schema versions because everything v2 added
 * is *additive*: a database created before it simply gains an empty
 * `maintenance_reminders` table on the next launch, which is exactly what
 * the migration would have done.
 *
 * The generated migrations aren't dead weight — they are what the
 * repository contract tests build their schema from, which means this DDL
 * and they could drift apart while every test still passed. That is a
 * table missing on-device and nowhere else, so `bootstrap-sql.test.ts`
 * compares the two schemas directly.
 *
 * The day a column changes type, is renamed or dropped, `IF NOT EXISTS`
 * stops being enough and this has to become a real migration runner
 * (`drizzle-orm/expo-sqlite/migrator`).
 */
export async function bootstrapDatabase(): Promise<void> {
  await sqlite.execAsync(BOOTSTRAP_SQL);
}
