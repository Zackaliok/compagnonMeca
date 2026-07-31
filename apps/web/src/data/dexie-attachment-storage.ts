import { generateId } from '@compagnon-meca/domain';
import type {
  Attachment,
  AttachmentData,
  AttachmentKind,
  AttachmentStorage,
} from '@compagnon-meca/domain';

import type { CompagnonMecaDb } from './dexie-db';

/**
 * Web implementation: photos and invoices are stored as Blobs directly in a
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
    return this.store(file, kind);
  }

  async saveData(data: AttachmentData, kind: AttachmentKind): Promise<Attachment> {
    return this.store(base64ToBlob(data), kind);
  }

  async get(uri: string): Promise<Blob | { uri: string } | null> {
    const row = await this.db.attachmentBlobs.get(uri);
    return row?.blob ?? null;
  }

  async read(uri: string): Promise<AttachmentData | null> {
    const row = await this.db.attachmentBlobs.get(uri);
    if (!row) return null;
    return {
      mimeType: row.blob.type || 'application/octet-stream',
      base64: await blobToBase64(row.blob),
    };
  }

  async delete(uri: string): Promise<void> {
    await this.db.attachmentBlobs.delete(uri);
  }

  private async store(blob: Blob, kind: AttachmentKind): Promise<Attachment> {
    const uri = generateId();
    await this.db.attachmentBlobs.add({ uri, blob });
    return { id: generateId(), uri, kind, createdAt: new Date().toISOString() };
  }
}

function base64ToBlob({ base64, mimeType }: AttachmentData): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = new Uint8Array(await blob.arrayBuffer());
  // Chunked to stay well under the argument-count limit String.fromCharCode
  // hits on large photos (it would throw a RangeError on a multi-MB image).
  const CHUNK = 0x8000;
  let binary = '';
  for (let i = 0; i < buffer.length; i += CHUNK) {
    binary += String.fromCharCode(...buffer.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}
