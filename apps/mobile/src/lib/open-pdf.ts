import { PDF_MIME_TYPE } from '@compagnon-meca/domain';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Opens a stored PDF — a facture, un procès-verbal de contrôle technique.
 *
 * There's no PDF viewer to hand a path to on either platform, and the
 * stored file is named after its uri with no extension — which is enough
 * for other apps to refuse it. So it's copied out under a readable `.pdf`
 * name and offered to the system sheet, which lists whatever can open it.
 */
export async function openPdf(
  uri: string,
  fileName: string | undefined,
  { folder, fallbackName, missingMessage }: OpenPdfOptions,
): Promise<void> {
  const source = new File(uri);
  if (!source.exists) throw new Error(missingMessage);

  const directory = new Directory(Paths.cache, folder);
  directory.create({ intermediates: true, idempotent: true });

  const destination = new File(directory, toPdfFileName(fileName, fallbackName));
  if (destination.exists) destination.delete();
  await source.copy(destination);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('L’ouverture de fichiers n’est pas disponible sur cet appareil.');
  }
  await Sharing.shareAsync(destination.uri, { mimeType: PDF_MIME_TYPE, UTI: 'com.adobe.pdf' });
}

interface OpenPdfOptions {
  /** Cache sub-directory, so two kinds of document never overwrite each other. */
  folder: string;
  fallbackName: string;
  missingMessage: string;
}

export function openInvoice(uri: string, fileName?: string): Promise<void> {
  return openPdf(uri, fileName, {
    folder: 'invoices',
    fallbackName: 'facture.pdf',
    missingMessage: 'La facture est introuvable sur cet appareil.',
  });
}

export function openInspectionReport(uri: string, fileName?: string): Promise<void> {
  return openPdf(uri, fileName, {
    folder: 'inspection-reports',
    fallbackName: 'controle-technique.pdf',
    missingMessage: 'Le procès-verbal est introuvable sur cet appareil.',
  });
}

/** The user's own file name, made safe to write and sure to end in .pdf. */
function toPdfFileName(fileName: string | undefined, fallbackName: string): string {
  const safe = (fileName ?? '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[-.]+/, '');
  if (!safe) return fallbackName;
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}
