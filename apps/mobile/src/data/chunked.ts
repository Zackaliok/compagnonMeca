/**
 * SQLite caps how many bound parameters a single statement may carry, and
 * a multi-row INSERT spends one per column per row — enough rows and a
 * bulk restore would fail outright. Realistic fleets are nowhere near
 * that, so this is purely a guard against a surprising failure mode.
 */
const DEFAULT_CHUNK_SIZE = 50;

export function chunked<T>(items: readonly T[], size = DEFAULT_CHUNK_SIZE): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
