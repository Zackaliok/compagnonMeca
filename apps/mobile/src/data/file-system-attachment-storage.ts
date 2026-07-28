import { generateId } from '@compagnon-meca/domain';
import type { Attachment, AttachmentKind, AttachmentStorage } from '@compagnon-meca/domain';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Mobile implementation: photos/receipts are copied into the app's
 * document directory and only the resulting file:// path is kept —
 * mirroring web's DexieAttachmentStorage, which stores the bytes
 * themselves (see apps/web/src/data/dexie-attachment-storage.ts).
 *
 * Uses expo-file-system's newer sync File/Directory API (the old
 * `documentDirectory`/`copyAsync` free functions were removed in this
 * SDK — see apps/mobile/AGENTS.md).
 */
export class FileSystemAttachmentStorage implements AttachmentStorage {
  private readonly directory = new Directory(Paths.document, 'attachments');

  async save(file: Blob | { uri: string }, kind: AttachmentKind): Promise<Attachment> {
    if (file instanceof Blob) {
      throw new Error('FileSystemAttachmentStorage expects a { uri } on mobile');
    }
    this.directory.create({ intermediates: true, idempotent: true });
    const destination = new File(this.directory, generateId());
    await new File(file.uri).copy(destination);
    return { id: generateId(), uri: destination.uri, kind, createdAt: new Date().toISOString() };
  }

  async get(uri: string): Promise<Blob | { uri: string } | null> {
    const file = new File(uri);
    return file.exists ? { uri: file.uri } : null;
  }

  async delete(uri: string): Promise<void> {
    const file = new File(uri);
    if (file.exists) file.delete();
  }
}
