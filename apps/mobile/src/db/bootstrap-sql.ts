/**
 * The DDL the app runs on every start. Kept apart from `client.ts` — which
 * imports `expo-sqlite` and so cannot load in Node — so that
 * `bootstrap-sql.test.ts` can run it against a plain SQLite database and
 * check it still describes the same schema as the generated migrations.
 *
 * See `client.ts` for why the app doesn't run the migration files
 * themselves, and for the day that stops being good enough.
 */

/**
 * Tables, created only when absent. Safe to re-run; never alters anything.
 *
 * Columns added after a table first shipped are listed *last*, after
 * `created_at`/`updated_at`, because that is where `ALTER TABLE ADD
 * COLUMN` puts them — and a fresh install has to end up with the same
 * schema as an upgraded one, down to the column order, or the test below
 * can't tell a real drift from a cosmetic one.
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
    updated_at text NOT NULL,
    engine text,
    oil_grade text,
    insurance_until text,
    disabled_rule_keys text DEFAULT '[]' NOT NULL,
    engine_type text,
    drivetrain text,
    fuel text,
    engine_cycle text,
    cylinders integer,
    power_kw real,
    torque_nm real,
    gearbox text,
    doors integer,
    seats integer,
    wheel_diameter_in real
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
  CREATE TABLE IF NOT EXISTS technical_inspections (
    id text PRIMARY KEY NOT NULL,
    vehicle_id text NOT NULL,
    date text NOT NULL,
    kind text NOT NULL,
    result text NOT NULL,
    mileage real NOT NULL,
    center_name text,
    report_number text,
    cost real,
    valid_until text,
    counter_visit_before text,
    notes text,
    defects text NOT NULL,
    attachments text NOT NULL,
    created_at text NOT NULL,
    updated_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS technical_inspections_vehicle_id_idx
    ON technical_inspections (vehicle_id);
  CREATE INDEX IF NOT EXISTS technical_inspections_date_idx
    ON technical_inspections (date);
  CREATE TABLE IF NOT EXISTS bluetooth_device_links (
    id text PRIMARY KEY NOT NULL,
    address text NOT NULL,
    name text,
    vehicle_ids text DEFAULT '[]' NOT NULL,
    auto_track integer DEFAULT true NOT NULL,
    last_seen_at text,
    created_at text NOT NULL,
    updated_at text NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS bluetooth_device_links_address_idx
    ON bluetooth_device_links (address);
  CREATE TABLE IF NOT EXISTS trips (
    id text PRIMARY KEY NOT NULL,
    device_address text NOT NULL,
    device_name text,
    vehicle_id text,
    candidate_vehicle_ids text DEFAULT '[]' NOT NULL,
    started_at text NOT NULL,
    ended_at text,
    distance_km real NOT NULL,
    status text NOT NULL,
    source text NOT NULL,
    applied_mileage real,
    attributed_at text,
    notes text,
    created_at text NOT NULL,
    updated_at text NOT NULL
  );
  CREATE INDEX IF NOT EXISTS trips_vehicle_id_idx ON trips (vehicle_id);
  CREATE INDEX IF NOT EXISTS trips_status_idx ON trips (status);
  CREATE INDEX IF NOT EXISTS trips_started_at_idx ON trips (started_at);
`;

/**
 * Columns added to a table that already existed on someone's phone.
 *
 * `CREATE TABLE IF NOT EXISTS` above does nothing to a table that is
 * already there, so a column added later never reaches an existing
 * install — the app would query a column SQLite has never heard of. And
 * SQLite has no `ADD COLUMN IF NOT EXISTS`, so the caller reads
 * `PRAGMA table_info` and applies only what's missing.
 *
 * Each entry has to carry a DEFAULT if it is NOT NULL: adding a NOT NULL
 * column with no default to a table holding rows is an error, and that
 * table holds the user's whole garage.
 */
export const ADDED_COLUMNS: readonly { table: string; column: string; definition: string }[] = [
  { table: 'vehicles', column: 'engine', definition: 'text' },
  { table: 'vehicles', column: 'oil_grade', definition: 'text' },
  { table: 'vehicles', column: 'insurance_until', definition: 'text' },
  {
    table: 'vehicles',
    column: 'disabled_rule_keys',
    definition: "text DEFAULT '[]' NOT NULL",
  },
  // Informations avancées — all nullable, so no default is needed: a garage
  // that predates them simply reads back "not filled in".
  { table: 'vehicles', column: 'engine_type', definition: 'text' },
  { table: 'vehicles', column: 'drivetrain', definition: 'text' },
  { table: 'vehicles', column: 'fuel', definition: 'text' },
  { table: 'vehicles', column: 'engine_cycle', definition: 'text' },
  { table: 'vehicles', column: 'cylinders', definition: 'integer' },
  { table: 'vehicles', column: 'power_kw', definition: 'real' },
  { table: 'vehicles', column: 'torque_nm', definition: 'real' },
  { table: 'vehicles', column: 'gearbox', definition: 'text' },
  { table: 'vehicles', column: 'doors', definition: 'integer' },
  { table: 'vehicles', column: 'seats', definition: 'integer' },
  { table: 'vehicles', column: 'wheel_diameter_in', definition: 'real' },
];
