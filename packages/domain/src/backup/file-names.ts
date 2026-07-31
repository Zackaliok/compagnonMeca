import type { Vehicle } from '../entities/vehicle';
import { vehicleDisplayName } from '../logic/format';

/** Keeps exported file names consistent between the web and mobile apps. */
export function backupFileName(now = new Date()): string {
  return `compagnon-meca-${toIsoDay(now)}.json`;
}

/**
 * Names the file after the vehicle it covers, because that file is meant to
 * leave the app — it lands in a buyer's inbox or a mechanic's downloads
 * folder next to other people's, where `compagnon-meca-2026-07-31.csv` says
 * nothing about what's inside.
 */
export function vehicleExportFileName(
  vehicle: Pick<Vehicle, 'nickname' | 'make' | 'model'>,
  now = new Date(),
): string {
  return `carnet-entretien-${slugify(vehicleDisplayName(vehicle))}-${toIsoDay(now)}.csv`;
}

export const BACKUP_MIME_TYPES = {
  json: 'application/json',
  csv: 'text/csv',
} as const;

function toIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Spelled out rather than done with `String.prototype.normalize('NFD')`:
 * Hermes (the mobile runtime) ships a stripped-down Unicode database, so
 * the decomposition trick can't be relied on there.
 */
const ASCII_FOLDING: Record<string, string> = {
  à: 'a',
  á: 'a',
  â: 'a',
  ã: 'a',
  ä: 'a',
  å: 'a',
  æ: 'ae',
  ç: 'c',
  è: 'e',
  é: 'e',
  ê: 'e',
  ë: 'e',
  ì: 'i',
  í: 'i',
  î: 'i',
  ï: 'i',
  ñ: 'n',
  ò: 'o',
  ó: 'o',
  ô: 'o',
  õ: 'o',
  ö: 'o',
  ø: 'o',
  œ: 'oe',
  ù: 'u',
  ú: 'u',
  û: 'u',
  ü: 'u',
  ý: 'y',
  ÿ: 'y',
  ß: 'ss',
};

/** File-name safe: ASCII letters, digits and dashes only. */
function slugify(text: string): string {
  const folded = Array.from(text.toLowerCase(), (char) => ASCII_FOLDING[char] ?? char).join('');

  // A nickname can be made entirely of characters that don't survive this
  // (emoji, non-Latin scripts), so fall back rather than emit "--2026-07-31".
  return folded.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vehicule';
}
