// @ts-check
/**
 * Seeds the manufacturer spec sheet from RDW Open Data, alongside
 * `build-vehicle-catalog.mjs` (same register, same rules: run by hand, output
 * reviewed, what ships is frozen code — ADR 0003 and ADR 0010).
 *
 *   node scripts/build-vehicle-specs.mjs [output-dir]
 *
 * The whole design turns on one measured fact: **a model name pins the
 * mechanics down for a motorcycle and not for a car.** 'SV650S' is 645 cm³ and
 * 2 cylinders for 100% of the fleet; a 'Golf' spans 999 to 1984 cm³ across
 * three and four cylinders, and its most common displacement covers 16% of
 * them. Adding the year barely helps (46%), which is why nothing here is keyed
 * by year.
 *
 * So the script does not decide which specs are publishable — the register
 * does. Every field is grouped and counted, and a value is kept only when it
 * covers `CONFIDENCE` of that model's fleet. Cylinder count survives for a
 * V-twin, displacement doesn't for a Golf, and nothing has to be blacklisted
 * by hand. See `docs/adr/0011-fiche-technique-specs-constructeur.md`.
 *
 * Output is keyed by the register's own `handelsbenaming`, normalised. The
 * curated commercial names in `models.data.ts` ('V-Strom 650 (DL650)') are
 * matched onto it at runtime by `findSpecs`, so the matching rules are
 * testable code rather than a guess frozen into generated data.
 */

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const VEHICLES = 'https://opendata.rdw.nl/resource/m9d7-ebf2.json';
const BRANDS_FILE = 'packages/domain/src/catalog/brands.data.ts';

/**
 * Register spellings that don't fold onto a catalogue slug on their own.
 * Squashing the dashes handles most of it ('M.V. AGUSTA' → 'm-v-agusta' →
 * 'mvagusta' → 'mv-agusta'); these are the leftovers.
 */
const BRAND_ALIASES = {
  vw: 'volkswagen',
  'bmw-i': 'bmw',
  'mercedes-amg': 'mercedes-benz',
  'jaguar-cars': 'jaguar',
  'indian-motorcycle': 'indian',
  'fantic-motor': 'fantic',
  zuendapp: 'zundapp',
  enfield: 'royal-enfield',
};

/** Register column -> domain field, in the order the fiche reads. */
const OUTPUT_FIELDS = [
  ['cilinderinhoud', 'displacementCc', Number],
  ['aantal_cilinders', 'cylinders', Number],
  ['powerKw', 'powerKw', Number],
  ['massa_ledig_voertuig', 'kerbWeightKg', Number],
  ['wielbasis', 'wheelbaseCm', Number],
  ['aantal_zitplaatsen', 'seats', Number],
  ['aantal_deuren', 'doors', Number],
  ['europese_voertuigcategorie', 'euCategory', String],
];

/** A value has to cover this much of a model's fleet to be worth showing. */
const CONFIDENCE = 0.85;
/**
 * Power gets a softer bar, because its spread is regulatory rather than
 * mechanical. An SV650S reads 53 kW on 69% of the fleet and 25 or 35 kW on the
 * rest — those are the same bike restricted for an A2 licence, not other
 * bikes. Demanding 85% here would throw away the manufacturer's own figure on
 * every model ever sold in a restricted version. An absolute majority is
 * enough to identify which figure is the unrestricted one.
 */
const POWER_CONFIDENCE = 0.5;
/** Below this many registrations a "dominant value" is just noise. */
const MIN_FLEET = 150;

const KINDS = [
  { kind: 'car', voertuigsoort: 'Personenauto', brands: 75 },
  { kind: 'motorcycle', voertuigsoort: 'Motorfiets', brands: 65 },
];

/**
 * Fields worth a line on a spec sheet, and whether they mean anything for the
 * kind at hand. Doors on a motorcycle is the register answering a question
 * nobody asked — it's filled in, inconsistently, and would read as noise.
 */
const FIELDS = [
  { name: 'cilinderinhoud', kinds: ['car', 'motorcycle'] },
  { name: 'aantal_cilinders', kinds: ['car', 'motorcycle'] },
  { name: 'massa_ledig_voertuig', kinds: ['car', 'motorcycle'] },
  { name: 'aantal_zitplaatsen', kinds: ['car'] },
  { name: 'aantal_deuren', kinds: ['car'] },
  { name: 'wielbasis', kinds: ['car', 'motorcycle'] },
  { name: 'europese_voertuigcategorie', kinds: ['car', 'motorcycle'] },
];

async function soda(params) {
  const url = `${VEHICLES}?${new URLSearchParams(params)}`;
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (response.ok) return response.json();
    // Socrata throttles per IP without an app token; backing off is cheaper
    // than restarting a run that takes minutes.
    if (response.status === 429 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    throw new Error(`RDW ${response.status} ${response.statusText} — ${url}`);
  }
}

function quote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

