import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from '../data/schema';

import { ADDED_COLUMNS, BOOTSTRAP_SQL } from './bootstrap-sql';

const sqlite = openDatabaseSync('compagnon-meca.db');

export const db = drizzle(sqlite, { schema });

/**
 * Brings the on-device schema up to date on every app start, rather than
 * running drizzle-kit's generated migration files (which would need a
 * Metro transformer for raw .sql imports — see
 * apps/mobile/src/data/migrations/migrations.js).
 *
 * Two steps, because `CREATE TABLE IF NOT EXISTS` alone stopped being
 * enough the moment a column was added to a table that already exists on
 * someone's phone: create what's missing, then add the columns that
 * arrived after that table was first created.
 *
 * The generated migrations aren't dead weight — they are what the
 * repository contract tests build their schema from, which means this and
 * they could drift apart while every test still passed. That is a column
 * missing on-device and nowhere else, so `bootstrap-sql.test.ts` compares
 * the two schemas directly, from a fresh database and from an old one.
 *
 * The day a column changes type, is renamed or dropped, this has to
 * become a real migration runner (`drizzle-orm/expo-sqlite/migrator`):
 * those need ordered, once-only steps, which is exactly what the
 * idempotent approach here cannot express.
 */
export async function bootstrapDatabase(): Promise<void> {
  await sqlite.execAsync(BOOTSTRAP_SQL);

  for (const { table, column, definition } of ADDED_COLUMNS) {
    const existing = await sqlite.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    if (existing.some((info) => info.name === column)) continue;
    await sqlite.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
