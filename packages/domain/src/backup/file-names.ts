/** Keeps exported file names consistent between the web and mobile apps. */
export function backupFileName(extension: 'json' | 'csv', now = new Date()): string {
  return `compagnon-meca-${now.toISOString().slice(0, 10)}.${extension}`;
}

export const BACKUP_MIME_TYPES = {
  json: 'application/json',
  csv: 'text/csv',
} as const;
