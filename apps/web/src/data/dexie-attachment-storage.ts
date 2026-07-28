import { generateId } from '@compagnon-meca/domain';
import type { Attachment, AttachmentKind, AttachmentStorage } from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

/**
 * Web implementation: photos/receipts are stored as Blobs directly in a
 * Dexie table, keyed by a generated uri. Mobile stores the bytes on the
 * filesystem instead (see apps/mobile) — this asymmetry is why attachment
 * storage is its own interface, separate from the entity repositories.
 */
export class DexieAttachmentStorage implements AttachmentStorage {
  constructor(private readonly db: CompagnonMecaDb) {}

  async save(file: Blob | { uri: string }, kind: AttachmentKind): Promise<Attachment> {
    if (!(file instanceof Blob)) {
      throw new Error('DexieAttachmentStorage expects a Blob on web');
    }
    const uri = generateId();
    await this.db.attachmentBlobs.add({ uri, blob: file });
    return { id: generateId(), uri, kind, createdAt: new Date().toISOString() };
  }

  async get(uri: string): Promise<Blob | { uri: string } | null> {
    const row = await this.db.attachmentBlobs.get(uri);
    return row?.blob ?? null;
  }

  async delete(uri: string): Promise<void> {
    await this.db.attachmentBlobs.delete(uri);
  }
}