/** Same fold as `toBrandSlug` in the domain, so both sides agree on a key. */
function normalise(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function mapWithLimit(items, limit, task) {
  const results = [];
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await task(items[index]);
      }
    }),
  );
  return results;
}

/**
 * Picks the value that dominates a tally, or nothing when none does.
 * `counts` maps value -> registrations; `total` includes the rows where the
 * field was blank, because a field left empty on half a fleet is precisely
 * one we should not publish.
 */
function dominant(counts, total, threshold) {
  if (total < MIN_FLEET) return undefined;
  let best = null;
  for (const [value, n] of counts) if (!best || n > best.n) best = { value, n };
  return best && best.n / total >= threshold ? best.value : undefined;
}

/** Per-model tally of one field for one brand, in a single grouped query. */
async function confidentField(voertuigsoort, merk, field) {
  const rows = await soda({
    $select: `handelsbenaming,${field},count(*) as n`,
    $where: `voertuigsoort=${quote(voertuigsoort)} AND merk=${quote(merk)}`,
    $group: `handelsbenaming,${field}`,
    $limit: '50000',
  });

  const byModel = new Map();
  for (const row of rows) {
    const model = row.handelsbenaming;
    if (!model) continue;
    if (!byModel.has(model)) byModel.set(model, { total: 0, counts: new Map() });
    const entry = byModel.get(model);
    const n = Number(row.n);
    entry.total += n;
    if (row[field] != null) entry.counts.set(row[field], (entry.counts.get(row[field]) ?? 0) + n);
  }

  const confident = new Map();
  for (const [model, entry] of byModel) {
    const value = dominant(entry.counts, entry.total, CONFIDENCE);
    if (value != null) confident.set(model, value);
  }
  return confident;
}

/**
 * Net power in kW, derived rather than looked up.
 *
 * The obvious source is `nettomaximumvermogen`, but it lives in a table keyed
 * by plate — reaching it means sampling plates model by model, which turned a
 * few minutes of work into hours. The main table already carries
 * `vermogen_massarijklaar` (the power-to-weight ratio the licence categories
 * are built on) and `massa_rijklaar`, and their product matched the plate
 * table on 100% of a sample across Suzuki, Yamaha, Kawasaki, BMW, Honda,
 * Ducati and KTM.
 *
 * Motorcycles only: that ratio is a two-wheeler regulatory field, and on a
 * Tesla Model 3 the same arithmetic gives 58 kW for a 208 kW car.
 */
async function confidentPower(merk) {
  const rows = await soda({
    $select: 'handelsbenaming,vermogen_massarijklaar,massa_rijklaar,count(*) as n',
    $where: `voertuigsoort='Motorfiets' AND merk=${quote(merk)}`,
    $group: 'handelsbenaming,vermogen_massarijklaar,massa_rijklaar',
    $limit: '50000',
  });

  const byModel = new Map();
  for (const row of rows) {
    const model = row.handelsbenaming;
    if (!model) continue;
    if (!byModel.has(model)) byModel.set(model, { total: 0, counts: new Map() });
    const entry = byModel.get(model);
    const n = Number(row.n);
    entry.total += n;
    const kw = Math.round(Number(row.vermogen_massarijklaar) * Number(row.massa_rijklaar));
    if (Number.isFinite(kw) && kw > 0) entry.counts.set(kw, (entry.counts.get(kw) ?? 0) + n);
  }

  const confident = new Map();
  for (const [model, entry] of byModel) {
    const value = dominant(entry.counts, entry.total, POWER_CONFIDENCE);
    if (value != null) confident.set(model, value);
  }
  return confident;
}

async function main() {
  const outDir = process.argv[2] ?? join(process.cwd(), '.catalog-draft');
  await mkdir(outDir, { recursive: true });

  const out = {};

  for (const { kind, voertuigsoort, brands: brandLimit } of KINDS) {
    const brandRows = await soda({
      $select: 'merk,count(*) as n',
      $where: `voertuigsoort=${quote(voertuigsoort)}`,
      $group: 'merk',
      $order: 'n DESC',
      $limit: '400',
    });
    const brands = brandRows
      .map((row) => row.merk)
      .filter(Boolean)
      .slice(0, brandLimit);

    process.stderr.write(`\n${kind}: ${brands.length} brands\n`);
    out[kind] = {};

    for (const merk of brands) {
      const fields = FIELDS.filter((field) => field.kinds.includes(kind));
      const tallies = await mapWithLimit(fields, 4, (field) =>
        confidentField(voertuigsoort, merk, field.name),
      );
      const power = kind === 'motorcycle' ? await confidentPower(merk) : new Map();

      /** @type {Map<string, Record<string, unknown>>} */
      const models = new Map();
      const record = (model, key, value) => {
        if (value == null) return;
        if (!models.has(model)) models.set(model, {});
        models.get(model)[key] = value;
      };
      fields.forEach((field, index) => {
        for (const [model, value] of tallies[index]) record(model, field.name, value);
      });
      for (const [model, kw] of power) record(model, 'powerKw', kw);

      // A model earns a place only if the register can say what engine is in
      // it. Cylinder count alone clears the confidence gate on some 840 car
      // models — a Golf is a four-cylinder, whichever Golf it is — but "4
      // cylindres" and nothing else is not a fiche technique. Better the
      // honest empty state, which at least explains itself.
      const kept = [...models].filter(
        ([, specs]) => specs.cilinderinhoud != null || specs.powerKw != null,
      );

      if (kept.length > 0) {
        out[kind][normalise(merk)] = Object.fromEntries(
          kept.map(([model, specs]) => [normalise(model), specs]),
        );
      }
      process.stderr.write(`  ${merk}: ${kept.length}/${models.size}\n`);
    }
  }

  const draft = join(outDir, 'rdw-specs.json');
  await writeFile(draft, `${JSON.stringify(out, null, 2)}\n`, 'utf8');

  const proposal = join(outDir, 'specs.data.ts');
  const written = await writeSpecsModule(out, proposal);
  process.stderr.write(
    `\n${written} models written to ${proposal}\n(raw tally kept in ${draft} for review)\n`,
  );
}

