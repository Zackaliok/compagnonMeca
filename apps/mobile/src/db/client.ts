import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from '../data/schema';

const sqlite = openDatabaseSync('compagnon-meca.db');

export const db = drizzle(sqlite, { schema });

/**
 * v1 has exactly one schema version, so rather than wiring up
 * drizzle-kit's generated migration files (which needs a Metro transformer
 * for raw .sql imports — see apps/mobile/src/data/migrations/migrations.js)
 * this just creates the tables directly, idempotently, on every app start.
 * Revisit with a real migration runner (drizzle-orm/expo-sqlite/migrator)
 * the day a second schema version exists.
 */
export async function bootstrapDatabase(): Promise<void> {
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id text PRIMARY KEY NOT NULL,
      type text NOT NULL,
      make text NOT NULL,
      model text NOT NULL,
      nickname text,
      year integer,
      registration text,
      current_mileage real NOT NULL,
      photo_uri text,
      notes text,
      created_at text NOT NULL,
      updated_at text NOT NULL
    );
    CREATE TABLE IF NOT EXISTS maintenance_records (
      id text PRIMARY KEY NOT NULL,
      vehicle_id text NOT NULL,
      date text NOT NULL,
      mileage_at_service real NOT NULL,
      title text NOT NULL,
      description text,
      cost real,
      attachments text NOT NULL,
      created_at text NOT NULL,
      updated_at text NOT NULL
    );
  `);
}
