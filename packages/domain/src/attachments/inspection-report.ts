import type { Attachment } from '../entities/attachment';

import { getAttachmentOfKind, withAttachmentOfKind, PDF_MIME_TYPE } from './pdf';

/**
 * The procès-verbal the centre hands over. Same mime type as an invoice,
 * its own name because that's what each app's file picker is told to ask
 * for — and because the two documents are never interchangeable.
 */
export const INSPECTION_REPORT_MIME_TYPE = PDF_MIME_TYPE;

/**
 * A contrôle technique holds **at most one** report: the centre issues a
 * single procès-verbal per visite, and a contre-visite is a *separate*
 * contrôle with its own report rather than a second file on the first one.
 */
export function getInspectionReport(inspection: {
  attachments: readonly Attachment[];
}): Attachment | undefined {
  return getAttachmentOfKind(inspection.attachments, 'inspection-report');
}

/** Attaches (or, with `undefined`, removes) the report. */
export function withInspectionReport(
  attachments: readonly Attachment[],
  report: Attachment | undefined,
): Attachment[] {
  return withAttachmentOfKind(attachments, 'inspection-report', report);
}
