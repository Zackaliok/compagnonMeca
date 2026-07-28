import type { MaintenanceRecord } from '../entities/maintenance-record';

/** Most recent record first, then by createdAt for same-date records. */
export function sortByDateDesc(records: readonly MaintenanceRecord[]): MaintenanceRecord[] {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export function getLastServiceRecord(
  records: readonly MaintenanceRecord[],
): MaintenanceRecord | null {
  const sorted = sortByDateDesc(records);
  return sorted[0] ?? null;
}

export function getTotalCost(records: readonly MaintenanceRecord[]): number {
  return records.reduce((total, record) => total + (record.cost ?? 0), 0);
}
