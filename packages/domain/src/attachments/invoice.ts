import type { Attachment } from '../entities/attachment';

import { getAttachmentOfKind, withAttachmentOfKind, PDF_MIME_TYPE } from './pdf';

/**
 * Kept as its own name (rather than `PDF_MIME_TYPE`) because the two apps
 * pass it to their file pickers as "what a facture may be".
 */
export const INVOICE_MIME_TYPE = PDF_MIME_TYPE;

/**
 * A maintenance record holds **at most one** invoice — see
 * `getAttachmentOfKind` for why the PDF kinds are capped.
 */
export function getInvoice(record: { attachments: readonly Attachment[] }): Attachment | undefined {
  return getAttachmentOfKind(record.attachments, 'invoice');
}

/** Attaches (or, with `undefined`, removes) the invoice. */
export function withInvoice(
  attachments: readonly Attachment[],
  invoice: Attachment | undefined,
): Attachment[] {
  return withAttachmentOfKind(attachments, 'invoice', invoice);
}
