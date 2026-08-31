import { describe, expect, it } from 'vitest';

import type { Attachment } from '../entities/attachment';

import { getAttachmentOfKind, isPdfFile, withAttachmentOfKind } from './pdf';

function attachment(overrides: Partial<Attachment> = {}): Attachment {
  return {
    id: 'attachment-1',
    uri: 'uri-1',
    kind: 'inspection-report',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('isPdfFile', () => {
  it('accepts a file the picker reports as a PDF', () => {
    expect(isPdfFile({ mimeType: 'application/pdf', name: 'facture' })).toBe(true);
  });

  it('accepts a .pdf whose mime type the picker got wrong', () => {
    // Android pickers routinely report this for a real PDF.
    expect(isPdfFile({ mimeType: 'application/octet-stream', name: 'Facture Garage.PDF' })).toBe(
      true,
    );
  });

  it('rejects anything that claims to be neither', () => {
    expect(isPdfFile({ mimeType: 'image/jpeg', name: 'photo.jpg' })).toBe(false);
    expect(isPdfFile({})).toBe(false);
    expect(isPdfFile({ mimeType: null, name: null })).toBe(false);
  });
});

describe('getAttachmentOfKind', () => {
  it('only matches the kind asked for', () => {
    const report = attachment({ id: 'report', uri: 'uri-report' });
    const attachments = [
      attachment({ id: 'invoice', uri: 'uri-invoice', kind: 'invoice' }),
      report,
    ];

    expect(getAttachmentOfKind(attachments, 'inspection-report')).toBe(report);
    expect(getAttachmentOfKind(attachments, 'photo')).toBeUndefined();
  });
});

describe('withAttachmentOfKind', () => {
  it('replaces the previous one of that kind rather than adding a second', () => {
    const previous = attachment({ id: 'old', uri: 'uri-old' });
    const next = attachment({ id: 'new', uri: 'uri-new' });

    expect(withAttachmentOfKind([previous], 'inspection-report', next)).toEqual([next]);
  });

  it('leaves the other kinds alone', () => {
    const invoice = attachment({ id: 'invoice', uri: 'uri-invoice', kind: 'invoice' });

    expect(withAttachmentOfKind([invoice, attachment()], 'inspection-report', undefined)).toEqual([
      invoice,
    ]);
  });
});
