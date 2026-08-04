// @ts-check
/**
 * Seeds the make/model catalogue from RDW Open Data, the Dutch vehicle
 * registration register (CC-0, no API key, Socrata API).
 *
 * This never runs during a build or inside the app. It runs by hand, writes a
 * proposal into a working directory, and that proposal is reviewed before any
 * of it reaches `packages/domain/src/catalog/`. What ships is frozen code, so
 * the app stays offline end to end (ADR 0003).
 *
 *   node scripts/build-vehicle-catalog.mjs [output-dir]
 *
 * Why the Dutch register and not the American one (NHTSA vPIC): it's our
 * market. Renault, Peugeot, Citroën, Dacia and Škoda lead the fleet here,
 * where vPIC has never heard of a Clio. Its designations are cleaner too —
 * 'GSX-R750' rather than 'MONSTER(NAKED STANDARD BIKE)'.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const RESOURCE = 'https://opendata.rdw.nl/resource/m9d7-ebf2.json';

/**
 * Ranking by fleet size is the working definition of "grand public": the
 * register's long tail (ALLDAYS EN ONIONS, AERMACCHI, one-off imports) falls
 * below the threshold on its own, with no whitelist to maintain. The
 * thresholds are proportional to each fleet — the Netherlands has roughly ten
 * times more cars than motorcycles.
 */
const KINDS = [
  { kind: 'car', voertuigsoort: 'Personenauto', minBrand: 3000, minModel: 400 },
  { kind: 'motorcycle', voertuigsoort: 'Motorfiets', minBrand: 300, minModel: 60 },
];

async function soda(params) {
  const url = `${RESOURCE}?${new URLSearchParams(params)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`RDW ${response.status} ${response.statusText} — ${url}`);
  }
  return response.json();
}

function fetchBrands(voertuigsoort) {
  return soda({
    $select: 'merk,count(*) as n',
    $where: `voertuigsoort='${voertuigsoort}'`,
    $group: 'merk',
    $order: 'n DESC',
    $limit: '400',
  });
}

function fetchModels(voertuigsoort, merk) {
  return soda({
    $select: 'handelsbenaming,count(*) as n',
    // Quotes are doubled: SODA speaks SQL, and a brand like "O'NEAL" would
    // break the clause without it.
    $where: `voertuigsoort='${voertuigsoort}' AND merk='${merk.replaceAll("'", "''")}'`,
    $group: 'handelsbenaming',
    $order: 'n DESC',
    $limit: '120',
  });
}

/** The register is typed in at a counter: loose casing, stray spaces, dupes. */
function tidy(raw) {
  return String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupeKey(label) {
  return (
    label
      .toLowerCase()
      // NFD splits accents into combining marks, which the filter below drops
      // along with the punctuation: 'Citroën' and 'CITROEN' fold together.
      .normalize('NFD')
      .replace(/[^a-z0-9]/g, '')
  );
}

/** Keeps the first hit — the rows already arrive ordered by popularity. */
function dedupe(rows) {
  const seen = new Map();
  for (const row of rows) {
    const key = dedupeKey(row.label);
    if (key && !seen.has(key)) seen.set(key, row);
  }
  return [...seen.values()];
}

/** Four at a time: Socrata throttles per IP when there's no app token. */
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

async function main() {
  const outDir = process.argv[2] ?? join(process.cwd(), '.catalog-draft');
  await mkdir(outDir, { recursive: true });

  const catalog = {};

  for (const { kind, voertuigsoort, minBrand, minModel } of KINDS) {
    process.stdout.write(`\n${kind} — brands…\n`);

    const brands = dedupe(
      (await fetchBrands(voertuigsoort))
        .map((row) => ({ label: tidy(row.merk), n: Number(row.n) }))
        .filter((row) => row.label && row.n >= minBrand),
    );

    process.stdout.write(`${brands.length} brands kept, models…\n`);

    const models = await mapWithLimit(brands, 4, async (brand) => {
      const rows = dedupe(
        (await fetchModels(voertuigsoort, brand.label))
          .map((row) => ({ label: tidy(row.handelsbenaming), n: Number(row.n) }))
          .filter((row) => row.label && row.n >= minModel),
      );
      process.stdout.write(`  ${brand.label}: ${rows.length}\n`);
      return rows;
    });

    catalog[kind] = brands.map((brand, index) => ({ ...brand, models: models[index] }));
  }

  const file = join(outDir, 'rdw-catalog.json');
  await writeFile(file, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  process.stdout.write(`\nWritten to ${file}\n`);
}

await main();
