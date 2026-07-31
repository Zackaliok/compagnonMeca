import { generateId } from '@compagnon-meca/domain';
import type {
  Attachment,
  AttachmentData,
  AttachmentKind,
  AttachmentStorage,
} from '@compagnon-meca/domain';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Mobile implementation: photos and invoices are copied into the app's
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
    const destination = this.createDestination();
    await new File(file.uri).copy(destination);
    return this.toAttachment(destination, kind);
  }

  async saveData(data: AttachmentData, kind: AttachmentKind): Promise<Attachment> {
    const destination = this.createDestination();
    destination.create();
    destination.write(data.base64, { encoding: 'base64' });
    return this.toAttachment(destination, kind);
  }

  async get(uri: string): Promise<Blob | { uri: string } | null> {
    const file = new File(uri);
    return file.exists ? { uri: file.uri } : null;
  }

  async read(uri: string): Promise<AttachmentData | null> {
    const file = new File(uri);
    if (!file.exists) return null;
    return { mimeType: file.type || 'application/octet-stream', base64: await file.base64() };
  }

  async delete(uri: string): Promise<void> {
    const file = new File(uri);
    if (file.exists) file.delete();
  }

  private createDestination(): File {
    this.directory.create({ intermediates: true, idempotent: true });
    return new File(this.directory, generateId());
  }

  private toAttachment(file: File, kind: AttachmentKind): Attachment {
    return { id: generateId(), uri: file.uri, kind, createdAt: new Date().toISOString() };
  }
}
