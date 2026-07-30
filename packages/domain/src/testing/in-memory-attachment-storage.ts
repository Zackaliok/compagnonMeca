import type { Attachment, AttachmentKind } from '../entities/attachment';
import { generateId } from '../logic/id';
import type { AttachmentData, AttachmentStorage } from '../repositories/attachment-storage';

/**
 * Fake for tests that exercise backup/restore without a browser or a
 * device filesystem. Only accepts the `{ uri }` form on `save()`, since
 * `Blob` handling is what the real web implementation is for.
 */
export class InMemoryAttachmentStorage implements AttachmentStorage {
  private readonly data = new Map<string, AttachmentData>();

  async save(file: Blob | { uri: string }, kind: AttachmentKind): Promise<Attachment> {
    if (file instanceof Blob) throw new Error('InMemoryAttachmentStorage expects a { uri }');
    return this.saveData({ mimeType: 'image/jpeg', base64: file.uri }, kind);
  }

  async saveData(data: AttachmentData, kind: AttachmentKind): Promise<Attachment> {
    const uri = generateId();
    this.data.set(uri, data);
    return { id: generateId(), uri, kind, createdAt: new Date().toISOString() };
  }

  async get(uri: string): Promise<Blob | { uri: string } | null> {
    return this.data.has(uri) ? { uri } : null;
  }

  async read(uri: string): Promise<AttachmentData | null> {
    return this.data.get(uri) ?? null;
  }

  async delete(uri: string): Promise<void> {
    this.data.delete(uri);
  }

  /** Test helper: how many blobs are actually held. */
  get size(): number {
    return this.data.size;
  }
}
