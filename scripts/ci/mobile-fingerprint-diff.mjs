// @ts-check
/**
 * Compares the native fingerprint of a pull request against its base branch
 * and writes a Markdown report — posted as a PR comment and appended to the
 * job summary by `.github/workflows/ci.yml`.
 *
 *   node scripts/ci/mobile-fingerprint-diff.mjs <base.json> <head.json> <report.md>
 *
 * Both inputs are the output of `expo-updates fingerprint:generate --platform
 * android`, i.e. the very computation behind the app's `runtimeVersion` (the
 * "fingerprint" policy, ADR 0015). When the two hashes differ, an OTA update
 * built from the PR would not reach the installed APK: the change needs a new
 * binary, and the reviewer should know before merging rather than after.
 *
 * Plain Node, no dependencies, so it runs without the workspace installed.
 * When `GITHUB_OUTPUT` is set, also writes `changed=true|false` there.
 */

import { appendFile, readFile, writeFile } from 'node:fs/promises';

/** Lets the workflow find and update its own comment instead of piling up new ones. */
const MARKER = '<!-- mobile-fingerprint -->';
const MAX_ROWS = 50;

/**
 * @typedef {{ type: 'file' | 'dir', filePath: string, reasons?: string[], hash: string | null }
 *   | { type: 'contents', id: string, reasons?: string[], hash: string | null }} Source
 * @typedef {{ hash: string, sources: Source[] }} Fingerprint
 * @typedef {{ change: 'ajoutée' | 'modifiée' | 'supprimée', source: Source }} Change
 */

/**
 * The CLI prints the fingerprint as a single JSON line; anything a wrapper
 * printed before it (warnings, banners) is skipped.
 *
 * @param {string} file
 * @returns {Promise<Fingerprint>}
 */
async function readFingerprint(file) {
  const text = await readFile(file, 'utf8');
  const line = text
    .split(/\r?\n/)
    .reverse()
    .find((candidate) => candidate.trimStart().startsWith('{'));
  if (!line) {
    throw new Error(`No fingerprint JSON found in ${file}`);
  }
  const fingerprint = JSON.parse(line);
  if (typeof fingerprint.hash !== 'string' || !Array.isArray(fingerprint.sources)) {
    throw new Error(`${file} does not look like an Expo fingerprint`);
  }
  return fingerprint;
}

/** @param {Source} source */
const labelOf = (source) => (source.type === 'contents' ? source.id : source.filePath);

/** @param {Source} source */
const keyOf = (source) => `${source.type}:${labelOf(source)}`;

/**
 * @param {Fingerprint} base
 * @param {Fingerprint} head
 * @returns {Change[]}
 */
function diffSources(base, head) {
  const before = new Map(base.sources.map((source) => [keyOf(source), source]));
  const after = new Map(head.sources.map((source) => [keyOf(source), source]));
  /** @type {Change[]} */
  const changes = [];
  for (const [key, source] of after) {
    const previous = before.get(key);
    if (!previous) {
      changes.push({ change: 'ajoutée', source });
    } else if (previous.hash !== source.hash) {
      changes.push({ change: 'modifiée', source });
    }
  }
  for (const [key, source] of before) {
    if (!after.has(key)) {
      changes.push({ change: 'supprimée', source });
    }
  }
  return changes.sort((a, b) => labelOf(a.source).localeCompare(labelOf(b.source)));
}

/** @param {string} text */
const cell = (text) => text.replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' ');

/** @param {string} hash */
const short = (hash) => hash.slice(0, 10);

/**
 * The report is in French: it is read by the project's reviewers, next to the
 * rest of the project's documentation.
 *
 * @param {Fingerprint} base
 * @param {Fingerprint} head
 * @param {Change[]} changes
 */
function renderReport(base, head, changes) {
  const lines = [MARKER, '### Empreinte native (Android)', ''];

  if (base.hash === head.hash) {
    lines.push(
      "✅ **Pas de changement natif.** Cette PR peut être livrée en mise à jour OTA, sans réinstaller l'APK.",
      '',
      `Empreinte inchangée : \`${short(head.hash)}\``,
    );
    return `${lines.join('\n')}\n`;
  }

  lines.push(
    '⚠️ **Cette PR change le natif.** Elle ne pourra pas être livrée en mise à jour OTA : il faudra une nouvelle APK, à installer sur le téléphone.',
    '',
    `Empreinte : \`${short(base.hash)}\` → \`${short(head.hash)}\``,
    '',
  );

  if (changes.length === 0) {
    lines.push("_Les empreintes diffèrent sans qu'aucune source prise isolément n'ait changé._");
    return `${lines.join('\n')}\n`;
  }

  lines.push(
    `<details><summary>${changes.length} source(s) en cause</summary>`,
    '',
    '| Source | Changement | Pris en compte pour |',
    '| --- | --- | --- |',
  );
  for (const { change, source } of changes.slice(0, MAX_ROWS)) {
    const reasons = cell((source.reasons ?? []).join(', '));
    lines.push(`| \`${cell(labelOf(source))}\` | ${change} | ${reasons} |`);
  }
  if (changes.length > MAX_ROWS) {
    lines.push('', `… et ${changes.length - MAX_ROWS} autre(s).`);
  }
  lines.push('', '</details>');
  return `${lines.join('\n')}\n`;
}

const [baseFile, headFile, reportFile] = process.argv.slice(2);
if (!baseFile || !headFile || !reportFile) {
  console.error('Usage: node scripts/ci/mobile-fingerprint-diff.mjs <base.json> <head.json> <report.md>');
  process.exit(2);
}

const base = await readFingerprint(baseFile);
const head = await readFingerprint(headFile);
const changed = base.hash !== head.hash;

await writeFile(reportFile, renderReport(base, head, diffSources(base, head)));
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}
console.log(
  changed
    ? `Native fingerprint changed: ${short(base.hash)} -> ${short(head.hash)}`
    : `Native fingerprint unchanged: ${short(head.hash)}`,
);
