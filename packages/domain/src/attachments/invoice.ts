import type { Attachment } from '../entities/attachment';

export const INVOICE_MIME_TYPE = 'application/pdf';

/**
 * A maintenance record holds **at most one** invoice — the garage hands
 * over a single document per job, and "which of these three PDFs is the
 * real one?" isn't a question worth letting the user create. The record's
 * `attachments` array can hold other kinds; only the invoice is capped.
 */
export function getInvoice(record: { attachments: readonly Attachment[] }): Attachment | undefined {
  return record.attachments.find((attachment) => attachment.kind === 'invoice');
}

/**
 * Attaches (or, with `undefined`, removes) the invoice, leaving any other
 * attachment untouched. Replacing is a remove + add rather than an edit in
 * place: the new file has its own uri and name in storage.
 */
export function withInvoice(
  attachments: readonly Attachment[],
  invoice: Attachment | undefined,
): Attachment[] {
  const others = attachments.filter((attachment) => attachment.kind !== 'invoice');
  return invoice ? [...others, invoice] : others;
}

/**
 * Whether a file the user picked can be stored as an invoice.
 *
 * Either signal is enough: Android file pickers routinely report a generic
 * `application/octet-stream` for a perfectly good PDF, and some sources
 * hand back a name with no extension. Wrongly rejecting the user's own
 * invoice is the worse failure — accepting a mislabeled file costs them
 * nothing but a document that won't render when they open it.
 */
export function isPdfFile(file: { mimeType?: string | null; name?: string | null }): boolean {
  return (
    file.mimeType === INVOICE_MIME_TYPE || (file.name?.toLowerCase().endsWith('.pdf') ?? false)
  );
}
