import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * Driver-agnostic Drizzle database type: the same repository
 * implementations run against the real expo-sqlite driver on-device and
 * against better-sqlite3 in the repository contract tests (Node), so they
 * depend on this shared base type rather than either driver's concrete
 * (and mutually incompatible) return type.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SqliteDatabase = BaseSQLiteDatabase<any, any, typeof schema>;
