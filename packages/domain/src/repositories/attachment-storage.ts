import type { Attachment, AttachmentKind } from '../entities/attachment';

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
}
