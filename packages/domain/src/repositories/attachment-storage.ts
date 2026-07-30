import type { Attachment, AttachmentKind } from '../entities/attachment';

/**
 * A photo's actual bytes in a platform-neutral form. `uri` values are
 * platform-specific and meaningless on another device, so this is what
 * crosses that boundary — in practice, what goes into a backup file.
 */
export interface AttachmentData {
  mimeType: string;
  /** Base64-encoded bytes, without any `data:` prefix. */
  base64: string;
}

/**
 * Separate from the entity repositories on purpose: byte storage is a
 * platform concern (web: Blob in a Dexie table; mobile: a file written via
 * expo-file-system, with only its path kept in SQLite). Entities only ever
 * hold the `uri` reference this interface hands back.
 */
export interface AttachmentStorage {
  save(file: Blob | { uri: string }, kind: AttachmentKind): Promise<Attachment>;
  get(uri: string): Promise<Blob | { uri: string } | null>;
  delete(uri: string): Promise<void>;
  /** Reads an attachment's bytes so they can be embedded in a backup file. */
  read(uri: string): Promise<AttachmentData | null>;
  /** Writes bytes read back from a backup, returning a fresh platform-specific uri. */
  saveData(data: AttachmentData, kind: AttachmentKind): Promise<Attachment>;
}
