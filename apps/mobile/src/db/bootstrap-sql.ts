/**
 * The DDL the app runs on every start. Kept apart from `client.ts` — which
 * imports `expo-sqlite` and so cannot load in Node — so that
 * `bootstrap-sql.test.ts` can run it against a plain SQLite database and
 * check it still describes the same schema as the generated migrations.
 *
 * Everything here is idempotent and additive. See `client.ts` for why the
 * app doesn't run the migration files themselves, and for the day that
 * stops being good enough.
 */
export const BOOTSTRAP_SQL = `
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
  CREATE TABLE IF NOT EXISTS maintenance_reminders (
    id text PRIMARY KEY NOT NULL,
    vehicle_id text NOT NULL,
    kind text NOT NULL,
    status text NOT NULL,
    title text NOT NULL,
    description text,
    due_date text NOT NULL,
    due_mileage real,
    rule_key text,
    anchor_record_id text,
    postponed_count integer NOT NULL,
    last_reminded_at text,
    completed_at text,
    completed_record_id text,
    created_at text NOT NULL,
    updated_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS maintenance_reminders_vehicle_id_idx
    ON maintenance_reminders (vehicle_id);
  CREATE INDEX IF NOT EXISTS maintenance_reminders_due_date_idx
    ON maintenance_reminders (due_date);
`;