/**
 * Renders the tally as the `specs.data.ts` the domain imports, pruned to the
 * brands the catalogue actually suggests. Reviewed, then copied into
 * `packages/domain/src/catalog/`.
 */
async function writeSpecsModule(tally, file) {
  const slugs = [...(await readFile(BRANDS_FILE, 'utf8')).matchAll(/slug:\s*'([^']+)'/g)].map(
    (match) => match[1],
  );
  const squash = (text) => text.replaceAll('-', '');
  const bySquashed = new Map(slugs.map((slug) => [squash(slug), slug]));
  // `vehicle-specs.ts` redirects Peugeot Motocycles onto the register's plain
  // 'PEUGEOT', which has no catalogue slug of its own.
  bySquashed.set('peugeot', 'peugeot');

  const literal = (value) =>
    typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "\\'")}'`;
  const objectKey = (key) => (/^[a-z][a-zA-Z0-9]*$/.test(key) ? key : `'${key}'`);

  const lines = [];
  let written = 0;

  for (const kind of ['car', 'motorcycle']) {
    // Several register names can fold onto one catalogue brand ('VW' and
    // 'VOLKSWAGEN'), so their model maps are merged rather than overwritten.
    const merged = new Map();
    for (const [registerSlug, byModel] of Object.entries(tally[kind] ?? {})) {
      const slug = BRAND_ALIASES[registerSlug] ?? bySquashed.get(squash(registerSlug));
      if (!slug) continue;
      if (!merged.has(slug)) merged.set(slug, {});
      Object.assign(merged.get(slug), byModel);
    }

    lines.push(`  ${kind}: {`);
    for (const [slug, byModel] of [...merged].sort(([a], [b]) => a.localeCompare(b))) {
      const rows = [];
      for (const [model, specs] of Object.entries(byModel).sort(([a], [b]) => a.localeCompare(b))) {
        // Register junk: '0*****' and friends normalise down to '0'. A real
        // numeric model name has three digits ('208', '500', '911').
        if (model.length < 2 || (/^\d+$/.test(model) && model.length < 3)) continue;
        const parts = [];
        for (const [from, to, cast] of OUTPUT_FIELDS) {
          if (specs[from] == null) continue;
          const value = cast(specs[from]);
          if (cast === Number && !Number.isFinite(value)) continue;
          parts.push(`${to}: ${literal(value)}`);
        }
        if (parts.length === 0) continue;
        rows.push(`      ${objectKey(model)}: { ${parts.join(', ')} },`);
        written++;
      }
      if (rows.length > 0) lines.push(`    ${objectKey(slug)}: {`, ...rows, '    },');
    }
    lines.push('  },');
  }

  const header = `import type { VehicleSpecsData } from './vehicle-catalog.types';

/**
 * Manufacturer specs per model, generated by \`scripts/build-vehicle-specs.mjs\`
 * from RDW Open Data and pruned to the brands the catalogue suggests. See
 * \`docs/adr/0011-fiche-technique-specs-constructeur.md\`.
 *
 * A field is here only because a single value covered at least 85% of that
 * model's registered fleet — 50% for power, whose spread is A2 restrictions
 * rather than different engines. That gate is why a 'SV650S' carries a full
 * spec sheet (645 cm³ for the entire fleet) and a 'Golf' carries none at all
 * (999 to 1984 cm³, its most common displacement covering 16% of them).
 *
 * Keys are the register's own model designations, normalised. The catalogue's
 * commercial names are matched onto them at runtime by \`findSpecs\`, so the
 * matching rules stay testable instead of being frozen in here.
 *
 * Hand edits get overwritten on the next run — fix the script or the
 * thresholds instead.
 */
export const VEHICLE_SPECS: VehicleSpecsData = {
`;

  await writeFile(file, `${header}${lines.join('\n')}\n};\n`, 'utf8');
  return written;
}

await main();
