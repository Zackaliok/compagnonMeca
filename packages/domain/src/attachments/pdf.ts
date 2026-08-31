import type { Attachment, AttachmentKind } from '../entities/attachment';

export const PDF_MIME_TYPE = 'application/pdf';

/**
 * Whether a file the user picked can be stored as a PDF document.
 *
 * Either signal is enough: Android file pickers routinely report a generic
 * `application/octet-stream` for a perfectly good PDF, and some sources
 * hand back a name with no extension. Wrongly rejecting the user's own
 * document is the worse failure — accepting a mislabeled file costs them
 * nothing but a document that won't render when they open it.
 */
export function isPdfFile(file: { mimeType?: string | null; name?: string | null }): boolean {
  return file.mimeType === PDF_MIME_TYPE || (file.name?.toLowerCase().endsWith('.pdf') ?? false);
}

/**
 * The single attachment of a given kind an entity carries.
 *
 * Both PDF kinds are capped at one per entity — a garage hands over a
 * single bill per job, a centre a single procès-verbal per visite — and
 * "which of these three PDFs is the real one?" isn't a question worth
 * letting the user create. The `attachments` array can still hold other
 * kinds alongside.
 */
export function getAttachmentOfKind(
  attachments: readonly Attachment[],
  kind: AttachmentKind,
): Attachment | undefined {
  return attachments.find((attachment) => attachment.kind === kind);
}

/**
 * Attaches (or, with `undefined`, removes) the one attachment of that kind,
 * leaving every other one untouched. Replacing is a remove + add rather
 * than an edit in place: the new file has its own uri and name in storage.
 */
export function withAttachmentOfKind(
  attachments: readonly Attachment[],
  kind: AttachmentKind,
  attachment: Attachment | undefined,
): Attachment[] {
  const others = attachments.filter((existing) => existing.kind !== kind);
  return attachment ? [...others, attachment] : others;
}
