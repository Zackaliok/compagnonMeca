import type { Attachment } from '../entities/attachment';
import type { AttachmentStorage } from '../repositories/attachment-storage';

/**
 * The uris an edit left behind: referenced before, no longer after.
 *
 * Nothing else points at these — attachments belong to exactly one record
 * — so once the edit is stored, their bytes are unreachable. A PDF invoice
 * is heavy enough that leaking one per replacement adds up.
 */
export function orphanedUris(
  previous: readonly Attachment[],
  next: readonly Attachment[],
): string[] {
  const kept = new Set(next.map((attachment) => attachment.uri));
  return previous
    .map((attachment) => attachment.uri)
    .filter((uri) => !kept.has(uri))
    .filter((uri, index, uris) => uris.indexOf(uri) === index);
}

/**
 * Drops attachment bytes, best-effort and always **after** the entities
 * referencing them are gone. A failure here leaves wasted space, not a
 * broken record — so it must never fail the operation that triggered it.
 */
export async function deleteAttachmentBytes(
  attachmentStorage: AttachmentStorage,
  uris: Iterable<string | undefined>,
): Promise<void> {
  await Promise.all(
    [...new Set(uris)]
      .filter((uri): uri is string => Boolean(uri))
      .map((uri) => attachmentStorage.delete(uri).catch(() => undefined)),
  );
}
