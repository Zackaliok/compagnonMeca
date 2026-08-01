'use client';

import type { Attachment } from '@compagnon-meca/domain';

import { useAttachmentUrl } from '@/hooks/useAttachmentUrl';

/**
 * Opens a record's invoice in a new tab, where the browser's own PDF
 * viewer takes over. Resolving the blob is asynchronous, so the link
 * renders as plain text until the url is ready rather than flashing a
 * dead link.
 */
export function InvoiceLink({ invoice }: { invoice: Attachment }) {
  const url = useAttachmentUrl(invoice.uri);
  const label = invoice.fileName ?? 'Facture PDF';

  if (!url) return <span className="text-sm text-foreground-faint">Facture…</span>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="text-sm text-accent hover:underline"
      title={label}
    >
      📄 Facture
    </a>
  );
}
