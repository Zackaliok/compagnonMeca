import { INVOICE_MIME_TYPE } from '@compagnon-meca/domain';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Opens a stored invoice.
 *
 * There's no PDF viewer to hand a path to on either platform, and the
 * stored file is named after its uri with no extension — which is enough
 * for other apps to refuse it. So it's copied out under a readable `.pdf`
 * name and offered to the system sheet, which lists whatever can open it.
 */
export async function openInvoice(uri: string, fileName?: string): Promise<void> {
  const source = new File(uri);
  if (!source.exists) {
    throw new Error('La facture est introuvable sur cet appareil.');
  }

  const directory = new Directory(Paths.cache, 'invoices');
  directory.create({ intermediates: true, idempotent: true });

  const destination = new File(directory, toPdfFileName(fileName));
  if (destination.exists) destination.delete();
  await source.copy(destination);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('L’ouverture de fichiers n’est pas disponible sur cet appareil.');
  }
  await Sharing.shareAsync(destination.uri, { mimeType: INVOICE_MIME_TYPE, UTI: 'com.adobe.pdf' });
}

/** The user's own file name, made safe to write and sure to end in .pdf. */
function toPdfFileName(fileName: string | undefined): string {
  const safe = (fileName ?? '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[-.]+/, '');
  if (!safe) return 'facture.pdf';
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}
