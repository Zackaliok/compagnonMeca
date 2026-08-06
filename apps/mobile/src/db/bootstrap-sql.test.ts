import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';

import { ADDED_COLUMNS, BOOTSTRAP_SQL } from './bootstrap-sql';

/**
 * On-device the app builds its schema from `BOOTSTRAP_SQL` plus
 * `ADDED_COLUMNS`, but every other test builds it from the generated
 * migrations (see `src/db/client.ts` for why). The two could drift apart
 * with the whole suite still green — and the symptom would be a column
 * that exists everywhere except on a real phone.
 *
 * So: build a database each way and compare what SQLite ends up with,
 * from a fresh install *and* from one that predates the columns.
 */
interface ColumnInfo {
  name: string;
  type: string;
  notnull: number;
  pk: number;
  dflt_value: string | null;
}

function schemaOf(sqlite: Database.Database) {
  const tables = sqlite
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%'
       ORDER BY name`,
    )
    .all() as { name: string }[];

  return tables.map(({ name }) => ({
    name,
    columns: (sqlite.prepare(`PRAGMA table_info(${name})`).all() as ColumnInfo[]).map((column) => ({
      name: column.name,
      // SQLite reports declared types verbatim, so `text` and `TEXT`
      // would compare unequal while behaving identically.
      type: column.type.toLowerCase(),
      notNull: column.notnull === 1,
      primaryKey: column.pk === 1,
      default: column.dflt_value,
    })),
    indexes: (sqlite.prepare(`PRAGMA index_list(${name})`).all() as { name: string }[])
      .map((index) => index.name)
      .filter((indexName) => !indexName.startsWith('sqlite_autoindex'))
      .sort(),
  }));
}

/** What `bootstrapDatabase()` does, minus expo-sqlite. */
function bootstrap(sqlite: Database.Database) {
  sqlite.exec(BOOTSTRAP_SQL);
  for (const { table, column, definition } of ADDED_COLUMNS) {
    const existing = sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (existing.some((info) => info.name === column)) continue;
    sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrated() {
  const sqlite = new Database(':memory:');
  migrate(drizzle(sqlite), { migrationsFolder: './src/data/migrations' });
  return sqlite;
}

describe('the on-device bootstrap DDL', () => {
  it('builds the same schema as the generated migrations', () => {
    const sqlite = new Database(':memory:');
    bootstrap(sqlite);

    expect(schemaOf(sqlite)).toEqual(schemaOf(migrated()));
  });

  it('can be run twice, as it is on every app start', () => {
    const sqlite = new Database(':memory:');
    bootstrap(sqlite);

    expect(() => bootstrap(sqlite)).not.toThrow();
  });

  it('upgrades a database created before the columns existed, keeping its rows', () => {
    // A phone that installed the app at migration 0000 and has a garage
    // in it. `CREATE TABLE IF NOT EXISTS` will not touch this table, so
    // only the ALTER path can save it.
    const sqlite = new Database(':memory:');
    migrate(drizzle(sqlite), { migrationsFolder: './src/data/migrations' });
    sqlite.exec(`
      DROP TABLE vehicles;
      CREATE TABLE vehicles (
        id text PRIMARY KEY NOT NULL, type text NOT NULL, make text NOT NULL,
        model text NOT NULL, nickname text, year integer, registration text,
        current_mileage real NOT NULL, photo_uri text, notes text,
        created_at text NOT NULL, updated_at text NOT NULL
      );
      INSERT INTO vehicles (id, type, make, model, current_mileage, created_at, updated_at)
      VALUES ('v1', 'motorcycle', 'Suzuki', 'SV650S', 62480, '2026-01-01', '2026-01-01');
    `);

    bootstrap(sqlite);

    expect(schemaOf(sqlite)).toEqual(schemaOf(migrated()));
    // The point of the exercise: the vehicle is still there, and the new
    // column reads as an empty list rather than null.
    expect(sqlite.prepare('SELECT * FROM vehicles').all()).toEqual([
      {
        id: 'v1',
        type: 'motorcycle',
        make: 'Suzuki',
        model: 'SV650S',
        nickname: null,
        year: null,
        registration: null,
        current_mileage: 62480,
        photo_uri: null,
        notes: null,
        engine: null,
        oil_grade: null,
        insurance_until: null,
        disabled_rule_keys: '[]',
        engine_type: null,
        drivetrain: null,
        fuel: null,
        engine_cycle: null,
        cylinders: null,
        power_kw: null,
        torque_nm: null,
        gearbox: null,
        doors: null,
        seats: null,
        wheel_diameter_in: null,
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
    ]);
  });
});
