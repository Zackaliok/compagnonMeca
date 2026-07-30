import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * There's no "downloads folder" on mobile: exports are written to a
 * scratch directory, then handed to the system share sheet so the user
 * picks where they actually go (Drive, Files, email...).
 */
export async function shareTextFile(
  contents: string,
  fileName: string,
  mimeType: string,
): Promise<void> {
  const directory = new Directory(Paths.cache, 'exports');
  directory.create({ intermediates: true, idempotent: true });

  const file = new File(directory, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(contents);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Le partage de fichiers n’est pas disponible sur cet appareil.');
  }
  await Sharing.shareAsync(file.uri, { mimeType, UTI: mimeType });
}
