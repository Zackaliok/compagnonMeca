import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { describe, expect, it } from 'vitest';

import { BOOTSTRAP_SQL } from './bootstrap-sql';

/**
 * On-device the app creates its tables from `BOOTSTRAP_SQL`, but every
 * test builds its schema from the generated migrations (see
 * `src/db/client.ts` for why). The two could therefore drift apart with
 * the whole suite still green — and the symptom would be a table that
 * exists everywhere except on a real phone.
 *
 * So: build one database each way and compare what SQLite ends up with.
 */
interface Column {
  name: string;
  type: string;
  notnull: number;
  pk: number;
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
    columns: (sqlite.prepare(`PRAGMA table_info(${name})`).all() as Column[]).map((column) => ({
      name: column.name,
      // SQLite reports declared types verbatim, so `text` and `TEXT`
      // would compare unequal while behaving identically.
      type: column.type.toLowerCase(),
      notNull: column.notnull === 1,
      primaryKey: column.pk === 1,
    })),
    indexes: (sqlite.prepare(`PRAGMA index_list(${name})`).all() as { name: string }[])
      .map((index) => index.name)
      .filter((indexName) => !indexName.startsWith('sqlite_autoindex'))
      .sort(),
  }));
}

describe('the on-device bootstrap DDL', () => {
  it('builds the same schema as the generated migrations', () => {
    const bootstrapped = new Database(':memory:');
    bootstrapped.exec(BOOTSTRAP_SQL);

    const migrated = new Database(':memory:');
    migrate(drizzle(migrated), { migrationsFolder: './src/data/migrations' });

    expect(schemaOf(bootstrapped)).toEqual(schemaOf(migrated));
  });

  it('can be run twice, as it is on every app start', () => {
    const sqlite = new Database(':memory:');
    sqlite.exec(BOOTSTRAP_SQL);

    expect(() => sqlite.exec(BOOTSTRAP_SQL)).not.toThrow();
  });
});
