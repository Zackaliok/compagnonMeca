'use client';

import type { Attachment } from '@compagnon-meca/domain';

import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';

/**
 * Opens a stored PDF in a new tab, where the browser's own viewer takes
 * over. Resolving the blob is asynchronous, so the link renders as plain
 * text until the url is ready rather than flashing a dead link.
 */
export function PdfLink({
  attachment,
  label,
  fallbackFileName,
}: {
  attachment: Attachment;
  /** What the link says: `Facture`, `Procès-verbal`. */
  label: string;
  fallbackFileName: string;
}) {
  const url = useAttachmentUrl(attachment.uri);
  const title = attachment.fileName ?? fallbackFileName;

  if (!url) return <span className="text-sm text-foreground-faint">{label}…</span>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="text-sm text-accent hover:underline"
      title={title}
    >
      📄 {label}
    </a>
  );
}

/** The facture attached to an entretien. */
export function InvoiceLink({ invoice }: { invoice: Attachment }) {
  return <PdfLink attachment={invoice} label="Facture" fallbackFileName="Facture PDF" />;
}

/** The procès-verbal attached to a contrôle technique. */
export function InspectionReportLink({ report }: { report: Attachment }) {
  return <PdfLink attachment={report} label="Procès-verbal" fallbackFileName="Rapport PDF" />;
}
